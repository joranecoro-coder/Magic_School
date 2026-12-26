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
      width={Math.round((size * 1264) / 1680)}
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
  'thorn-herald': 'thorn-herald',
  'hazel-coal': 'hazel-coal',
  'copper-zenith': 'copper-zenith',
  'birch-sprout': 'birch-sprout',
  'oak-hearth': 'oak-hearth',
  'ebony-dusk': 'ebony-dusk',
  'elder-swan': 'elder-swan',
  'silver-quill': 'silver-quill',
  'night-whisper': 'night-whisper',
  'oak-song': 'oak-song',
  'crimson-bud': 'crimson-bud',
  'silver-shard': 'silver-shard',
  'crimson-feather': 'crimson-feather',
  'hazel-cage': 'hazel-cage',
  'wand-birch': 'birch-sun',
  'wand-emerald': 'wand-emerald',
  'wand-sunfeather': 'wand-sunfeather',
  'wand-dawn': 'wand-dawn',
  'wand-common-willow': 'willow-moon',
  'wand-common-cedar': 'cedar-lantern',
  'wand-common-juniper': 'juniper-wind',
  'wand-rare-rowan': 'rowan-spark',
  'wand-rare-alder': 'alder-tide',
  'wand-rare-maple': 'maple-bell',
  'wand-epic-ash': 'ash-star',
  'wand-epic-mist': 'willow-moon',
  'wand-epic-coral': 'cedar-lantern',
  'wand-mythic-rowan': 'rowan-spark',
  'wand-mythic-ash': 'ash-star',
  'wand-mythic-sun': 'wand-sunfeather',
};

export function wandAssetName(id?: string): string | undefined {
  return id ? WAND_ASSETS[id] : undefined;
}

export function wandAssetPath(id?: string): string | undefined {
  const asset = wandAssetName(id);
  return asset ? `/wands/${asset}.webp` : undefined;
}

// Растровые иллюстрации мётел (прозрачный WebP). Если картинки нет — рисуем SVG-глиф.
const BROOM_ASSETS: Record<string, string> = {
  'broom-starter': 'heather-twig',
  'broom-herald': 'herald-of-dawn',
  'broom-common-ash': 'ash-spark',
  'broom-common-reed': 'reed-wind',
  'broom-azure': 'azure-whirlwind',
  'broom-jade': 'jade-draft',
  'broom-silver': 'silver-flourish',
  'broom-starfall': 'starfall-v2',
  'broom-void': 'dark-comet-v2',
};

export function broomAssetName(id?: string): string | undefined {
  return id ? BROOM_ASSETS[id] : undefined;
}

export function broomAssetPath(id?: string): string | undefined {
  const asset = broomAssetName(id);
  return asset ? `/brooms/${asset}.webp` : undefined;
}

// Растровые иллюстрации артефактов (прозрачный WebP). Если картинки нет — рисуем SVG-глиф.
const ARTIFACT_ASSETS: Record<string, string> = {
  'artifact-compass': 'midnight-compass',
  'artifact-lantern': 'firefly-lantern',
  'artifact-inkwell': 'guiding-yarn',
  'artifact-bell': 'talisman-bell',
  'artifact-sextant': 'sea-sextant',
  'artifact-key': 'warm-doors-key',
  'artifact-feather': 'fair-wind-feather',
  'artifact-mythic-crown': 'midnight-hourglass',
  'artifact-mythic-eye': 'new-breath-stone',
};

export function artifactAssetName(id?: string): string | undefined {
  return id ? ARTIFACT_ASSETS[id] : undefined;
}

export function artifactAssetPath(id?: string): string | undefined {
  const asset = artifactAssetName(id);
  return asset ? `/artifacts/${asset}.webp` : undefined;
}

// Растровые иллюстрации питомцев (прозрачный WebP). Если картинки нет — рисуем SVG-глиф.
const PET_ASSETS: Record<string, string> = {
  'pet-paper-crane': 'paper-crane',
  'pet-heather-toad': 'heather-toad',
  'pet-common-moth': 'pocket-dormouse',
  'pet-common-turtle': 'garden-turtle',
  'pet-ink-weaver': 'ink-weaver',
  'pet-amber-owl': 'amber-owl',
  'pet-gold-griffin': 'midnight-cat',
  'pet-phoenix': 'aurora-phoenix',
  'pet-star-ray': 'mist-fox',
};

export function petAssetPath(id?: string): string | undefined {
  const asset = id ? PET_ASSETS[id] : undefined;
  return asset ? `/pets/${asset}.webp` : undefined;
}

