#!/usr/bin/env node
// Eight house-colored student concepts, img2img from the user's Gemini references.
import fs from 'node:fs';
import path from 'node:path';

const HOST = process.env.COMFY_HOST || 'http://127.0.0.1:8188';
const INPUT = 'C:\\AI\\ComfyUI\\ComfyUI_windows_portable\\ComfyUI\\input';
const OUTPUT = path.resolve('art', 'generated', 'academy-cast');
const CHECKPOINT = 'DreamShaperXL_Turbo_v2_1.safetensors';
fs.mkdirSync(INPUT, { recursive: true });
fs.mkdirSync(OUTPUT, { recursive: true });

const style =
  'Use the supplied Gemini image only as a visual style reference. Redesign the pose and outfit for this original academy character. Polished painterly 3D animated-feature style, expressive natural human face, premium fantasy RPG character art, believable anatomy, realistic cloth folds, cinematic warm key light and cool blue rim light. Full body and both boots visible. Both hands clearly visible, empty, relaxed at the sides, five natural fingers. Plain neutral charcoal studio background, no text.';
const negative =
  'Harry Potter, Hogwarts, copied franchise, chibi, childish proportions, flat vector, extra people, extra arms, extra fingers, deformed hands, cropped feet, wand, staff, sword, weapon, held object, bag, satchel, book, potion bottle, lantern, props, object in hand, hand gripping something, text, letters, watermark, signature, wrong house colors, large shield, armor, shoulder pads, busy background';

const cast = [
  {
    code: 'A1',
    house: 'Арденор',
    gender: 'Юноша',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14 (3).png',
    seed: 96101,
    description:
      'A young male student, warm fair skin with freckles, tousled golden-blond hair, bright green eyes and a friendly thoughtful smile. Tailored deep navy school robe with a clear crimson-red (#C8433F) lining and restrained antique-gold (#F4C15D) piping, cream shirt, simple belt and boots. Small embroidered lion mark on one clasp, no wings. Hands empty and relaxed.',
  },
  {
    code: 'A2',
    house: 'Арденор',
    gender: 'Девушка',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14.png',
    seed: 96102,
    description:
      'A young woman student with deep warm-brown skin, expressive brown eyes, dark natural curls arranged in two neat buns, cheerful confident smile. Tailored navy academy robe with crimson-red (#C8433F) lining and restrained antique-gold (#F4C15D) embroidery, cream blouse, simple belt and boots, small lion embroidery on the clasp. Hands empty and relaxed.',
  },
  {
    code: 'T1',
    house: 'Терранор',
    gender: 'Юноша',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14 (1).png',
    seed: 96201,
    description:
      'A young male student with warm medium skin, short dark chestnut hair and calm hazel-brown eyes, approachable expression. Practical navy academy robe with amber-gold (#D79A3E) panels, pale-gold (#F3D58A) lining and restrained dark-umber embroidery inspired by oak leaves and acorns. Cream shirt, simple leather belt, sturdy brown boots, no armor. Both hands empty.',
  },
  {
    code: 'T2',
    house: 'Терранор',
    gender: 'Девушка',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14 (2).png',
    seed: 96202,
    description:
      'A young woman student with fair peach skin, a neat dark-brown bob, gentle brown eyes and a focused warm smile. Practical navy academy mantle with warm amber (#D79A3E) body panels, pale-gold (#F3D58A) collar and cuffs, subtle oak-leaf stitchwork in muted brown. Cream shirt, simple belt, boots, one small acorn clasp. No bag; both hands empty.',
  },
  {
    code: 'S1',
    house: 'Астровин',
    gender: 'Юноша',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14 (3).png',
    seed: 96301,
    description:
      'A young male student with fair skin, short deep-brown hair swept to one side, clear blue-grey eyes and a thoughtful composed expression. Tailored cobalt-blue (#4B7FE0) academy robe with antique-bronze (#E3C48A) trim, dark navy waistcoat, small wind-and-star embroidery, cream shirt, neat belt and boots. A tiny raven-feather clasp, no wings. Both hands empty and visible.',
  },
  {
    code: 'S2',
    house: 'Астровин',
    gender: 'Девушка',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14 (2).png',
    seed: 96302,
    description:
      'A young woman student with fair skin, a glossy dark bob with a single small silver star hairpin, soft grey-blue eyes and an observant expression. Elegant cobalt-blue (#4B7FE0) robe, antique-bronze (#E3C48A) piping with pale silver lining, delicate wind-current and star embroidery, simple belt and practical boots. No bag or book; both hands empty.',
  },
  {
    code: 'M1',
    house: 'Морвейн',
    gender: 'Юноша',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14 (1).png',
    seed: 96401,
    description:
      'A young male student with warm olive skin, slightly wavy dark hair and attentive green-grey eyes, calm kind face. Deep emerald-green (#2E9B74) academy mantle over a dark indigo coat, pale-silver (#B9DCCF) lining and fine wave-pattern stitching, subtle serpent-shaped silver clasp, simple leather belt and boots. No armor. Both hands empty.',
  },
  {
    code: 'M2',
    house: 'Морвейн',
    gender: 'Девушка',
    source: 'C:\\Users\\joran\\Downloads\\Gemini_Generated_Image_b937730e5d365d14.png',
    seed: 96402,
    description:
      'A young woman student with deep warm-brown skin, bright brown eyes, dark curly hair in two tidy buns, composed friendly smile. Deep emerald-green (#2E9B74) robe with pale-silver (#B9DCCF) lining and restrained water-wave embroidery, small silver serpent clasp, cream shirt and dark boots. No jewelry or bag; both hands empty.',
  },
];

