#!/usr/bin/env node
// Generate the eight sorting wands and three chest-only collection wands.
import fs from 'node:fs';
import path from 'node:path';

const HOST = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const OUT = path.resolve('art', 'generated', 'wands');
const CKPT = 'DreamShaperXL_Turbo_v2_1.safetensors';
fs.mkdirSync(OUT, { recursive: true });

const negative =
  'hand, person, arm, multiple wands, duplicate object, pile of objects, wand rack, text, letters, label, watermark, signature, flat vector, clipart, cartoon for kids, blurry, low resolution, Harry Potter, Hogwarts, copied magic wand';

const wands = [
  {
    id: 'rowan-spark',
    name: 'Рябиновый страж',
    rarity: 'sorting',
    color: '#E45C4F',
    prompt: 'A single elegant hand-crafted rowan wand, slender reddish-brown rowan wood, visible natural wood grain, tiny carved rowan leaves and a few small red berry beads near the grip, modest leather-wrapped handle, a small faceted storm-spark crystal in a simple brass tip cage glowing ember orange. The wand lies diagonally lower-left to upper-right, full object visible.',
  },
  {
    id: 'willow-moon',
    name: 'Ивовый шёпот',
    rarity: 'sorting',
    color: '#8BA7D9',
    prompt: 'A single graceful pale willow wand with a subtle natural curve, fine flowing grain, two restrained silver vine engravings near the handle, leather grip, a small luminous moon-salt pearl set in a simple silver crescent tip, cool pale-blue glow. Diagonal lower-left to upper-right, whole wand visible.',
  },
  {
    id: 'cedar-lantern',
    name: 'Кедровый маяк',
    rarity: 'sorting',
    color: '#E8B45A',
    prompt: 'A single sturdy warm cedar-wood wand with clear cedar grain, tidy geometric carved grip, a small openwork brass lantern cage at its tip holding a few tiny glowing golden firefly motes, warm amber light. Restrained design, diagonal lower-left to upper-right, entire wand visible.',
  },
  {
    id: 'juniper-wind',
    name: 'Можжевельниковый странник',
    rarity: 'sorting',
    color: '#7CC7A6',
    prompt: 'A single slightly twisted juniper wand of deep olive-brown wood, tiny blue-grey juniper berry inlays along the grip, a delicate silver spiral guard holding one pale mint-green wind crystal, a subtle breeze ribbon, restrained ornament. Diagonal lower-left to upper-right, entire wand visible.',
  },
  {
    id: 'alder-tide',
    name: 'Ольховый судья',
    rarity: 'sorting',
    color: '#4FA6A0',
    prompt: 'A single smooth grey-brown alder wand, fine understated wave-carved grooves in the wood, a small pearl of the tide set inside a simple bronze wave-shaped guard at the tip, soft teal water light, balanced elegant silhouette. Diagonal lower-left to upper-right, whole wand visible.',
  },
  {
    id: 'ash-star',
    name: 'Ясеневый исследователь',
    rarity: 'sorting',
    color: '#8EA4F2',
    prompt: 'A single elegant straight ash wand, pale grey wood with fine star-map engraving filled with tiny muted gold marks, a small faceted sapphire star crystal at the tip held by two simple orbit rings, cool starlight shimmer. No large halo, no extra stars, diagonal lower-left to upper-right, full wand visible.',
  },
  {
    id: 'birch-sun',
    name: 'Берёзовый рассвет',
    rarity: 'sorting-and-common-chest',
    color: '#F0C86A',
    prompt: 'A single bright pale-birch wand with subtle dark birch bark marks, a warm honey-gold spiral inlay around the handle, one teardrop of translucent sun-resin amber at the tip, gentle sunrise glow, simple clean silhouette. Diagonal lower-left to upper-right, entire wand visible.',
  },
  {
    id: 'maple-bell',
    name: 'Кленовый звонарь',
    rarity: 'sorting',
    color: '#D98B5F',
    prompt: 'A single rich reddish-maple wand with fine maple wood grain and three carved bell-flute grooves at its grip, a tiny silver bell-shaped resonator worked into a modest guard, a small glowing rose-bronze crystal, faint circular sound ripples. Diagonal lower-left to upper-right, full wand visible.',
  },
  {
    id: 'wand-emerald',
    name: 'Изумрудный шёпот',
    rarity: 'rare-chest-only',
    color: '#4FC7A0',
    prompt: 'A rare collectible magical wand: a dark green polished wood wand with restrained silver vines, a single brilliant emerald crystal held in a finely made but compact silver setting, subtle green mist and glow, premium but elegant game loot, no giant ornaments. Diagonal lower-left to upper-right, entire wand visible.',
  },
  {
    id: 'wand-sunfeather',
    name: 'Солнечное перо',
    rarity: 'epic-chest-only',
    color: '#F0B34E',
    prompt: 'An epic collectible magical wand: a slender golden-honey wood wand with one delicate carved feather motif along the grip, a radiant amber crystal at the tip framed by two small gold feather-like prongs, warm golden sparks trailing softly, refined rare loot design, controlled glow, no excessive filigree. Diagonal lower-left to upper-right, full wand visible.',
  },
  {
    id: 'wand-dawn',
    name: 'Заря',
    rarity: 'legendary-chest-only',
    color: '#FFD98A',
    prompt: 'A legendary collectible wand called Dawn: pale rose-gold wood, precise sunray engravings, one translucent crystal like the first sunrise with a restrained rose-to-gold inner glow, two slim golden guard arcs, a few fine sparkles, unmistakably a hand-sized wand, elegant and luminous, not a sword or staff. Diagonal lower-left to upper-right, entire wand visible.',
  },
];

