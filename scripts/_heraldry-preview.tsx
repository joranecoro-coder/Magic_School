import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadContent } from '../server/content';
import { HouseArms } from '../src/components/Heraldry';

// Генератор превью: геральдические гербы домов + зал со стеной и витражом.
// Оригинальная графика, вдохновлённая классической европейской геральдикой.

const content = loadContent();
const houses = content.houses;

function rndFactory(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s & 0xffff) / 0xffff;
  };
}
function hexToRgb(hex: string): [number, number, number] {
  const c = hex.replace('#', '');
  const f = c.length === 3 ? c.split('').map((x) => x + x).join('') : c;
  const n = parseInt(f, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a: string, b: string, t: number): string {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  const r = A.map((v, i) => Math.round(v + (B[i]! - v) * t));
  return `rgb(${r[0]}, ${r[1]}, ${r[2]})`;
}

function mosaicSvg(house: (typeof houses)[number]): string {
  const rnd = rndFactory(house.slug.length * 733 + house.name.charCodeAt(0));
  const p = house.colors.primary;
  const s = house.colors.soft;
  const d = house.colors.deep;
  const housePalette = [p, s, mix(p, '#ffffff', 0.3), mix(p, '#000000', 0.28), mix(p, d, 0.55), mix(s, '#ffffff', 0.25)];
  const jewels = ['#2c64cc', '#e5ad4c', '#9c4bd0', '#2aa898', '#d9584a', '#f2d58f'];
  const cells: string[] = [];
  const cell = 46;
  for (let iy = -1; iy < 18; iy += 1) {
    for (let ix = -1; ix < 11; ix += 1) {
      const cx = ix * cell + (iy % 2 === 0 ? 0 : cell / 2) + 12;
      const cy = iy * 38 + 10;
      const useHouse = rnd() < 0.66;
      const col = useHouse ? housePalette[Math.floor(rnd() * housePalette.length)]! : jewels[Math.floor(rnd() * jewels.length)]!;
      const light = rnd() > 0.5;
      cells.push(
        `<path d="M ${cx} ${cy - 25} L ${cx + 25} ${cy} L ${cx} ${cy + 25} L ${cx - 25} ${cy} Z" fill="${col}" stroke="#0a0e1e" stroke-width="3"/>` +
          `<path d="M ${cx} ${cy - 15} L ${cx + 15} ${cy} L ${cx} ${cy + 15} L ${cx - 15} ${cy} Z" fill="${light ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.16)'}"/>`,
      );
    }
  }
  return `<svg class="mosaic" viewBox="0 0 420 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs>
      <clipPath id="mosaicArch-${house.slug}"><path d="M 30 640 L 30 252 C 30 146 132 74 210 30 C 288 74 390 146 390 252 L 390 640 Z"/></clipPath>
      <radialGradient id="mosaicWarm-${house.slug}" cx="50%" cy="42%" r="60%">
        <stop offset="0%" stop-color="#fff0c8" stop-opacity="0.5"/>
        <stop offset="55%" stop-color="${s}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0.42"/>
      </radialGradient>
    </defs>
    <rect x="0" y="0" width="420" height="640" fill="#070b1c"/>
    <g clip-path="url(#mosaicArch-${house.slug})">
      ${cells.join('')}
      <rect x="0" y="0" width="420" height="640" fill="url(#mosaicWarm-${house.slug})"/>
    </g>
    <path d="M 30 640 L 30 252 C 30 146 132 74 210 30 C 288 74 390 146 390 252 L 390 640" fill="none" stroke="#0a0e1c" stroke-width="11"/>
    <path d="M 30 640 L 30 252 C 30 146 132 74 210 30 C 288 74 390 146 390 252 L 390 640" fill="none" stroke="${s}" stroke-opacity="0.55" stroke-width="2.5"/>
  </svg>`;
}

const archClip = `
<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <clipPath id="archOuter" clipPathUnits="objectBoundingBox">
      <path d="M 0 1 L 0 0.33 C 0 0.18 0.23 0.065 0.5 0 C 0.77 0.065 1 0.18 1 0.33 L 1 1 Z"/>
    </clipPath>
    <clipPath id="archInner" clipPathUnits="objectBoundingBox">
      <path d="M 0 1 L 0 0.35 C 0 0.2 0.22 0.075 0.5 0.012 C 0.78 0.075 1 0.2 1 0.35 L 1 1 Z"/>
    </clipPath>
  </defs>
</svg>`;

const hallHouses = houses
  .map((house, idx) => {
    const windowArms = renderToStaticMarkup(<HouseArms house={house} size={330} variant="window" />);
    const plaqueArms = renderToStaticMarkup(<HouseArms house={house} size={360} variant="plaque" />);
    return `
    <div class="hall-house ${idx === 0 ? 'is-active' : ''}" data-house="${house.slug}" style="--p:${house.colors.primary};--s:${house.colors.soft};--d:${house.colors.deep}">
      <div class="hall-house__bg"></div>
      <div class="hall-house__pillar hall-house__pillar--l"></div>
      <div class="hall-house__pillar hall-house__pillar--r"></div>

      <div class="plaque-wrap">
        <div class="sconce sconce--l"><i></i></div>
        <div class="plaque">
          <div class="plaque__inner">${plaqueArms}</div>
        </div>
        <div class="sconce sconce--r"><i></i></div>
        <div class="plaque__plate">
          <strong>${house.name}</strong>
          <span>${house.motto}</span>
        </div>
      </div>

      <div class="window-wrap">
        <div class="window">
          <div class="window__inner">
            ${mosaicSvg(house)}
            <div class="window__halo"></div>
            <div class="window__arms">${windowArms}</div>
            <div class="window__lead"></div>
            <div class="window__shine"></div>
          </div>
        </div>
        <div class="window__sill"><span>Витраж холла · герб дома ${house.name}</span></div>
      </div>
      <div class="hall-house__floor"></div>
    </div>`;
  })
  .join('\n');

const switcher = houses
  .map(
    (h, i) =>
      `<button type="button" class="house-btn ${i === 0 ? 'is-active' : ''}" data-house="${h.slug}" style="--p:${h.colors.primary};--s:${h.colors.soft}"><i></i>${h.name}</button>`,
  )
  .join('');

const galleryCards = houses
  .map((house) => {
    const big = renderToStaticMarkup(<HouseArms house={house} size={520} className="arms--display" />);
    return `
    <article class="arms-card" style="--p:${house.colors.primary};--s:${house.colors.soft};--d:${house.colors.deep}">
      <div class="arms-card__glow"></div>
      <div class="arms-card__art">${big}</div>
      <div class="arms-card__meta">
        <div class="arms-card__name"><span>${house.name}</span><em>${house.element} · ${house.wind}</em></div>
        <div class="arms-card__motto">«${house.motto}»</div>
        <div class="arms-card__latin">${house.latinMotto}</div>
      </div>
    </article>`;
  })
  .join('\n');

const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Академия Вересковых Башен — Гербы домов и зал</title>
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    background: #05070f;
    color: #f4eee2;
    font-family: 'Trebuchet MS', 'Segoe UI', Arial, sans-serif;
    padding: 28px 24px 56px;
  }
  .page { max-width: 1300px; margin: 0 auto; }
  a { color: #ffd88a; }
  .top { display: flex; align-items: flex-end; justify-content: space-between; gap: 18px; flex-wrap: wrap; margin-bottom: 20px; }
  .top h1 { margin: 0; font-family: Georgia, 'Times New Roman', serif; font-size: 40px; line-height: 1.05; color: #fff8ea; }
  .top h1 span { color: #ffcf7a; }
  .top p { margin: 9px 0 0; max-width: 880px; font-size: 13.5px; line-height: 1.55; color: #a9b2cf; }
  .navlinks { display: flex; gap: 8px; flex-wrap: wrap; }
  .navlinks a { padding: 8px 12px; border: 1px solid rgba(255,210,130,.3); border-radius: 999px; background: rgba(255,210,130,.08); font-size: 12px; font-weight: 700; text-decoration: none; color: #ffe3ab; }

  .switcher { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 14px; }
  .house-btn {
    appearance: none; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;
    padding: 9px 16px; border-radius: 999px; border: 1px solid rgba(255,255,255,.16);
    background: rgba(255,255,255,.05); color: #e8ecfa; font: 700 13px 'Trebuchet MS', 'Segoe UI', Arial, sans-serif;
    transition: background .18s, border-color .18s, transform .18s;
  }
  .house-btn i { width: 10px; height: 10px; border-radius: 50%; background: var(--p); box-shadow: 0 0 8px var(--p); }
  .house-btn:hover { background: rgba(255,255,255,.11); border-color: rgba(255,215,140,.5); transform: translateY(-1px); }
  .house-btn.is-active { background: linear-gradient(180deg, #ffdf9c, #e7ae52); color: #24180a; border-color: #ffe6b2; }
  .house-btn.is-active i { box-shadow: 0 0 0 2px rgba(36,24,10,.35); }

  /* ======================= ЗАЛ ======================= */
  .hall { position: relative; width: 100%; border-radius: 30px; overflow: hidden; border: 1px solid rgba(255, 205, 130, .32); box-shadow: 0 34px 70px -38px #000, inset 0 1px 0 rgba(255,255,255,.08); background: #070a18; }
  .hall-house { position: relative; display: none; grid-template-columns: minmax(0, .92fr) minmax(0, 1.08fr); gap: 26px; align-items: center; padding: 44px 50px 54px; min-height: 700px; overflow: hidden; }
  .hall-house.is-active { display: grid; }
  .hall-house__bg {
    position: absolute; inset: 0; z-index: 0;
    background:
      radial-gradient(48% 58% at 72% 46%, color-mix(in srgb, var(--p) 38%, transparent), transparent 72%),
      radial-gradient(40% 52% at 24% 52%, rgba(255, 176, 92, .24), transparent 72%),
      repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 2px, transparent 2px 86px),
      repeating-linear-gradient(90deg, rgba(0,0,0,.22) 0 3px, transparent 3px 132px),
      linear-gradient(180deg, #090d20 0%, #101736 46%, #0a0d1f 100%);
  }
  .hall-house__bg::after {
    content: ''; position: absolute; inset: 0;
    background:
      radial-gradient(circle at 16% 22%, rgba(255,255,255,.5) 0 1px, transparent 1.5px),
      radial-gradient(circle at 84% 18%, rgba(255,255,255,.4) 0 1px, transparent 1.5px),
      radial-gradient(circle at 62% 12%, rgba(255,226,170,.5) 0 1.2px, transparent 1.6px),
      radial-gradient(circle at 38% 30%, rgba(255,255,255,.35) 0 1px, transparent 1.4px),
      radial-gradient(circle at 48% 76%, rgba(200,225,255,.35) 0 1px, transparent 1.4px);
    opacity: .8;
  }
  .hall-house__pillar { position: absolute; top: 0; bottom: 0; width: 66px; z-index: 1; background: linear-gradient(90deg, #060814, #1a2244 40%, #2b3560 50%, #141b3a 62%, #05070f); box-shadow: 0 0 34px rgba(0,0,0,.6); }
  .hall-house__pillar::before, .hall-house__pillar::after { content: ''; position: absolute; left: -8px; right: -8px; height: 30px; background: linear-gradient(180deg, #d7a85a, #8a5f28 55%, #3c2810); box-shadow: 0 3px 8px rgba(0,0,0,.5); }
  .hall-house__pillar::before { top: 46px; }
  .hall-house__pillar::after { bottom: 60px; }
  .hall-house__pillar--l { left: 0; }
  .hall-house__pillar--r { right: 0; }
  .hall-house__floor { position: absolute; left: 0; right: 0; bottom: 0; height: 64px; z-index: 1; background: linear-gradient(180deg, rgba(4,6,16,.1), #05070f 70%); border-top: 2px solid rgba(213,166,90,.28); box-shadow: 0 -18px 40px rgba(0,0,0,.5); }

  /* --- Стена: резная plaque с гербом --- */
  .plaque-wrap { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; padding: 12px 0 0 18px; }
  .plaque {
    position: relative; width: min(100%, 400px); aspect-ratio: 600 / 680; padding: 16px;
    border-radius: 30px 30px 120px 120px / 30px 30px 96px 96px;
    background:
      radial-gradient(70% 60% at 50% 38%, color-mix(in srgb, var(--d) 55%, #1c2447), #0a0e20 78%),
      linear-gradient(180deg, #1c2346, #090c1c);
    border: 4px solid #c99a4e;
    box-shadow:
      0 0 0 2px #2a1a08, 0 0 0 9px #8c642c, 0 0 0 11px #e6bc72,
      0 0 0 14px rgba(0,0,0,.55), 0 34px 48px -20px #000, inset 0 0 46px rgba(0,0,0,.65),
      inset 0 2px 0 rgba(255,255,255,.14);
  }
  .plaque::before {
    content: ''; position: absolute; inset: 12px; border-radius: 22px 22px 104px 104px / 22px 22px 84px 84px;
    border: 1.5px solid rgba(255, 222, 160, .35); pointer-events: none;
  }
  .plaque::after {
    content: ''; position: absolute; left: 50%; top: -11px; width: 64px; height: 20px; margin-left: -32px; border-radius: 7px;
    background: linear-gradient(180deg, #f0cc8a, #c9974a 55%, #6f4a1e); box-shadow: 0 3px 6px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,255,255,.5);
  }
  .plaque__inner { position: absolute; inset: 4% 3% 3%; display: flex; align-items: center; justify-content: center; filter: drop-shadow(0 12px 16px rgba(0,0,0,.55)); }
  .plaque__inner svg { width: 96%; height: auto; }
  .plaque__plate {
    margin-top: 24px; display: flex; flex-direction: column; align-items: center; gap: 3px; padding: 11px 28px 12px;
    border-radius: 14px; border: 2px solid #e2b56433; background: linear-gradient(180deg, #2a2340, #141326);
    box-shadow: 0 8px 18px -8px #000, inset 0 1px 0 rgba(255,255,255,.12), 0 0 22px color-mix(in srgb, var(--p) 35%, transparent);
    text-align: center;
  }
  .plaque__plate strong { font-family: Georgia, 'Times New Roman', serif; font-size: 25px; letter-spacing: .06em; color: #ffe8b5; text-shadow: 0 2px 6px #000; }
  .plaque__plate span { font-size: 12.5px; font-style: italic; color: #c6cde6; }

  .sconce { position: absolute; top: 44%; width: 20px; height: 54px; z-index: 3; }
  .sconce--l { left: -6px; }
  .sconce--r { right: -10px; }
  .sconce::before { content: ''; position: absolute; left: 2px; bottom: 0; width: 16px; height: 30px; border-radius: 4px 4px 8px 8px; background: linear-gradient(180deg, #caa05a, #5a3d1a); box-shadow: 0 2px 6px rgba(0,0,0,.6); }
  .sconce i { position: absolute; left: 50%; bottom: 28px; width: 18px; height: 30px; margin-left: -9px; border-radius: 50% 50% 46% 46% / 62% 62% 38% 38%; background: radial-gradient(circle at 50% 68%, #fff7cf, #ffc65a 45%, #ff7a2c 82%, transparent 100%); filter: blur(.3px); box-shadow: 0 0 26px 12px rgba(255,160,70,.55), 0 0 60px 26px rgba(255,120,50,.25); animation: flick 2.6s ease-in-out infinite alternate; transform-origin: 50% 90%; }
  .sconce--r i { animation-delay: -1.1s; }
  @keyframes flick { 0% { transform: scaleY(1) rotate(-2deg); opacity: .92; } 50% { transform: scaleY(1.1) rotate(2deg); opacity: 1; } 100% { transform: scaleY(.96) rotate(-1deg); opacity: .9; } }

  /* --- Витражное окно --- */
  .window-wrap { position: relative; z-index: 2; display: flex; flex-direction: column; align-items: center; padding-right: 14px; }
  .window {
    position: relative; width: min(100%, 420px); aspect-ratio: 420 / 640;
    padding: 20px 20px 0; clip-path: url(#archOuter);
    background:
      linear-gradient(90deg, #181d36, #3b446c 26%, #6b7299 48%, #353c61 70%, #12162c),
      #1a203c;
    filter: drop-shadow(0 22px 26px rgba(0,0,0,.65));
  }
  .window::before {
    content: ''; position: absolute; inset: 0; pointer-events: none;
    background:
      repeating-linear-gradient(0deg, rgba(0,0,0,.28) 0 2px, transparent 2px 52px),
      repeating-linear-gradient(90deg, rgba(0,0,0,.22) 0 2px, transparent 2px 64px),
      linear-gradient(100deg, rgba(255,255,255,.22), transparent 28%, transparent 72%, rgba(0,0,0,.3));
    clip-path: url(#archOuter);
    z-index: 4;
  }
  .window__inner { position: absolute; inset: 20px 20px 0; overflow: hidden; clip-path: url(#archInner); background: #070b1c; }
  .window__inner .mosaic { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }
  .window__halo { position: absolute; left: 50%; top: 39%; width: 72%; aspect-ratio: 1; transform: translate(-50%, -50%); background: radial-gradient(circle, rgba(255,236,190,.42), color-mix(in srgb, var(--p) 40%, transparent) 38%, transparent 68%); filter: blur(6px); pointer-events: none; }
  .window__arms {
    position: absolute; left: 50%; top: 53%; width: 80%; transform: translate(-50%, -50%);
    filter: saturate(1.28) contrast(1.05) brightness(1.08) drop-shadow(0 0 16px rgba(255,225,165,.4)) drop-shadow(0 8px 10px rgba(0,0,0,.5));
  }
  .window__arms svg { width: 100%; height: auto; display: block; }
  .window__lead {
    position: absolute; inset: 0; pointer-events: none; mix-blend-mode: multiply; opacity: .42;
    background:
      repeating-linear-gradient(45deg, transparent 0 25px, rgba(7,10,22,.85) 25px 28px, transparent 28px 55px),
      repeating-linear-gradient(-45deg, transparent 0 25px, rgba(7,10,22,.85) 25px 28px, transparent 28px 55px);
  }
  .window__shine {
    position: absolute; inset: 0; pointer-events: none;
    background:
      linear-gradient(118deg, rgba(255,255,255,.26) 0 10%, rgba(255,255,255,.04) 22%, transparent 36%, transparent 64%, rgba(255,255,255,.07) 78%, transparent 90%),
      radial-gradient(60% 44% at 50% 40%, rgba(255,246,220,.16), transparent 72%);
  }
  .window__sill { margin-top: -2px; padding: 10px 22px 11px; border-radius: 0 0 16px 16px; border: 1px solid rgba(255,215,150,.25); border-top: 0; background: linear-gradient(180deg, #222949, #101426); color: #ffe2a8; font-size: 12px; font-weight: 700; letter-spacing: .03em; box-shadow: 0 14px 24px -14px #000; text-align: center; }

  @media (max-width: 980px) {
    .hall-house { grid-template-columns: 1fr; padding: 34px 30px 46px; gap: 30px; }
    .plaque-wrap { padding-left: 0; }
    .hall-house__pillar { width: 34px; }
    .sconce { display: none; }
  }
  @media (max-width: 640px) {
    body { padding: 20px 14px 44px; }
    .top h1 { font-size: 31px; }
    .hall-house { padding: 24px 18px 38px; min-height: 0; }
    .plaque { width: min(100%, 320px); }
    .window { width: min(100%, 320px); padding: 14px 14px 0; }
    .window__inner { inset: 14px 14px 0; }
  }

  /* ======================= ГАЛЕРЕЯ ГЕРБОВ ======================= */
  .section-title { margin: 36px 0 8px; font-family: Georgia, 'Times New Roman', serif; font-size: 30px; line-height: 1.1; color: #fff8ea; }
  .section-sub { margin: 0 0 18px; max-width: 900px; font-size: 13.5px; line-height: 1.55; color: #a9b2cf; }
  .arms-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
  @media (max-width: 820px) { .arms-grid { grid-template-columns: 1fr; } }
  .arms-card {
    position: relative; overflow: hidden; padding: 26px 24px 24px; border-radius: 26px;
    border: 1px solid color-mix(in srgb, var(--s) 34%, transparent);
    background:
      radial-gradient(70% 60% at 50% 34%, color-mix(in srgb, var(--p) 34%, transparent), transparent 72%),
      radial-gradient(90% 70% at 50% 106%, rgba(0,0,0,.55), transparent 70%),
      linear-gradient(180deg, #121735, #080b1c 82%);
    box-shadow: 0 26px 50px -30px #000, inset 0 1px 0 rgba(255,255,255,.08);
  }
  .arms-card__glow { position: absolute; inset: 0; pointer-events: none; background: radial-gradient(46% 40% at 50% 36%, color-mix(in srgb, var(--s) 24%, transparent), transparent 70%); }
  .arms-card__art { position: relative; display: flex; justify-content: center; filter: drop-shadow(0 20px 24px rgba(0,0,0,.55)); }
  .arms-card__art svg { width: min(100%, 430px); height: auto; display: block; }
  .arms-card__meta { position: relative; margin-top: 12px; display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
  .arms-card__name { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; justify-content: center; }
  .arms-card__name span { font-family: Georgia, 'Times New Roman', serif; font-size: 28px; font-weight: 700; letter-spacing: .04em; color: var(--s); }
  .arms-card__name em { font-size: 11.5px; font-style: normal; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #aeb8d6; }
  .arms-card__motto { font-family: Georgia, 'Times New Roman', serif; font-size: 16px; font-style: italic; color: #fff2d6; }
  .arms-card__latin { font-size: 12.5px; letter-spacing: .06em; color: #c3cbe6; opacity: .85; }

  .notes { margin-top: 28px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
  @media (max-width: 820px) { .notes { grid-template-columns: 1fr; } }
  .notes div { padding: 14px 16px; border-radius: 18px; border: 1px solid rgba(255,255,255,.1); background: rgba(255,255,255,.035); }
  .notes strong { display: block; margin-bottom: 4px; font-size: 13px; color: #ffe2a8; }
  .notes span { font-size: 12.5px; line-height: 1.5; color: #b7bfda; }
</style>
</head>
<body>
  ${archClip}
  <div class="page">
    <div class="top">
      <div>
        <h1>Гербы домов: <span>классическая геральдика</span> в холле и на витраже</h1>
        <p>Четыре оригинальных полных герба в традициях европейской геральдики: щит с фигурами и золотым кантом, рыцарский шлем, витой торсе, нашлемник-животное, пышный акантовый намет и лента с латинским девизом. Формы, звери и рисунки — собственные, не скопированные. Ниже — пример холла: на каменной стене висит резной герб дома, а витражное окно собрано из цветного стекла с гербом того дома, куда поступил персонаж. Переключай дома кнопками.</p>
      </div>
      <div class="navlinks">
        <a href="index-3d-deluxe.html">← Deluxe 3D</a>
        <a href="index-3d.html">3D A / B</a>
      </div>
    </div>

    <div class="switcher" id="house-switcher">${switcher}</div>

    <section class="hall" id="hall">
      ${hallHouses}
    </section>

    <h2 class="section-title">Четыре герба крупным планом</h2>
    <div class="section-sub">Каждый герб — самостоятельная геральдическая композиция: у Арденора — золотой лев восстающий на червлёном поле с пламенем; у Терранора — барсук на земляном холме с желудями; у Астровина — бронзовый ворон распростёртый под полумесяцем и звёздами; у Морвейна — серебряный змей в кольцах над волнами. В нашлемниках — те же звери домов.</div>
    <div class="arms-grid">
      ${galleryCards}
    </div>

    <div class="notes">
      <div><strong>Где используется</strong><span>В зале академии: герб дома на стене (резная панель с подсветкой) и в витраже — какой дом выбрал персонаж, такой герб и загорается в окне.</span></div>
      <div><strong>Структура герба</strong><span>Щит с полем и фигурами · шлем с торсе · нашлемник · намет из акантовых листьев · девизная лента. Всё нарисовано векторно и масштабируется без потерь.</span></div>
      <div><strong>Оригинальность</strong><span>Только классическая геральдическая структура и собственные фигуры (лев, барсук, ворон, змей). Никаких чужих названий, гербов и логотипов.</span></div>
    </div>
  </div>

  <script>
    (function () {
      var buttons = Array.prototype.slice.call(document.querySelectorAll('.house-btn'));
      var panels = Array.prototype.slice.call(document.querySelectorAll('.hall-house'));
      buttons.forEach(function (btn) {
        btn.addEventListener('click', function () {
          var slug = btn.getAttribute('data-house');
          buttons.forEach(function (b) { b.classList.toggle('is-active', b === btn); });
          panels.forEach(function (p) { p.classList.toggle('is-active', p.getAttribute('data-house') === slug); });
        });
      });
    })();
  </script>
</body>
</html>
`;

const outDir = path.resolve('docs', 'style-previews');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'heraldry.html'), html, 'utf8');
console.log('written docs/style-previews/heraldry.html', String(html.length) + ' bytes');
