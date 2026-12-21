#!/usr/bin/env node
// Собирает галерею согласованных наборов гербов R1–R4 + мокапы флагов.
// Выбор лучших вариантов читается из scripts/crest-sets-selection.json (если есть).
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'art', 'generated', 'sets');
const outDir = path.join(root, 'docs', 'style-previews');
const imgOut = path.join(outDir, 'sets');
fs.mkdirSync(imgOut, { recursive: true });

const HOUSES = [
  { slug: 'vspolokh', letter: 'A', name: 'Арденор', sub: 'Лев · огонь', primary: '#C8433F', soft: '#F4C15D', deep: '#3A151C' },
  { slug: 'korney', letter: 'T', name: 'Терранор', sub: 'Барсук · земля', primary: '#D79A3E', soft: '#F3D58A', deep: '#2A2413' },
  { slug: 'zerkala', letter: 'S', name: 'Астровин', sub: 'Ворон · воздух', primary: '#4B7FE0', soft: '#E3C48A', deep: '#111B3D' },
  { slug: 'tumana', letter: 'M', name: 'Морвейн', sub: 'Змей · вода', primary: '#2E9B74', soft: '#B9DCCF', deep: '#0C2926' },
];
const SETS = [
  { id: 'r1', code: 'R1', title: 'Корона и золотой картуш', desc: 'Рельефные эмалевые щиты, золото, филигрань и самоцветы. Весь набор сгенерирован одной серией.' },
  { id: 'r3', code: 'R2', title: 'Полный герб с крылатым наметом', desc: 'Щит, шлем, нашлемник и широкие декоративные крылья-намет. Один цельный стиль на все четыре дома.' },
  { id: 'r4', code: 'R3', title: 'Тёмное серебро и осенние листья', desc: 'Тёмные резные рамы, серебро, золотая листва и драгоценные камни. Один цельный стиль на все четыре дома.' },
];
let selection = {};
try { selection = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'crest-sets-selection.json'), 'utf8')); } catch { selection = {}; }

function pickFile(setId, slug) {
  const chosen = selection[setId] && selection[setId][slug];
  if (chosen && fs.existsSync(path.join(srcDir, chosen + '.png'))) return chosen;
  const files = fs.readdirSync(srcDir).filter((f) => f.startsWith(`${setId}-${slug}-s`) && f.endsWith('.png')).sort();
  return files.length ? files[0].replace(/\.png$/, '') : null;
}

const sections = [];
for (const set of SETS) {
  const cards = [];
  const bannerCards = [];
  const flagCards = [];
  for (const house of HOUSES) {
    const base = pickFile(set.id, house.slug);
    if (!base) continue;
    const src = path.join(srcDir, base + '.png');
    if (!fs.existsSync(src)) continue;
    fs.copyFileSync(src, path.join(imgOut, base + '.png'));
    const alts = fs.readdirSync(srcDir).filter((f) => f.startsWith(`${set.id}-${house.slug}-s`) && f.endsWith('.png')).map((f) => f.replace(/\.png$/, '')).filter((b) => b !== base);
    for (const a of alts) fs.copyFileSync(path.join(srcDir, a + '.png'), path.join(imgOut, a + '.png'));
    const code = `${set.code}-${house.letter}`;
    const style = `--p:${house.primary};--s:${house.soft};--d:${house.deep}`;
    cards.push(`<figure class="card" style="${style}">
      <a href="sets/${base}.png" target="_blank" rel="noopener" title="Открыть в полном размере"><img src="sets/${base}.png" alt="${house.name} — ${code}" loading="lazy" /></a>
      <figcaption><span class="code">${code}</span><span class="hname">${house.name}</span><span class="seed">${base.split('-s').pop()}</span></figcaption>
      ${alts.length ? `<div class="alts">ещё: ${alts.map((a) => `<a href="sets/${a}.png" target="_blank" rel="noopener">${a.split('-s').pop()}</a>`).join(' · ')}</div>` : ''}
    </figure>`);

    // Висячее знамя с гербом
    bannerCards.push(`<div class="banner" style="${style}">
      <div class="banner__rod"><i></i><i></i></div>
      <div class="banner__cloth">
        <div class="banner__pattern"></div>
        <div class="banner__trim"></div>
        <img src="sets/${base}.png" alt="${house.name} на знамени" loading="lazy" />
        <div class="banner__name">${house.name}</div>
        <div class="banner__fold"></div>
      </div>
    </div>`);

    // Прямоугольный флаг-полотнище
    flagCards.push(`<div class="flag" style="${style}">
      <div class="flag__pole"></div>
      <div class="flag__cloth">
        <img src="sets/${base}.png" alt="${house.name} на флаге" loading="lazy" />
        <div class="flag__stripes"></div>
        <div class="flag__wave"></div>
      </div>
    </div>`);
  }
  if (!cards.length) continue;
  sections.push(`<section class="set" id="${set.id}" style="--p:${HOUSES[0].primary}">
    <div class="set__head"><div><div class="set__kicker">Набор · 4 дома в одном стиле</div><h2>${set.title}</h2><p>${set.desc}</p></div></div>
    <div class="row4">${cards.join('\n')}</div>
    <div class="showcase">
      <div class="showcase__block">
        <div class="showcase__title">На знамёнах</div>
        <div class="banners">${bannerCards.join('\n')}</div>
      </div>
      <div class="showcase__block">
        <div class="showcase__title">На флагах</div>
        <div class="flags">${flagCards.join('\n')}</div>
      </div>
    </div>
  </section>`);
}

