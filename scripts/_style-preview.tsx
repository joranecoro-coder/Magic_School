import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadContent } from '../server/content';
import { HouseCrest, WandArt } from '../src/components/Art';
import { Character } from '../src/components/Character';

const content = loadContent();
const houses = content.houses; // Арденор, Терранор, Астровин, Морвейн
const heroChar = content.characters[0]!;
const heroHouse = houses[0]!;
const starterMantle = content.items.find((item) => !item.lootable && item.type === 'mantle' && item.houseSlug === heroHouse.slug)!;
const wand = content.wands[0]!;

/** Каждый отдельный renderToStaticMarkup получает одинаковые id градиентов — делаем их уникальными в одном документе. */
function uniquify(svg: string, suffix: string): string {
  return svg.replace(/(id="|url\(#)([A-Za-z0-9-]+)/g, (_match, prefix: string, id: string) => `${prefix}${id}-${suffix}`);
}

const crests = houses.map((house) => ({
  house,
  svg: uniquify(renderToStaticMarkup(<HouseCrest house={house} size={124} />), `c-${house.slug}`),
  mini: uniquify(renderToStaticMarkup(<HouseCrest house={house} size={92} banner={false} />), `m-${house.slug}`),
}));

const hero = uniquify(
  renderToStaticMarkup(
    <Character
      character={heroChar}
      house={heroHouse}
      equipped={{ mantle: starterMantle }}
      wandColor={wand.color}
      size={236}
      animated={false}
    />,
  ),
  'hero',
);
const miniHero = uniquify(
  renderToStaticMarkup(
    <Character character={heroChar} house={heroHouse} equipped={{ mantle: starterMantle }} wandColor={wand.color} size={108} animated={false} />,
  ),
  'mini',
);
const wandSvg = uniquify(renderToStaticMarkup(<WandArt wand={wand} size={116} />), 'wand');

const styles = [
  {
    id: 'style-1',
    file: 'style-1-enamel-gold',
    num: 'Вариант 1',
    title: 'Готическая эмаль и золото',
    sub: '2.5D-вектор · премиальная геральдика · рекомендую как базу',
    badge: 'Рекомендую',
    features: ['эмалевые щиты', 'тиснёное золото', 'животные-гравюры', 'свечение палочки', 'PNG для сторис'],
    heroName: heroChar.name,
    houseName: `Дом ${heroHouse.name}`,
    crestBanner: heroHouse.latinMotto,
    storyTitle: 'Палочка выбрала меня',
    storySub: `${wand.name} · ${heroHouse.name}`,
    wandLabel: 'Твоя палочка',
    wandName: wand.name,
  },
  {
    id: 'style-2',
    file: 'style-2-3d-figurines',
    num: 'Вариант 2',
    title: 'Коллекционные 3D-фигурки',
    sub: 'Стилизованный 3D · глянцевые значки · «виниловая» фигурка',
    badge: 'Максимум вау',
    features: ['3D-персонаж', 'объёмные значки', 'студийный свет', 'коллекционная карточка', 'видео для Reels'],
    heroName: heroChar.name,
    houseName: `Дом ${heroHouse.name}`,
    crestBanner: heroHouse.latinMotto,
    storyTitle: 'Мой путь в академии',
    storySub: `Арденор · ${wand.name}`,
    wandLabel: 'Артефакт',
    wandName: wand.name,
  },
  {
    id: 'style-3',
    file: 'style-3-dark-academia',
    num: 'Вариант 3',
    title: 'Тёмная академия',
    sub: 'Cinematic painterly · пергамент, свечи, золотое тиснение',
    badge: 'Атмосфера',
    features: ['пергамент и сургуч', 'свет свечей', 'гравюры', 'бархат и артефакты', 'постер в ленту'],
    heroName: heroChar.name,
    houseName: `Дом ${heroHouse.name}`,
    crestBanner: heroHouse.latinMotto,
    storyTitle: 'Первый звон',
    storySub: `Сезон «${content.config.seasonName}»`,
    wandLabel: 'Артефакт',
    wandName: wand.name,
  },
  {
    id: 'style-4',
    file: 'style-4-stained-glass',
    num: 'Вариант 4',
    title: 'Витраж и звёздный свет',
    sub: 'Светящееся стекло · золотые переплёты · свой почерк',
    badge: 'Самый оригинальный',
    features: ['витражные гербы', 'золотые переплёты', 'сияние', 'арочные окна', 'анимация света'],
    heroName: heroChar.name,
    houseName: `Дом ${heroHouse.name}`,
    crestBanner: heroHouse.latinMotto,
    storyTitle: 'Палочка выбрала меня',
    storySub: `${wand.name} · ${heroHouse.name}`,
    wandLabel: 'Свет палочки',
    wandName: wand.name,
  },
];

function board(style: (typeof styles)[number], index: number): string {
  const heroCrest = crests[index]!;
  return `
  <section class="board board--${index + 1}" id="${style.id}">
    <div class="board__head">
      <div>
        <div class="board__num">${style.num}</div>
        <h2 class="board__title">${style.title}</h2>
        <div class="board__sub">${style.sub}</div>
      </div>
      <div class="board__badge">${style.badge}</div>
    </div>

    <div class="crest-row">
      ${crests
        .map(
          ({ house, svg }) => `
        <div class="crest-card">
          <div class="crest-inner">
            ${svg}
            <strong>${house.name}</strong>
            <span>${house.symbolName}</span>
          </div>
        </div>`,
        )
        .join('')}
    </div>

    <div class="stage">
      <div class="hero-panel">
        <div class="hero-panel__crest">${heroCrest.mini}</div>
        <div class="hero-caption"><strong>${style.heroName}</strong><span>${style.houseName}</span></div>
        <div class="hero-char">${hero}</div>
      </div>
      <div class="side-col">
        <div class="wand-card">
          <div class="wand-art">${wandSvg}</div>
          <div class="wand-card__label">${style.wandLabel}</div>
          <div class="wand-card__name">${style.wandName}</div>
        </div>
        <div class="story-card">
          <div class="story-card__crest">${heroCrest.mini}</div>
          <div class="story-card__char">${miniHero}</div>
          <div class="story-card__title">${style.storyTitle}</div>
          <div class="story-card__sub">${style.storySub}</div>
        </div>
      </div>
    </div>

    <div class="features">
      ${style.features.map((feature) => `<span>${feature}</span>`).join('')}
    </div>
  </section>`;
}

const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Академия Вересковых Башен — варианты графического стиля</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #05070f;
    color: #f4eee2;
    font-family: 'Trebuchet MS', 'Segoe UI', Arial, sans-serif;
    padding: 30px 26px 44px;
  }
  .page-head { max-width: 1480px; margin: 0 auto 24px; display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; flex-wrap: wrap; }
  .page-head h1 { margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 38px; line-height: 1.05; color: #fff8ea; }
  .page-head p { margin: 8px 0 0; max-width: 760px; font-size: 13.5px; line-height: 1.5; color: #a9b2cf; }
  .page-head .note { padding: 9px 13px; border: 1px solid rgba(232,184,106,.35); border-radius: 14px; background: rgba(232,184,106,.08); font-size: 12px; color: #ffe2a8; font-weight: 700; }
  .grid { max-width: 1480px; margin: 0 auto; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 26px; align-items: start; }
  @media (max-width: 1180px) { .grid { grid-template-columns: 1fr; } }

  .board {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 14px;
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    padding: 22px;
    border-radius: 28px;
    overflow: hidden;
    isolation: isolate;
  }
  .board > * { position: relative; z-index: 1; }

  .board__head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
  .board__num { font-size: 11px; font-weight: 800; letter-spacing: 0.16em; text-transform: uppercase; color: #e8b86a; }
  .board__title { margin: 4px 0 4px; font-family: Georgia, 'Times New Roman', serif; font-size: 33px; font-weight: 700; line-height: 1.04; color: #fff8ea; }
  .board__sub { font-size: 12.5px; font-weight: 600; line-height: 1.35; color: #a9b2cf; }
  .board__badge { flex: none; padding: 7px 12px; border: 1px solid rgba(232,184,106,.45); border-radius: 999px; background: rgba(232,184,106,.14); color: #ffe2a8; font-size: 11px; font-weight: 800; white-space: nowrap; }

  .crest-row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
  .crest-card { padding: 4px; border-radius: 20px; }
  .crest-inner { display: flex; flex-direction: column; align-items: center; gap: 2px; width: 100%; height: 100%; padding: 7px 4px 6px; border-radius: 16px; text-align: center; }
  .crest-inner .crest { width: 106px; height: auto; display: block; }
  .crest-inner strong { font-family: Georgia, 'Times New Roman', serif; font-size: 17px; font-weight: 700; line-height: 1.05; color: #fff8ea; }
  .crest-inner span { font-size: 8.5px; font-weight: 800; letter-spacing: 0.07em; text-transform: uppercase; color: #a9b2cf; }

  .stage { display: grid; grid-template-columns: minmax(0, 1.24fr) minmax(0, 0.76fr); gap: 12px; }
  .hero-panel { position: relative; display: flex; align-items: flex-end; justify-content: center; min-height: 344px; padding: 10px 8px 10px; border-radius: 22px; overflow: hidden; }
  .hero-panel__crest { position: absolute; top: -6px; right: -10px; z-index: 1; width: 190px; opacity: 0.16; transform: rotate(7deg); pointer-events: none; }
  .hero-panel__crest .crest { width: 100%; height: auto; }
  .hero-char { position: relative; z-index: 2; display: flex; align-items: flex-end; justify-content: center; }
  .hero-char .char { width: 262px; height: auto; display: block; }
  .hero-caption { position: absolute; top: 12px; left: 12px; z-index: 3; display: flex; flex-direction: column; gap: 1px; padding: 6px 11px; border: 1px solid rgba(255,255,255,.14); border-radius: 13px; background: rgba(7,11,28,.72); }
  .hero-caption strong { font-family: Georgia, 'Times New Roman', serif; font-size: 19px; line-height: 1; color: #fff8ea; }
  .hero-caption span { font-size: 8.5px; font-weight: 800; letter-spacing: 0.09em; text-transform: uppercase; color: #f4c15d; }

  .side-col { display: flex; flex-direction: column; gap: 12px; }
  .wand-card { flex: 1; position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; min-height: 150px; padding: 8px; border-radius: 20px; overflow: hidden; text-align: center; }
  .wand-card .wand-art { display: grid; place-items: center; }
  .wand-card .wand-art .wand-art, .wand-card .wand-art svg { width: 102px; height: 102px; transform: rotate(-8deg); display: block; }
  .wand-card__label { font-size: 8.5px; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase; color: #e8b86a; }
  .wand-card__name { font-family: Georgia, 'Times New Roman', serif; font-size: 15px; line-height: 1.1; color: #fff8ea; }
  .story-card { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 182px; padding: 10px 8px 9px; border-radius: 18px; overflow: hidden; text-align: center; }
  .story-card__crest { position: absolute; top: -10px; left: 50%; z-index: 1; width: 128px; margin-left: -64px; opacity: 0.22; pointer-events: none; }
  .story-card__crest .crest { width: 100%; height: auto; }
  .story-card__char { position: relative; z-index: 2; display: flex; align-items: flex-end; justify-content: center; margin-bottom: -20px; }
  .story-card__char .char { width: 104px; height: auto; display: block; }
  .story-card__title { position: relative; z-index: 3; font-family: Georgia, 'Times New Roman', serif; font-size: 14.5px; font-weight: 700; line-height: 1.1; color: #fff8ea; text-shadow: 0 2px 8px #000; }
  .story-card__sub { position: relative; z-index: 3; margin-top: 2px; font-size: 8px; font-weight: 800; letter-spacing: 0.07em; text-transform: uppercase; color: #ffe2a8; }

  .features { display: flex; flex-wrap: wrap; gap: 6px; }
  .features span { padding: 5px 10px; border: 1px solid rgba(255,255,255,.12); border-radius: 999px; background: rgba(255,255,255,.04); font-size: 10.5px; font-weight: 700; color: #cbd2e6; }

  /* ===== Вариант 1: готическая эмаль и золото ===== */
  .board--1 {
    border: 1px solid rgba(232,184,106,.38);
    background:
      radial-gradient(1.2px 1.2px at 40px 60px, rgba(255,255,255,.55), transparent),
      radial-gradient(1px 1px at 180px 140px, rgba(255,236,196,.45), transparent),
      radial-gradient(1.4px 1.4px at 320px 90px, rgba(190,214,255,.45), transparent),
      radial-gradient(120% 80% at 12% 0%, #1c2757, #0a102b 55%, #050814);
    background-size: 260px 220px, 260px 220px, 260px 220px, auto;
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.03), 0 32px 60px -34px #000;
  }
  .board--1 .crest-card { background: linear-gradient(180deg, rgba(232,184,106,.16), rgba(255,255,255,.025)); border: 1px solid rgba(232,184,106,.5); box-shadow: inset 0 0 0 2px rgba(7,11,28,.85), inset 0 0 0 3px rgba(232,184,106,.3), 0 12px 24px -16px #000; }
  .board--1 .crest-inner .crest { filter: drop-shadow(0 9px 10px rgba(0,0,0,.55)) saturate(1.08) contrast(1.03); }
  .board--1 .crest-inner span { color: #e8c98f; }
  .board--1 .hero-panel { border: 1px solid rgba(232,184,106,.44); background: radial-gradient(60% 55% at 50% 82%, rgba(200,67,63,.48), transparent 70%), linear-gradient(180deg, #14204b, #070c20); box-shadow: inset 0 0 0 1px rgba(255,255,255,.05), inset 0 0 44px rgba(0,0,0,.45), 0 20px 40px -24px #000; }
  .board--1 .hero-panel::after { content: ''; position: absolute; inset: 7px; z-index: 3; border: 1px solid rgba(232,184,106,.26); border-radius: 16px; pointer-events: none; }
  .board--1 .hero-char .char { filter: drop-shadow(0 16px 20px rgba(0,0,0,.62)); }
  .board--1 .hero-caption { border-color: rgba(232,184,106,.34); }
  .board--1 .wand-card { border: 1px solid rgba(232,184,106,.42); background: radial-gradient(80% 80% at 50% 38%, rgba(200,67,63,.32), rgba(8,12,30,.86)); box-shadow: inset 0 0 30px rgba(0,0,0,.5); }
  .board--1 .story-card { border: 1.5px solid #e8b86a; background: radial-gradient(70% 60% at 50% 35%, rgba(200,67,63,.5), #0b1026 76%); box-shadow: inset 0 0 0 3px #0b1026, inset 0 0 0 4px rgba(232,184,106,.5), 0 16px 30px -18px #000; }
  .board--1 .features span { border-color: rgba(232,184,106,.22); background: rgba(232,184,106,.06); }

  /* ===== Вариант 2: 3D-фигурки ===== */
  .board--2 {
    border: 1px solid rgba(166,196,255,.3);
    background: radial-gradient(90% 60% at 50% 0%, #2e3f8d, #11173d 55%, #06091c);
    box-shadow: inset 0 2px 0 rgba(255,255,255,.12), 0 32px 60px -34px #000;
  }
  .board--2 .board__num { color: #b9cbff; }
  .board--2 .board__badge { border-color: rgba(166,196,255,.5); background: rgba(120,150,255,.18); color: #e3ecff; }
  .board--2 .crest-card { padding: 5px; border-radius: 24px; background: linear-gradient(145deg, #fff0c4 0%, #c78a3c 26%, #ffe3a0 48%, #8a5620 72%, #edc57a 100%); box-shadow: 0 16px 24px -14px rgba(0,0,0,.85), inset 0 2px 2px rgba(255,255,255,.85), inset 0 -3px 6px rgba(60,30,0,.55); }
  .board--2 .crest-inner { border-radius: 19px; padding: 8px 4px 7px; background: radial-gradient(circle at 50% 28%, #33458f, #0d1437 78%); box-shadow: inset 0 2px 10px rgba(0,0,0,.7), inset 0 -1px 0 rgba(255,255,255,.12); }
  .board--2 .crest-inner .crest { filter: drop-shadow(0 6px 6px rgba(0,0,0,.45)) saturate(1.15) contrast(1.04); }
  .board--2 .crest-inner span { color: #cbd7ff; }
  .board--2 .hero-panel { border: 1px solid rgba(190,210,255,.4); border-radius: 28px; background: radial-gradient(60% 46% at 50% 86%, rgba(120,160,255,.42), transparent 72%), radial-gradient(42% 32% at 50% 22%, rgba(255,255,255,.16), transparent 72%), linear-gradient(180deg, #2a3a86, #0c1234 74%); box-shadow: inset 0 2px 0 rgba(255,255,255,.2), inset 0 -20px 32px rgba(0,0,0,.4), 0 24px 40px -24px #000; }
  .board--2 .hero-panel::after { content: ''; position: absolute; left: 12%; right: 12%; bottom: 26px; z-index: 1; height: 44px; border-radius: 50%; background: radial-gradient(ellipse at 50% 50%, rgba(170,200,255,.5), rgba(90,120,240,.18) 55%, transparent 72%); filter: blur(3px); pointer-events: none; }
  .board--2 .hero-char .char { filter: drop-shadow(0 26px 20px rgba(0,0,0,.55)) drop-shadow(0 0 14px rgba(150,190,255,.38)) saturate(1.15) contrast(1.04); }
  .board--2 .wand-card { border-radius: 24px; background: radial-gradient(72% 72% at 50% 42%, #2f3f8c, #0c1236 80%); box-shadow: inset 0 0 0 2px #f4d38a, inset 0 0 0 6px #172258, inset 0 2px 20px rgba(0,0,0,.55), 0 16px 26px -16px #000; }
  .board--2 .wand-card .wand-art svg { filter: drop-shadow(0 8px 8px rgba(0,0,0,.5)) saturate(1.15); }
  .board--2 .story-card { border: 3px solid #f3d28a; border-radius: 24px; background: radial-gradient(70% 58% at 50% 34%, #4f69d3, #121a4b 78%); box-shadow: inset 0 0 0 3px #1a2558, inset 0 2px 0 rgba(255,255,255,.25), 0 16px 28px -16px #000; }
  .board--2 .story-card::after { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(160deg, rgba(255,255,255,.22), transparent 34%); pointer-events: none; }
  .board--2 .story-card__char .char { filter: drop-shadow(0 8px 8px rgba(0,0,0,.45)) saturate(1.12); }
  .board--2 .features span { border-color: rgba(170,195,255,.24); background: rgba(130,160,255,.09); color: #d7e2ff; }

  /* ===== Вариант 3: тёмная академия ===== */
  .board--3 {
    border: 1px solid rgba(214,169,97,.4);
    background:
      radial-gradient(80% 60% at 18% 0%, rgba(120,84,48,.65), transparent 60%),
      radial-gradient(70% 55% at 92% 100%, rgba(74,44,22,.7), transparent 65%),
      linear-gradient(180deg, #2a1d12, #120c08);
    box-shadow: inset 0 0 80px rgba(0,0,0,.6), 0 32px 60px -34px #000;
  }
  .board--3::before { content: ''; position: absolute; inset: 0; z-index: 0; opacity: 0.28; mix-blend-mode: overlay; pointer-events: none; background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='180' height='180' filter='url(%23n)' opacity='0.7'/></svg>"); }
  .board--3 .board__num { color: #d8b274; }
  .board--3 .board__title { color: #f6e7c8; }
  .board--3 .board__sub { color: #c8b28f; }
  .board--3 .board__badge { border-color: rgba(214,169,97,.5); background: rgba(214,169,97,.12); color: #f3ddb0; }
  .board--3 .crest-card { padding: 5px; border-radius: 10px; border: 1px solid #6d4d25; background: linear-gradient(160deg, #dcc191, #b89662 45%, #cdb07a); box-shadow: 0 12px 20px -12px #000, inset 0 0 0 1px rgba(255,245,220,.32), inset 0 0 26px rgba(80,45,10,.35); }
  .board--3 .crest-inner { border-radius: 6px; padding: 6px 4px 5px; background: transparent; }
  .board--3 .crest-inner .crest { filter: sepia(.35) saturate(.95) contrast(1.08) brightness(.95) drop-shadow(0 4px 4px rgba(50,25,5,.35)); }
  .board--3 .crest-inner strong { color: #2b1a0c; }
  .board--3 .crest-inner span { color: #5a3c1e; }
  .board--3 .hero-panel { border: 1px solid rgba(214,169,97,.5); border-radius: 14px; background: radial-gradient(56% 56% at 50% 84%, rgba(255,170,80,.42), transparent 72%), linear-gradient(180deg, #2f2116, #0f0a07); box-shadow: inset 0 0 50px rgba(0,0,0,.75), inset 0 0 0 4px rgba(30,20,10,.85), inset 0 0 0 5px rgba(214,169,97,.28), 0 20px 36px -22px #000; }
  .board--3 .hero-char .char { filter: sepia(.22) saturate(.95) contrast(1.07) brightness(.96) drop-shadow(0 16px 18px rgba(0,0,0,.78)); }
  .board--3 .hero-caption { border-color: rgba(214,169,97,.4); background: rgba(22,14,8,.82); }
  .board--3 .hero-caption span { color: #d8b274; }
  .board--3 .wand-card { border: 1px solid rgba(214,169,97,.48); border-radius: 16px; background: radial-gradient(70% 65% at 50% 45%, #2f5b4a, #12251e 60%, #0a120e); box-shadow: inset 0 0 30px rgba(0,0,0,.72), inset 0 0 0 3px rgba(10,7,4,.55); }
  .board--3 .wand-card .wand-art svg { filter: sepia(.25) saturate(1.08) drop-shadow(0 10px 12px rgba(0,0,0,.72)); }
  .board--3 .wand-card__label { color: #d8b274; }
  .board--3 .wand-card__name { font-style: italic; color: #f6e7c8; }
  .board--3 .story-card { border: 2px solid #c8a15f; border-radius: 14px; background: radial-gradient(70% 60% at 50% 35%, rgba(255,170,80,.44), #1b120b 76%); box-shadow: inset 0 0 0 3px #100a06, inset 0 0 0 4px rgba(214,169,97,.45), inset 0 0 30px rgba(0,0,0,.55), 0 16px 28px -16px #000; }
  .board--3 .story-card__char .char { filter: sepia(.22) saturate(.95) contrast(1.06) brightness(.97); }
  .board--3 .story-card__title { color: #f8e7c4; }
  .board--3 .story-card__sub { color: #d8b274; }
  .board--3 .features span { border-color: rgba(214,169,97,.28); background: rgba(214,169,97,.08); color: #e4d2b0; }

  /* ===== Вариант 4: витраж ===== */
  .board--4 {
    border: 1px solid rgba(232,184,106,.42);
    background:
      radial-gradient(80% 60% at 12% 0%, rgba(200,67,63,.42), transparent 60%),
      radial-gradient(75% 55% at 92% 100%, rgba(75,127,224,.38), transparent 62%),
      radial-gradient(60% 45% at 80% 10%, rgba(46,155,116,.25), transparent 65%),
      #050715;
    box-shadow: inset 0 0 70px rgba(0,0,0,.55), 0 32px 60px -34px #000;
  }
  .board--4 .board__num { color: #ffd98f; }
  .board--4 .board__title { color: #fff4dc; text-shadow: 0 0 22px rgba(255,210,130,.35); }
  .board--4 .board__sub { color: #d7c6e8; }
  .board--4 .board__badge { border-color: rgba(255,217,143,.55); background: rgba(255,217,143,.14); color: #fff0cf; }
  .board--4 .crest-card { padding: 5px; border: 3px solid #e8b86a; border-radius: 64px 64px 16px 16px / 46px 46px 16px 16px; background: linear-gradient(160deg, #22306e, #0a0e2a); box-shadow: 0 0 0 2px #4b2d10, 0 0 22px rgba(232,184,106,.35), inset 0 0 26px rgba(0,0,0,.65); overflow: hidden; }
  .board--4 .crest-card::after { content: ''; position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(118deg, transparent 46%, rgba(255,226,160,.25) 48%, rgba(255,226,160,.25) 50%, transparent 52%), linear-gradient(62deg, transparent 55%, rgba(255,226,160,.18) 56.5%, rgba(255,226,160,.18) 58%, transparent 59.5%); pointer-events: none; }
  .board--4 .crest-inner { border-radius: 52px 52px 10px 10px / 36px 36px 10px 10px; padding: 11px 4px 6px; background: radial-gradient(circle at 50% 30%, rgba(95,130,240,.36), rgba(8,12,34,.82) 76%); }
  .board--4 .crest-inner .crest { width: 94px; filter: saturate(1.7) contrast(1.12) brightness(1.06) drop-shadow(0 0 8px rgba(255,220,150,.35)); }
  .board--4 .crest-inner strong { color: #fff4dc; }
  .board--4 .crest-inner span { color: #ffd98f; }
  .board--4 .hero-panel { border: 4px solid #e8b86a; border-radius: 110px 110px 22px 22px / 84px 84px 22px 22px; background: radial-gradient(58% 50% at 50% 82%, rgba(255,150,90,.46), transparent 72%), radial-gradient(42% 34% at 20% 18%, rgba(120,160,255,.38), transparent 72%), linear-gradient(180deg, #1d2e70, #090f2e 74%); box-shadow: 0 0 0 2px #3c240d, 0 0 32px rgba(232,184,106,.3), inset 0 0 36px rgba(0,0,0,.6); }
  .board--4 .hero-panel::before { content: ''; position: absolute; inset: 0; z-index: 3; pointer-events: none; opacity: 0.55; background: linear-gradient(90deg, transparent calc(50% - 1.5px), rgba(255,220,150,.6) calc(50% - 1.5px) calc(50% + 1.5px), transparent calc(50% + 1.5px)), linear-gradient(0deg, transparent calc(42% - 1.5px), rgba(255,220,150,.5) calc(42% - 1.5px) calc(42% + 1.5px), transparent calc(42% + 1.5px)); }
  .board--4 .hero-panel::after { content: ''; position: absolute; left: -20%; top: -30%; z-index: 1; width: 70%; height: 120%; background: radial-gradient(ellipse at 50% 50%, rgba(255,255,255,.2), transparent 65%); transform: rotate(18deg); pointer-events: none; }
  .board--4 .hero-char .char { filter: saturate(1.45) contrast(1.1) brightness(1.05) drop-shadow(0 0 16px rgba(140,180,255,.42)) drop-shadow(0 14px 16px rgba(0,0,0,.5)); }
  .board--4 .hero-caption { border-color: rgba(255,217,143,.45); background: rgba(8,10,32,.7); }
  .board--4 .hero-caption span { color: #ffd98f; }
  .board--4 .wand-card { border: 3px solid #e8b86a; border-radius: 54px 54px 16px 16px / 40px 40px 16px 16px; background: radial-gradient(70% 65% at 50% 44%, rgba(232,184,106,.38), #0c1236 66%, #06091c); box-shadow: 0 0 20px rgba(232,184,106,.3), inset 0 0 24px rgba(0,0,0,.6); }
  .board--4 .wand-card .wand-art svg { filter: saturate(1.55) brightness(1.1) drop-shadow(0 0 10px rgba(255,220,150,.55)); }
  .board--4 .wand-card__label { color: #ffd98f; }
  .board--4 .story-card { border: 3px solid #e8b86a; border-radius: 76px 76px 20px 20px / 58px 58px 20px 20px; background: radial-gradient(70% 58% at 50% 34%, rgba(255,150,90,.46), #0d1748 76%); box-shadow: 0 0 0 2px #4b2d10, 0 0 22px rgba(232,184,106,.32), inset 0 0 24px rgba(0,0,0,.55); }
  .board--4 .story-card__char .char { filter: saturate(1.45) contrast(1.08) drop-shadow(0 0 10px rgba(140,180,255,.45)); }
  .board--4 .story-card__title { color: #fff4dc; }
  .board--4 .story-card__sub { color: #ffd98f; }
  .board--4 .features span { border-color: rgba(255,217,143,.26); background: rgba(255,217,143,.07); color: #f4e2bd; }
</style>
</head>
<body>
  <div class="page-head">
    <div>
      <h1>Академия Вересковых Башен — выбери графический стиль</h1>
      <p>Четыре концепт-борда на основе текущих гербов и персонажа: как будут выглядеть гербы, ученик, палочка и карточка для сторис. Это макеты стиля, а не финальные ассеты — после выбора отрисуем гербы и персонажей в выбранной технике детально.</p>
    </div>
    <div class="note">Скажи номер варианта: 1, 2, 3 или 4</div>
  </div>
  <div class="grid">
    ${styles.map(board).join('\n')}
  </div>
</body>
</html>`;

const outDir = path.resolve('docs', 'style-previews');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'index.html'), html, 'utf8');
console.log('written', path.join(outDir, 'index.html'), 'bytes', Buffer.byteLength(html));
