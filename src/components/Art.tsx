import { useId, type ReactNode } from 'react';
import type { Chest, House, HouseColors, Item, ItemType, Wand } from '@shared/types';
import { cx } from './Ui';

// Оригинальная векторная графика академии: гербы домов, палочки, предметы, сундуки.
// Ничего не заимствовано из чужих франшиз — только чистые SVG-формы.

function fourPointStar(cx: number, cy: number, r: number): string {
  const k = r * 0.2;
  return `M ${cx} ${cy - r} Q ${cx + k} ${cy - k} ${cx + r} ${cy} Q ${cx + k} ${cy + k} ${cx} ${cy + r} Q ${cx - k} ${cy + k} ${cx - r} ${cy} Q ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
}

// ---------- Символы домов (система координат 48×48) ----------

export function SymbolGlyph({ symbol, deep }: { symbol: House['symbol']; deep: string }): ReactNode {
  switch (symbol) {
    case 'lion':
      return (
        <>
          {/* Грива */}
          <path d="M24 1.5 C27 1.5 29.5 3.5 30.5 6 C33.5 4.2 37.5 5.2 38.8 8.4 C42.4 8.6 45 11.8 44 15.4 C47 18.2 46.8 22.8 44.6 25.4 C46.6 28.8 45 33 41.8 34.6 C41.6 38.4 38.6 41.4 34.8 41.4 C33.6 44.6 30.4 46.6 27.2 45.4 C25.4 47.6 22.6 47.6 20.8 45.4 C17.6 46.6 14.4 44.6 13.2 41.4 C9.4 41.4 6.4 38.4 6.2 34.6 C3 33 1.4 28.8 3.4 25.4 C1.2 22.8 1 18.2 4 15.4 C3 11.8 5.6 8.6 9.2 8.4 C10.5 5.2 14.5 4.2 17.5 6 C18.5 3.5 21 1.5 24 1.5 Z" />
          {/* Уши */}
          <path d="M13.5 15.5 Q11.5 10 17 10.5 Q19.5 11 19.5 14.5 Z" fill={deep} fillOpacity="0.82" />
          <path d="M34.5 15.5 Q36.5 10 31 10.5 Q28.5 11 28.5 14.5 Z" fill={deep} fillOpacity="0.82" />
          {/* Морда */}
          <circle cx="24" cy="25" r="12.2" fill={deep} fillOpacity="0.82" />
          {/* Глаза */}
          <circle cx="19" cy="22.5" r="2" fill="#fff6e2" />
          <circle cx="29" cy="22.5" r="2" fill="#fff6e2" />
          <circle cx="19.4" cy="22.7" r="0.9" fill={deep} />
          <circle cx="28.6" cy="22.7" r="0.9" fill={deep} />
          {/* Мордочка */}
          <path d="M19.2 28 Q24 25.2 28.8 28 Q28 33 24 35.2 Q20 33 19.2 28 Z" fill="#fff6e2" fillOpacity="0.92" />
          <path d="M22 28.6 L26 28.6 L24 31 Z" fill={deep} />
          <path d="M24 31 V33 M24 33 Q22 35 20.2 33.6 M24 33 Q26 35 27.8 33.6" fill="none" stroke={deep} strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    case 'badger':
      return (
        <>
          {/* Уши */}
          <circle cx="11.5" cy="12" r="5.6" />
          <circle cx="36.5" cy="12" r="5.6" />
          <circle cx="11.5" cy="12" r="2.6" fill={deep} fillOpacity="0.65" />
          <circle cx="36.5" cy="12" r="2.6" fill={deep} fillOpacity="0.65" />
          {/* Голова */}
          <path d="M24 5 C31 5 37 8 40 14 C43 19.5 43 27 40.8 33 C37.8 40.5 31.6 45.5 24 45.5 C16.4 45.5 10.2 40.5 7.2 33 C5 27 5 19.5 8 14 C11 8 17 5 24 5 Z" />
          {/* Тёмные полосы через глаза */}
          <path d="M15.4 9.6 C18 13 19.2 19 18.4 25.4 C17.8 29.6 16.8 32.6 18.6 35.8 C14.2 33.4 11.4 28 11 22 C10.8 16.6 12.4 12.4 15.4 9.6 Z" fill={deep} fillOpacity="0.82" />
          <path d="M32.6 9.6 C30 13 28.8 19 29.6 25.4 C30.2 29.6 31.2 32.6 29.4 35.8 C33.8 33.4 36.6 28 37 22 C37.2 16.6 35.6 12.4 32.6 9.6 Z" fill={deep} fillOpacity="0.82" />
          {/* Глаза */}
          <circle cx="18.8" cy="23.4" r="1.9" fill="#fff6e2" />
          <circle cx="29.2" cy="23.4" r="1.9" fill="#fff6e2" />
          <circle cx="18.8" cy="23.4" r="0.9" fill={deep} />
          <circle cx="29.2" cy="23.4" r="0.9" fill={deep} />
          {/* Нос и морда */}
          <ellipse cx="24" cy="35.4" rx="3.4" ry="2.4" fill={deep} />
          <path d="M24 37.8 V40.4 M24 40.4 Q21.6 42.4 19.6 40.8 M24 40.4 Q26.4 42.4 28.4 40.8" fill="none" stroke={deep} strokeWidth="1.2" strokeLinecap="round" />
        </>
      );
    case 'raven':
      return (
        <>
          {/* Силуэт ворона: голова, клюв, тело, хвост */}
          <path d="M25.5 4.5 C31.5 4.5 35.8 8.6 35.8 14.4 C35.8 17.4 34.4 19.8 32.4 21.6 C38.2 23.8 41.8 29.8 40.8 36.8 C40 42 35.6 45.6 30.2 45.6 L39.6 47.8 L24.4 44.8 C17 44.8 10.6 40.6 9.4 33.4 C8.4 27.4 11.4 22.2 16.4 19.6 C14.6 17.6 13.8 15.4 14.2 12.6 L4.6 14.8 L13.8 8.4 C16 5.8 20.2 4.5 25.5 4.5 Z" />
          <circle cx="25.2" cy="12.8" r="2" fill={deep} />
          <circle cx="25.7" cy="12.2" r="0.7" fill="#fff6e2" />
          <path d="M17.4 25 C24.6 24.6 31.4 28.6 34.8 35.6 M16 30.6 C21.6 31.4 26.6 35 28.8 40.6 M22.6 21.6 C27 22.2 30.8 24.8 33 28.6" fill="none" stroke={deep} strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
    case 'snake':
      return (
        <>
          {/* Тело змеи S-образной спиралью */}
          <path d="M15.6 8.6 C15.6 4.8 19.8 2.8 23.6 4.8 C27 6.6 28 10.4 26.6 13.8 C25.4 16.8 22.2 18.2 19.2 19.6 C15.2 21.4 13.4 24 16.4 26.4 C20.6 29.6 29.8 29.8 36.2 32.8 C41.6 35.4 43.6 40.4 40.2 44 C36.4 47.8 26.8 47 19 45.4 C13.2 44.2 8.6 42 6.4 39.8 C12.4 41.6 21.2 42.8 28.4 41.6 C33.6 40.6 35 37.8 31.4 35.8 C26 33 17.6 31.8 11.6 27 C7.4 23.4 7 17.2 10.6 13 C12 11.4 13.6 10.4 15.6 9.4 Z" />
          <circle cx="20.6" cy="8.4" r="1.8" fill={deep} />
          <circle cx="21" cy="7.9" r="0.6" fill="#fff6e2" />
          <path d="M14 8.6 L6 6.8 M6 6.8 L3 8.2 M6 6.8 L3.6 4.4" fill="none" stroke={deep} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M34.6 34.4 Q35.8 37 34 39.6 M29.4 32.8 Q30.6 35.2 29 37.6 M22.6 30.2 Q23.8 32.4 22.2 34.4" fill="none" stroke={deep} strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
        </>
      );
  }
}

const FALLBACK_COLORS: HouseColors = { primary: '#E8B86A', soft: '#F6D9A4', deep: '#3B2A18' };

interface HouseCrestProps {
  house?: House;
  colors?: HouseColors;
  symbol?: House['symbol'];
  latinMotto?: string;
  size?: number;
  className?: string;
  /** Лента с девизом под щитом. По умолчанию показывается на крупных гербах. */
  banner?: boolean;
}

/**
 * Герб факультета: геральдический щит с пояском и тремя звёздами, фигурой-символом
 * и лентой с латинским девизом. Форма щита и оформление — оригинальные.
 */
export function HouseCrest({ house, colors, symbol, latinMotto, size = 64, className, banner }: HouseCrestProps) {
  const c = house?.colors ?? colors ?? FALLBACK_COLORS;
  const s = house?.symbol ?? symbol ?? 'lion';
  const motto = latinMotto ?? house?.latinMotto ?? '';
  const withBanner = banner ?? (size >= 84 && motto.length > 0);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const viewBox = withBanner ? '0 0 100 114' : '0 0 100 94';
  const height = Math.round((size * (withBanner ? 114 : 94)) / 100);
  return (
    <svg width={size} height={height} viewBox={viewBox} className={cx('crest', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`crest-bg-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c.primary} />
          <stop offset="100%" stopColor={c.deep} />
        </linearGradient>
        <linearGradient id={`crest-fg-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
          <stop offset="100%" stopColor={c.soft} />
        </linearGradient>
        <linearGradient id={`crest-ribbon-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fbf1dc" />
          <stop offset="100%" stopColor={c.soft} />
        </linearGradient>
      </defs>

      {/* Щит */}
      <path
        d="M50 3 L91 15.5 V48 C91 68.5 73 82.5 50 90.5 C27 82.5 9 68.5 9 48 V15.5 Z"
        fill={`url(#crest-bg-${uid})`}
        stroke={c.soft}
        strokeOpacity="0.7"
        strokeWidth="1.8"
      />
      <path
        d="M50 8.6 L86 19.6 V47.4 C86 64.8 70.6 77.4 50 84.8 C29.4 77.4 14 64.8 14 47.4 V19.6 Z"
        fill="none"
        stroke={c.soft}
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      {/* Поясок с тремя звёздами */}
      <path d="M50 8.6 L86 19.6 V31.5 H14 V19.6 Z" fill={c.deep} fillOpacity="0.42" />
      <path d="M14 31.5 H86" stroke={c.soft} strokeOpacity="0.55" strokeWidth="1" />
      <path d={fourPointStar(31, 22.6, 3.5)} fill="#fff6e2" />
      <path d={fourPointStar(50, 20.2, 4.3)} fill="#fff6e2" />
      <path d={fourPointStar(69, 22.6, 3.5)} fill="#fff6e2" />
      {/* Фигура факультета */}
      <g transform="translate(26.5 35) scale(0.98)" fill={`url(#crest-fg-${uid})`}>
        <SymbolGlyph symbol={s} deep={c.deep} />
      </g>

      {/* Лента с девизом */}
      {withBanner && (
        <g>
          <path d="M17 94 L4 94 L10 101 L4 108 L20 108 Z" fill={c.primary} />
          <path d="M83 94 L96 94 L90 101 L96 108 L80 108 Z" fill={c.primary} />
          <path
            d="M13 92.5 Q50 84.5 87 92.5 L82.5 104.5 Q50 97.5 17.5 104.5 Z"
            fill={`url(#crest-ribbon-${uid})`}
            stroke={c.soft}
            strokeOpacity="0.6"
            strokeWidth="0.8"
          />
          <text
            x="50"
            y="100.2"
            textAnchor="middle"
            fontFamily="'Cormorant Garamond', Georgia, 'Times New Roman', serif"
            fontWeight="700"
            fontStyle="italic"
            fontSize="9"
            fill={c.deep}
          >
            {motto}
          </text>
        </g>
      )}
    </svg>
  );
}

