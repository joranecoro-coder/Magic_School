#!/usr/bin/env node
// Генерация изображений через локальный ComfyUI (SDXL Turbo / иные чекпоинты).
// Пример:
//   node scripts/artgen.mjs --prompt "..." --neg "..." --width 896 --height 1152 --out art/incoming/crests/test.png
// Требует запущенный ComfyUI на http://127.0.0.1:8188 (scripts/comfyui-start.ps1).

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
function arg(name, def) {
  const i = args.indexOf('--' + name);
  if (i === -1) return def;
  const v = args[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
}
const HOST = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const prompt = arg('prompt');
if (!prompt || prompt === true) {
  console.error('Usage: node scripts/artgen.mjs --prompt "text" [--neg "text"] [--width 896] [--height 1152] [--steps 7] [--cfg 2] [--seed -1] [--ckpt name] [--sampler dpmpp_2m_sde] [--scheduler karras] [--out path.png] [--prefix academy/gen] [--timeout 600]');
  process.exit(1);
}
const negative = arg('neg', 'flat vector, 2D clipart, cartoon for kids, chibi, thick uniform outlines, flat colors, cheap mobile game art, blurry, low resolution, watermark, signature, logo, text, letters, misspelled text, distorted anatomy, extra fingers, extra limbs, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw');
const width = Number(arg('width', 896));
const height = Number(arg('height', 1152));
const steps = Number(arg('steps', 7));
const cfg = Number(arg('cfg', 2.0));
const sampler = String(arg('sampler', 'dpmpp_2m_sde'));
const scheduler = String(arg('scheduler', 'karras'));
let seed = Number(arg('seed', -1));
if (!Number.isFinite(seed) || seed < 0) seed = Math.floor(Math.random() * 2 ** 31);
const ckpt = String(arg('ckpt', process.env.COMFY_CKPT || 'DreamShaperXL_Turbo_v2_1.safetensors'));
const prefix = String(arg('prefix', 'academy/gen'));
const timeoutMs = Number(arg('timeout', 600)) * 1000;
const batch = Number(arg('batch', 1));
const outArg = arg('out', '');
const outDirArg = arg('outdir', '');
const filenameArg = arg('name', '');

function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }

const graph = {
  1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
  2: { class_type: 'CLIPTextEncode', inputs: { text: String(prompt), clip: ['1', 1] } },
  3: { class_type: 'CLIPTextEncode', inputs: { text: String(negative), clip: ['1', 1] } },
  4: { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: batch } },
  5: {
    class_type: 'KSampler',
    inputs: {
      seed, steps, cfg, sampler_name: sampler, scheduler, denoise: 1.0,
      model: ['1', 0], positive: ['2', 0], negative: ['3', 0], latent_image: ['4', 0],
    },
  },
  6: { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } },
  7: { class_type: 'SaveImage', inputs: { filename_prefix: prefix, images: ['6', 0] } },
};

async function main() {
  // Проверка сервера
  let up = false;
  for (let i = 0; i < 10; i += 1) {
    try {
      const r = await fetch(HOST + '/system_stats', { signal: AbortSignal.timeout(3000) });
      if (r.ok) { up = true; break; }
    } catch {}
    await sleep(1500);
  }
  if (!up) throw new Error('ComfyUI не отвечает на ' + HOST + '. Запустите scripts/comfyui-start.ps1');

  const started = Date.now();
  const res = await fetch(HOST + '/prompt', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: graph, client_id: 'opencode-artgen-' + process.pid }),
    signal: AbortSignal.timeout(30000),
  });
  const j = await res.json();
  if (!res.ok || !j.prompt_id) throw new Error('ComfyUI /prompt error: ' + JSON.stringify(j).slice(0, 800));
  const promptId = j.prompt_id;
  console.log('queued', promptId, 'seed', seed, `${width}x${height}`, `steps=${steps}`, `cfg=${cfg}`, `ckpt=${ckpt}`);

  let hist = null;
  while (Date.now() - started < timeoutMs) {
    await sleep(1200);
    try {
      const r = await fetch(`${HOST}/history/${promptId}`, { signal: AbortSignal.timeout(5000) });
      if (r.ok) {
        const h = await r.json();
        if (h[promptId]) {
          const entry = h[promptId];
          if (entry.status && entry.status.status_str === 'error') {
            throw new Error('ComfyUI execution error: ' + JSON.stringify(entry.status).slice(0, 900));
          }
          if (entry.outputs && Object.keys(entry.outputs).length) { hist = entry; break; }
        }
      }
    } catch (e) {
      if (String(e.message || e).includes('execution error')) throw e;
    }
  }
  if (!hist) throw new Error('Таймаут ожидания генерации (' + timeoutMs / 1000 + ' c)');

  const images = [];
  for (const nodeOut of Object.values(hist.outputs)) {
    if (nodeOut && Array.isArray(nodeOut.images)) images.push(...nodeOut.images);
  }
  if (!images.length) throw new Error('Нет изображений в ответе: ' + JSON.stringify(hist).slice(0, 500));
  const saved = [];
  for (let idx = 0; idx < images.length; idx += 1) {
    const im = images[idx];
    const url = `${HOST}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${encodeURIComponent(im.type || 'output')}`;
    const imgRes = await fetch(url, { signal: AbortSignal.timeout(60000) });
    if (!imgRes.ok) throw new Error('Не удалось скачать результат: HTTP ' + imgRes.status);
    const buf = Buffer.from(await imgRes.arrayBuffer());
    let outPath;
    if (outDirArg) {
      fs.mkdirSync(String(outDirArg), { recursive: true });
      const base = filenameArg ? String(filenameArg) : path.basename(im.filename);
      outPath = path.join(String(outDirArg), idx === 0 ? base : base.replace(/(\.[a-z]+)?$/i, `-${idx + 1}$1`));
    } else if (outArg && outArg !== true) {
      outPath = String(outArg);
      if (batch > 1 || idx > 0) outPath = outPath.replace(/(\.[a-z]+)?$/i, `-${idx}$1`);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
    } else {
      outPath = path.join('art', 'generated', im.filename);
      fs.mkdirSync(path.dirname(outPath), { recursive: true });
    }
    fs.writeFileSync(outPath, buf);
    const meta = { prompt: String(prompt), negative: String(negative), width, height, steps, cfg, sampler, scheduler, seed: seed + idx, ckpt, comfyFile: im.filename, ms: Date.now() - started };
    fs.writeFileSync(outPath.replace(/\.[a-z]+$/i, '') + '.json', JSON.stringify(meta, null, 2));
    saved.push(outPath);
    console.log('saved', outPath, buf.length, 'bytes', ((Date.now() - started) / 1000).toFixed(1) + 's');
  }
  console.log('done', JSON.stringify(saved));
}
main().catch((e) => { console.error('ERROR:', e.message || e); process.exit(1); });