const STYLE =
  'Premium painterly 3D fantasy game item render, realistic finely crafted wood, brushed metal and gemstone materials, soft cinematic highlights, warm key light from upper left and cool rim light. Single centered object on a plain neutral charcoal studio background, no text.';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function workflow(prompt, seed) {
  return {
    1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: CKPT } },
    2: { class_type: 'CLIPTextEncode', inputs: { text: `${prompt} ${STYLE}`, clip: ['1', 1] } },
    3: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['1', 1] } },
    4: { class_type: 'EmptyLatentImage', inputs: { width: 896, height: 896, batch_size: 1 } },
    5: {
      class_type: 'KSampler',
      inputs: {
        seed,
        steps: 8,
        cfg: 2,
        sampler_name: 'dpmpp_2m_sde',
        scheduler: 'karras',
        denoise: 1,
        model: ['1', 0],
        positive: ['2', 0],
        negative: ['3', 0],
        latent_image: ['4', 0],
      },
    },
    6: { class_type: 'VAEDecode', inputs: { samples: ['5', 0], vae: ['1', 2] } },
    7: { class_type: 'SaveImage', inputs: { filename_prefix: 'academy/wands', images: ['6', 0] } },
  };
}

async function generate(wand, index) {
  const started = Date.now();
  const response = await fetch(`${HOST}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: workflow(wand.prompt, 97100 + index),
      client_id: 'opencode-game-wands',
    }),
  });
  const queued = await response.json();
  if (!response.ok || !queued.prompt_id) throw new Error(JSON.stringify(queued).slice(0, 400));

  let entry;
  while (Date.now() - started < 240_000) {
    await sleep(850);
    const historyResponse = await fetch(`${HOST}/history/${queued.prompt_id}`);
    if (!historyResponse.ok) continue;
    const history = await historyResponse.json();
    entry = history[queued.prompt_id];
    if (entry?.status?.status_str === 'error') throw new Error(JSON.stringify(entry.status));
    if (entry?.outputs && Object.keys(entry.outputs).length) break;
  }
  const image = Object.values(entry?.outputs ?? {}).flatMap((node) => node.images ?? [])[0];
  if (!image) throw new Error(`Timed out: ${wand.id}`);
  const imageResponse = await fetch(
    `${HOST}/view?filename=${encodeURIComponent(image.filename)}&subfolder=${encodeURIComponent(image.subfolder || '')}&type=${encodeURIComponent(image.type || 'output')}`,
  );
  const bytes = Buffer.from(await imageResponse.arrayBuffer());
  const output = path.join(OUT, `${wand.id}.png`);
  fs.writeFileSync(output, bytes);
  fs.writeFileSync(
    output.replace(/\.png$/i, '.json'),
    JSON.stringify({ ...wand, seed: 97100 + index, steps: 8, cfg: 2, negative }, null, 2),
  );
  console.log(`${wand.id} (${wand.rarity}) ${(Date.now() - started) / 1000}s`);
}

(async () => {
  for (let i = 0; i < wands.length; i += 1) await generate(wands[i], i);
  console.log(`DONE: ${wands.length} wand designs`);
})().catch((error) => {
  console.error('ERROR:', error.message || error);
  process.exit(1);
});