function workflow(prompt, seed) {
  return {
    1: { class_type: 'CheckpointLoaderSimple', inputs: { ckpt_name: CHECKPOINT } },
    2: { class_type: 'LoadImage', inputs: { image: '__REFERENCE__' } },
    3: { class_type: 'VAEEncode', inputs: { pixels: ['2', 0], vae: ['1', 2] } },
    4: { class_type: 'CLIPTextEncode', inputs: { text: `${prompt} ${style}`, clip: ['1', 1] } },
    5: { class_type: 'CLIPTextEncode', inputs: { text: negative, clip: ['1', 1] } },
    6: {
      class_type: 'KSampler',
      inputs: {
        seed,
        steps: 9,
        cfg: 2.2,
        sampler_name: 'dpmpp_2m_sde',
        scheduler: 'karras',
        denoise: 0.74,
        model: ['1', 0],
        positive: ['4', 0],
        negative: ['5', 0],
        latent_image: ['3', 0],
      },
    },
    7: { class_type: 'VAEDecode', inputs: { samples: ['6', 0], vae: ['1', 2] } },
    8: { class_type: 'SaveImage', inputs: { filename_prefix: `academy/cast-${seed}`, images: ['7', 0] } },
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function generate(person) {
  if (!fs.existsSync(person.source)) throw new Error(`Missing reference ${person.source}`);
  const referenceName = `academy-ref-${person.code.toLowerCase()}.png`;
  fs.copyFileSync(person.source, path.join(INPUT, referenceName));
  const prompt = workflow(person.description, person.seed);
  prompt[2].inputs.image = referenceName;
  const started = Date.now();
  const response = await fetch(`${HOST}/prompt`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, client_id: 'opencode-academy-cast' }),
  });
  const queued = await response.json();
  if (!response.ok || !queued.prompt_id) throw new Error(`ComfyUI queue error: ${JSON.stringify(queued).slice(0, 400)}`);

  let entry;
  while (Date.now() - started < 300_000) {
    await sleep(900);
    const historyResponse = await fetch(`${HOST}/history/${queued.prompt_id}`);
    if (!historyResponse.ok) continue;
    const history = await historyResponse.json();
    entry = history[queued.prompt_id];
    if (entry?.status?.status_str === 'error') throw new Error(JSON.stringify(entry.status).slice(0, 700));
    if (entry?.outputs && Object.keys(entry.outputs).length) break;
  }
  const image = Object.values(entry?.outputs ?? {}).flatMap((node) => node.images ?? [])[0];
  if (!image) throw new Error(`Timed out generating ${person.code}`);
  const imageResponse = await fetch(
    `${HOST}/view?filename=${encodeURIComponent(image.filename)}&subfolder=${encodeURIComponent(image.subfolder || '')}&type=${encodeURIComponent(image.type || 'output')}`,
  );
  const bytes = Buffer.from(await imageResponse.arrayBuffer());
  const filename = `${person.code.toLowerCase()}-${person.house.toLowerCase()}.png`;
  const destination = path.join(OUTPUT, filename);
  fs.writeFileSync(destination, bytes);
  fs.writeFileSync(
    destination.replace(/\.png$/i, '.json'),
    JSON.stringify({ code: person.code, house: person.house, gender: person.gender, reference: path.basename(person.source), prompt: person.description, seed: person.seed, denoise: 0.74 }, null, 2),
  );
  console.log(`${person.code} ${person.gender} · ${person.house}: ${((Date.now() - started) / 1000).toFixed(1)}s`);
}

async function main() {
  for (const person of cast) await generate(person);
  console.log('DONE: 8 reference-based concepts');
}

main().catch((error) => {
  console.error('ERROR:', error.message || error);
  process.exit(1);
});
