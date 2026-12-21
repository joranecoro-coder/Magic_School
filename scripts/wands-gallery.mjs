#!/usr/bin/env node
// Build a numbered comparison gallery for all wand assets.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = process.cwd();
const source = path.join(root, 'art', 'generated', 'wands');
const target = path.join(root, 'docs', 'style-previews');
const imagesDir = path.join(target, 'wands');
fs.mkdirSync(imagesDir, { recursive: true });

const wands = [
  { code: 'W1', id: 'rowan-spark', name: 'Рябиновый страж', wood: 'Рябина', core: 'Искра грозы', group: 'Распределение', color: '#E45C4F' },
  { code: 'W2', id: 'willow-moon', name: 'Ивовый шёпот', wood: 'Ива', core: 'Лунная соль', group: 'Распределение', color: '#8BA7D9' },
  { code: 'W3', id: 'cedar-lantern', name: 'Кедровый маяк', wood: 'Кедр', core: 'Светлячковая пыльца', group: 'Распределение', color: '#E8B45A' },
  { code: 'W4', id: 'juniper-wind', name: 'Можжевельниковый странник', wood: 'Можжевельник', core: 'Шёпот ветра', group: 'Распределение', color: '#7CC7A6' },
  { code: 'W5', id: 'alder-tide', name: 'Ольховый судья', wood: 'Ольха', core: 'Жемчуг прилива', group: 'Распределение', color: '#4FA6A0' },
  { code: 'W6', id: 'ash-star', name: 'Ясеневый исследователь', wood: 'Ясень', core: 'Звёздная пыль', group: 'Распределение', color: '#8EA4F2' },
  { code: 'W7', id: 'birch-sun', name: 'Берёзовый рассвет', wood: 'Берёза', core: 'Солнечная смола', group: 'Распределение + обычный сундук', color: '#F0C86A' },
  { code: 'W8', id: 'maple-bell', name: 'Кленовый звонарь', wood: 'Клён', core: 'Эхо колокола', group: 'Распределение', color: '#D98B5F' },
  { code: 'L1', id: 'wand-emerald', name: 'Изумрудный шёпот', wood: 'Тёмная древесина', core: 'Изумруд', group: 'Только сундук · редкая', color: '#4FC7A0' },
  { code: 'E1', id: 'wand-sunfeather', name: 'Солнечное перо', wood: 'Золотистая древесина', core: 'Солнечный кристалл', group: 'Только сундук · эпическая', color: '#F0B34E' },
  { code: 'LG1', id: 'wand-dawn', name: 'Заря', wood: 'Розовое золото', core: 'Кристалл рассвета', group: 'Только сундук · легендарная', color: '#FFD98A' },
];

const cards = [];
for (const wand of wands) {
  const png = path.join(source, `${wand.id}.png`);
  if (!fs.existsSync(png)) {
    cards.push(`<article class="card missing"><b>${wand.code}</b><span>${wand.name} · генерация ещё идёт</span></article>`);
    continue;
  }
  const webp = `${wand.id}.webp`;
  const dest = path.join(imagesDir, webp);
  const py = 'C:\\AI\\ComfyUI\\ComfyUI_windows_portable\\python_embeded\\python.exe';
  execFileSync(py, ['-c', `from PIL import Image; Image.open(r'''${png}''').convert('RGBA').save(r'''${dest}''','WEBP',quality=90,method=6)`]);
  cards.push(`<article class="card" style="--wand:${wand.color}">
    <a class="art" href="wands/${webp}" target="_blank" rel="noopener"><img src="wands/${webp}" alt="${wand.name}" loading="lazy"></a>
    <div class="meta"><div class="name"><b class="code">${wand.code}</b><strong>${wand.name}</strong></div><p>${wand.wood} · ${wand.core}</p><small>${wand.group}</small></div>
  </article>`);
}

const normal = cards.slice(0, 8).join('\n');
const chest = cards.slice(8).join('\n');
const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Академия Вересковых Башен — Палочки</title>
<style>
*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#05070f;color:#f4eee2;font-family:'Trebuchet MS','Segoe UI',Arial,sans-serif;padding:24px 18px 48px}
.page{max-width:1260px;margin:0 auto}h1{margin:0 0 7px;font:700 35px/1.1 Georgia,serif;color:#fff8ea}h1 em{font-style:normal;color:#ffd27a}.intro{max-width:850px;margin:0 0 14px;color:#aeb8d6;font-size:13.5px;line-height:1.55}.note{margin-bottom:20px;padding:11px 14px;border:1px solid #e8b45a55;border-radius:14px;background:#e8b45a12;color:#ffe3ab;font-size:13px;line-height:1.5}
h2{margin:24px 0 10px;font:700 25px Georgia,serif;color:#fff2d6}.sub{margin:-3px 0 12px;color:#aeb8d6;font-size:12.5px}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:13px}.card{overflow:hidden;border:1px solid color-mix(in srgb,var(--wand) 42%,#ffffff26);border-radius:17px;background:linear-gradient(180deg,#121832,#090c1a);box-shadow:0 18px 32px -24px #000}.art{display:block;line-height:0;background:radial-gradient(70% 55% at 50% 40%,color-mix(in srgb,var(--wand) 18%,#252b40),#090c1a)}.art img{display:block;width:100%;height:auto;aspect-ratio:1;object-fit:contain}.meta{padding:10px 12px 12px}.name{display:flex;align-items:center;gap:8px}.code{padding:4px 7px;border-radius:7px;background:linear-gradient(#ffdf9c,#e7ae52);color:#24180a;font-size:11px;font-weight:900}.name strong{font:700 15px Georgia,serif;color:#fff1d2}.meta p{margin:6px 0 3px;color:#d4d9e8;font-size:12px}.meta small{color:#93a0c1;font-size:10px;font-weight:700;letter-spacing:.04em}
.missing{min-height:180px;padding:15px;display:grid;place-items:center;color:#aeb8d6;text-align:center}.back{display:inline-block;margin-top:18px;color:#ffd88a}
@media(max-width:900px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:560px){body{padding:18px 12px}.grid{grid-template-columns:1fr}h1{font-size:29px}}
</style></head>
<body><main class="page">
<h1>Палочки: <em>выбор и коллекция</em></h1>
<p class="intro">11 отдельных 3D-дизайнов в стиле G1: резное дерево, рукоять, материал и сердцевина различаются. Открой картинку для просмотра в полном размере.</p>
<div class="note"><b>W1–W8</b> — палочки выбора при поступлении. <b>L1/E1/LG1</b> — отдельные редкие, эпические и легендарные находки из сундуков; правила выпадения и существующие вероятности не меняю.</div>
<h2>Палочки распределения · W1–W8</h2><p class="sub">Игрок выбирает одну из этих палочек в начале сезона.</p><div class="grid">${normal}</div>
<h2>Сундуковые находки</h2><p class="sub">Не участвуют в выборе при поступлении — только коллекционные предметы из сундуков.</p><div class="grid">${chest}</div>
<a class="back" href="character-variants.html">← Персонажи</a>
</main></body></html>`;
fs.writeFileSync(path.join(target, 'wands.html'), html, 'utf8');
console.log('written wands.html');
