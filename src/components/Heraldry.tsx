import { useId, type CSSProperties, type ReactNode } from 'react';
import type { House, HouseColors } from '@shared/types';
import { cx } from './Ui';

// ============================================================================
//  Полные геральдические гербы домов академии (оригинальная векторная графика):
//  щит с фигурами, шлем, торсе, нашлемник-животное, намет из акантовых листьев
//  и лента с латинским девизом. Ничего не заимствовано из чужих франшиз —
//  только классическая геральдическая структура и собственные рисунки.
// ============================================================================

const OUTLINE = '#1d130b';
const SHIELD_PATH =
  'M 300 300 L 430 322 C 436 420 416 512 374 576 C 348 614 320 634 300 646 C 280 634 252 614 226 576 C 184 512 164 420 170 322 Z';

function fourStar(cx: number, cy: number, r: number): string {
  const k = r * 0.24;
  return `M ${cx} ${cy - r} Q ${cx + k} ${cy - k} ${cx + r} ${cy} Q ${cx + k} ${cy + k} ${cx} ${cy + r} Q ${cx - k} ${cy + k} ${cx - r} ${cy} Q ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
}

// ---------------------------------------------------------------------------
//  Фигуры животных (каждая в собственной локальной системе координат)
// ---------------------------------------------------------------------------

/** Лев на задних лапах (геральдический «восстающий»), смотрит влево. 100×140. */
function LionFigure({ outline, accent, light }: { outline: string; accent: string; light: string }) {
  return (
    <g stroke={outline} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" fill="currentColor">
      {/* Хвост с кисточкой */}
      <path d="M 78 88 C 94 84 104 68 96 52 C 92 43 83 41 81 47 C 79 53 87 55 91 61 C 95 73 88 80 80 82 Z" />
      <path d="M 96 52 C 102 43 102 32 95 25 C 104 29 109 41 104 52 C 102 57 98 58 96 56 Z" fill={accent} />
      {/* Дальняя задняя лапа */}
      <path d="M 76 86 C 72 98 68 112 66 124 L 58 134 C 54 141 65 145 71 138 L 81 126 C 89 112 91 98 87 88 Z" />
      <path d="M 58 134 L 51 139 M 62 138 L 56 144 M 66 140 L 61 146" fill="none" strokeWidth="2.4" />
      {/* Ближняя задняя лапа */}
      <path d="M 68 80 C 58 84 50 96 46 110 L 36 128 C 31 137 45 141 51 132 L 63 118 C 75 106 83 96 81 86 Z" />
      <path d="M 36 128 L 28 133 M 40 133 L 32 139 M 44 136 L 38 143" fill="none" strokeWidth="2.4" />
      {/* Туловище */}
      <path d="M 42 40 C 58 42 72 52 78 68 C 84 82 80 96 68 102 C 58 96 50 86 44 76 C 38 66 36 52 42 40 Z" />
      {/* Дальняя передняя лапа */}
      <path d="M 44 62 C 34 62 22 60 12 58 C 6 57 4 64 10 67 C 22 71 34 72 46 72 Z" />
      <path d="M 12 58 L 4 55 M 10 62 L 2 62 M 11 67 L 4 70" fill="none" strokeWidth="2.4" />
      {/* Ближняя передняя лапа */}
      <path d="M 40 48 C 30 44 22 36 14 28 C 9 24 4 29 9 35 C 17 43 26 49 38 56 Z" />
      <path d="M 14 28 L 6 25 M 10 32 L 2 31 M 11 36 L 4 40" fill="none" strokeWidth="2.4" />
      {/* Голова */}
      <path d="M 14 24 C 19 16 33 15 40 23 C 45 29 43 38 36 43 C 28 47 18 44 13 38 L 3 35 L 12 31 Z" />
      <path d="M 12 37 L 4 43 L 15 42 Z" fill={accent} />
      {/* Ухо */}
      <path d="M 30 17 L 34 8 L 40 18 Z" />
      {/* Грива */}
      <path d="M 38 21 L 50 15 L 48 26 L 59 24 L 52 34 L 63 37 L 53 44 L 62 51 L 49 52 L 44 46 L 36 48 L 40 35 Z" fill={light} />
      {/* Глаз */}
      <circle cx="27" cy="27" r="1.8" fill={outline} stroke="none" />
    </g>
  );
}

/** Барсук идущий, смотрит влево. 112×82. */
function BadgerFigure({ outline, dark, light, accent }: { outline: string; dark: string; light: string; accent: string }) {
  return (
    <g stroke={outline} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round">
      {/* Хвост */}
      <path d="M 94 34 C 104 28 112 32 110 42 C 108 51 100 55 92 51 Z" fill={dark} />
      {/* Дальние лапы */}
      <rect x="32" y="47" width="11" height="26" rx="5" fill={dark} />
      <rect x="76" y="47" width="11" height="26" rx="5" fill={dark} />
      {/* Тело */}
      <path d="M 22 32 C 34 20 62 18 82 24 C 93 27 98 35 96 43 C 94 50 84 52 68 52 L 36 52 C 26 52 17 44 22 32 Z" fill="currentColor" />
      {/* Светлое брюхо */}
      <path d="M 32 45 C 48 43 72 43 92 41 C 96 45 92 49 82 50 L 38 50 Z" fill={light} stroke="none" />
      <path d="M 32 45 C 48 43 72 43 92 41" fill="none" strokeWidth="2.2" strokeOpacity="0.5" />
      {/* Передние лапы */}
      <rect x="21" y="48" width="12" height="29" rx="5.5" fill={dark} />
      <rect x="62" y="48" width="12" height="29" rx="5.5" fill={dark} />
      <path d="M 25 76 L 23 81 M 29 76 L 28 81 M 66 76 L 64 81 M 70 76 L 69 81" fill="none" strokeWidth="2.2" />
      {/* Когти на дальних лапах */}
      <path d="M 35 72 L 34 76 M 39 72 L 38 76 M 79 72 L 78 76 M 83 72 L 82 76" fill="none" strokeWidth="2" />
      {/* Голова */}
      <path d="M 27 27 C 16 25 5 29 3 37 C 5 45 16 49 29 48 L 37 54 L 35 31 Z" fill={light} />
      {/* Тёмная полоса через глаз */}
      <path d="M 28 30 C 21 31 14 33 5 36 L 7 40 C 15 37 22 36 31 36 Z" fill={dark} stroke="none" />
      <path d="M 28 43 C 21 43 14 43 8 42 L 11 46 C 17 47 23 47 29 46 Z" fill={dark} stroke="none" />
      {/* Уши */}
      <circle cx="25" cy="26" r="5.5" fill={dark} />
      <circle cx="37" cy="28" r="4.5" fill={dark} />
      {/* Глаз и нос */}
      <circle cx="20" cy="35" r="2" fill={outline} stroke="none" />
      <circle cx="5.5" cy="37" r="2.6" fill={accent} stroke="none" />
      {/* Шерсть на спине */}
      <path d="M 44 28 L 48 24 L 52 28 M 58 27 L 62 23 L 66 27 M 72 28 L 76 25 L 79 29" fill="none" strokeWidth="2.2" strokeOpacity="0.6" />
    </g>
  );
}

/** Ворон с распростёртыми крыльями («displayed»), голова влево. 120×128. */
function RavenFigure({ outline, light }: { outline: string; light: string }) {
  const wing = (
    <>
      <path d="M 54 48 C 44 32 28 16 4 8 C 8 22 13 35 21 45 C 13 41 8 41 4 43 C 12 53 23 61 35 65 C 27 65 21 65 17 67 C 27 73 39 77 49 77 C 55 71 58 60 56 50 Z" />
      <path d="M 46 43 C 36 31 22 19 8 12 M 48 51 C 36 43 24 36 14 32 M 50 59 C 40 55 30 51 20 49 M 52 67 C 44 65 36 63 28 61" fill="none" stroke={outline} strokeOpacity="0.55" strokeWidth="2.2" />
    </>
  );
  return (
    <g stroke={outline} strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" fill="currentColor">
      {/* Крылья */}
      {wing}
      <g transform="translate(120 0) scale(-1 1)">{wing}</g>
      {/* Хвост веером */}
      <path d="M 54 88 L 42 122 L 53 113 Z" />
      <path d="M 60 90 L 60 126 L 68 112 Z" />
      <path d="M 66 88 L 78 122 L 67 113 Z" />
      {/* Туловище */}
      <path d="M 60 36 C 69 42 75 56 73 72 C 71 86 65 95 60 99 C 55 95 49 86 47 72 C 45 56 51 42 60 36 Z" />
      {/* Голова с хищным клювом и хохолком */}
      <path d="M 63 22 C 58 20 49 22 45 27 L 22 34 L 34 37 L 27 42 L 47 41 C 52 45 60 44 65 39 C 69 34 69 26 63 22 Z" />
      <path d="M 64 24 L 72 18 L 68 28 L 75 27 L 67 34 Z" />
      <path d="M 36 37 L 27 42 L 47 41 Z" fill={light} fillOpacity="0.7" />
      {/* Глаз */}
      <circle cx="53" cy="29" r="1.9" fill={outline} stroke="none" />
      {/* Лапы */}
      <path d="M 55 95 L 50 105 L 44 108 M 50 105 L 50 110 M 65 95 L 70 105 L 76 108 M 70 105 L 70 110" fill="none" strokeWidth="2.8" />
      {/* Перья на груди */}
      <path d="M 53 56 Q 60 62 67 56 M 52 68 Q 60 74 68 68 M 54 80 Q 60 85 66 80" fill="none" strokeWidth="2" strokeOpacity="0.45" />
    </g>
  );
}

const SERPENT_PATH =
  'M 40 26 C 20 36 18 58 40 66 C 66 75 86 81 82 98 C 78 115 50 123 28 109 C 16 101 15 88 26 82 C 34 78 43 82 41 90';

/** Змей «в кольцах» с поднятой головой. 100×140. */
function SerpentFigure({ outline, light, tongue }: { outline: string; light: string; tongue: string }) {
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={SERPENT_PATH} stroke={outline} strokeWidth="31" />
      <path d={SERPENT_PATH} stroke="currentColor" strokeWidth="22" />
      <path d={SERPENT_PATH} stroke={light} strokeWidth="5" strokeOpacity="0.5" strokeDasharray="22 18" />
      {/* Голова */}
      <path d="M 55 12 C 46 8 31 11 22 21 C 25 32 38 38 51 35 C 61 32 62 19 55 12 Z" fill="currentColor" stroke={outline} strokeWidth="3.6" />
      <path d="M 22 21 L 8 16 L 13 22 L 5 26" stroke={tongue} strokeWidth="3.4" />
      <circle cx="42" cy="20" r="2.4" fill={outline} stroke="none" />
      <path d="M 30 28 Q 42 31 52 27" stroke={outline} strokeWidth="2" strokeOpacity="0.6" />
    </g>
  );
}

// ---------------------------------------------------------------------------
//  Конфигурация оформления по символам домов
// ---------------------------------------------------------------------------
interface ArmsArt {
  mantleOuter: [string, string];
  mantleLining: [string, string];
  ribbon: [string, string];
  metal: [string, string];
  crestColor: [string, string];
}

const ART: Record<House['symbol'], ArmsArt> = {
  lion: {
    mantleOuter: ['#e46056', '#8c2028'],
    mantleLining: ['#ffe7a8', '#d99a3f'],
    ribbon: ['#fff2d2', '#d9ab61'],
    metal: ['#ffe9b0', '#d79a3f'],
    crestColor: ['#fff0b8', '#e0a23f'],
  },
  badger: {
    mantleOuter: ['#6b4b1e', '#2a1c0c'],
    mantleLining: ['#ffe3a1', '#d79a3e'],
    ribbon: ['#fff0cf', '#d9a75a'],
    metal: ['#ffe9b0', '#d79a3f'],
    crestColor: ['#8a6229', '#3a2812'],
  },
  raven: {
    mantleOuter: ['#5b8ef0', '#1d3f9c'],
    mantleLining: ['#f3d9a2', '#bd8f4a'],
    ribbon: ['#f6ead4', '#c9a063'],
    metal: ['#ffe6b4', '#c9964d'],
    crestColor: ['#f3d7a0', '#b98a4a'],
  },
  snake: {
    mantleOuter: ['#3eb089', '#145441'],
    mantleLining: ['#e2f4ee', '#9cc9bb'],
    ribbon: ['#eef7f1', '#a9c9b9'],
    metal: ['#ffe9b8', '#c9a05c'],
    crestColor: ['#f2faf6', '#a7cabb'],
  },
};

// Акантовые листья намета: один мотив, раскладываемый веером вокруг шлема
const SPRAY_PATHS = [
  'M 0 0 C 18 -26 52 -40 86 -30 C 112 -22 126 2 118 24 C 112 40 92 46 78 36 C 68 28 72 12 86 12 C 98 12 102 26 92 32 C 102 20 92 4 74 6 C 52 10 30 20 0 0 Z',
  'M 20 -10 C 36 -44 74 -58 112 -50 C 88 -46 62 -30 44 2 Z',
  'M 22 6 C 44 30 82 48 122 40 C 96 52 56 44 28 16 Z',
  'M 42 -16 C 62 -26 86 -20 102 -4 C 84 -10 64 -10 46 2 Z',
];
const SPRAY_PLACES: Array<[string, number]> = [
  ['translate(334 158) rotate(-40) scale(1.22)', 0.9],
  ['translate(338 184) rotate(-8) scale(1.32)', 1],
  ['translate(336 210) rotate(24) scale(1.26)', 0.95],
  ['translate(328 234) rotate(58) scale(1.12)', 0.85],
  ['translate(318 252) rotate(92) scale(0.95)', 0.75],
  ['translate(320 140) rotate(-68) scale(0.7)', 0.8],
  ['translate(368 140) rotate(-28) scale(0.85)', 0.9],
];

export interface HouseArmsProps {
  house?: House;
  colors?: HouseColors;
  symbol?: House['symbol'];
  latinMotto?: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
  /** Уточнение для уникальности id, если один герб выводится на странице несколько раз. */
  variant?: string;
}

/**
 * Полный геральдический герб дома: намет, шлем с торсе, нашлемник-животное,
 * щит с фигурами и девизная лента. Оригинальный рисунок, классическая структура.
 */
export function HouseArms({ house, colors, symbol, latinMotto, size = 320, className, style, variant = '' }: HouseArmsProps) {
  const c: HouseColors = house?.colors ?? colors ?? { primary: '#90302E', soft: '#B08B43', deep: '#2A0F14' };
  const s: House['symbol'] = house?.symbol ?? symbol ?? 'lion';
  const motto = latinMotto ?? house?.latinMotto ?? '';
  const art = ART[s];
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  // Ключ дома в id обязателен: на одной странице несколько гербов, и id не должны пересекаться
  const key = `${house?.slug ?? s}${variant ? `-${variant}` : ''}`;
  const width = Math.round((size * 600) / 760);
  const height = size;

  const id = (name: string) => `${key}-${name}-${uid}`;
  const url = (name: string) => `url(#${key}-${name}-${uid})`;

  const side = (mirror: boolean): ReactNode => (
    <g transform={mirror ? 'translate(600 0) scale(-1 1)' : undefined}>
      {/* Подкладка намета (выглядывает снизу) */}
      {SPRAY_PLACES.map(([t, k], i) => (
        <use key={`in-${i}`} href={`#${id('spray')}`} transform={t} fill={url('lining')} stroke={OUTLINE} strokeWidth={5.5 / k} strokeLinejoin="round" />
      ))}
      {/* Внешняя сторона намета */}
      {SPRAY_PLACES.map(([t, k], i) => (
        <use key={`out-${i}`} href={`#${id('spray')}`} transform={t} fill={url('mantle')} stroke={OUTLINE} strokeWidth={5.5 / k} strokeLinejoin="round" />
      ))}
      {/* Прожилки на листьях */}
      {SPRAY_PLACES.map(([t, k], i) => (
        <use
          key={`v-${i}`}
          href={`#${id('veins')}`}
          transform={t}
          fill="none"
          stroke="#fff6dc"
          strokeOpacity={0.28}
          strokeWidth={2.2 / k}
          strokeLinecap="round"
        />
      ))}
    </g>
  );

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 600 760"
      className={cx('arms', className)}
      style={style}
      role="img"
      aria-label={house ? `Герб дома ${house.name}` : 'Герб дома'}
    >
      <defs>
        <linearGradient id={id('mantle')} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={art.mantleOuter[0]} />
          <stop offset="55%" stopColor={c.primary} />
          <stop offset="100%" stopColor={art.mantleOuter[1]} />
        </linearGradient>
        <linearGradient id={id('lining')} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor={art.mantleLining[0]} />
          <stop offset="100%" stopColor={art.mantleLining[1]} />
        </linearGradient>
        <linearGradient id={id('steel')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f4f8fd" />
          <stop offset="35%" stopColor="#b9c8d8" />
          <stop offset="70%" stopColor="#7b8ea3" />
          <stop offset="100%" stopColor="#4a5b70" />
        </linearGradient>
        <linearGradient id={id('steelDark')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8fa2b6" />
          <stop offset="100%" stopColor="#3a4a5e" />
        </linearGradient>
        <linearGradient id={id('metal')} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={art.metal[0]} />
          <stop offset="55%" stopColor={art.metal[1]} />
          <stop offset="100%" stopColor={c.primary} />
        </linearGradient>
        <linearGradient id={id('gold')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={art.metal[0]} />
          <stop offset="45%" stopColor={art.metal[1]} />
          <stop offset="100%" stopColor="#a06a24" />
        </linearGradient>
        <linearGradient id={id('crest')} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={art.crestColor[0]} />
          <stop offset="100%" stopColor={art.crestColor[1]} />
        </linearGradient>
        <linearGradient id={id('field')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.primary} />
          <stop offset="55%" stopColor={c.primary} />
          <stop offset="100%" stopColor={c.deep} />
        </linearGradient>
        <linearGradient id={id('ribbon')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={art.ribbon[0]} />
          <stop offset="55%" stopColor={art.ribbon[1]} />
          <stop offset="100%" stopColor="#b28440" />
        </linearGradient>
        <linearGradient id={id('tail')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.primary} />
          <stop offset="100%" stopColor={c.deep} />
        </linearGradient>
        <radialGradient id={id('sheen')} cx="30%" cy="22%" r="80%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.04" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.28" />
        </radialGradient>
        <clipPath id={id('shieldClip')}>
          <path d={SHIELD_PATH} />
        </clipPath>
        <clipPath id={id('crestClip')}>
          <rect x="20" y="0" width="560" height="150" />
        </clipPath>
        <g id={id('spray')}>
          {SPRAY_PATHS.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        <g id={id('veins')}>
          <path d="M 14 2 C 38 0 62 -12 84 -22 M 30 12 C 50 24 78 36 104 38 M 40 -16 C 58 -34 84 -44 104 -44" />
        </g>
      </defs>

      {/* ================= НАМЕТ ================= */}
      {side(false)}
      {side(true)}

      {/* ================= ШЛЕМ ================= */}
      <g>
        {/* Горжет */}
        <path d="M 244 282 Q 300 310 356 282 L 368 324 Q 300 354 232 324 Z" fill={url('steelDark')} stroke="#1b2330" strokeWidth="5" />
        <path d="M 252 300 Q 300 324 348 300" fill="none" stroke="#e5c07a" strokeWidth="5" />
        {/* Купол */}
        <path
          d="M 250 198 C 240 160 258 128 300 122 C 342 128 360 160 350 198 L 348 222 C 344 246 326 262 300 270 C 274 262 256 246 252 222 Z"
          fill={url('steel')}
          stroke="#1b2330"
          strokeWidth="5"
        />
        {/* Ребро жёсткости */}
        <path d="M 300 126 L 300 266" stroke="#f7fbff" strokeOpacity="0.6" strokeWidth="4" />
        <path d="M 304 128 L 304 264" stroke="#263447" strokeOpacity="0.55" strokeWidth="3" />
        {/* Забрало */}
        <path d="M 256 186 Q 300 202 344 186 L 340 204 Q 300 222 260 204 Z" fill="#0c1320" stroke="#d8ad62" strokeWidth="4" />
        <path d="M 268 193 L 294 199 L 292 205 L 270 201 Z" fill="#8fd6ff" fillOpacity="0.82" />
        <path d="M 332 193 L 306 199 L 308 205 L 330 201 Z" fill="#8fd6ff" fillOpacity="0.82" />
        {/* Дыхательные отверстия */}
        <g fill="#172232">
          <circle cx="286" cy="236" r="3.6" />
          <circle cx="300" cy="241" r="3.6" />
          <circle cx="314" cy="236" r="3.6" />
          <circle cx="293" cy="251" r="3.2" />
          <circle cx="307" cy="251" r="3.2" />
        </g>
        {/* Заклёпки и кант */}
        <g fill="#f3c877" stroke="#5a3a14" strokeWidth="2">
          <circle cx="263" cy="174" r="4" />
          <circle cx="337" cy="174" r="4" />
          <circle cx="258" cy="226" r="4" />
          <circle cx="342" cy="226" r="4" />
        </g>
        <path d="M 252 252 Q 300 280 348 252" fill="none" stroke="#e3b766" strokeWidth="6" />
      </g>

      {/* ================= ЩИТ ================= */}
      <g>
        {/* Тень под щитом */}
        <path d={SHIELD_PATH} transform="translate(0 10)" fill="#000" opacity="0.35" />
        <g clipPath={url('shieldClip')}>
          {/* Поле */}
          <rect x="150" y="290" width="300" height="370" fill={url('field')} />
          {/* Тонкие диагональные фактуры поля */}
          <path d="M 150 340 L 450 660 M 150 250 L 450 570" stroke="#fff" strokeOpacity="0.05" strokeWidth="46" />

          {s === 'lion' && (
            <>
              {/* Червлёный пояс с тремя искрами */}
              <rect x="150" y="292" width="300" height="60" fill={c.deep} />
              <rect x="150" y="348" width="300" height="7" fill={url('gold')} />
              <path d={fourStar(238, 330, 12)} fill={url('gold')} stroke={OUTLINE} strokeWidth="2.4" />
              <path d={fourStar(300, 327, 16)} fill={url('gold')} stroke={OUTLINE} strokeWidth="2.6" />
              <path d={fourStar(362, 330, 12)} fill={url('gold')} stroke={OUTLINE} strokeWidth="2.4" />
              {/* Золотой лев восстающий */}
              <g transform="translate(213 362) scale(1.8)" style={{ color: '#f7ce78' }}>
                <LionFigure outline="#3a1408" accent="#e0623f" light="#ffe3a0" />
              </g>
              {/* Малые искры по бокам */}
              <path d={fourStar(208, 470, 8)} fill={url('gold')} stroke={OUTLINE} strokeWidth="1.8" />
              <path d={fourStar(392, 470, 8)} fill={url('gold')} stroke={OUTLINE} strokeWidth="1.8" />
              {/* Языки пламени у подножия */}
              <g fill={url('gold')} stroke={OUTLINE} strokeWidth="2.2">
                <path d="M 262 632 C 254 614 262 604 268 596 C 268 608 278 612 272 632 Z" />
                <path d="M 300 644 C 290 622 300 610 300 600 C 310 612 314 626 306 644 Z" />
                <path d="M 334 634 C 326 616 334 606 338 598 C 344 612 350 620 344 634 Z" />
              </g>
            </>
          )}

          {s === 'badger' && (
            <>
              {/* Земляной пояс с тремя жёлудями */}
              <rect x="150" y="292" width="300" height="58" fill={c.deep} />
              <rect x="150" y="346" width="300" height="7" fill={url('gold')} />
              {[238, 300, 362].map((x) => (
                <g key={x} transform={`translate(${x} 331)`}>
                  <path d="M -9 -2 C -9 9 0 14 0 14 C 0 14 9 9 9 -2 Z" fill={url('gold')} stroke={OUTLINE} strokeWidth="2.4" />
                  <path d="M -11 -3 Q 0 -12 11 -3 Q 0 -7 -11 -3 Z" fill={c.primary} stroke={OUTLINE} strokeWidth="2.4" />
                  <path d="M 0 -8 L 2 -15" stroke={OUTLINE} strokeWidth="2.6" strokeLinecap="round" />
                </g>
              ))}
              {/* Золотистое поле-солнце за барсуком */}
              <circle cx="300" cy="466" r="88" fill="#ffe2a0" fillOpacity="0.22" />
              <circle cx="300" cy="466" r="88" fill="none" stroke={url('gold')} strokeWidth="6" strokeDasharray="5 11" strokeLinecap="round" />
              {/* Земляной холм */}
              <path d="M 160 646 L 160 588 Q 212 560 254 590 Q 300 610 346 588 Q 388 560 440 588 L 440 646 Z" fill={c.deep} stroke={OUTLINE} strokeWidth="4" />
              <path d="M 190 606 Q 222 588 254 602 M 330 600 Q 368 582 402 598" fill="none" stroke={c.soft} strokeOpacity="0.35" strokeWidth="4" strokeLinecap="round" />
              {/* Барсук идущий */}
              <g transform="translate(205 448) scale(1.72)" style={{ color: '#4a3320' }}>
                <BadgerFigure outline="#170f08" dark="#2b1d11" light="#f4e6c6" accent="#1a120c" />
              </g>
              {/* Травинки */}
              <g fill="none" stroke={url('gold')} strokeWidth="3.4" strokeLinecap="round">
                <path d="M 196 632 L 192 614 M 204 632 L 206 610 M 398 632 L 402 612 M 406 632 L 410 616" />
              </g>
            </>
          )}

          {s === 'raven' && (
            <>
              {/* Звёздный пояс с полумесяцем */}
              <rect x="150" y="292" width="300" height="58" fill={c.deep} />
              <rect x="150" y="346" width="300" height="7" fill={url('gold')} />
              <path d="M 300 310 C 285 310 274 320 274 333 C 274 345 285 354 300 354 C 288 349 283 342 283 332 C 283 322 289 315 300 310 Z" fill={url('gold')} stroke={OUTLINE} strokeWidth="2.4" />
              <path d={fourStar(240, 330, 11)} fill={url('gold')} stroke={OUTLINE} strokeWidth="2.2" />
              <path d={fourStar(360, 330, 11)} fill={url('gold')} stroke={OUTLINE} strokeWidth="2.2" />
              <path d={fourStar(278, 318, 4.5)} fill={c.soft} />
              {/* Ворон распростёртый, бронзовый */}
              <g transform="translate(196 372) scale(1.74)" style={{ color: '#e7c486' }}>
                <RavenFigure outline="#141b3c" light="#fff0c8" />
              </g>
              {/* Ветряные волны в подножии */}
              <g fill="none" stroke={url('gold')} strokeWidth="5" strokeLinecap="round" opacity="0.85">
                <path d="M 160 604 Q 190 588 220 604 T 280 604 T 340 604 T 400 604 T 450 600" />
                <path d="M 180 624 Q 210 610 240 624 T 300 624 T 360 624 T 420 622" strokeOpacity="0.65" />
                <path d="M 218 640 Q 244 628 270 640 T 322 640 T 374 640" strokeOpacity="0.45" />
              </g>
            </>
          )}

          {s === 'snake' && (
            <>
              {/* Воды и волны в подножии */}
              <path d="M 150 612 Q 196 594 242 612 T 334 612 T 450 610 L 460 660 L 150 660 Z" fill="#1d7a63" />
              <path d="M 150 592 Q 196 574 242 592 T 334 592 T 450 590 L 460 660 L 150 660 Z" fill="#5cbda1" fillOpacity="0.62" />
              <path d="M 150 630 Q 200 616 250 630 T 350 630 T 450 628 L 460 660 L 150 660 Z" fill="#b5e0d2" />
              <path d="M 160 592 Q 200 576 240 592 T 320 592 T 400 592 T 450 590 M 170 626 Q 210 612 250 626 T 330 626 T 410 626" fill="none" stroke="#e9faf4" strokeWidth="4" strokeLinecap="round" strokeOpacity="0.75" />
              {/* Тёмный пояс с тремя каплями */}
              <rect x="150" y="292" width="300" height="58" fill={c.deep} />
              <rect x="150" y="346" width="300" height="7" fill={url('gold')} />
              {[238, 300, 362].map((x, i) => (
                <path
                  key={x}
                  transform={`translate(${x} ${i === 1 ? 324 : 329})`}
                  d="M 0 -14 C 8 -3 11 4 11 9 C 11 16 6 21 0 21 C -6 21 -11 16 -11 9 C -11 4 -8 -3 0 -14 Z"
                  fill={url('gold')}
                  stroke={OUTLINE}
                  strokeWidth="2.4"
                />
              ))}
              {/* Серебряный змей в кольцах */}
              <g transform="translate(216 366) scale(1.74)" style={{ color: '#e6f4ee' }}>
                <SerpentFigure outline="#062019" light="#ffffff" tongue="#f08a78" />
              </g>
            </>
          )}

          {/* Объёмная светотень щита */}
          <rect x="150" y="290" width="300" height="370" fill={url('sheen')} />
        </g>

        {/* Золотой кант щита с рельефом */}
        <path d={SHIELD_PATH} fill="none" stroke={OUTLINE} strokeWidth="18" />
        <path d={SHIELD_PATH} fill="none" stroke={url('gold')} strokeWidth="11" />
        <path d={SHIELD_PATH} fill="none" stroke="#fff3cf" strokeOpacity="0.55" strokeWidth="2.4" transform="translate(0 0)" />
        <path d="M 181 332 C 177 420 194 506 232 568" fill="none" stroke="#fff8e2" strokeOpacity="0.4" strokeWidth="4" strokeLinecap="round" />
      </g>

      {/* ================= НАШЛЕМНИК И ТОРСЕ ================= */}
      {/* Нашлемник (животное стоит на торсе; низ фигуры прикрыт жгутом) */}
      <g clipPath={url('crestClip')}>
        {s === 'lion' && (
          <g transform="translate(248 -8) scale(0.86)" style={{ color: art.crestColor[0] }}>
            <LionFigure outline={OUTLINE} accent={c.primary} light={art.crestColor[1]} />
          </g>
        )}
        {s === 'badger' && (
          <g transform="translate(240 31) scale(1.06)" style={{ color: '#d7a04a' }}>
            <BadgerFigure outline={OUTLINE} dark="#3a2713" light="#fff0cf" accent="#1a120c" />
          </g>
        )}
        {s === 'raven' && (
          <g transform="translate(241 -5) scale(0.98)" style={{ color: art.crestColor[1] }}>
            <RavenFigure outline={OUTLINE} light="#fff1cf" />
          </g>
        )}
        {s === 'snake' && (
          <g transform="translate(259 7) scale(0.85)" style={{ color: art.crestColor[0] }}>
            <SerpentFigure outline={OUTLINE} light="#ffffff" tongue="#f08a78" />
          </g>
        )}
      </g>

      {/* Торсе — витой жгут из цветов дома (поверх основания нашлемника) */}
      <g>
        {Array.from({ length: 8 }).map((_, i) => {
          const x = 254 + i * 12.4;
          const up = i % 2 === 0;
          return (
            <g key={i} transform={`translate(${x} ${119 + (up ? -3 : 3)}) rotate(${up ? -22 : 22})`}>
              <rect x="-8.5" y="-13" width="17" height="26" rx="8" fill={up ? url('gold') : i % 4 === 1 ? c.soft : c.primary} stroke={OUTLINE} strokeWidth="3.4" />
              <path d="M -3 -8 Q 2 -3 -3 4" fill="none" stroke="#fff6dc" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
            </g>
          );
        })}
      </g>

      {/* ================= ДЕВИЗНАЯ ЛЕНТА ================= */}
      {motto && (
        <g>
          {/* Хвосты ленты */}
          <path d="M 96 670 L 34 656 L 52 692 L 30 728 L 108 712 Z" fill={url('tail')} stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
          <path d="M 504 670 L 566 656 L 548 692 L 570 728 L 492 712 Z" fill={url('tail')} stroke={OUTLINE} strokeWidth="5" strokeLinejoin="round" />
          <path d="M 96 670 L 60 663 M 504 670 L 540 663" stroke="#fff3cf" strokeOpacity="0.25" strokeWidth="4" />
          {/* Основная лента */}
          <path
            d="M 78 668 Q 300 648 522 668 L 512 716 Q 300 696 88 716 Z"
            fill={url('ribbon')}
            stroke={OUTLINE}
            strokeWidth="5"
            strokeLinejoin="round"
          />
          <path d="M 92 676 Q 300 658 508 676" fill="none" stroke="#fff8e6" strokeOpacity="0.65" strokeWidth="3" />
          <path d="M 96 710 Q 300 692 504 710" fill="none" stroke="#6b4420" strokeOpacity="0.35" strokeWidth="3" />
          <text
            x="300"
            y="699"
            textAnchor="middle"
            fontFamily="'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, 'Times New Roman', serif"
            fontStyle="italic"
            fontWeight="700"
            fontSize="35"
            fill="#3a1c0e"
          >
            {motto}
          </text>
          <circle cx="101" cy="691" r="5" fill={c.primary} stroke={OUTLINE} strokeWidth="2.2" />
          <circle cx="499" cy="691" r="5" fill={c.primary} stroke={OUTLINE} strokeWidth="2.2" />
        </g>
      )}
    </svg>
  );
}
