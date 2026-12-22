import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Character, EquipmentSlot, House, Item, PracticeResult, Wand } from '@shared/types';
import { RARITY_META } from '@shared/constants';
import { Character as CharacterArt } from '../components/Character';
import { SymbolGlyph } from '../components/Art';

// Картинка-результат: один и тот же SVG используется для превью и для PNG.
// Шрифты внутри SVG — только системные: при растеризации веб-шрифты не загружаются.

const W = 1080;
const H = 1350;
const GOLD = '#e8b86a';
const GOLD_SOFT = '#f6d9a4';
const INK = '#f4eee2';
const MUTED = '#a9b2cf';
const DISPLAY = "Georgia, 'Times New Roman', serif";
const BODY = "'Trebuchet MS', 'Segoe UI', Arial, sans-serif";

export interface ShareBase {
  playerName: string;
  academyName: string;
  seasonName?: string;
  /** На результате палочки персонаж ещё не выбран — тогда рисуем только палочку. */
  character?: Character | null;
  house?: House | null;
  equipped?: Partial<Record<EquipmentSlot, Item | null>>;
  wandColor?: string;
  dateLabel?: string;
}

export type ShareCardData =
  | (ShareBase & { kind: 'wand'; wand: Wand })
  | (ShareBase & { kind: 'sorting'; house: House })
  | (ShareBase & { kind: 'loot'; item: Item; chestName: string; isDuplicate: boolean; dustGained: number })
  | (ShareBase & { kind: 'practice'; result: PracticeResult });

