#!/usr/bin/env node
// Two cohesive simplified game-crest sets: four houses x two visual directions.
import fs from 'node:fs';
import path from 'node:path';

const HOST = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const outDir = path.resolve('art', 'generated', 'game-crests');
fs.mkdirSync(outDir, { recursive: true });
const ckpt = 'DreamShaperXL_Turbo_v2_1.safetensors';
const width = 896;
const height = 1152;
const steps = 8;
const cfg = 2.0;
const negBase =
  'wings, winged lion, angel wings, feathered wings, crown, helmet, knight, mantling, acanthus, baroque curls, ornate scrollwork, excessive gold ornaments, extra animals, multiple heads, wrong animal, text, letters, label, banner, watermark, signature, flat vector, clipart, cartoon for kids, chibi, low resolution, blur, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw';

const houses = [
  {
    slug: 'ardenor',
    code: 'A',
    name: 'Арденор',
    animal:
      'one proud golden lion, full body, standing alert, realistic lion anatomy, compact flowing mane, facing slightly left, no wings',
    field: 'rich crimson red enamel (#C8433F)',
    metal: 'restrained antique gold',
    neg: 'eagle, bird, wings, winged lion',
  },
  {
    slug: 'terranor',
    code: 'T',
    name: 'Терранор',
    animal:
      'one unmistakable European badger, stocky low body, short strong legs, grey-black fur and distinctive black-and-white striped face, facing slightly left',
    field: 'warm amber enamel (#D79A3E)',
    metal: 'restrained pale gold',
    neg: 'wolf, fox, dog, cat, bear, lion',
  },
  {
    slug: 'astrovin',
    code: 'S',
    name: 'Астровин',
    animal:
      'one unmistakable black raven, sleek black feathers with subtle cobalt-blue highlights, long straight pointed raven beak, perched calmly with wings folded against its body, facing left',
    field: 'deep cobalt blue enamel (#4B7FE0)',
    metal: 'restrained antique bronze',
    neg: 'eagle, hawk, falcon, wings spread, golden eagle, phoenix',
  },
  {
    slug: 'morveyn',
    code: 'M',
    name: 'Морвейн',
    animal:
      'one elegant silver serpent, clearly a snake and not a dragon, smooth S-curve body coiled once, raised alert head, fine visible scales, no legs, no wings',
    field: 'deep emerald green enamel (#2E9B74)',
    metal: 'restrained pale silver',
    neg: 'dragon, lizard, crocodile, legs, wings',
  },
];

const styles = [
  {
    id: 'g1',
    seedBase: 8100,
    description:
      'Premium mobile fantasy RPG house badge: one clean classic heater-shaped shield only, straight-on front view, centered and symmetrical. Broad smooth beveled metal rim, one narrow inner border, large central sculpted animal in high relief occupying most of the shield, simple uncluttered enamel field. Rich glossy colored enamel, tactile embossed metal, beautiful but restrained ornament, polished 3D game inventory icon, clear silhouette readable at small size, soft cinematic highlights, dark neutral background. No external frame.',
    light:
      'Warm edge light and cool shadow, refined painterly 3D game art.',
  },
  {
    id: 'g2',
    seedBase: 8200,
    description:
      'High-end fantasy game faction emblem: a compact rounded heater shield with a slightly arched top and tapered bottom, straight-on front view, centered. Thick but simple brushed-metal border with only four small rivets, colored enamel shield field, one central lifelike animal medallion in raised bas-relief, soft engraved texture and subtle light bloom. Premium collectible game crest, elegant and readable, handcrafted 3D materials, balanced negative space, dark neutral background, no extra frame or scenery.',
    light:
      'Soft studio key light and subtle cool rim light, semi-realistic premium game icon.',
  },
];

const STYLE =
  'Painterly stylized 3D game art, semi-realistic animal anatomy, crisp silhouette, rich hand-painted enamel and metal textures, cinematic light, dimensional relief, no text.';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function graph(prompt, negative, seed) {
  return {
    1: {
      class_type: 'CheckpointLoaderSimple',
      inputs: { ckpt_name: ckpt },
    },
    2: { class_type: 'CLIPTextEncode', inputs: { text: prompt, clip: ['1', 1] } },
    3: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['1', 1] } },
    4: {
      class_type: 'EmptyLatentImage',
      inputs: { width, height, batch_size: 1 },
    },
    5: {
      class_type: 'KSampler',
      inputs: {
        seed,
        steps,
        cfg,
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
    7: {
      class_type: 'SaveImage',
      inputs: { filename_prefix: 'academy/game-crests', images: ['6', 0] },
    },
  };
}

async function generate(house, style, index) {
  const prompt = `${style.description} Shield field: ${house.field}. Central animal: ${house.animal}. Metal edge and tiny engraved accents in ${house.metal}; only four small rivets, no crown, no ribbon, no lettering. Materials: painted enamel, brushed metal, sculpted animal relief. ${style.light} Highly readable original game badge.`;
  const negative = `${negBase}, ${house.neg}`;
  const seed = style.seedBase + index;
  const started = Date.now();
  const response = await fetch(`${HOST}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: graph(prompt, negative, seed),
      client_id: 'opencode-game-crests',
    }),
  });
  const queued = await response.json();
  if (!response.ok || !queued.prompt_id) {
    throw new Error(`Queue failed: ${JSON.stringify(queued).slice(0, 400)}`);
  }

  let entry;
  while (Date.now() - started < 240_000) {
    await sleep(800);
    const historyResponse = await fetch(`${HOST}/history/${queued.prompt_id}`);
    if (!historyResponse.ok) continue;
    const history = await historyResponse.json();
    entry = history[queued.prompt_id];
    if (entry?.status?.status_str === 'error') {
      throw new Error(`Execution failed: ${JSON.stringify(entry.status)}`);
    }
    if (entry?.outputs && Object.keys(entry.outputs).length) break;
  }

  const image = Object.values(entry?.outputs ?? {}).flatMap((output) => output.images ?? [])[0];
  if (!image) throw new Error(`No image returned for ${house.name}/${style.id}`);
  const imageResponse = await fetch(
    `${HOST}/view?filename=${encodeURIComponent(image.filename)}&subfolder=${encodeURIComponent(image.subfolder || '')}&type=${encodeURIComponent(image.type || 'output')}`,
  );
  if (!imageResponse.ok) throw new Error(`Image download failed: HTTP ${imageResponse.status}`);

  const buffer = Buffer.from(await imageResponse.arrayBuffer());
  const code = `${style.id.toUpperCase()}-${house.code}`;
  const basename = `${code}-${house.slug.toLowerCase()}`;
  fs.writeFileSync(path.join(outDir, `${basename}.png`), buffer);
  fs.writeFileSync(
    path.join(outDir, `${basename}.json`),
    JSON.stringify(
      { code, house: house.name, style: style.id, seed, steps, cfg, prompt, negative },
      null,
      2,
    ),
  );
  console.log(`${code} ${house.name}: ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

async function main() {
  for (const style of styles) {
    for (let index = 0; index < houses.length; index += 1) {
      await generate(houses[index], style, index);
    }
  }
  console.log('DONE: 2 cohesive sets × 4 houses');
}

main().catch((error) => {
  console.error('ERROR:', error.message || error);
  process.exit(1);
});
