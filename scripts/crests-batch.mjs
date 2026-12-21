#!/usr/bin/env node
// Пакетная генерация вариантов гербов через локальный ComfyUI.
// Запуск: node scripts/crests-batch.mjs [--seeds 11,22,33,44] [--steps 8] [--cfg 2] [--only vspolokh]
import fs from 'node:fs';
import path from 'node:path';

const HOST = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const args = process.argv.slice(2);
function arg(name, def) { const i = args.indexOf('--' + name); return i === -1 ? def : args[i + 1]; }
const seeds = String(arg('seeds', '11,22,33,44')).split(',').map((s) => Number(s.trim()));
const steps = Number(arg('steps', 8));
const cfg = Number(arg('cfg', 2.0));
const ckpt = String(arg('ckpt', 'DreamShaperXL_Turbo_v2_1.safetensors'));
const only = arg('only', '');
const width = 896;
const height = 1152;
const outDir = path.resolve('art', 'generated', 'crests');
fs.mkdirSync(outDir, { recursive: true });

const STYLE = 'Painterly stylized 3D animated fantasy film concept art, rich hand-painted textures, cinematic lighting, warm key light from upper left, cool rim light, deep shadows, intricate detail, no text';
const NEG = 'crown, tiara, flat vector, clipart, cartoon for kids, thick uniform outlines, flat colors, blurry, low resolution, watermark, signature, logo, text, letters, writing on ribbon, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw';

const houses = [
  {
    slug: 'vspolokh', name: 'Арденор',
    prompt: `A complete medieval heraldic coat of arms, full achievement, centered symmetrical composition. A deep crimson-red enamel heater shield with a sculpted golden lion rampant in high relief, three golden four-pointed ember stars in a dark burgundy chief band, beveled antique gold rim with filigree. Behind the shield a polished steel knight helmet with a narrow closed visor and rivets. Above the helmet a twisted torse in crimson and gold topped by a small golden lion crest figure. Around the helmet lush baroque crimson-red acanthus-leaf mantling with warm gold lining. Below the shield a curved blank parchment ribbon, empty, no writing. Materials: aged gold, vitreous crimson enamel, brushed steel, velvet. Glowing embers in the dark background. ${STYLE}`,
    neg: NEG + ', blue shield, eagle',
  },
  {
    slug: 'korney', name: 'Терранор',
    prompt: `A complete medieval heraldic coat of arms, full achievement, centered symmetrical composition. A warm amber-gold enamel heater shield with a proud badger walking to the left, charcoal-brown fur and cream-white striped face, standing on a dark umber earth mound, three golden acorns in a deep umber chief band, beveled antique gold rim. Behind the shield a polished steel knight helmet with a narrow closed visor and rivets. Above the helmet a twisted torse in amber and pale gold topped by a small amber-bronze badger crest figure. Around the helmet lush baroque amber and umber acanthus-leaf mantling with pale gold lining. Below the shield a curved blank parchment ribbon, empty, no writing. Materials: aged gold, warm enamel, brushed steel, velvet. Floating golden autumn leaves in the dark background. ${STYLE}`,
    neg: NEG + ', red shield, lion',
  },
  {
    slug: 'zerkala', name: 'Астровин',
    prompt: `A complete medieval heraldic coat of arms, full achievement, centered symmetrical composition. A rich cobalt-blue enamel heater shield with a heraldic raven with spread wings in sculpted bronze relief, a bronze crescent moon and two four-pointed stars in a midnight-blue chief band, three elegant wavy wind lines in pale bronze at the base, beveled antique bronze-gold rim. Behind the shield a polished steel knight helmet with a narrow closed visor and rivets. Above the helmet a twisted torse in blue and bronze topped by a small bronze raven crest figure with raised wings. Around the helmet lush baroque sapphire-blue acanthus-leaf mantling with antique bronze lining. Below the shield a curved blank silver-parchment ribbon, empty, no writing. Materials: aged bronze, cobalt enamel, brushed steel, silver. Tiny star sparkles in the dark background. ${STYLE}`,
    neg: NEG + ', red shield, lion, eagle',
  },
  {
    slug: 'tumana', name: 'Морвейн',
    prompt: `A complete medieval heraldic coat of arms, full achievement, centered symmetrical composition. A deep emerald-green enamel heater shield with a long silver-white serpent coiled in an elegant S-shape, head raised at upper left, three silver water drops in a deep teal chief band, layered silver and emerald sea waves with foam at the base, beveled antique gold rim. Behind the shield a polished steel knight helmet with a narrow closed visor and rivets. Above the helmet a twisted torse in emerald and silver topped by a small silver coiled serpent crest figure with raised head. Around the helmet lush baroque emerald-green acanthus-leaf mantling with pale silver lining. Below the shield a curved blank silver-parchment ribbon, empty, no writing. Materials: aged gold, emerald enamel, brushed steel, pearls. Soft mist and droplets in the dark background. ${STYLE}`,
    neg: NEG + ', red shield, lion',
  },
];

function graphFor(prompt, neg, seed) {
  return {
    1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: ckpt } },
    2: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['1', 1] } },
    3: { class_type: 'CLIPTextEncode', inputs: { text: neg, clip: ['1', 1] } },
    4: { class_type: 'EmptyLatentImage', inputs: { width, height, batch_size: 1 } },
    5: { class_type: 'KSampler', inputs: { seed, steps, cfg, sampler_name: 'dpmpp_2m_sde', scheduler: 'karras', denoise: 1.0, model: ['1', 0], positive: ['2', 0], negative: ['3', 0], latent_image: ['4', 0] } },
    6: { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } },
    7: { class_type: 'SaveImage', inputs: { filename_prefix: 'academy/crests', images: ['6', 0] } },
  };
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function runOne(house, seed, idx) {
  const started = Date.now();
  const res = await fetch(HOST + '/prompt', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: graphFor(house.prompt, house.neg, seed), client_id: 'opencode-crests' }), signal: AbortSignal.timeout(30000) });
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
      if (entry.status && entry.status.status_str === 'error') throw new Error('exec error ' + JSON.stringify(entry.status).slice(0, 500));
      if (entry.outputs && Object.keys(entry.outputs).length) break;
    }
  }
  if (!entry) throw new Error('timeout');
  const imgs = Object.values(entry.outputs).flatMap((o) => o.images || []);
  if (!imgs.length) throw new Error('no images');
  const im = imgs[0];
  const imgRes = await fetch(`${HOST}/view?filename=${encodeURIComponent(im.filename)}&subfolder=${encodeURIComponent(im.subfolder || '')}&type=${encodeURIComponent(im.type || 'output')}`);
  const buf = Buffer.from(await imgRes.arrayBuffer());
  const file = path.join(outDir, `${house.slug}-s${seed}.png`);
  fs.writeFileSync(file, buf);
  fs.writeFileSync(file.replace(/\.png$/, '.json'), JSON.stringify({ slug: house.slug, name: house.name, seed, steps, cfg, prompt: house.prompt, negative: house.neg }, null, 2));
  console.log(`${house.name} seed ${seed} -> ${path.relative(process.cwd(), file)} (${((Date.now() - started) / 1000).toFixed(1)}s)`);
}

async function main() {
  for (const house of houses) {
    if (only && house.slug !== only) continue;
    for (let i = 0; i < seeds.length; i += 1) {
      await runOne(house, seeds[i], i);
    }
  }
  console.log('ALL DONE');
}
main().catch((e) => { console.error('ERROR:', e.message || e); process.exit(1); });
