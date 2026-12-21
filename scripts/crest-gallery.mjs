#!/usr/bin/env node
// Собирает галерею вариантов гербов для выбора лучших.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const srcDir = path.join(root, 'art', 'generated', 'crests');
const outDir = path.join(root, 'docs', 'style-previews');
const imgOut = path.join(outDir, 'crests');
fs.mkdirSync(imgOut, { recursive: true });

const picks = new Set(String(process.env.PICKS || '').split(',').map((s) => s.trim()).filter(Boolean));

const HOUSES = [
  { slug: 'vspolokh', letter: 'A', name: 'Арденор', sub: 'Лев · огонь · алый + золото', color: '#C8433F', soft: '#F4C15D',
    groups: [
      { tag: 'Щит-картуш', files: ['vspolokh-s11', 'vspolokh-s22', 'vspolokh-s33', 'vspolokh-s44'] },
      { tag: 'Попытка полного герба: шлем, нашлемник, намет-крылья', files: ['vspolokh2-s301', 'vspolokh2-s302', 'vspolokh2-s303', 'vspolokh2-s304'] },
    ] },
  { slug: 'korney', letter: 'T', name: 'Терранор', sub: 'Барсук · земля · янтарь + бледное золото', color: '#D79A3E', soft: '#F3D58A',
    groups: [
      { tag: 'Первая попытка (вышли волк/лис — не барсук)', files: ['korney-s11', 'korney-s22', 'korney-s33', 'korney-s44'] },
      { tag: 'Вторая попытка · барсук в овальной раме', files: ['korney2-s101', 'korney2-s102', 'korney2-s103', 'korney2-s104'] },
    ] },
  { slug: 'zerkala', letter: 'S', name: 'Астровин', sub: 'Ворон · воздух · синий + бронза', color: '#4B7FE0', soft: '#E3C48A',
    groups: [
      { tag: 'Первая попытка (вышли орлы — не ворон)', files: ['zerkala-s11', 'zerkala-s22', 'zerkala-s33', 'zerkala-s44'] },
      { tag: 'Вторая попытка · ворон в барочной раме', files: ['zerkala2-s201', 'zerkala2-s202', 'zerkala2-s203', 'zerkala2-s204'] },
    ] },
  { slug: 'tumana', letter: 'M', name: 'Морвейн', sub: 'Змей · вода · изумруд + серебро', color: '#2E9B74', soft: '#B9DCCF',
    groups: [
      { tag: 'Щит-картуш', files: ['tumana-s11', 'tumana-s22', 'tumana-s33', 'tumana-s44'] },
    ] },
];

let counter = {};
const sections = [];
for (const house of HOUSES) {
  counter[house.letter] = 0;
  const groupsHtml = [];
  for (const group of house.groups) {
    const cards = [];
    for (const base of group.files) {
      const src = path.join(srcDir, base + '.png');
      if (!fs.existsSync(src)) continue;
      counter[house.letter] += 1;
      const code = house.letter + counter[house.letter];
      fs.copyFileSync(src, path.join(imgOut, base + '.png'));
      const seed = base.split('-s').pop();
      const pick = picks.has(code);
      cards.push(`<figure class="card ${pick ? 'is-pick' : ''}">
        <a href="crests/${base}.png" target="_blank" rel="noopener" title="Открыть в полном размере">
          <img src="crests/${base}.png" alt="${house.name} — вариант ${code}" loading="lazy" />
        </a>
        <figcaption><span class="code">${code}</span><span class="seed">seed ${seed}</span>${pick ? '<span class="pick">★ мой фаворит</span>' : ''}</figcaption>
      </figure>`);
    }
    if (cards.length) groupsHtml.push(`<div class="group"><div class="group__tag">${group.tag}</div><div class="grid">${cards.join('\n')}</div></div>`);
  }
  sections.push(`<section class="house" id="${house.slug}" style="--p:${house.color};--s:${house.soft}">
    <div class="house__head"><h2>${house.name}</h2><span>${house.sub}</span></div>
    ${groupsHtml.join('\n')}
  </section>`);
}

