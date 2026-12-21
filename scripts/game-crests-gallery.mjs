#!/usr/bin/env node
// Build a small comparison gallery: two clean game-badge styles, each with all four houses.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'art', 'generated', 'game-crests');
const target = path.join(root, 'docs', 'style-previews');
const imagesDir = path.join(target, 'game-crests');
fs.mkdirSync(imagesDir, { recursive: true });
const badgerOptions = [
  { file: 'badger-v1.png', title: 'T1 · барсук в полный рост' },
  { file: 'badger-v2.png', title: 'T2 · крупный барсук-медальон' },
];
for (const option of badgerOptions) {
  const src = path.join(source, option.file);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(imagesDir, option.file));
}

const houses = [
  { slug: 'ardenor', code: 'A', name: 'Арденор', animal: 'Лев', primary: '#C8433F', soft: '#F4C15D', deep: '#3A151C' },
  { slug: 'terranor', code: 'T', name: 'Терранор', animal: 'Барсук', primary: '#D79A3E', soft: '#F3D58A', deep: '#2A2413' },
  { slug: 'astrovin', code: 'S', name: 'Астровин', animal: 'Ворон', primary: '#4B7FE0', soft: '#E3C48A', deep: '#111B3D' },
  { slug: 'morveyn', code: 'M', name: 'Морвейн', animal: 'Змей', primary: '#2E9B74', soft: '#B9DCCF', deep: '#0C2926' },
];
const styles = [
  { id: 'g1', name: 'Вариант 1 · классический игровой щит', desc: 'Простой силуэт, цветная эмаль и крупный зверь в рельефе. Без корон, крыльев и пышных рам.' },
  { id: 'g2', name: 'Вариант 2 · округлый игровой медальон', desc: 'Чуть мягче форма щита и фактура материала; зверь остаётся главным, декор сдержанный.' },
];

const sections = [];
for (const style of styles) {
  const cards = [];
  const banners = [];
  for (const house of houses) {
    const basename = `${style.id.toUpperCase()}-${house.code}-${house.slug}`;
    const src =
      style.id === 'g1' && house.slug === 'terranor'
        ? path.join(source, 'badger-v1.png')
        : path.join(source, `${basename}.png`);
    if (!fs.existsSync(src)) {
      cards.push(`<div class="missing">Готовлю ${style.id.toUpperCase()}-${house.code} · ${house.name}</div>`);
      continue;
    }
    const imageName = style.id === 'g1' && house.slug === 'terranor' ? 'badger-v1.png' : `${basename}.png`;
    fs.copyFileSync(src, path.join(imagesDir, imageName));
    cards.push(`<figure class="card" style="--p:${house.primary};--s:${house.soft};--d:${house.deep}">
      <a href="game-crests/${imageName}" target="_blank" rel="noopener"><img src="game-crests/${imageName}" alt="${house.name} — ${style.id.toUpperCase()}-${house.code}"></a>
      <figcaption><b>${style.id.toUpperCase()}-${house.code}</b><span>${house.name} · ${house.animal}</span></figcaption>
    </figure>`);
    banners.push(`<div class="banner" style="--p:${house.primary};--s:${house.soft};--d:${house.deep}">
      <div class="pole"></div><div class="cloth"><i class="stripe"></i><img src="game-crests/${imageName}" alt=""><b>${house.name}</b></div>
    </div>`);
  }
  sections.push(`<section class="set" id="${style.id}">
    <header><span>${style.id.toUpperCase()} · ЕДИНЫЙ НАБОР — 4 ДОМА</span><h2>${style.name}</h2><p>${style.desc}</p></header>
    <div class="grid">${cards.join('')}</div>
    <h3>Так гербы выглядят на знамёнах</h3><div class="banners">${banners.join('')}</div>
  </section>`);
}

