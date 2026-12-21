#!/usr/bin/env node
// Генерация согласованных наборов гербов: R1–R4, по 4 дома × 2 сида.
// Запуск: node scripts/crests-sets.mjs [--only r1] [--seeds 1,2]
import fs from 'node:fs';
import path from 'node:path';

const HOST = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const args = process.argv.slice(2);
function arg(name, def) { const i = args.indexOf('--' + name); return i === -1 ? def : args[i + 1]; }
const only = arg('only', '');
const steps = 8, cfg = 2.0, ckpt = 'DreamShaperXL_Turbo_v2_1.safetensors';
const width = 896, height = 1152;
const outDir = path.resolve('art', 'generated', 'sets');
fs.mkdirSync(outDir, { recursive: true });

const STYLE = 'Aged gold, glowing enamel, gemstones, dramatic warm key light upper left, cool rim light, deep soft shadows, painterly stylized 3D animated fantasy film concept art, rich hand-painted textures, cinematic lighting, ultra detailed ornament, 8k detail, no text';
const NEG_BASE = 'flat vector, clipart, cartoon for kids, thick uniform outlines, flat colors, blurry, low resolution, watermark, signature, logo, text, letters, writing, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch';
const NEG = {
  vspolokh: NEG_BASE + ', wolf, fox, dog, bear, eagle, dragon',
  korney: NEG_BASE + ', wolf, fox, dog, cat, bear, lion, deer, crown',
  zerkala: NEG_BASE + ', eagle, hawk, falcon, owl, golden bird, dragon',
  tumana: NEG_BASE + ', dragon, lizard, crocodile, crown',
};

// Описания зверей и деталей по домам (подставляются в шаблоны наборов)
const BEASTS = {
  vspolokh: {
    name: 'Арденор', animal: 'a sculpted golden lion rampant in high relief, noble proud face, flowing mane, curved tail, raised front paws',
    shield: 'deep crimson-red enamel', gems: 'ruby and garnet gemstones', extra: 'three small golden four-pointed stars above the lion, glowing embers',
    crest: 'small golden lion', colors2: 'crimson red and gold',
  },
  korney: {
    name: 'Терранор', animal: 'a European badger in sculpted high relief, stocky low body, short strong legs, grey-black fur and a striking black-and-white striped face with small round ears',
    shield: 'warm amber-gold enamel', gems: 'amber and topaz gemstones', extra: 'a mound of dark soil, golden oak leaves and three acorns',
    crest: 'small amber-bronze badger', colors2: 'amber, brown and pale gold',
  },
  zerkala: {
    name: 'Астровин', animal: 'a black raven with a long sharp beak and spread wings in sculpted dark bronze and black relief, layered feathers',
    shield: 'rich cobalt-blue enamel', gems: 'sapphire and blue topaz gemstones', extra: 'a small bronze crescent moon and stars above the raven, silver wind swirls',
    crest: 'small bronze raven with raised wings', colors2: 'sapphire blue and antique bronze',
  },
  tumana: {
    name: 'Морвейн', animal: 'a long silver-white serpent coiled in an elegant S-shape, head raised with a forked tongue, sculpted in bright silver high relief, delicate scales',
    shield: 'deep emerald-green enamel', gems: 'emerald and pearl gemstones', extra: 'three small silver water drops above the serpent, silver sea waves below',
    crest: 'small silver coiled serpent', colors2: 'emerald green and silver',
  },
};

const sets = [
  {
    id: 'r1', title: 'R1 · Корона и золотой картуш',
    prefix: 'A royal heraldic coat of arms: an ornate heater shield topped with a magnificent antique gold royal crown, framed by rich baroque gold acanthus scrollwork and curling filigree, front view, perfectly symmetrical, centered, isolated on a smooth dark charcoal background.',
    build: (b) => `${b.name} house: the shield is ${b.shield} with ${b.animal}; ${b.extra}; the gold frame is set with ${b.gems}.`,
    seeds: [401, 402],
    negExtra: '',
  },
  {
    id: 'r2', title: 'R2 · Барочный овальный медальон',
    prefix: 'A magnificent baroque oval heraldic medallion, front view, perfectly symmetrical, centered, isolated on a smooth dark background: an opulent antique gold and silver filigree cartouche frame encrusted with glowing gemstones, curling acanthus leaves and scrollwork, with a small ornament at the top of the frame, framing an oval plaque of rich velvet enamel.',
    build: (b) => `Inside the oval medallion: ${b.shield} background with ${b.animal}; ${b.extra}; the frame is set with ${b.gems}.`,
    seeds: [501, 502],
    negExtra: '',
  },
  {
    id: 'r3', title: 'R3 · Полный герб: шлем и крылатый намет',
    prefix: 'A grand full heraldic achievement, coat of arms, front view, perfectly symmetrical, centered, isolated on a smooth dark background: a central heater shield with ornate gold rim, topped by a polished steel medieval knight helmet with a closed visor and gold rivets; above the helmet sits a crest figure; lush baroque mantling spreads out around the helmet like wide ornate feathered wings and acanthus leaves, carved in gold and colored enamel.',
    build: (b) => `The shield is ${b.shield} with ${b.animal}; ${b.extra}. Above the helmet: a ${b.crest} crest figure. The wing-like mantling is ${b.colors2}.`,
    seeds: [601, 602],
    negExtra: '',
  },
  {
    id: 'r4', title: 'R4 · Тёмное серебро и осенние листья',
    prefix: 'An ornate heraldic emblem in dark antique oxidized silver and burnished gold, front view, perfectly symmetrical, centered, isolated on a dark moody brown-black background: a luxurious sculpted cartouche frame of dark silver filigree richly overgrown with baroque acanthus and oak leaves, framing an enamel plaque with a high-relief figure.',
    build: (b) => `The frame surrounds ${b.shield} with ${b.animal}; ${b.extra}; ${b.gems} glow in the dark silver frame; warm golden leaves accent the edges.`,
    seeds: [701, 702],
    negExtra: ', crown, tiara',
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
    7: { class_type: 'SaveImage', inputs: { filename_prefix: 'academy/sets', images: ['6', 0] } },
  };
}
async function runOne(set, slug, seed) {
  const b = BEASTS[slug];
  const prompt = `${set.prefix} ${set.build(b)} ${STYLE}`;
  const neg = NEG[slug] + (set.negExtra || '');
  const started = Date.now();
  const res = await fetch(HOST + '/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: graphFor(prompt, neg, seed), client_id: 'opencode-sets' }) });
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
  const base = `${set.id}-${slug}-s${seed}`;
  fs.writeFileSync(path.join(outDir, base + '.png'), buf);
  fs.writeFileSync(path.join(outDir, base + '.json'), JSON.stringify({ set: set.id, title: set.title, slug, seed, steps, cfg, prompt, negative: neg }, null, 2));
  console.log(`${set.id} ${b.name} seed ${seed} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}
async function main() {
  for (const set of sets) {
    if (only && set.id !== only) continue;
    for (const slug of ['vspolokh', 'korney', 'zerkala', 'tumana']) {
      for (const seed of set.seeds) await runOne(set, slug, seed);
    }
  }
  console.log('ALL DONE');
}
main().catch((e) => { console.error('ERROR:', e.message || e); process.exit(1); });