const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Гербы домов — выбери лучшие варианты</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body { background: #05070f; color: #f4eee2; font-family: 'Trebuchet MS', 'Segoe UI', Arial, sans-serif; padding: 28px 22px 60px; }
  .wrap { max-width: 1500px; margin: 0 auto; }
  h1 { margin: 0 0 8px; font-family: Georgia, 'Times New Roman', serif; font-size: 40px; line-height: 1.05; color: #fff8ea; }
  h1 span { color: #ffcf7a; }
  .lead { margin: 0 0 18px; max-width: 980px; font-size: 14px; line-height: 1.55; color: #a9b2cf; }
  .how { display: inline-block; margin-bottom: 20px; padding: 11px 16px; border-radius: 16px; border: 1px solid rgba(255,210,130,.35); background: rgba(255,210,130,.09); color: #ffe3ab; font-size: 13.5px; line-height: 1.5; }
  .nav { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 22px; }
  .nav a { padding: 8px 14px; border-radius: 999px; border: 1px solid rgba(255,255,255,.16); background: rgba(255,255,255,.05); color: #e8ecfa; text-decoration: none; font-weight: 700; font-size: 13px; }
  .nav a:hover { background: rgba(255,255,255,.12); }
  .house { margin-bottom: 34px; padding: 22px; border-radius: 26px; border: 1px solid color-mix(in srgb, var(--p) 45%, transparent); background: radial-gradient(70% 50% at 30% 0%, color-mix(in srgb, var(--p) 24%, transparent), transparent 70%), linear-gradient(180deg, #0f1430, #070a18 85%); box-shadow: 0 24px 50px -32px #000; }
  .house__head { display: flex; align-items: baseline; gap: 14px; flex-wrap: wrap; margin-bottom: 14px; }
  .house__head h2 { margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 30px; color: var(--s); }
  .house__head span { font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #aeb8d6; }
  .group { margin-top: 14px; }
  .group__tag { margin-bottom: 9px; font-size: 12px; font-weight: 800; letter-spacing: .07em; text-transform: uppercase; color: #c9d1ea; opacity: .9; }
  .grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 1100px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  @media (max-width: 560px) { .grid { grid-template-columns: 1fr; } body { padding: 18px 12px 44px; } h1 { font-size: 30px; } }
  .card { margin: 0; position: relative; border-radius: 18px; overflow: hidden; background: #0a0e20; border: 2px solid rgba(255,255,255,.1); transition: transform .18s, border-color .18s, box-shadow .18s; }
  .card:hover { transform: translateY(-3px); border-color: var(--s); box-shadow: 0 18px 30px -18px #000; }
  .card.is-pick { border-color: #ffd98a; box-shadow: 0 0 0 2px rgba(255,217,138,.35), 0 18px 34px -18px #000; }
  .card a { display: block; line-height: 0; }
  .card img { display: block; width: 100%; height: auto; aspect-ratio: 896 / 1152; object-fit: cover; background: #0a0e20; }
  .card figcaption { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; padding: 10px 12px 12px; font-size: 12.5px; color: #c7cfe8; }
  .card .code { display: inline-flex; align-items: center; justify-content: center; min-width: 38px; height: 28px; padding: 0 9px; border-radius: 9px; background: linear-gradient(180deg, #ffdf9c, #e7ae52); color: #24180a; font-weight: 800; font-size: 15px; letter-spacing: .02em; }
  .card .seed { color: #8f9ab8; font-size: 12px; }
  .card .pick { margin-left: auto; color: #ffe3ab; font-weight: 800; font-size: 11.5px; }
  .note { margin-top: 6px; padding: 14px 16px; border-radius: 16px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.035); font-size: 13px; line-height: 1.55; color: #b7bfda; }
  .back { display: inline-block; margin-top: 14px; color: #ffd88a; font-size: 13px; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>Гербы домов: <span>выбери лучшие варианты</span></h1>
    <p class="lead">Все варианты сгенерированы локально в ComfyUI (SDXL Turbo, 896×1152, 8 шагов). Нажми на картинку — откроется в полном размере. У каждого варианта есть код: <b>A</b> — Арденор, <b>T</b> — Терранор, <b>S</b> — Астровин, <b>M</b> — Морвейн.</p>
    <div class="how">Напиши мне коды, которые нравятся, например: <b>«A3, T6, S5, M1»</b>. Можно выбрать по одному на дом или несколько, из которых соберём финальный. Помеченные «★ мой фаворит» — мои рекомендации.</div>
    <div class="nav"><a href="#vspolokh">Арденор</a><a href="#korney">Терранор</a><a href="#zerkala">Астровин</a><a href="#tumana">Морвейн</a></div>
    ${sections.join('\n')}
    <div class="note">Что дальше: после твоего выбора я уберу фон (сделаю прозрачный PNG), при необходимости поправлю мелкие детали (лишние буквы/короны/цвета), приведу к единому размеру и встрою в холл — на стену и в витраж. Если ни один вариант не нравится — скажи, что именно не так (зверь, цвет, форма щита, стиль), и я догенерирую ещё партию.</div>
    <a class="back" href="index-3d-deluxe.html">← Вернуться к Deluxe 3D</a>
  </div>
</body>
</html>
`;

fs.writeFileSync(path.join(outDir, 'crests-variants.html'), html, 'utf8');
console.log('written crests-variants.html; codes:', JSON.stringify(counter));