function star(cx: number, cy: number, r: number): string {
  const k = r * 0.22;
  return `M ${cx} ${cy - r} Q ${cx + k} ${cy - k} ${cx + r} ${cy} Q ${cx + k} ${cy + k} ${cx} ${cy + r} Q ${cx - k} ${cy + k} ${cx - r} ${cy} Q ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
}

function wrap(text: string, maxChars: number, maxLines = 3): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars && current) {
      lines.push(current);
      current = word;
      if (lines.length === maxLines) break;
    } else {
      current = candidate;
    }
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines && words.join(' ').length > lines.join(' ').length) {
    lines[maxLines - 1] = `${lines[maxLines - 1]!.slice(0, Math.max(0, maxChars - 1)).trimEnd()}…`;
  }
  return lines;
}

function Lines({
  text,
  x,
  y,
  size,
  lineHeight,
  maxChars,
  maxLines,
  fill = INK,
  font = DISPLAY,
  weight = 700,
  anchor = 'start',
  opacity = 1,
}: {
  text: string;
  x: number;
  y: number;
  size: number;
  lineHeight: number;
  maxChars: number;
  maxLines?: number;
  fill?: string;
  font?: string;
  weight?: number;
  anchor?: 'start' | 'middle';
  opacity?: number;
}) {
  const lines = wrap(text, maxChars, maxLines);
  return (
    <text x={x} y={y} fontFamily={font} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} opacity={opacity}>
      {lines.map((line, index) => (
        <tspan key={index} x={x} dy={index === 0 ? 0 : lineHeight}>
          {line}
        </tspan>
      ))}
    </text>
  );
}

function ShareItemGlyph({ type, color }: { type: Item['type']; color: string }) {
  switch (type) {
    case 'mantle':
      return (
        <g fill={color}>
          <path d="M60 18 L96 34 L108 118 L12 118 L24 34 Z" />
          <path d="M44 30 L60 60 L76 30" fill="none" stroke="#0b1026" strokeWidth="7" strokeLinejoin="round" opacity="0.55" />
        </g>
      );
    case 'wand':
      return (
        <g>
          <g transform="rotate(42 60 60)">
            <rect x="54" y="26" width="12" height="72" rx="6" fill={color} />
            <rect x="50" y="82" width="20" height="24" rx="10" fill="#2a2140" stroke={color} strokeOpacity="0.7" strokeWidth="2" />
          </g>
          <path d={star(92, 28, 12)} fill="#fff6e2" />
          <path d={star(30, 92, 7)} fill={color} opacity="0.8" />
        </g>
      );
    case 'broom':
      return (
        <g>
          <g transform="translate(28 112) rotate(-28)">
            <rect x="-6" y="-104" width="12" height="108" rx="6" fill={color} />
            <path d="M-6 0 Q-34 20 -28 46 Q-14 34 0 48 Q14 34 28 46 Q34 20 6 0 Z" fill={GOLD_SOFT} opacity="0.9" />
            <rect x="-10" y="-108" width="20" height="18" rx="9" fill={GOLD} />
          </g>
          <path d={star(94, 26, 8)} fill={GOLD} opacity="0.8" />
        </g>
      );
    case 'pet':
      return (
        <g fill={color}>
          <ellipse cx="58" cy="78" rx="24" ry="20" />
          <circle cx="22" cy="50" r="12" />
          <circle cx="42" cy="30" r="13" />
          <circle cx="66" cy="30" r="13" />
          <circle cx="88" cy="50" r="12" />
          <path d={star(96, 92, 9)} fill={GOLD} />
        </g>
      );
    case 'hat':
      return (
        <g>
          <ellipse cx="60" cy="88" rx="48" ry="11" fill={color} />
          <path d="M38 86 L48 26 Q60 14 72 26 L82 86 Z" fill={color} />
          <path d="M44 76 Q60 82 76 76" fill="none" stroke={GOLD_SOFT} strokeWidth="5" />
          <path d="M74 44 Q88 34 90 46 Q82 48 78 56 Z" fill={color} />
        </g>
      );
  }
}

export function ShareCard({ data, portraitDataUrl }: { data: ShareCardData; portraitDataUrl?: string }) {
  const house = data.kind === 'sorting' ? data.house : data.house;
  const accent =
    house?.colors.primary ??
    data.character?.accent ??
    (data.kind === 'wand' ? data.wand.color : data.kind === 'loot' && data.item.type === 'wand' ? data.item.color : data.wandColor) ??
    GOLD;
  const soft = house?.colors.soft ?? GOLD_SOFT;

  let title = '';
  let subtitle = '';
  let badge: ReactNode = null;

  if (data.kind === 'wand') {
    title = data.wand.name;
    subtitle = 'Палочка выбрала меня';
    badge = (
      <g transform="translate(838 132)">
        <circle cx="80" cy="80" r="80" fill={data.wand.color} fillOpacity="0.12" stroke={data.wand.color} strokeOpacity="0.5" strokeWidth="2" />
        <g transform="translate(14 14) scale(1.1)">
          <ShareItemGlyph type="wand" color={data.wand.color} />
        </g>
      </g>
    );
  } else if (data.kind === 'sorting') {
    title = data.character?.portrait ? data.character.name : `Факультет ${data.house.name}`;
    subtitle = data.character?.portrait ? `Ученик факультета ${data.house.name}` : data.house.motto;
    badge = (
      <g transform="translate(846 118)">
        <circle cx="80" cy="80" r="84" fill={data.house.colors.primary} fillOpacity="0.14" />
        <HouseCrestMini house={data.house} size={160} />
      </g>
    );
  } else if (data.kind === 'loot') {
    title = data.item.name;
    subtitle = `${RARITY_META[data.item.rarity].adjective} · ${data.chestName}`;
    badge = (
      <g transform="translate(838 132)">
        <circle cx="80" cy="80" r="80" fill={data.item.color ?? accent} fillOpacity="0.12" stroke={data.item.color ?? accent} strokeOpacity="0.45" strokeWidth="2" />
        <g transform="translate(18 18) scale(1.05)">
          <ShareItemGlyph type={data.item.type} color={data.item.color ?? soft} />
        </g>
      </g>
    );
  } else {
    title = data.result.kind === 'daily' ? 'Практика дня' : 'Большой практикум';
    subtitle = data.result.title;
    const percent = data.result.maxScore > 0 ? data.result.score / data.result.maxScore : 0;
    badge = (
      <g transform="translate(838 126)">
        <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="14" />
        <circle
          cx="80"
          cy="80"
          r="70"
          fill="none"
          stroke={accent}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={`${Math.max(0.001, percent) * 439.8} 439.8`}
          transform="rotate(-90 80 80)"
        />
        <text x="80" y="90" textAnchor="middle" fontFamily={DISPLAY} fontSize="42" fontWeight="700" fill={INK}>
          {data.result.score}
        </text>
        <text x="80" y="112" textAnchor="middle" fontFamily={BODY} fontSize="17" fontWeight="700" fill={MUTED}>
          из {data.result.maxScore}
        </text>
      </g>
    );
  }

  const equipped = { ...(data.equipped ?? {}) };
  if (data.kind === 'loot' && ['hat', 'mantle', 'wand', 'broom', 'pet'].includes(data.item.type)) {
    equipped[data.item.type] = data.item;
  }
  const wandColor = data.kind === 'wand' ? data.wand.color : data.kind === 'loot' && data.item.type === 'wand' ? data.item.color : data.wandColor;

  const stars = Array.from({ length: 54 }, (_, index) => ({
    x: ((index * 173) % 1010) + 34,
    y: ((index * 293) % 1180) + 40,
    r: index % 9 === 0 ? 2.6 : index % 4 === 0 ? 1.7 : 1.1,
    o: 0.18 + (index % 5) * 0.11,
  }));

  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="share-bg" x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0%" stopColor="#0a1028" />
          <stop offset="52%" stopColor="#101838" />
          <stop offset="100%" stopColor="#171335" />
        </linearGradient>
        <radialGradient id="share-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.38" />
          <stop offset="62%" stopColor={accent} stopOpacity="0.1" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="share-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#f6d9a4" />
          <stop offset="55%" stopColor="#e8b86a" />
          <stop offset="100%" stopColor="#b8843c" />
        </linearGradient>
      </defs>

      <rect width={W} height={H} fill="url(#share-bg)" />
      <circle cx="540" cy="660" r="470" fill="url(#share-glow)" />

      {/* Звёзды и тонкие дуги ветров */}
      <g fill="#ffffff">
        {stars.map((s, index) => (
          <circle key={index} cx={s.x} cy={s.y} r={s.r} opacity={s.o} />
        ))}
      </g>
      <g fill="none" stroke={GOLD} strokeOpacity="0.09" strokeWidth="2">
        <circle cx="540" cy="660" r="500" />
        <circle cx="540" cy="660" r="440" strokeDasharray="3 16" />
        <path d="M60 1130 C220 1040 380 1180 540 1090 C700 1000 860 1140 1020 1050" />
        <path d="M60 1190 C220 1100 380 1240 540 1150 C700 1060 860 1200 1020 1110" strokeOpacity="0.05" />
      </g>

      {/* Рамка */}
      <rect x="26" y="26" width={W - 52} height={H - 52} rx="38" fill="none" stroke="url(#share-gold)" strokeOpacity="0.75" strokeWidth="3" />
      <rect x="40" y="40" width={W - 80} height={H - 80} rx="30" fill="none" stroke={GOLD} strokeOpacity="0.22" strokeWidth="1.2" />
      <path d={star(64, 64, 12)} fill={GOLD} opacity="0.85" />
      <path d={star(1016, 64, 12)} fill={GOLD} opacity="0.85" />
      <path d={star(64, 1286, 12)} fill={GOLD} opacity="0.85" />
      <path d={star(1016, 1286, 12)} fill={GOLD} opacity="0.85" />

      {/* Шапка */}
      <text x="90" y="82" fontFamily={BODY} fontSize="23" fontWeight="700" letterSpacing="4" fill={GOLD}>
        {data.academyName.toUpperCase()}
      </text>
      <text x="90" y="112" fontFamily={BODY} fontSize="19" fontWeight="600" letterSpacing="1" fill={MUTED}>
        {data.seasonName ? `Сезон «${data.seasonName}»` : 'Сезон первого звонка'}
      </text>

      {/* Заголовок и значок */}
      <Lines text={title} x={90} y={208} size={58} lineHeight={64} maxChars={data.kind === 'sorting' ? 16 : 18} maxLines={2} />
      <Lines
        text={subtitle}
        x={90}
        y={data.kind === 'sorting' ? 310 : 306}
        size={28}
        lineHeight={34}
        maxChars={26}
        maxLines={2}
        fill={soft}
        font={data.kind === 'sorting' ? DISPLAY : BODY}
        weight={data.kind === 'sorting' ? 600 : 600}
        opacity={0.92}
      />
      {badge}

      {/* Сцена с персонажем */}
      <ellipse cx="540" cy="700" rx="318" ry="300" fill={accent} fillOpacity="0.1" />
      <ellipse cx="540" cy="700" rx="318" ry="300" fill="none" stroke={accent} strokeOpacity="0.24" strokeWidth="1.5" />
      {data.character ? (
        <g transform="translate(315 410)">
          {data.character.portrait && portraitDataUrl ? (
            <image
              href={portraitDataUrl}
              x="0"
              y="0"
              width="450"
              height="578"
              preserveAspectRatio="xMidYMax meet"
            />
          ) : (
            <CharacterArt
              character={data.character}
              house={house}
              equipped={equipped}
              wandColor={wandColor}
              size={450}
              animated={false}
            />
          )}
        </g>
      ) : data.kind === 'wand' ? (
        <g transform="translate(540 690)">
          <circle r="236" fill={data.wand.color} fillOpacity="0.12" />
          <circle r="236" fill="none" stroke={data.wand.color} strokeOpacity="0.38" strokeWidth="2.5" />
          <circle r="206" fill="none" stroke={GOLD} strokeOpacity="0.18" strokeWidth="1.5" strokeDasharray="4 14" />
          <g transform="translate(-276 -276) scale(4.6)">
            <ShareItemGlyph type="wand" color={data.wand.color} />
          </g>
        </g>
      ) : null}

      {/* Нижняя панель */}
      <rect x="70" y="966" width="940" height="262" rx="34" fill="#ffffff" fillOpacity="0.055" stroke={GOLD} strokeOpacity="0.2" />
      <PanelContent data={data} accent={accent} soft={soft} />

      {/* Подпись */}
      <text x="90" y="1284" fontFamily={BODY} fontSize="22" fontWeight="700" fill={INK} opacity="0.9">
        {data.playerName}
      </text>
      <text x="540" y="1284" textAnchor="middle" fontFamily={BODY} fontSize="19" fontWeight="600" fill={MUTED}>
        {data.dateLabel ?? 'Академия Вересковых Башен'}
      </text>
      <text x="990" y="1284" textAnchor="end" fontFamily={BODY} fontSize="19" fontWeight="600" fill={MUTED}>
        {data.dateLabel ? 'Академия Вересковых Башен' : ''}
      </text>
    </svg>
  );
}

function PanelContent({ data, accent, soft }: { data: ShareCardData; accent: string; soft: string }) {
  if (data.kind === 'wand') {
    const facts = [
      ['Древесина', data.wand.wood],
      ['Сердцевина', data.wand.core],
      ['Длина', data.wand.length],
      ['Свойство', data.wand.property],
    ];
    return (
      <g>
        {facts.map(([label, value], index) => {
          const x = 108 + (index % 2) * 460;
          const y = 1022 + Math.floor(index / 2) * 102;
          return (
            <g key={label}>
              <text x={x} y={y} fontFamily={BODY} fontSize="17" fontWeight="700" letterSpacing="2.4" fill={GOLD}>
                {label!.toUpperCase()}
              </text>
              <Lines text={value!} x={x} y={y + 38} size={30} lineHeight={34} maxChars={22} maxLines={1} fill={INK} font={DISPLAY} weight={600} />
            </g>
          );
        })}
      </g>
    );
  }

  if (data.kind === 'sorting') {
    return (
      <g>
        <text x="108" y="1024" fontFamily={BODY} fontSize="17" fontWeight="700" letterSpacing="2.4" fill={GOLD}>
          {data.house.element.toUpperCase()} · {data.house.wind.toUpperCase()}
        </text>
        <text x="108" y="1072" fontFamily={DISPLAY} fontSize="34" fontStyle="italic" fontWeight="600" fill={INK}>
          «{data.house.latinMotto}»
        </text>
        <text x="108" y="1122" fontFamily={BODY} fontSize="25" fontWeight="600" fill={soft}>
          {data.house.traits.join(' · ')}
        </text>
        <text x="108" y="1174" fontFamily={BODY} fontSize="23" fontWeight="500" fill={MUTED}>
          {data.house.symbolName} · {data.house.description.split('.')[0]}.
        </text>
      </g>
    );
  }

  if (data.kind === 'loot') {
    return (
      <g>
        <text x="108" y="1024" fontFamily={BODY} fontSize="17" fontWeight="700" letterSpacing="2.4" fill={GOLD}>
          {RARITY_META[data.item.rarity].label.toUpperCase()} · {data.item.type === 'hat' ? 'ШЛЯПА' : data.item.type === 'broom' ? 'МЕТЛА' : data.item.type === 'mantle' ? 'МАНТИЯ' : data.item.type === 'wand' ? 'ПАЛОЧКА' : 'ПИТОМЕЦ'}
        </text>
        <Lines text={data.item.description} x={108} y={1070} size={27} lineHeight={35} maxChars={40} maxLines={2} fill={INK} font={BODY} weight={500} />
        <text x="108" y="1172" fontFamily={DISPLAY} fontSize="27" fontStyle="italic" fontWeight="600" fill={soft}>
          {data.isDuplicate ? `Дубликат превращён в +${data.dustGained} пыли` : `Новая находка · ${data.chestName}`}
        </text>
      </g>
    );
  }

  const result = data.result;
  const stats: [string, string][] = [
    ['Очки дому', `+${result.pointsAwarded}`],
    ['Верных', `${result.correctCount} из ${result.totalCount}`],
    [result.kind === 'daily' ? 'Игровой день' : 'Неделя', result.gameDay],
  ];
  return (
    <g>
      {stats.map(([label, value], index) => {
        const x = 112 + index * 306;
        return (
          <g key={label}>
            <text x={x} y={1030} fontFamily={BODY} fontSize="17" fontWeight="700" letterSpacing="2" fill={GOLD}>
              {label.toUpperCase()}
            </text>
            <text x={x} y={1082} fontFamily={DISPLAY} fontSize="40" fontWeight="700" fill={index === 0 ? accent : INK}>
              {value}
            </text>
          </g>
        );
      })}
      <text x="112" y="1160" fontFamily={BODY} fontSize="24" fontWeight="500" fill={MUTED}>
        {result.score === result.maxScore ? 'Идеальный результат. Так держать!' : 'Каждая практика делает магию сильнее.'}
      </text>
    </g>
  );
}

function HouseCrestMini({ house, size }: { house: House; size: number }) {
  const c = house.colors;
  return (
    <svg x="0" y="0" width={size} height={Math.round(size * 0.94)} viewBox="0 0 100 94">
      <path
        d="M50 3 L91 15.5 V48 C91 68.5 73 82.5 50 90.5 C27 82.5 9 68.5 9 48 V15.5 Z"
        fill={c.primary}
        stroke={c.soft}
        strokeOpacity="0.7"
        strokeWidth="1.8"
      />
      <path d="M50 8.6 L86 19.6 V31.5 H14 V19.6 Z" fill={c.deep} fillOpacity="0.42" />
      <path d={star(31, 22.6, 3.5)} fill="#fff6e2" />
      <path d={star(50, 20.2, 4.3)} fill="#fff6e2" />
      <path d={star(69, 22.6, 3.5)} fill="#fff6e2" />
      <g transform="translate(26.5 35) scale(0.98)" fill={c.soft}>
        <SymbolGlyph symbol={house.symbol} deep={c.deep} />
      </g>
    </svg>
  );
}

export function buildShareSvg(data: ShareCardData, portraitDataUrl?: string): string {
  const markup = renderToStaticMarkup(<ShareCard data={data} portraitDataUrl={portraitDataUrl} />);
  return `<?xml version="1.0" encoding="UTF-8"?>${markup}`;
}

export async function svgToPng(svg: string, width = W, height = H): Promise<Blob> {
  const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  try {
    const image = new Image();
    image.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('Не удалось собрать картинку'));
      image.src = url;
    });
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Браузер не поддерживает canvas');
    context.drawImage(image, 0, 0, width, height);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Не удалось сохранить картинку'))), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