// Растровые иллюстрации гримуаров (прозрачный WebP). Если картинки нет — рисуем SVG-глиф.
const GRIMOIRE_ASSETS: Record<string, string> = {
  'grimoire-primer': 'primer',
  'grimoire-herbs': 'herbs',
  'grimoire-household': 'household',
  'grimoire-potions': 'potions',
  'grimoire-bestiary': 'bestiary',
  'grimoire-transfiguration': 'transfiguration',
  'grimoire-astronomy': 'astronomy',
  'grimoire-chronicle': 'chronicle',
  'grimoire-tales': 'tales',
};

export function grimoireAssetPath(id?: string): string | undefined {
  const asset = id ? GRIMOIRE_ASSETS[id] : undefined;
  return asset ? `/grimoires/${asset}.webp` : undefined;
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

export type ItemGlyphItem = Pick<Item, 'id' | 'type' | 'rarity' | 'color' | 'trim' | 'glyph' | 'variant'>;

/** Символ артефакта в системе координат 48×48 (используется в плитке и на персонаже). */
export function ArtifactGlyphPaths({ item }: { item: ItemGlyphItem }) {
  const accent = item.color ?? '#e8b86a';
  const trim = item.trim ?? '#fff3dc';
  const glyph = item.glyph ?? 'orb';
  if (glyph === 'compass') {
    return (
      <>
        <circle cx="24" cy="24" r="18" fill="none" stroke={accent} strokeWidth="5" />
        <circle cx="24" cy="24" r="12" fill={accent} opacity="0.25" />
        <path d="M24 11 L28 24 L24 37 L20 24 Z" fill={trim} />
        <path d="M24 11 L28 24 L24 24 Z" fill={accent} />
        <circle cx="24" cy="24" r="2.4" fill={trim} />
      </>
    );
  }
  if (glyph === 'lantern') {
    return (
      <>
        <path d="M24 6 Q15 6 15 14" fill="none" stroke={trim} strokeWidth="2.4" strokeLinecap="round" />
        <rect x="16" y="13" width="16" height="5" rx="2.5" fill={trim} />
        <path d="M14 18 H34 L37 34 Q36 42 24 43 Q12 42 11 34 Z" fill={accent} />
        <path d="M18 20 H30 L32 33 Q31 38 24 39 Q17 38 16 33 Z" fill={trim} opacity="0.35" />
        <path d={fourPointStar(24, 29, 7)} fill={trim} />
      </>
    );
  }
  if (glyph === 'inkwell') {
    return (
      <>
        <rect x="14" y="22" width="20" height="18" rx="5" fill={accent} />
        <rect x="18" y="16" width="12" height="7" rx="2.5" fill={trim} />
        <path d="M24 5 Q36 12 32 24 Q28 18 24 17 Q20 18 16 24 Q12 12 24 5 Z" fill={trim} opacity="0.85" />
        <path d="M24 12 V23" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="24" cy="31" r="4" fill={trim} opacity="0.5" />
      </>
    );
  }
  if (glyph === 'yarn') {
    return (
      <>
        <circle cx="23" cy="27" r="14.5" fill={accent} />
        <path
          d="M11 22 Q23 13 35 22 M9.5 29 Q23 20 36.5 29 M12.5 35.5 Q23 28 33.5 35.5 M18 13.5 Q27 25 18.5 39.5 M28 13 Q19 25 28.5 39.5"
          fill="none"
          stroke="#F2D8A4"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.55"
        />
        <path d="M34 32 Q43 31 41.5 20 Q40 12 35 15" fill="none" stroke="#E8C98A" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="42" cy="19" r="3.4" fill={trim} />
        <circle cx="40.8" cy="17.8" r="1.1" fill="#fff" opacity="0.75" />
      </>
    );
  }
  if (glyph === 'bell') {
    return (
      <>
        <path d="M24 8 Q14 8 14 22 Q14 31 9 36 H39 Q34 31 34 22 Q34 8 24 8 Z" fill={accent} />
        <rect x="20" y="5" width="8" height="5" rx="2.5" fill={trim} />
        <path d="M9 36 Q24 42 39 36" fill="none" stroke={trim} strokeWidth="3" strokeLinecap="round" />
        <circle cx="24" cy="41" r="3.5" fill={trim} />
        <path d={fourPointStar(24, 24, 5)} fill={trim} opacity="0.8" />
      </>
    );
  }
  if (glyph === 'key') {
    return (
      <>
        <circle cx="16" cy="17" r="9" fill="none" stroke={accent} strokeWidth="5" />
        <circle cx="16" cy="17" r="3" fill={trim} />
        <path d="M22 24 L40 42 M32 34 L37 29 M37 39 L42 34" stroke={accent} strokeWidth="5" strokeLinecap="round" />
        <path d="M29 31 L33 27" stroke={trim} strokeWidth="2.4" strokeLinecap="round" />
      </>
    );
  }
  if (glyph === 'mirror') {
    return (
      <>
        <ellipse cx="24" cy="19" rx="13" ry="15" fill={accent} />
        <ellipse cx="24" cy="19" rx="8.5" ry="10.5" fill={trim} opacity="0.55" />
        <path d="M19 22 Q24 14 30 17" fill="none" stroke={trim} strokeWidth="2" strokeLinecap="round" />
        <path d="M22 35 L20 43 M26 35 L28 43" stroke={trim} strokeWidth="3.5" strokeLinecap="round" />
      </>
    );
  }
  if (glyph === 'feather') {
    return (
      <>
        <path d="M13 40 Q14 18 36 6 Q40 26 22 36 Q17 39 13 40 Z" fill={accent} />
        <path d="M13 40 L33 12" stroke={trim} strokeWidth="2" strokeLinecap="round" />
        <path d="M22 27 L19 21 M27 21 L25 15 M28 31 L34 29" stroke={trim} strokeWidth="1.5" strokeLinecap="round" opacity="0.75" />
      </>
    );
  }
  if (glyph === 'hourglass') {
    return (
      <>
        <rect x="12" y="6" width="24" height="5" rx="2.5" fill={trim} />
        <rect x="12" y="37" width="24" height="5" rx="2.5" fill={trim} />
        <path d="M16 11 H32 L25 24 L32 37 H16 L23 24 Z" fill={accent} />
        <path d="M24 13 L21 21 H27 Z" fill={trim} opacity="0.8" />
        <path d="M20 34 Q24 28 28 34 Z" fill={trim} opacity="0.8" />
      </>
    );
  }
  if (glyph === 'mask') {
    return (
      <>
        <path d="M7 16 Q24 8 41 16 Q39 33 24 40 Q9 33 7 16 Z" fill={accent} />
        <path d="M13 20 Q19 17 22 22 Q17 26 13 23 Z M35 20 Q29 17 26 22 Q31 26 35 23 Z" fill={trim} />
        <path d={fourPointStar(24, 11, 4)} fill={trim} />
      </>
    );
  }
  if (glyph === 'starmap') {
    return (
      <>
        <path d="M9 12 Q24 8 39 12 V36 Q24 32 9 36 Z" fill={accent} />
        <path d="M9 12 Q17 10 24 12 Q31 10 39 12" fill="none" stroke={trim} strokeWidth="3" strokeLinecap="round" />
        <path d={fourPointStar(18, 22, 4)} fill={trim} />
        <path d={fourPointStar(30, 25, 5)} fill={trim} />
        <circle cx="24" cy="18" r="1.6" fill={trim} />
        <path d="M18 22 L24 18 L30 25" fill="none" stroke={trim} strokeWidth="1" opacity="0.6" strokeDasharray="2 2" />
      </>
    );
  }
  if (glyph === 'crown') {
    return (
      <>
        <path d="M8 34 L11 14 L19 23 L24 8 L29 23 L37 14 L40 34 Z" fill={accent} />
        <rect x="8" y="33" width="32" height="6" rx="3" fill={trim} />
        <circle cx="24" cy="8" r="3" fill={trim} />
        <path d={fourPointStar(24, 25, 5)} fill={trim} />
      </>
    );
  }
  if (glyph === 'eye') {
    return (
      <>
        <path d="M5 24 Q24 7 43 24 Q24 41 5 24 Z" fill={accent} />
        <circle cx="24" cy="24" r="8" fill={trim} />
        <circle cx="24" cy="24" r="4" fill={accent} />
        <circle cx="26" cy="22" r="1.6" fill={trim} />
        <path d={fourPointStar(38, 11, 4)} fill={trim} />
      </>
    );
  }
  if (glyph === 'comet') {
    return (
      <>
        <path d="M10 38 Q20 18 40 8 Q36 26 22 36 Q16 40 10 38 Z" fill={accent} opacity="0.7" />
        <circle cx="15" cy="33" r="9" fill={accent} />
        <circle cx="13" cy="31" r="3.5" fill={trim} opacity="0.8" />
        <path d={fourPointStar(35, 13, 6)} fill={trim} />
      </>
    );
  }
  return (
    <>
      <circle cx="24" cy="27" r="14" fill={accent} />
      <circle cx="24" cy="27" r="9" fill={trim} opacity="0.35" />
      <path d={fourPointStar(24, 27, 7)} fill={trim} />
      <path d="M11 15 Q24 5 37 15" fill="none" stroke={trim} strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

function GrimoireEmblem({ glyph, accent, trim }: { glyph: string; accent: string; trim: string }): ReactNode {
  switch (glyph) {
    case 'book-herbs':
      return (
        <>
          <path d="M16 31 Q21 22 32 14" fill="none" stroke={trim} strokeWidth="2" strokeLinecap="round" />
          <path d="M21 25 Q15 23 15 17 Q21 18 23 23 Z" fill={trim} />
          <path d="M25 21 Q27 14 33 13 Q32 19 27 22 Z" fill={trim} />
          <path d="M28 16 Q31 12 35 12 Q34 15 31 17 Z" fill={trim} opacity="0.8" />
        </>
      );
    case 'book-home':
      return (
        <>
          <path d="M15 22 L24.5 14 L34 22" fill="none" stroke={trim} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="18" y="22" width="13" height="9.5" rx="1.5" fill={trim} fillOpacity="0.85" />
          <rect x="22.5" y="25.5" width="4" height="6" rx="1" fill={accent} />
          <path d="M29 15.5 V11 H32 V18.5" fill={trim} opacity="0.8" />
          <path d="M17 33 H32" stroke={trim} strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />
        </>
      );
    case 'book-potion':
      return (
        <>
          <path d="M21 14 H28 V20 L33 30 Q33.5 33.5 29.5 33.5 H19.5 Q15.5 33.5 16 30 L21 20 Z" fill={trim} fillOpacity="0.9" />
          <path d="M17.5 28 Q24.5 25 31 28 L32 30 Q32.5 32.5 29.5 32.5 H19.5 Q16.5 32.5 17 30 Z" fill={accent} opacity="0.75" />
          <circle cx="22" cy="30" r="1.6" fill={trim} opacity="0.8" />
          <circle cx="27" cy="27.5" r="1.3" fill={trim} opacity="0.8" />
          <rect x="20" y="12" width="9" height="3" rx="1.5" fill={trim} />
        </>
      );
    case 'book-bestiary':
      return (
        <>
          <ellipse cx="24.5" cy="27" rx="6.8" ry="5.6" fill={trim} />
          <ellipse cx="16.5" cy="21" rx="2.6" ry="3.6" fill={trim} transform="rotate(-20 16.5 21)" />
          <ellipse cx="21" cy="16.5" rx="2.5" ry="3.6" fill={trim} transform="rotate(-6 21 16.5)" />
          <ellipse cx="28" cy="16.5" rx="2.5" ry="3.6" fill={trim} transform="rotate(6 28 16.5)" />
          <ellipse cx="32.5" cy="21" rx="2.6" ry="3.6" fill={trim} transform="rotate(20 32.5 21)" />
        </>
      );
    case 'book-transform':
      return (
        <>
          <path d="M16.5 22 A8 8 0 0 1 30 17.5" fill="none" stroke={trim} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M30.5 13.5 L30.5 18.5 L25.5 18.5" fill="none" stroke={trim} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M32.5 25 A8 8 0 0 1 19 29.5" fill="none" stroke={trim} strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18.5 33.5 L18.5 28.5 L23.5 28.5" fill="none" stroke={trim} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d={fourPointStar(24.5, 23.5, 3.5)} fill={trim} />
        </>
      );
    case 'book-stars':
      return (
        <>
          <path d="M16.5 29 L21 21 L27 25 L31.5 16" fill="none" stroke={trim} strokeWidth="1.2" opacity="0.65" strokeDasharray="1.5 2.5" />
          <path d={fourPointStar(16.5, 29, 3.2)} fill={trim} />
          <path d={fourPointStar(21, 21, 3.8)} fill={trim} />
          <path d={fourPointStar(27, 25, 3.2)} fill={trim} />
          <path d={fourPointStar(31.5, 16, 4.4)} fill={trim} />
        </>
      );
    case 'book-chronicle':
      return (
        <>
          <path d="M24.5 15 C19.5 15 18 19 18 23.5 C18 27 16 28.5 14.5 30.5 H34.5 C33 28.5 31 27 31 23.5 C31 19 29.5 15 24.5 15 Z" fill={trim} />
          <circle cx="24.5" cy="33" r="2.2" fill={trim} />
          <path d="M24.5 11.5 V13" stroke={trim} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M17 13 L18.5 14.5 M32 13 L30.5 14.5" stroke={trim} strokeWidth="1.5" strokeLinecap="round" />
          <path d="M20 27.5 Q24.5 29.5 29 27.5" fill="none" stroke={accent} strokeWidth="1.2" opacity="0.6" />
        </>
      );
    case 'book-tales':
      return (
        <>
          <path d="M28.5 14.5 A9 9 0 1 0 29 31.5 A7.5 7.5 0 0 1 28.5 14.5 Z" fill={trim} />
          <path d={fourPointStar(30.5, 18.5, 4)} fill={trim} />
          <circle cx="19" cy="18" r="1.3" fill={trim} opacity="0.8" />
        </>
      );
    case 'book-primer':
    default:
      return (
        <>
          <path d={fourPointStar(24.5, 22, 7)} fill={trim} />
          <path d="M18 30 H31" stroke={trim} strokeWidth="2" strokeLinecap="round" opacity="0.8" />
        </>
      );
  }
}

function GrimoireGlyph({ item, className }: { item: ItemGlyphItem; className?: string }) {
  const accent = item.color ?? 'currentColor';
  const trim = item.trim ?? 'var(--tile-deep, #0b1026)';
  const glyph = item.glyph ?? 'book-primer';
  return (
    <svg viewBox="0 0 48 48" className={cx('item-glyph', 'item-glyph--book', className)} aria-hidden="true">
      <rect x="13" y="8" width="29" height="34" rx="3" fill={trim} />
      <path d="M18 14 H37 M18 18 H37 M18 22 H33" stroke={accent} strokeOpacity="0.35" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="7.5" y="5" width="29" height="36" rx="4.5" fill={accent} />
      <rect x="7.5" y="5" width="6" height="36" rx="3" fill="#000" fillOpacity="0.18" />
      <rect x="16" y="9.5" width="17" height="27" rx="2.5" fill="none" stroke={trim} strokeOpacity="0.55" strokeWidth="1.2" />
      <path d="M9 11 V35" stroke={trim} strokeOpacity="0.45" strokeWidth="1.1" strokeLinecap="round" />
      <rect x="35" y="11" width="3" height="26" rx="1.5" fill="#fff" fillOpacity="0.18" />
      <path d="M30 5 V13 L27.5 11.2 L25 13 V5 Z" fill={trim} />
      <GrimoireEmblem glyph={glyph} accent={accent} trim={trim} />
    </svg>
  );
}

export function ItemGlyph({ item, className }: { item: ItemGlyphItem; className?: string }) {
  const accent = item.color ?? 'currentColor';
  const trim = item.trim ?? 'var(--tile-deep, #0b1026)';
  const variant = ((item.variant ?? 1) - 1) % 4;
  if (item.type === 'grimoire') {
    return <GrimoireGlyph item={item} className={className} />;
  }
  if (item.type === 'wand') {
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
  }
  if (item.type === 'artifact') {
    return (
      <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
        <ArtifactGlyphPaths item={item} />
      </svg>
    );
  }
  if (item.type === 'broom') {
    return (
      <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
        <g transform={`rotate(${26 + variant * 4} 24 24)`}>
          <rect x="20.5" y="4" width="7" height="27" rx="3.5" fill="currentColor" />
          <rect x="18.5" y="2" width="11" height="7" rx="3.5" fill={accent} />
          {variant === 0 && <path d="M20.5 30 Q11 35 12 44 Q17 40 21 44 Q24 39 27 44 Q31 40 36 44 Q37 35 27.5 30 Z" fill="currentColor" opacity="0.9" />}
          {variant === 1 && <path d="M21 30 Q8 33 7 45 Q15 39 20 45 Q24 39 28 45 Q33 39 41 45 Q40 33 27 30 Z" fill="currentColor" opacity="0.9" />}
          {variant === 2 && <path d="M22 30 Q13 37 14 44 L22 41 L24 45 L26 41 L34 44 Q35 37 26 30 Z" fill="currentColor" opacity="0.9" />}
          {variant === 3 && <path d="M20.5 30 Q4 34 4 43 Q11 39 16 44 Q20 40 24 45 Q28 40 32 44 Q37 39 44 43 Q44 34 27.5 30 Z" fill="currentColor" opacity="0.9" />}
          <path d="M18 35 L16 43 M23 34 L23 44 M28 34 L30 44 M32 36 L34 42" stroke={trim} strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 48 48" className={cx('item-glyph', className)} aria-hidden="true">
      <PetGlyphPaths item={item} />
    </svg>
  );
}

/** Символ питомца в системе координат 48×48 (плитка, сцена и персонаж). */
export function PetGlyphPaths({ item }: { item: ItemGlyphItem }) {
  const accent = item.color ?? 'currentColor';
  const glyph = item.glyph ?? '';
  const bird = glyph === 'crane' || glyph === 'swallow' || glyph === 'sparrow' || glyph === 'owl' || glyph === 'phoenix' || glyph === 'griffin';
  if (glyph === 'phoenix') {
    return (
      <>
        <path d="M24 4 C27 10 31 12 36 14 C41 16 44 21 44 27 C40 25 36 25 32 27 C35 32 35 38 31 44 C30 38 27 35 24 34 C21 35 18 38 17 44 C13 38 13 32 16 27 C12 25 8 25 4 27 C4 21 7 16 12 14 C17 12 21 10 24 4 Z" fill="currentColor" />
        <path d="M24 18 C26 22 29 25 28 30 C27 34 25 35 24 35 C22 35 20 33 21 30 C22 26 23 22 24 18 Z" fill={accent} />
      </>
    );
  }
  if (bird) {
    return glyph === 'owl' ? (
      <>
        <path d="M10 16 Q6 8 13 10 L18 14 Q24 10 30 14 L35 10 Q42 8 38 16 Q42 24 38 33 Q34 41 24 41 Q14 41 10 33 Q6 24 10 16 Z" fill="currentColor" />
        <circle cx="18" cy="24" r="5" fill={accent} /><circle cx="30" cy="24" r="5" fill={accent} />
        <circle cx="18" cy="24" r="2" fill="var(--tile-deep,#0b1026)" /><circle cx="30" cy="24" r="2" fill="var(--tile-deep,#0b1026)" />
        <path d="M24 28 L21 33 H27 Z" fill={accent} />
      </>
    ) : (
      <>
        <path d="M24 22 Q14 6 3 12 Q12 18 16 26 Q7 26 2 34 Q14 30 24 30 Q34 30 46 34 Q41 26 32 26 Q36 18 45 12 Q34 6 24 22 Z" fill="currentColor" />
        <ellipse cx="24" cy="28" rx="6" ry="10" fill={accent} />
        <path d="M24 38 L20 46 M24 38 L28 46" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
      </>
    );
  }
  if (glyph === 'fox' || glyph === 'griffin') {
    return (
      <>
        <path d="M6 10 L16 18 Q24 14 32 18 L42 10 L40 28 Q35 39 24 42 Q13 39 8 28 Z" fill="currentColor" />
        <path d="M13 9 L17 18 L9 17 Z M35 9 L31 18 L39 17 Z" fill={accent} />
        <circle cx="18" cy="27" r="2.2" fill="var(--tile-deep,#0b1026)" /><circle cx="30" cy="27" r="2.2" fill="var(--tile-deep,#0b1026)" />
        <path d="M24 31 L20 35 H28 Z" fill={accent} />
      </>
    );
  }
  if (glyph === 'salamander' || glyph === 'serpent' || glyph === 'dragon') {
    return (
      <>
        <path d="M8 35 C13 22 22 22 27 29 C32 36 38 33 37 22" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
        <circle cx="36" cy="17" r="7" fill="currentColor" />
        <circle cx="39" cy="15" r="1.6" fill="var(--tile-deep,#0b1026)" />
        <path d="M10 34 L3 41 M17 30 L13 40" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        {glyph === 'dragon' && <path d="M27 27 Q38 8 44 18 Q36 20 37 31 Z" fill={accent} />}
      </>
    );
  }
  if (glyph === 'turtle') {
    return (
      <>
        <ellipse cx="15" cy="18" rx="5" ry="6" fill="currentColor" /><ellipse cx="33" cy="18" rx="5" ry="6" fill="currentColor" />
        <ellipse cx="24" cy="27" rx="15" ry="11" fill="currentColor" />
        <path d="M24 16 V38 M15 20 Q24 28 33 20 M13 29 Q24 24 35 29" fill="none" stroke={accent} strokeWidth="2" />
        <path d="M16 38 L12 44 M32 38 L36 44" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      </>
    );
  }
  if (glyph === 'frog') {
    return (
      <>
        <circle cx="15" cy="16" r="7" fill="currentColor" /><circle cx="33" cy="16" r="7" fill="currentColor" />
        <ellipse cx="24" cy="29" rx="16" ry="13" fill="currentColor" />
        <circle cx="15" cy="16" r="3" fill={accent} /><circle cx="33" cy="16" r="3" fill={accent} />
        <path d="M16 32 Q24 38 32 32" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
      </>
    );
  }
  if (glyph === 'seahorse') {
    return (
      <>
        <path d="M27 8 Q16 8 17 19 Q18 26 25 27 Q34 29 32 37 Q30 42 23 42 Q18 42 17 46" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
        <path d="M25 13 L14 9 M26 18 L14 20" stroke={accent} strokeWidth="3" strokeLinecap="round" />
        <circle cx="25" cy="13" r="1.7" fill="var(--tile-deep,#0b1026)" />
      </>
    );
  }
  if (glyph === 'moth') {
    return (
      <>
        <path d="M24 24 Q6 4 4 22 Q8 31 24 27 Z M24 24 Q42 4 44 22 Q40 31 24 27 Z" fill="currentColor" />
        <path d="M24 25 Q11 33 10 42 Q20 37 24 30 Z M24 25 Q37 33 38 42 Q28 37 24 30 Z" fill={accent} opacity="0.8" />
        <rect x="22.5" y="15" width="3" height="22" rx="1.5" fill={accent} />
        <path d="M23 16 Q19 9 15 8 M25 16 Q29 9 33 8" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </>
    );
  }
  if (glyph === 'spider') {
    return (
      <>
        <path
          d="M24 26 L9 16 M24 26 L6 23 M24 26 L7 34 M24 26 L13 41 M24 26 L39 16 M24 26 L42 23 M24 26 L41 34 M24 26 L35 41"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <ellipse cx="24" cy="29" rx="10" ry="11" fill="currentColor" />
        <circle cx="24" cy="18" r="6.5" fill="currentColor" />
        <path d={fourPointStar(24, 30, 5)} fill={accent} opacity="0.9" />
        <circle cx="21.5" cy="17" r="1.3" fill={accent} />
        <circle cx="26.5" cy="17" r="1.3" fill={accent} />
        <path d="M18 34 Q24 38 30 34" stroke={accent} strokeWidth="1.4" fill="none" opacity="0.7" />
      </>
    );
  }
  if (glyph === 'dormouse') {
    return (
      <>
        <path d="M10 30 Q6 15 18 12 Q20 4 26 8 Q29 3 33 9 Q42 12 40 26 Q44 38 32 41 Q24 44 16 40 Q10 37 10 30 Z" fill="currentColor" />
        <circle cx="17" cy="18" r="4" fill="currentColor" />
        <circle cx="33" cy="18" r="4" fill="currentColor" />
        <circle cx="17" cy="18" r="2" fill={accent} opacity="0.8" />
        <circle cx="33" cy="18" r="2" fill={accent} opacity="0.8" />
        <circle cx="20" cy="27" r="2.2" fill="var(--tile-deep, #0b1026)" />
        <circle cx="30" cy="27" r="2.2" fill="var(--tile-deep, #0b1026)" />
        <circle cx="20.7" cy="26.3" r="0.8" fill="#fff" />
        <circle cx="30.7" cy="26.3" r="0.8" fill="#fff" />
        <ellipse cx="25" cy="33" rx="2.2" ry="1.6" fill={accent} />
        <path d="M14 39 Q24 43 35 38" fill="none" stroke={accent} strokeWidth="1.4" strokeLinecap="round" opacity="0.75" />
        <path d="M39 32 Q46 33 44 41 Q42 45 36 44" fill="none" stroke={accent} strokeWidth="2.4" strokeLinecap="round" />
      </>
    );
  }
  if (glyph === 'cat') {
    return (
      <>
        <path d="M9 18 L12 5 L21 12 Q24 11 27 12 L36 5 L39 18 Q43 24 41 32 Q38 42 24 44 Q10 42 7 32 Q5 24 9 18 Z" fill="currentColor" />
        <path d="M11 8 L14 15 L18 13 Z M37 8 L34 15 L30 13 Z" fill={accent} />
        <circle cx="17.5" cy="25" r="3.2" fill={accent} />
        <circle cx="30.5" cy="25" r="3.2" fill={accent} />
        <ellipse cx="17.5" cy="25" rx="1" ry="2.4" fill="var(--tile-deep, #0b1026)" />
        <ellipse cx="30.5" cy="25" rx="1" ry="2.4" fill="var(--tile-deep, #0b1026)" />
        <path d="M24 30 L20.5 34 H27.5 Z" fill={accent} />
        <path d="M7 22 L2 20 M7 27 L2 28 M41 22 L46 20 M41 27 L46 28" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M16 36 Q24 40 32 36" fill="none" stroke={accent} strokeWidth="1.4" opacity="0.75" strokeLinecap="round" />
        <path d={fourPointStar(24, 10, 3)} fill={accent} />
      </>
    );
  }
  if (glyph === 'ray') {
    return (
      <>
        <path d="M24 10 Q29 16 44 22 Q38 29 28 28 Q25 35 22 46 Q21 36 20 28 Q10 29 4 22 Q19 16 24 10 Z" fill="currentColor" />
        <path d="M24 14 V27 M14 24 Q24 21 34 24" fill="none" stroke={accent} strokeWidth="1.6" strokeLinecap="round" opacity="0.8" />
        <circle cx="19" cy="17" r="1.5" fill={accent} />
        <circle cx="29" cy="17" r="1.5" fill={accent} />
        <path d={fourPointStar(39, 10, 4)} fill={accent} />
        <path d={fourPointStar(8, 37, 3)} fill={accent} opacity="0.8" />
      </>
    );
  }
  // Если глиф неизвестен, оставляем милую звезду-спутник.
  return (
    <>
      <path d={fourPointStar(24, 24, 15)} fill="currentColor" />
      <circle cx="38" cy="12" r="4" fill={accent} />
      <circle cx="11" cy="37" r="3" fill={accent} />
    </>
  );
}

export function ItemTile({
  item,
  size = 'md',
  className,
}: {
  item: Pick<Item, 'type' | 'rarity' | 'id'> & Partial<Pick<Item, 'color' | 'trim' | 'glyph' | 'variant'>>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}) {
  const wandAsset = item.type === 'wand' ? wandAssetPath(item.id) : undefined;
  const broomAsset = item.type === 'broom' ? broomAssetPath(item.id) : undefined;
  const artifactAsset = item.type === 'artifact' ? artifactAssetPath(item.id) : undefined;
  const petAsset = item.type === 'pet' ? petAssetPath(item.id) : undefined;
  const grimoireAsset = item.type === 'grimoire' ? grimoireAssetPath(item.id) : undefined;
  return (
    <div className={cx('item-tile', `item-tile--${item.rarity}`, `item-tile--${size}`, className)}>
      {wandAsset ? (
        <img className="item-tile__wand" src={wandAsset} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      ) : broomAsset ? (
        <img className="item-tile__broom" src={broomAsset} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      ) : artifactAsset ? (
        <img className="item-tile__artifact" src={artifactAsset} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      ) : petAsset ? (
        <img className="item-tile__pet" src={petAsset} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      ) : grimoireAsset ? (
        <img className="item-tile__grimoire" src={grimoireAsset} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      ) : (
        <ItemGlyph item={item as ItemGlyphItem} />
      )}
    </div>
  );
}

export function ArtifactArt({ item, className }: { item: ItemGlyphItem; className?: string }) {
  const asset = artifactAssetPath(item.id);
  if (asset) {
    return <img className={cx('artifact-art', className)} src={asset} alt="" aria-hidden="true" loading="lazy" decoding="async" />;
  }
  return <ItemGlyph item={item} className={className} />;
}

export function PetItemArt({ item, className }: { item: ItemGlyphItem; className?: string }) {
  const asset = petAssetPath(item.id);
  if (asset) {
    return <img className={cx('pet-art', className)} src={asset} alt="" aria-hidden="true" loading="lazy" decoding="async" />;
  }
  return <ItemGlyph item={item} className={className} />;
}

export function GrimoireArt({ item, className }: { item: ItemGlyphItem; className?: string }) {
  const asset = grimoireAssetPath(item.id);
  if (asset) {
    return <img className={cx('grimoire-art', className)} src={asset} alt="" aria-hidden="true" loading="lazy" decoding="async" />;
  }
  return <ItemGlyph item={item} className={className} />;
}

// ---------- Сундуки ----------

const CHEST_ASSETS: Record<string, string> = {
  travel: 'travel',
  forged: 'forged',
  star: 'star',
};

export function chestAssetPath(id?: string): string | undefined {
  const asset = id ? CHEST_ASSETS[id] : undefined;
  return asset ? `/chests/${asset}.webp` : undefined;
}

export function ChestArt({ chest, size = 92, className }: { chest: Pick<Chest, 'id' | 'accent'>; size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fancy = chest.id !== 'travel';
  const assetPath = chestAssetPath(chest.id);
  if (assetPath) {
    return (
      <img
        src={assetPath}
        width={size}
        height={size}
        className={cx('chest-art chest-art--asset', className)}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
      />
    );
  }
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
      {chest.id === 'star' && <path d={fourPointStar(60, 34, 7)} fill="#fff3dc" />}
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