/**
 * G1 3D game-art crest for in-game surfaces. The original HouseCrest remains
 * available for legacy share-card SVG rendering.
 */
export function GameCrest({
  house,
  slug,
  size = 64,
  className,
}: {
  house?: Pick<House, 'slug' | 'name'> | null;
  slug?: House['slug'];
  size?: number;
  className?: string;
}) {
  const houseSlug = house?.slug ?? slug;
  if (!houseSlug) return null;
  const houseName = house?.name ?? houseSlug;
  const assetByHouse: Record<House['slug'], string> = {
    vspolokh: 'ardenor',
    korney: 'terranor',
    zerkala: 'astrovin',
    tumana: 'morveyn',
  };
  return (
    <img
      src={`/game-crests/${assetByHouse[houseSlug]}.webp`}
      width={Math.round((size * 896) / 1152)}
      height={size}
      className={cx('game-crest', className)}
      alt={`Герб дома ${houseName}`}
      loading="lazy"
      decoding="async"
    />
  );
}

/** Силуэт замка академии — фоновое украшение экрана письма. */
export function CastleSilhouette({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 360 200" className={cx('castle-art', className)} aria-hidden="true" preserveAspectRatio="xMidYMax meet">
      <g fill="currentColor">
        {/* Центральная башня */}
        <path d="M168 96 L180 62 L192 96 Z" />
        <rect x="168" y="94" width="24" height="106" />
        <rect x="160" y="104" width="8" height="12" />
        <rect x="192" y="104" width="8" height="12" />
        {/* Левая башня */}
        <path d="M104 112 L116 80 L128 112 Z" />
        <rect x="105" y="110" width="22" height="90" />
        <path d="M72 132 L82 106 L92 132 Z" />
        <rect x="74" y="130" width="16" height="70" />
        {/* Правая башня */}
        <path d="M232 112 L244 80 L256 112 Z" />
        <rect x="233" y="110" width="22" height="90" />
        <path d="M268 132 L278 106 L288 132 Z" />
        <rect x="270" y="130" width="16" height="70" />
        {/* Стены и холм */}
        <rect x="90" y="146" width="180" height="54" />
        <rect x="88" y="140" width="10" height="10" />
        <rect x="112" y="140" width="10" height="10" />
        <rect x="238" y="140" width="10" height="10" />
        <rect x="262" y="140" width="10" height="10" />
        <path d="M0 200 C40 176 90 170 130 184 C180 164 240 168 290 186 C320 178 345 186 360 194 V200 Z" />
        {/* Окна-огоньки */}
      </g>
      <g fill="#ffd892" opacity="0.85">
        <rect x="177" y="108" width="6" height="10" rx="3" />
        <rect x="113" y="122" width="5" height="9" rx="2.5" />
        <rect x="241" y="122" width="5" height="9" rx="2.5" />
        <rect x="150" y="162" width="6" height="12" rx="3" />
        <rect x="204" y="162" width="6" height="12" rx="3" />
        <rect x="79" y="146" width="4" height="8" rx="2" />
        <rect x="276" y="146" width="4" height="8" rx="2" />
      </g>
    </svg>
  );
}

