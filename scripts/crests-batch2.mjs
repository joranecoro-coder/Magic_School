#!/usr/bin/env node
// Вторая итерация гербов: уточнённые промпты для Терранора (барсук), Астровина (ворон) и полный герб Арденора.
import fs from 'node:fs';
import path from 'node:path';
const HOST = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const steps = 8, cfg = 2.0, ckpt = 'DreamShaperXL_Turbo_v2_1.safetensors';
const width = 896, height = 1152;
const outDir = path.resolve('art', 'generated', 'crests');
fs.mkdirSync(outDir, { recursive: true });
const STYLE = 'Painterly stylized 3D animated fantasy film concept art, rich hand-painted textures, cinematic lighting, warm key light from upper left, cool rim light, deep shadows, intricate detail, no text';
const BASE_NEG = 'flat vector, clipart, cartoon for kids, thick outlines, flat colors, blurry, low resolution, watermark, signature, logo, text, letters, writing, crown, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw';
const jobs = [
  {
    prefix: 'korney2', label: 'Терранор v2 (барсук)',
    prompt: `A heraldic shield emblem featuring a European badger, full frontal symmetrical composition. The badger has a stocky low body, short strong legs, grey-black fur and a striking black-and-white striped face with small round ears; it stands on a mound of dark soil. Ornate antique-gold heater shield with warm amber enamel, dark umber accents, golden oak leaves and three acorns carved around the frame, a small warm glowing amber gem at the top. Dark warm brown background. ${STYLE}`,
    neg: BASE_NEG + ', wolf, fox, dog, cat, bear, lion, deer',
    seeds: [101, 102, 103, 104],
  },
  {
    prefix: 'zerkala2', label: 'Астровин v2 (ворон)',
    prompt: `A heraldic shield emblem featuring a raven, full frontal symmetrical composition. A sleek black raven with a long sharp beak, spread wings and layered blue-black feathers, in sculpted dark bronze and black relief, a small bronze crescent moon and stars above it, three silver wind lines below. Ornate cobalt-blue enamel shield with an antique bronze and silver rim, tiny sparkling stars and wind swirls around the edges. Dark navy background. ${STYLE}`,
    neg: BASE_NEG + ', eagle, hawk, falcon, golden bird, owl',
    seeds: [201, 202, 203, 204],
  },
  {
    prefix: 'vspolokh2', label: 'Арденор v2 (полный герб)',
    prompt: `A grand full heraldic achievement, coat of arms with mantling. In the center a crimson-red enamel heater shield with a golden lion rampant and golden ember stars; above the shield a polished steel knight helmet with a closed visor, decorated with a twisted crimson-and-gold wreath, and a small golden lion crest sitting on top. Wide crimson-red and gold acanthus-leaf mantling spreads out around the helmet like ornate wings. Below the shield a curved blank parchment ribbon. Dark background with glowing embers. ${STYLE}`,
    neg: BASE_NEG + ', blue shield, eagle, wolf, fox',
    seeds: [301, 302, 303, 304],
  },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function graphFor(prompt, neg, seed) {
  return {
    1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
    2: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['1', 1] } },
    3: { class_type: 'CLIPTextEncode', inputs: { text: neg, clip: ['1', 1] } },
    4: { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } },
    5: { class_type: 'KSampler', inputs: { seed, steps, cfg, sampler_name: 'dpmpp_2m_sde', scheduler: 'karras', denoise: 1.0, model: ['1', 0], positive: ['2', 0], negative: ['3', 0], latent_image: ['4', 0] } },
    6: { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } },
    7: { class_type: 'SaveImage', inputs: { filename_prefix: 'academy/crests2', images: ['6', 0] } },
  };
}
async function runOne(job, seed) {
  const started = Date.now();
  const res = await fetch(HOST + '/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: graphFor(job.prompt, job.neg, seed), client_id: 'opencode-crests2' }) });
  const j = await res.json();
  if (!res.ok || !j.prompt_id) throw new Error('queue error: ' + JSON.stringify(j).slice(0, 400));
  const pid = j.prompt_id;
  let entry = null;
  while (Date.now() - started < 300000) {
    await sleep(1000);
    const r = await fetch(`${HOST}/history/${pid}`);
    if (!r.ok) continue;
    const h = await r.json();
    if (h[pid]) {
      entry = h[pid];
      if (entry.status && entry.status.status_str === 'error') throw new Error('exec error ' + JSON.stringify(entry.status).slice(0, 400));
      if (entry.outputs && Object.keys(entry.outputs).length) break;
    }
  }
  if (!entry) throw new Error('timeout');
  const im = Object.values(entry.outputs).flatMap((o) => o.images || [])[0];
  const imgRes = await fetch(`${HOST}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${encodeURIComponent(im.type || 'output')}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const file = path.join(outDir, `${job.prefix}-s${seed}.png`);
  fs.writeFileSync(file, buf);
  fs.writeFileSync(file.replace(/\.png$/, '.json'), JSON.stringify({ label: job.label, seed, steps, cfg, prompt: job.prompt, negative: job.neg }, null, 2));
  console.log(`${job.label} seed ${seed} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}
async function main() {
  for (const job of jobs) for (const seed of job.seeds) await runOne(job, seed);
  console.log('ALL DONE');
}
main().catch((e) => { console.error('ERROR:', e.message || e); process.exit(1); });
