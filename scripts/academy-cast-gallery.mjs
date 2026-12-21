#!/usr/bin/env node
// Build a numbered comparison gallery for the 8 reference-based students.
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const source = path.join(root, 'art', 'generated', 'academy-cast');
const target = path.join(root, 'docs', 'style-previews');
const imagesDir = path.join(target, 'academy-cast');
fs.mkdirSync(imagesDir, { recursive: true });

const groups = [
  {
    slug: 'ardenor',
    name: 'Арденор',
    code: 'A',
    animal: 'Лев · огонь',
    color: '#C8433F',
    soft: '#F4C15D',
    members: [
      { code: 'A1', file: 'a1-арденор.png', gender: 'Юноша', desc: 'Тёплый алый акцент, золотая отделка, аккуратный камзол и палочка.' },
      { code: 'A2', file: 'a2-арденор.png', gender: 'Девушка', desc: 'Алые детали и золото дома на тёмно-синей мантии; узор льва на застёжке.' },
    ],
  },
  {
    slug: 'terranor',
    name: 'Терранор',
    code: 'T',
    animal: 'Барсук · земля',
    color: '#D79A3E',
    soft: '#F3D58A',
    members: [
      { code: 'T1', file: 't1-терранор.png', gender: 'Юноша', desc: 'Янтарная подкладка, землистый жилет и практичный пояс.' },
      { code: 'T2', file: 't2-терранор.png', gender: 'Девушка', desc: 'Янтарная мантия с кремовой отделкой и дубовым орнаментом.' },
    ],
  },
  {
    slug: 'astrovin',
    name: 'Астровин',
    code: 'S',
    animal: 'Ворон · воздух',
    color: '#4B7FE0',
    soft: '#E3C48A',
    members: [
      { code: 'S1', file: 's1-астровин.png', gender: 'Юноша', desc: 'Кобальтовая мантия, бронзовая строчка и лёгкие мотивы ветра.' },
      { code: 'S2', file: 's2-астровин.png', gender: 'Девушка', desc: 'Синий образ со звёздной заколкой и бронзово-серебряной отделкой.' },
    ],
  },
  {
    slug: 'morveyn',
    name: 'Морвейн',
    code: 'M',
    animal: 'Змей · вода',
    color: '#2E9B74',
    soft: '#B9DCCF',
    members: [
      { code: 'M1', file: 'm1-морвейн.png', gender: 'Юноша', desc: 'Изумрудная мантия, серебряные волны и жемчужная застёжка.' },
      { code: 'M2', file: 'm2-морвейн.png', gender: 'Девушка', desc: 'Изумрудный бархат с серебром и мягким водным узором.' },
    ],
  },
];

const sections = groups
  .map((group) => {
    const cards = group.members
      .map((member) => {
        const sourceFile = path.join(source, member.file);
        if (!fs.existsSync(sourceFile)) {
          return `<div class="missing">${member.code} · ${group.name}<br>генерация ещё идёт</div>`;
        }
        const imageName = `${member.code.toLowerCase()}-${group.slug}.png`;
        fs.copyFileSync(sourceFile, path.join(imagesDir, imageName));
        return `<figure class="card">
          <a class="art" href="academy-cast/${imageName}" target="_blank" rel="noopener">
            <img src="academy-cast/${imageName}" alt="${member.code} — ${member.gender}, дом ${group.name}" loading="lazy">
            <b class="code">${member.code}</b>
          </a>
          <figcaption><div><strong>${group.name} · ${member.gender}</strong><p>${member.desc}</p></div><i>${group.animal}</i></figcaption>
        </figure>`;
      })
      .join('\n');
    return `<section class="house" style="--house:${group.color};--soft:${group.soft}">
      <header><span>${group.code} · ${group.animal}</span><h2>${group.name}</h2></header>
      <div class="grid">${cards}</div>
    </section>`;
  })
  .join('\n');

const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Академия Вересковых Башен — 8 персонажей</title>
<style>
*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#05070f;color:#f4eee2;font-family:'Trebuchet MS','Segoe UI',Arial,sans-serif;padding:24px 18px 48px}
.page{max-width:1220px;margin:0 auto}h1{margin:0 0 8px;font:700 36px/1.08 Georgia,'Times New Roman',serif;color:#fff8ea}h1 em{font-style:normal;color:#ffd27a}
.lead{max-width:950px;margin:0 0 14px;color:#aeb8d6;font-size:13.5px;line-height:1.55}.hint{margin:0 0 20px;padding:11px 14px;border:1px solid #e8b45a55;border-radius:14px;background:#e8b45a12;color:#ffe3ab;font-size:13px;line-height:1.5}
.house{margin-bottom:20px;padding:18px;border:1px solid color-mix(in srgb,var(--house) 42%,transparent);border-radius:20px;background:linear-gradient(180deg,#121832,#080b19)}
.house header{display:flex;align-items:baseline;gap:12px;margin-bottom:12px}.house header span{font-size:10px;font-weight:800;letter-spacing:.13em;text-transform:uppercase;color:var(--soft)}.house h2{margin:0;font:700 24px Georgia,serif;color:#fff3d4}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.card{margin:0;overflow:hidden;border:1px solid #ffffff20;border-radius:16px;background:#090d1c}.art{position:relative;display:block;line-height:0;background:#25282e}.art img{width:100%;height:auto;display:block}.code{position:absolute;top:10px;left:10px;padding:5px 9px;border-radius:8px;background:linear-gradient(#ffdf9c,#e7ae52);color:#24180a;font-size:13px;font-weight:900}
.card figcaption{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 12px 12px}.card strong{font:700 15px Georgia,serif;color:#fff1d2}.card p{margin:3px 0 0;color:#aeb8d6;font-size:12px;line-height:1.4}.card i{flex:none;color:var(--soft);font-size:10px;font-style:normal;font-weight:800;text-transform:uppercase;letter-spacing:.08em}
.missing{min-height:180px;padding:24px;display:grid;place-items:center;text-align:center;border:1px dashed #ffffff33;border-radius:16px;color:#9da8c7}
.foot{padding:14px 16px;border:1px solid #ffffff16;border-radius:14px;background:#ffffff08;color:#b7bfda;font-size:12.5px;line-height:1.5}
@media(max-width:680px){body{padding:18px 12px 40px}h1{font-size:29px}.grid{grid-template-columns:1fr}}
</style></head>
<body><main class="page">
<h1>Ученики: <em>8 вариантов по факультетам</em></h1>
<p class="lead">Созданы img2img по твоим 4 референсам Gemini. Сохранил близкий живописный 3D-мультфильм-стиль, сделал по одному парню и одной девушке для каждого факультета, одежду перекрасил и украсил под палитру дома. Изображения пока тестовые концепты на студийном фоне — не финальные игровые модели.</p>
<div class="hint">Выбирай по коду, например <b>A1, T2, S1, M2</b>. Это один персонаж на каждый дом. После выбора уберу фон, закреплю внешний вид и подготовлю позу для анимации в холле.</div>
${sections}
<div class="foot"><b>Анимация после выбора:</b> сначала делаю короткий 2–3-секундный image-to-video тест — герой поднимает палочку, рисует дугу и возвращается в idle. Это будет видео-слой. Для настоящего вращаемого 3D-героя нужна отдельная 3D-модель с ригом; выбранный концепт пойдёт как точный референс для неё.</div>
</main></body></html>`;

fs.writeFileSync(path.join(target, 'academy-cast.html'), html, 'utf8');
console.log('written academy-cast.html');
