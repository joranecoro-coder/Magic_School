#!/usr/bin/env node
// Image-to-image generation through local ComfyUI, using a Gemini character as reference.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
function arg(name, fallback) {
  const index = args.indexOf(`--${name}`);
  return index < 0 ? fallback : args[index + 1];
}
const host = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const reference = String(arg('reference', ''));
const prompt = String(arg('prompt', ''));
const negative = String(arg('neg', ''));
const out = String(arg('out', ''));
const seed = Number(arg('seed', -1));
const steps = Number(arg('steps', 8));
const cfg = Number(arg('cfg', 2));
const denoise = Number(arg('denoise', 0.62));
const width = Number(arg('width', 896));
const height = Number(arg('height', 1152));
const checkpoint = String(arg('ckpt', 'DreamShaperXL_Turbo_v2_1.safetensors'));

if (!reference || !prompt || !out) {
  console.error('Usage: node scripts/artgen-img2img.mjs --reference ref.png --prompt "..." --neg "..." --out art/generated/characters/NAME.png [--seed 1] [--denoise 0.62]');
  process.exit(1);
}
if (!fs.existsSync(reference)) throw new Error(`Reference not found: ${reference}`);
fs.mkdirSync(path.dirname(out), { recursive: true });

const comfyInput = 'C:\\AI\\ComfyUI\\ComfyUI_windows_portable\\ComfyUI\\input';
fs.mkdirSync(comfyInput, { recursive: true });
const referenceName = `${path.basename(out, path.extname(out))}-reference.png`;
const comfyReference = path.join(comfyInput, referenceName);
fs.copyFileSync(reference, comfyReference);

const graph = {
  1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: checkpoint } },
  2: { class_type: 'LoadImage', inputs: { image: referenceName } },
  3: { class_type: 'VAEEncode', inputs: { pixels: ['2', 0], vae: ['1', 2] } },
  4: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['1', 1] } },
  5: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['1', 1] } },
  6: {
    class_type: 'KSampler',
    inputs: {
      seed: Number.isFinite(seed) && seed >= 0 ? seed : Math.floor(Math.random() * 2 ** 31),
      steps,
      cfg,
      sampler_name: 'dpmpp_2m_sde',
      scheduler: 'karras',
      denoise,
      model: ['1', 0],
      positive: ['4', 0],
      negative: ['5', 0],
      latent_image: ['3', 0],
    },
  },
  7: { class_type: 'VAEDecode', inputs: { samples: ['6', 0], vae: ['1', 2] } },
  8: { class_type: 'SaveImage', inputs: { filename_prefix: 'academy/characters', images: ['7', 0] } },
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function main() {
  const queuedResponse = await fetch(`${host}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: graph, client_id: 'opencode-character-img2img' }),
  });
  const queued = await queuedResponse.json();
  if (!queuedResponse.ok || !queued.prompt_id) throw new Error(`Queue failed: ${JSON.stringify(queued).slice(0, 500)}`);
  const started = Date.now();
  let entry;
  while (Date.now() - started < 300_000) {
    await sleep(900);
    const response = await fetch(`${host}/history/${queued.prompt_id}`);
    if (!response.ok) continue;
    const history = await response.json();
    entry = history[queued.prompt_id];
    if (entry?.status?.status_str === 'error') throw new Error(`ComfyUI failed: ${JSON.stringify(entry.status).slice(0, 800)}`);
    if (entry?.outputs && Object.keys(entry.outputs).length) break;
  }
  const image = Object.values(entry?.outputs ?? {}).flatMap((node) => node.images ?? [])[0];
  if (!image) throw new Error('Timed out waiting for image');
  const imageResponse = await fetch(
    `${host}/view?filename=${encodeURIComponent(image.filename)}&subfolder=${encodeURIComponent(image.subfolder || '')}&type=${encodeURIComponent(image.type || 'output')}`,
  );
  if (!imageResponse.ok) throw new Error(`Result download failed: HTTP ${imageResponse.status}`);
  const bytes = Buffer.from(await imageResponse.arrayBuffer());
  fs.writeFileSync(out, bytes);
  fs.writeFileSync(out.replace(/\.png$/i, '.json'), JSON.stringify({ reference, prompt, negative, seed, steps, cfg, denoise }, null, 2));
  console.log(`saved ${out} (${(Date.now() - started) / 1000}s)`);
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
