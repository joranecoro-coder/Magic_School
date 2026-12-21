#!/usr/bin/env node
// Generate a compact, numbered character concept gallery.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const previews = path.join(root, 'docs', 'style-previews');
const src = path.join(root, 'art', 'generated', 'characters');
const assets = path.join(previews, 'character-concepts');
fs.mkdirSync(assets, { recursive: true });

const variants = [
  {
    code: 'C1',
    file: 'alder-wand-variant-2.png',
    output: 'alder-c1.webp',
    title: 'Классический длинный камзол',
    note: 'Длинное индиго-пальто, алый жилет и светящаяся палочка. Самый приключенческий силуэт.',
  },
  {
    code: 'C2',
    file: 'alder-wand-variant-3.png',
    output: 'alder-c2.webp',
    title: 'Учёный в красном жилете',
    note: 'Спокойная поза, открытая передняя часть, видна рубашка и жилет. Удобно для idle-анимации.',
  },
  {
    code: 'C3',
    file: 'alder-wand-variant-4.png',
    output: 'alder-c3.webp',
    title: 'Плащ и шарф Арденора',
    note: 'Алый шарф и более мягкий образ; палочка опущена по диагонали — естественная стартовая поза для взмаха.',
  },
];

const cards = variants
  .map((v) => {
    const source = path.join(src, v.file);
    if (!fs.existsSync(source)) return `<div class="missing">Готовлю ${v.code}…</div>`;
    const webp = v.output;
    const dest = path.join(assets, webp);
    const py = 'C:\\AI\\ComfyUI\\ComfyUI_windows_portable\\python_embeded\\python.exe';
    try {
      execFileSync(py, ['-c', `from PIL import Image; Image.open(r'''${source}''').convert('RGBA').save(r'''${dest}''','WEBP',quality=91,method=6)`]);
    } catch {
      fs.copyFileSync(source, path.join(assets, v.file));
    }
    return `<article class="card">
      <a class="art" href="character-concepts/${webp}" target="_blank" rel="noopener"><img src="character-concepts/${webp}" alt="${v.code} — Алдер" /><b class="code">${v.code}</b></a>
      <div class="body"><h2>${v.title}</h2><p>${v.note}</p></div>
    </article>`;
  })
  .join('\n');

const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Алдер — 3 варианта игрового персонажа</title>
<style>
*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#05070f;color:#f4eee2;font-family:'Trebuchet MS','Segoe UI',Arial,sans-serif;padding:24px 18px 48px}
.page{max-width:1220px;margin:0 auto}h1{margin:0 0 8px;font:700 36px/1.08 Georgia,'Times New Roman',serif;color:#fff8ea}h1 em{font-style:normal;color:#ffd27a}
.lead{max-width:900px;margin:0 0 14px;color:#aeb8d6;font-size:13.5px;line-height:1.55}.note{margin-bottom:20px;padding:11px 14px;border:1px solid #e8b45a55;border-radius:14px;background:#e8b45a12;color:#ffe3ab;font-size:13px;line-height:1.5}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}.card{overflow:hidden;border:1px solid #ffffff20;border-radius:20px;background:linear-gradient(180deg,#151b35,#080b19);box-shadow:0 22px 40px -28px #000}.art{position:relative;display:block;line-height:0;background:radial-gradient(65% 55% at 50% 30%,#263254,#090d1c 76%)}.art img{display:block;width:100%;height:auto}.code{position:absolute;top:10px;left:10px;padding:5px 9px;border-radius:8px;background:linear-gradient(#ffdf9c,#e7ae52);color:#24180a;font-weight:900;font-size:13px}
.body{padding:13px 15px 15px}.body h2{margin:0 0 5px;font:700 19px/1.15 Georgia,'Times New Roman',serif;color:#fff1d2}.body p{margin:0;color:#aeb8d6;font-size:12.5px;line-height:1.45}
.tech{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin-top:20px}.tech div{padding:13px 15px;border:1px solid #ffffff17;border-radius:15px;background:#ffffff08;color:#b7bfda;font-size:12.5px;line-height:1.5}.tech b{display:block;color:#ffe2a8;margin-bottom:3px}
.back{display:inline-block;margin-top:17px;color:#ffd88a;font-size:13px}.missing{padding:24px;background:#11182d;color:#b7bfda}
@media(max-width:850px){.grid{grid-template-columns:1fr;max-width:540px}.tech{grid-template-columns:1fr}}@media(max-width:560px){body{padding:18px 12px}h1{font-size:30px}}
</style></head>
<body><main class="page">
<h1>Алдер: <em>3 варианта персонажа</em></h1>
<p class="lead">Три полноростовых концепта в живописном 3D-игровом стиле, подобранные к гербам G1: естественные человеческие пропорции, индиго-мантия, ало-золотые детали Арденора и палочка. Открой изображение отдельно для крупного просмотра.</p>
<div class="note"><b>Это концепт-кадры, не готовые 3D-модели.</b> После выбора подготовлю образ к холлу: бесшовный idle (дыхание, моргание, колыхание ткани) и 2–3-секундный взмах палочкой. Для настоящего 3D-поворота понадобится отдельный этап — модель, риг и анимация.</div>
<section class="grid">${cards}</section>
<section class="tech"><div><b>Быстрый путь</b>Оживить утверждённый кадр через image-to-video: idle и короткий взмах палочки с возвратом в исходную позу.</div><div><b>Полноценный 3D</b>Сделать модель GLB, риг и отдельные Idle/Cast-анимации; персонаж сможет поворачиваться, ткань — симулироваться.</div></section>
<a class="back" href="crests-game.html">← Вернуться к гербам G1</a>
</main></body></html>`;
fs.writeFileSync(path.join(previews, 'character-variants.html'), html, 'utf8');
console.log('written character-variants.html');