const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Гербы домов — согласованные наборы и флаги</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { background: #05070f; color: #f4eee2; font-family: 'Trebuchet MS', 'Segoe UI', Arial, sans-serif; padding: 28px 22px 60px; }
  .wrap { max-width: 1480px; margin: 0 auto; }
  h1 { margin: 0 0 8px; font-family: Georgia, 'Times New Roman', serif; font-size: 40px; line-height: 1.05; color: #fff8ea; }
  h1 span { color: #ffcf7a; }
  .lead { margin: 0 0 16px; max-width: 1000px; font-size: 14px; line-height: 1.55; color: #a9b2cf; }
  .how { display: inline-block; margin-bottom: 20px; padding: 11px 16px; border-radius: 16px; border: 1px solid rgba(255,210,130,.35); background: rgba(255,210,130,.09); color: #ffe3ab; font-size: 13.5px; line-height: 1.5; }
  .nav { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 22px; }
  .nav a { padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.05); color: #e8ecfa; text-decoration: none; font-weight: 700; font-size: 13px; }
  .nav a:hover { background: rgba(255,255,255,.12); }

  .set { margin-bottom: 36px; padding: 24px; border-radius: 28px; border: 1px solid rgba(255,210,130,.22); background: radial-gradient(70% 40% at 50% 0%, rgba(70,80,180,.28), transparent 70%), linear-gradient(180deg, #0d1230, #070a18 85%); box-shadow: 0 28px 56px -36px #000; }
  .set__head { margin-bottom: 16px; }
  .set__kicker { font-size: 11px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase; color: #ffd27a; }
  .set h2 { margin: 6px 0 6px; font-family: Georgia, 'Times New Roman', serif; font-size: 32px; line-height: 1.08; color: #fff8ea; }
  .set p { margin: 0; max-width: 900px; font-size: 13.5px; line-height: 1.5; color: #aeb8d6; }

  .row4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 1000px) { .row4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 560px) { .row4 { grid-template-columns: 1fr; } body { padding: 18px 12px 44px; } h1 { font-size: 30px; } .set { padding: 16px; } .set h2 { font-size: 25px; } }
  .card { margin: 0; border-radius: 18px; overflow: hidden; background: #0a0e20; border: 2px solid color-mix(in srgb, var(--p) 45%, transparent); transition: transform .18s, border-color .18s, box-shadow .18s; }
  .card:hover { transform: translateY(-3px); border-color: var(--s); box-shadow: 0 18px 30px -18px #000; }
  .card a { display: block; line-height: 0; }
  .card img { display: block; width: 100%; height: auto; aspect-ratio: 896 / 1152; object-fit: cover; background: #0a0e20; }
  .card figcaption { display: flex; align-items: center; gap: 8px; padding: 10px 12px 8px; }
  .card .code { display: inline-flex; align-items: center; justify-content: center; min-width: 56px; height: 28px; padding: 0 9px; border-radius: 9px; background: linear-gradient(180deg, var(--s), color-mix(in srgb, var(--s) 70%, #8a5a1e)); color: #1e1408; font-weight: 800; font-size: 13.5px; }
  .card .hname { font-family: Georgia, 'Times New Roman', serif; font-size: 17px; font-weight: 700; color: #fff2d6; }
  .card .seed { margin-left: auto; color: #8f9ab8; font-size: 12px; }
  .card .alts { padding: 0 12px 10px; font-size: 12px; color: #8f9ab8; }
  .card .alts a { color: #ffd88a; text-decoration: none; border-bottom: 1px dotted rgba(255,216,138,.45); }

  /* ===== Мокапы: знамёна и флаги ===== */
  .showcase { margin-top: 20px; display: grid; grid-template-columns: 1fr; gap: 18px; }
  .showcase__block { padding: 18px 18px 22px; border-radius: 22px; border: 1px solid rgba(255,255,255,.09); background: radial-gradient(80% 70% at 50% 20%, #1a2148, #090c1c 82%); overflow: hidden; }
  .showcase__title { margin-bottom: 14px; font-size: 11.5px; font-weight: 800; letter-spacing: .15em; text-transform: uppercase; color: #ffd27a; }
  .banners { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; align-items: start; padding: 6px 8px 0; }
  .banner { display: flex; flex-direction: column; align-items: center; transform-origin: 50% 0; animation: sway 6s ease-in-out infinite alternate; }
  .banner:nth-child(2n) { animation-delay: -2.2s; animation-duration: 7s; }
  .banner:nth-child(3n) { animation-delay: -4s; animation-duration: 6.6s; }
  @keyframes sway { from { transform: rotate(-.7deg); } to { transform: rotate(.7deg); } }
  .banner__rod { position: relative; width: 108%; height: 12px; border-radius: 6px; background: linear-gradient(180deg, #f1ce8c, #a9783a 55%, #4e3314); box-shadow: 0 4px 8px rgba(0,0,0,.55); z-index: 2; }
  .banner__rod i { position: absolute; top: 50%; width: 14px; height: 14px; margin-top: -7px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff0c2, #d09a48 55%, #5e3c16); box-shadow: 0 2px 4px rgba(0,0,0,.5); }
  .banner__rod i:first-child { left: -8px; }
  .banner__rod i:last-child { right: -8px; }
  .banner__cloth { position: relative; width: 92%; aspect-ratio: 2 / 3.1; margin-top: -2px; clip-path: polygon(0 0, 100% 0, 100% 93%, 50% 100%, 0 93%); background: linear-gradient(160deg, color-mix(in srgb, var(--p) 80%, #ffffff 6%) 0%, var(--p) 34%, var(--d) 100%); box-shadow: inset 0 0 28px rgba(0,0,0,.5); overflow: hidden; }
  .banner__pattern { position: absolute; inset: 0; opacity: .22; background-image: repeating-linear-gradient(45deg, transparent 0 14px, rgba(255,255,255,.35) 14px 15px), repeating-linear-gradient(-45deg, transparent 0 14px, rgba(0,0,0,.35) 14px 15px); }
  .banner__trim { position: absolute; inset: 8px 8px 46px; border: 2px solid color-mix(in srgb, var(--s) 85%, #ffffff); border-radius: 3px; opacity: .9; box-shadow: inset 0 0 0 2px rgba(0,0,0,.22); }
  .banner__cloth img { position: absolute; left: 50%; top: 11%; width: 78%; transform: translateX(-50%); filter: drop-shadow(0 10px 10px rgba(0,0,0,.55)); }
  .banner__name { position: absolute; left: 0; right: 0; bottom: 12%; text-align: center; font-family: Georgia, 'Times New Roman', serif; font-size: 17px; font-weight: 700; letter-spacing: .07em; color: var(--s); text-shadow: 0 2px 5px rgba(0,0,0,.8); }
  .banner__fold { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(0,0,0,.34), transparent 18%, rgba(255,255,255,.16) 38%, transparent 52%, rgba(0,0,0,.28) 74%, transparent 90%, rgba(0,0,0,.3)); mix-blend-mode: soft-light; pointer-events: none; }
  .banners .banner:nth-child(2) .banner__cloth { filter: saturate(1.04); }

  .flags { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; align-items: end; padding: 4px 6px 0; }
  .flag { position: relative; display: flex; align-items: flex-start; padding-left: 14px; }
  .flag__pole { position: absolute; left: 2px; top: -16px; bottom: -10px; width: 8px; border-radius: 4px; background: linear-gradient(90deg, #5a3c1a, #e6c07a 45%, #8a612c 70%, #3c2610); box-shadow: 2px 2px 5px rgba(0,0,0,.45); }
  .flag__pole::before { content: ''; position: absolute; left: 50%; top: -9px; width: 16px; height: 16px; margin-left: -8px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, #fff2c8, #dba552 55%, #6a4418); }
  .flag__cloth { position: relative; width: 100%; aspect-ratio: 3 / 2.15; margin-left: 8px; clip-path: polygon(0 0, 100% 0, 100% 86%, 96% 96%, 92% 86%, 88% 96%, 84% 86%, 80% 96%, 76% 86%, 72% 96%, 68% 86%, 64% 96%, 60% 86%, 56% 96%, 52% 86%, 48% 96%, 44% 86%, 40% 96%, 36% 86%, 32% 96%, 28% 86%, 24% 96%, 20% 86%, 16% 96%, 12% 86%, 8% 96%, 4% 86%, 0 96%); background: linear-gradient(165deg, color-mix(in srgb, var(--p) 82%, #ffffff 6%), var(--p) 42%, var(--d) 100%); box-shadow: inset 0 0 24px rgba(0,0,0,.45); overflow: hidden; }
  .flag__cloth img { position: absolute; left: 50%; top: 50%; width: 70%; transform: translate(-50%, -52%); filter: drop-shadow(0 8px 8px rgba(0,0,0,.5)); }
  .flag__stripes { position: absolute; inset: 0; background: linear-gradient(180deg, transparent 0 12%, color-mix(in srgb, var(--s) 70%, transparent) 12% 13.5%, transparent 13.5% 86.5%, color-mix(in srgb, var(--s) 70%, transparent) 86.5% 88%, transparent 88%); opacity: .8; pointer-events: none; }
  .flag__wave { position: absolute; inset: 0; background: linear-gradient(90deg, rgba(0,0,0,.3), transparent 20%, rgba(255,255,255,.2) 42%, transparent 58%, rgba(0,0,0,.26) 80%, transparent 92%); mix-blend-mode: soft-light; pointer-events: none; }

  .note { margin-top: 8px; padding: 14px 16px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.035); font-size: 13px; line-height: 1.55; color: #b7bfda; }
  @media (max-width: 900px) { .banners, .flags { grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 26px; } }
  .back { display: inline-block; margin-top: 14px; color: #ffd88a; font-size: 13px; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>Гербы домов: <span>согласованные наборы и флаги</span></h1>
    <p class="lead">Четыре стилистических набора, в каждом — все 4 дома в одном ключе: Арденор, Терранор, Астровин, Морвейн. Внутри каждого набора показано, как гербы смотрятся на висячих знамёнах и на флагах. Нажми на картинку — откроется в полном размере.</p>
    <div class="how">Выбери набор (или отдельные гербы в наборах) и напиши коды, например: <b>«R2 целиком»</b> или <b>«R1-A, R1-T, R2-S, R3-M»</b>. Под каждым гербом есть ссылки «ещё: …» — это дополнительные варианты того же дома в том же стиле.</div>
    <div class="nav"><a href="#r1">R1 · Корона и картуш</a><a href="#r3">R2 · Шлем и намет</a><a href="#r4">R3 · Тёмное серебро</a></div>
    ${sections.join('\n')}
    <div class="note">После выбора: уберу фон (прозрачный PNG), при необходимости поправлю детали, приведу все 4 герба к единому размеру и покажу финальный ряд + флаги для холла.</div>
    <a class="back" href="crests-variants.html">← Все 28 первых вариантов</a>
  </div>
</body>
</html>
`;
fs.writeFileSync(path.join(outDir, 'crests-sets.html'), html, 'utf8');
console.log('written crests-sets.html; sets:', SETS.map((s) => s.id).join(', '));