const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Игровые гербы — выбери стиль</title>
<style>
*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#05070f;color:#f4eee2;font-family:'Trebuchet MS','Segoe UI',Arial,sans-serif;padding:26px 20px 52px}
.wrap{max-width:1400px;margin:0 auto}h1{margin:0 0 8px;font:700 38px/1.05 Georgia,'Times New Roman',serif;color:#fff8ea}h1 em{font-style:normal;color:#ffcf7a}
.lead{max-width:940px;margin:0 0 14px;color:#a9b2cf;font-size:14px;line-height:1.55}.hint{display:inline-block;margin:0 0 18px;padding:10px 14px;border:1px solid #e8b45a55;border-radius:14px;background:#e8b45a12;color:#ffe3ab;font-size:13px;line-height:1.5}
.set{margin:0 0 28px;padding:20px;border:1px solid #ffffff20;border-radius:24px;background:linear-gradient(180deg,#101632,#080b19);box-shadow:0 25px 50px -35px #000}
.set header>span{font-size:10px;font-weight:800;letter-spacing:.16em;color:#ffd27a}.set h2{margin:5px 0;font:700 28px/1.1 Georgia,serif;color:#fff8ea}.set p{margin:0 0 15px;color:#aeb8d6;font-size:13px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.card{margin:0;overflow:hidden;border:2px solid color-mix(in srgb,var(--p) 50%,transparent);border-radius:16px;background:#090d1c}.card a{display:block;line-height:0}.card img{display:block;width:100%;height:auto;aspect-ratio:896/1152;object-fit:cover}.card figcaption{display:flex;align-items:center;gap:8px;padding:9px 10px 11px}.card b{flex:none;padding:5px 8px;border-radius:8px;background:linear-gradient(#ffdf9c,#e7ae52);color:#24180a;font-size:13px}.card figcaption span{color:#d2d9ec;font-size:12px;font-weight:700}
.missing{min-height:180px;padding:28px 14px;display:grid;place-items:center;text-align:center;border:1px dashed #ffffff33;border-radius:16px;color:#9da8c7}
.badger-options{display:grid;grid-template-columns:repeat(2,minmax(0,320px));gap:12px;margin:10px 0 22px}
.badger-options .card img{aspect-ratio:896/1152}
.badger-heading{margin:8px 0 5px;color:#ffe3ab;font:700 23px Georgia,serif}
.badger-note{margin:0 0 10px;color:#a9b2cf;font-size:13px}
.set h3{margin:20px 0 10px;font-size:11px;text-transform:uppercase;letter-spacing:.13em;color:#ffd27a}
.banners{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;padding:5px}
.banner{position:relative;padding-left:9px;min-height:190px;filter:drop-shadow(0 10px 9px #0008)}
.pole{position:absolute;z-index:2;left:2px;top:-3px;bottom:0;width:7px;border-radius:4px;background:linear-gradient(90deg,#65451f,#f0cc83 45%,#785322)}
.cloth{position:relative;margin-left:7px;width:calc(100% - 7px);height:180px;overflow:hidden;clip-path:polygon(0 0,100% 0,100% 88%,92% 84%,84% 90%,76% 84%,68% 90%,60% 84%,52% 90%,44% 84%,36% 90%,28% 84%,20% 90%,12% 84%,0 90%);background:linear-gradient(140deg,color-mix(in srgb,var(--p) 85%,white 8%),var(--p) 48%,var(--d));}
.cloth:before{content:'';position:absolute;inset:5px;border:1px solid color-mix(in srgb,var(--s) 75%,transparent)}.cloth img{position:absolute;width:74%;height:130px;object-fit:contain;left:50%;top:3px;transform:translateX(-50%);filter:drop-shadow(0 6px 6px #0009)}.cloth b{position:absolute;bottom:12px;left:0;right:0;text-align:center;color:var(--s);font:700 14px Georgia,serif;text-shadow:0 2px 4px #000}
@media(max-width:900px){.grid,.banners{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:560px){body{padding:18px 12px}.grid,.banners,.badger-options{grid-template-columns:1fr}h1{font-size:30px}}
</style></head>
<body><main class="wrap">
<h1>Гербы домов: <em>игровой стиль</em></h1>
<p class="lead">Два упрощённых направления: читаемый цветной щит и крупный рельефный зверь — без пышных наметов, шлемов, крыльев и золотых завитков. В каждом наборе все четыре факультета согласованы по стилю. Картинки можно открыть отдельно в полном размере.</p>
<div class="hint">Выбери один набор целиком, например <b>«Вариант 1»</b>, или отдельные значки по кодам: <b>G1-A</b> (Арденор), <b>G1-T</b> (Терранор), <b>G1-S</b> (Астровин), <b>G1-M</b> (Морвейн).</div>
<h2 class="badger-heading">Терранор: два монохромных варианта барсука</h2>
<p class="badger-note">В G1 временно поставил T1 (барсук в полный рост). Сравни с T2 — крупным барсуком-медальоном.</p>
<div class="badger-options">
  <figure class="card" style="--p:#D79A3E;--s:#F3D58A;--d:#2A2413"><a href="game-crests/badger-v1.png" target="_blank"><img src="game-crests/badger-v1.png" alt="T1 — барсук в полный рост"></a><figcaption><b>T1</b><span>Барсук в полный рост · монохром</span></figcaption></figure>
  <figure class="card" style="--p:#D79A3E;--s:#F3D58A;--d:#2A2413"><a href="game-crests/badger-v2.png" target="_blank"><img src="game-crests/badger-v2.png" alt="T2 — крупный барсук-медальон"></a><figcaption><b>T2</b><span>Крупный барсук-медальон · монохром</span></figcaption></figure>
</div>
${sections.join('\\n')}
</main></body></html>`;
fs.writeFileSync(path.join(target, 'crests-game.html'), html, 'utf8');
console.log('written crests-game.html');