/** Восковая печать с компасом — для письма-приглашения. */
export function WaxSeal({ size = 58, className }: { size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={cx('wax-seal', className)} aria-hidden="true">
      <defs>
        <radialGradient id={`seal-${uid}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor="#a8452f" />
          <stop offset="55%" stopColor="#7d2a1e" />
          <stop offset="100%" stopColor="#4c1710" />
        </radialGradient>
      </defs>
      <path
        d="M32 2 C37 4 41 3 45 6 C49 9 54 10 56 15 C59 19 62 23 61 28 C63 33 62 38 60 42 C59 47 56 51 52 54 C48 58 44 59 39 61 C35 63 29 63 25 61 C20 59 16 58 12 54 C8 51 5 47 4 42 C2 38 1 33 3 28 C2 23 5 19 8 15 C10 10 15 9 19 6 C23 3 27 4 32 2 Z"
        fill={`url(#seal-${uid})`}
        stroke="#3a110c"
        strokeWidth="1.2"
      />
      <circle cx="32" cy="32" r="21" fill="none" stroke="#e7a987" strokeOpacity="0.55" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="18" fill="none" stroke="#e7a987" strokeOpacity="0.3" strokeWidth="0.8" strokeDasharray="1.5 3" />
      <path d={fourPointStar(32, 32, 14)} fill="#f1c3a4" />
      <path d={fourPointStar(32, 32, 6)} fill="#7d2a1e" transform="rotate(45 32 32)" />
      <circle cx="32" cy="32" r="2.4" fill="#f1c3a4" />
    </svg>
  );
}

// ---------- Палочка ----------

const WAND_ASSETS: Record<string, string> = {
  'rowan-spark': 'rowan-spark',
  'willow-moon': 'willow-moon',
  'cedar-lantern': 'cedar-lantern',
  'juniper-wind': 'juniper-wind',
  'alder-tide': 'alder-tide',
  'ash-star': 'ash-star',
  'birch-sun': 'birch-sun',
  'maple-bell': 'maple-bell',
  'wand-birch': 'birch-sun',
  'wand-emerald': 'wand-emerald',
  'wand-sunfeather': 'wand-sunfeather',
  'wand-dawn': 'wand-dawn',
};

export function wandAssetPath(id?: string): string | undefined {
  const asset = id ? WAND_ASSETS[id] : undefined;
  return asset ? `/wands/${asset}.webp` : undefined;
}

export function WandArt({
  wand,
  size = 132,
  className,
}: {
  wand: Pick<Wand, 'color'> & Partial<Pick<Wand, 'id'>>;
  size?: number;
  className?: string;
}) {
  const assetPath = wandAssetPath(wand.id);
  if (assetPath) {
    return (
      <img
        src={assetPath}
        width={size}
        height={size}
        className={cx('wand-art wand-art--asset', className)}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
      />
    );
  }
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={cx('wand-art', className)} aria-hidden="true">
      <defs>
        <radialGradient id={`wand-glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={wand.color} stopOpacity="0.55" />
          <stop offset="55%" stopColor={wand.color} stopOpacity="0.16" />
          <stop offset="100%" stopColor={wand.color} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`wand-shaft-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3a2f4d" />
          <stop offset="45%" stopColor={wand.color} />
          <stop offset="100%" stopColor="#fff3dc" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="60" r="58" fill={`url(#wand-glow-${uid})`} />
      <circle cx="60" cy="60" r="44" fill="none" stroke={wand.color} strokeOpacity="0.25" strokeDasharray="2 7" />
      <g transform="rotate(42 60 60)">
        <rect x="56" y="16" width="8" height="88" rx="4" fill={`url(#wand-shaft-${uid})`} />
        <rect x="54" y="76" width="12" height="30" rx="6" fill="#231d38" stroke={wand.color} strokeOpacity="0.7" strokeWidth="1.2" />
        <path d={fourPointStar(60, 14, 10)} fill="#fff6e2" />
      </g>
      <path d={fourPointStar(96, 24, 7)} fill={wand.color} />
      <path d={fourPointStar(26, 38, 5)} fill="#fff3dc" opacity="0.9" />
      <path d={fourPointStar(88, 54, 4)} fill={wand.color} opacity="0.8" />
      <circle cx="20" cy="78" r="2.2" fill={wand.color} opacity="0.7" />
    </svg>
  );
}

// ---------- Предметы гардероба ----------

export function ItemGlyph({ type, phoenix, className }: { type: ItemType; phoenix?: boolean; className?: string }) {
  switch (type) {
    case 'mantle':
      return (
        <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
          <path d="M24 5 L39 12 L45 42 L3 42 L9 12 Z" fill="currentColor" />
          <path d="M17 9 L24 21 L31 9" fill="none" stroke="var(--tile-deep, #0b1026)" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M24 21 V42" stroke="var(--tile-deep, #0b1026)" strokeOpacity="0.4" strokeWidth="1.6" />
          <circle cx="24" cy="27" r="2" fill="var(--tile-deep, #0b1026)" fillOpacity="0.55" />
        </svg>
      );
    case 'wand':
      return (
        <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
          <g transform="rotate(42 24 24)">
            <rect x="21" y="8" width="6" height="34" rx="3" fill="currentColor" />
            <rect x="19" y="30" width="10" height="14" rx="5" fill="currentColor" opacity="0.55" />
          </g>
          <path d={fourPointStar(36, 11, 7)} fill="currentColor" />
          <path d={fourPointStar(11, 35, 4)} fill="currentColor" opacity="0.7" />
        </svg>
      );
    case 'broom':
      return (
        <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
          <g transform="rotate(34 24 24)">
            <rect x="20.5" y="4" width="7" height="27" rx="3.5" fill="currentColor" />
            <rect x="18.5" y="2" width="11" height="7" rx="3.5" fill="currentColor" opacity="0.7" />
            <path d="M20.5 30 Q11 35 12 44 Q17 40 21 44 Q24 39 27 44 Q31 40 36 44 Q37 35 27.5 30 Z" fill="currentColor" opacity="0.85" />
            <path d="M17 35 L15 43 M22 34 L22 44 M27 34 L29 44 M31 35 L33 42" stroke="var(--tile-deep, #0b1026)" strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
          </g>
        </svg>
      );
    case 'frame':
      return (
        <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
          <rect x="6" y="6" width="36" height="36" rx="10" fill="none" stroke="currentColor" strokeWidth="4.5" />
          <rect x="15" y="15" width="18" height="18" rx="5" fill="currentColor" fillOpacity="0.3" />
          <path d={fourPointStar(24, 24, 6)} fill="currentColor" />
        </svg>
      );
    case 'pet':
      if (phoenix) {
        return (
          <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
            <path d="M24 4 C27 10 31 12 36 14 C41 16 44 21 44 27 C40 25 36 25 32 27 C35 32 35 38 31 44 C30 38 27 35 24 34 C21 35 18 38 17 44 C13 38 13 32 16 27 C12 25 8 25 4 27 C4 21 7 16 12 14 C17 12 21 10 24 4 Z" fill="currentColor" />
            <path d="M24 18 C26 22 29 25 28 30 C27 34 25 35 24 35 C22 35 20 33 21 30 C22 26 23 22 24 18 Z" fill="var(--tile-deep, #0b1026)" fillOpacity="0.45" />
          </svg>
        );
      }
      return (
        <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
          <ellipse cx="24" cy="32" rx="9" ry="7.5" fill="currentColor" />
          <circle cx="10.5" cy="22" r="4.4" fill="currentColor" />
          <circle cx="18.5" cy="12.5" r="4.6" fill="currentColor" />
          <circle cx="29.5" cy="12.5" r="4.6" fill="currentColor" />
          <circle cx="37.5" cy="22" r="4.4" fill="currentColor" />
        </svg>
      );
  }
}

export function ItemTile({
  item,
  size = 'md',
  className,
}: {
  item: Pick<Item, 'type' | 'rarity' | 'id'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const wandAsset = item.type === 'wand' ? wandAssetPath(item.id) : undefined;
  return (
    <div className={cx('item-tile', `item-tile--${item.rarity}`, `item-tile--${size}`, className)}>
      {wandAsset ? (
        <img className="item-tile__wand" src={wandAsset} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      ) : (
        <ItemGlyph type={item.type} phoenix={item.id === 'pet-phoenix'} />
      )}
    </div>
  );
}

// ---------- Сундуки ----------

export function ChestArt({ chest, size = 92, className }: { chest: Pick<Chest, 'id' | 'accent'>; size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fancy = chest.id !== 'travel';
  return (
    <svg width={size} height={Math.round(size * 0.86)} viewBox="0 0 120 104" className={cx('chest-art', className)} aria-hidden="true">
      <defs>
        <radialGradient id={`chest-glow-${uid}`} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor={chest.accent} stopOpacity="0.45" />
          <stop offset="100%" stopColor={chest.accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`chest-body-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={chest.accent} />
          <stop offset="100%" stopColor="#1a2148" />
        </linearGradient>
        <linearGradient id={`chest-lid-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff3dc" stopOpacity="0.75" />
          <stop offset="100%" stopColor={chest.accent} />
        </linearGradient>
      </defs>
      <ellipse cx="60" cy="58" rx="58" ry="48" fill={`url(#chest-glow-${uid})`} />
      {fancy && (
        <>
          <path d={fourPointStar(18, 30, 7)} fill={chest.accent} opacity="0.85" />
          <path d={fourPointStar(103, 22, 8)} fill="#fff3dc" opacity="0.85" />
          <path d={fourPointStar(98, 64, 4)} fill={chest.accent} opacity="0.7" />
        </>
      )}
      <rect x="20" y="48" width="80" height="40" rx="9" fill={`url(#chest-body-${uid})`} />
      <path d="M20 54 V40 C20 27 35 18 60 18 C85 18 100 27 100 40 V54 Z" fill={`url(#chest-lid-${uid})`} />
      <rect x="20" y="51" width="80" height="5" fill="#0b1026" fillOpacity="0.45" />
      <rect x="29" y="19" width="7" height="69" rx="2" fill="#fff3dc" fillOpacity="0.28" />
      <rect x="84" y="19" width="7" height="69" rx="2" fill="#fff3dc" fillOpacity="0.28" />
      <rect x="55" y="44" width="10" height="18" rx="4" fill="#0b1026" fillOpacity="0.75" />
      <circle cx="60" cy="54" r="8" fill="#fff3dc" />
      <circle cx="60" cy="53" r="2.6" fill="#1a2148" />
      <rect x="59" y="54" width="2" height="5" rx="1" fill="#1a2148" />
      {chest.id === 'stellar' && <path d={fourPointStar(60, 34, 7)} fill="#fff3dc" />}
    </svg>
  );
}

// ---------- Бумажный журавлик, компас, письмо ----------

export function PaperCraneArt({ size = 120, className }: { size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={cx('crane-art', className)} aria-hidden="true">
      <defs>
        <linearGradient id={`crane-a-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fff6e2" />
          <stop offset="100%" stopColor="#e8b86a" />
        </linearGradient>
      </defs>
      <circle cx="60" cy="62" r="52" fill="#e8b86a" fillOpacity="0.08" />
      <circle cx="60" cy="62" r="42" fill="none" stroke="#e8b86a" strokeOpacity="0.3" strokeDasharray="2 7" />
      <g transform="translate(14 12) scale(1.95)" fill={`url(#crane-a-${uid})`}>
        <path d="M22 25 L33 3 L37 27 Z" />
        <path d="M22 25 L7 12 L15 29 Z" />
        <path d="M13 29 L37 27 L30 42 L20 40 Z" />
        <path d="M37 27 L47 20 L42 30 L46 36 L34 34 Z" />
        <path d="M22 25 L37 27 M22 25 L20 40" fill="none" stroke="#7a5a2e" strokeOpacity="0.45" strokeWidth="1.1" />
      </g>
      <path d={fourPointStar(24, 26, 5)} fill="#e8b86a" opacity="0.8" />
      <path d={fourPointStar(100, 88, 4)} fill="#e8b86a" opacity="0.6" />
    </svg>
  );
}

export function CompassArt({ size = 120, className }: { size?: number; className?: string }) {
  const points = Array.from({ length: 8 }, (_, index) => {
    const major = index % 2 === 0;
    const len = major ? 47 : 29;
    const width = major ? 8.5 : 6.5;
    const inner = 60 - len * 0.18;
    return (
      <g key={index} transform={`rotate(${index * 45} 60 60)`}>
        <path d={`M60 ${60 - len} L${60 - width} 60 L60 ${inner} Z`} fill="#f8ead0" />
        <path d={`M60 ${60 - len} L${60 + width} 60 L60 ${inner} Z`} fill="#c9964f" />
      </g>
    );
  });
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={cx('compass-art', className)} aria-hidden="true">
      <circle cx="60" cy="60" r="56" fill="#0b1026" fillOpacity="0.55" />
      <circle cx="60" cy="60" r="55" fill="none" stroke="#e8b86a" strokeOpacity="0.55" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="48" fill="none" stroke="#e8b86a" strokeOpacity="0.25" strokeDasharray="1.5 5" />
      {Array.from({ length: 16 }, (_, index) => (
        <line
          key={index}
          x1="60"
          y1="9"
          x2="60"
          y2={index % 2 === 0 ? '14' : '12'}
          stroke="#e8b86a"
          strokeOpacity="0.6"
          strokeWidth="1.5"
          transform={`rotate(${index * 22.5} 60 60)`}
        />
      ))}
      {points}
      <circle cx="60" cy="60" r="6.5" fill="#e8b86a" />
      <circle cx="60" cy="60" r="2.6" fill="#1a1330" />
    </svg>
  );
}
