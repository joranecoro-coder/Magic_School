/** Оригинальная векторная графика для занятий вкладки «Занятия»: ингредиенты, котёл. */

export function IngredientGlyph({ glyph, color, size = 44 }: { glyph: string; color: string; size?: number }) {
  const line = {
    stroke: color,
    strokeWidth: 4.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  };
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className="study-glyph">
      {glyph === 'leaf' && (
        <>
          <path d="M11 51 C11 24 28 11 55 9 C53 37 38 53 13 53 Z" fill={color} />
          <path d="M16 48 Q30 32 47 17" stroke="#0b1026" strokeOpacity="0.28" strokeWidth="2.6" strokeLinecap="round" fill="none" />
        </>
      )}
      {glyph === 'drop' && (
        <>
          <path d="M32 7 C40 21 50 31 50 42 A18 18 0 1 1 14 42 C14 31 24 21 32 7 Z" fill={color} />
          <ellipse cx="25" cy="40" rx="4.5" ry="7" fill="#fff" opacity="0.35" transform="rotate(24 25 40)" />
        </>
      )}
      {glyph === 'ember' && (
        <>
          <path d="M32 8 C37 18 48 24 48 38 C48 48 41 56 32 56 C23 56 16 48 16 38 C16 30 21 24 25 18 C26 24 29 27 32 28 C31 21 31 14 32 8 Z" fill={color} />
          <path d="M32 34 C36 39 39 42 38 47 C37 52 34 54 32 54 C29 54 27 51 27 47 C28 42 31 39 32 34 Z" fill="#fff3dc" opacity="0.6" />
        </>
      )}
      {glyph === 'root' && (
        <g {...line}>
          <path d="M32 8 V34" />
          <path d="M32 30 Q20 36 16 54" />
          <path d="M32 30 Q44 36 48 54" />
          <path d="M32 42 Q26 48 24 58" strokeOpacity="0.7" />
          <path d="M32 24 Q22 24 15 16" />
          <path d="M32 24 Q42 24 49 16" />
        </g>
      )}
      {glyph === 'flower' && (
        <>
          <path d="M32 34 V56" stroke="#7fb98a" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M32 46 Q22 42 18 34 Q28 36 32 46 Z" fill="#7fb98a" />
          {[0, 72, 144, 216, 288].map((angle) => (
            <ellipse key={angle} cx="32" cy="14" rx="8.5" ry="12" fill={color} transform={`rotate(${angle} 32 30)`} />
          ))}
          <circle cx="32" cy="30" r="7" fill="#f6d27a" />
        </>
      )}
      {glyph === 'berry' && (
        <>
          <path d="M32 16 Q40 6 52 8 Q48 18 34 20 Z" fill="#7fb98a" />
          <circle cx="21" cy="39" r="11" fill={color} />
          <circle cx="43" cy="39" r="11" fill={color} />
          <circle cx="32" cy="25" r="12" fill={color} />
          <circle cx="28" cy="21" r="3.2" fill="#fff" opacity="0.4" />
          <circle cx="18" cy="35" r="3" fill="#fff" opacity="0.3" />
          <circle cx="40" cy="35" r="3" fill="#fff" opacity="0.3" />
        </>
      )}
      {glyph === 'mushroom' && (
        <>
          <path d="M26 35 H38 L41 55 Q32 60 23 55 Z" fill="#efe3c9" />
          <path d="M9 34 Q32 5 55 34 Q32 42 9 34 Z" fill={color} />
          <circle cx="24" cy="27" r="3.4" fill="#fff" opacity="0.55" />
          <circle cx="38" cy="24" r="4" fill="#fff" opacity="0.5" />
          <circle cx="45" cy="32" r="2.4" fill="#fff" opacity="0.5" />
        </>
      )}
      {glyph === 'thorn' && (
        <>
          <path d="M9 51 Q21 29 32 40 Q43 51 55 21" {...line} />
          <path d="M20 40 L13 34 M32 40 L39 47 M44 34 L51 27 M26 31 L22 22" {...line} strokeWidth="3.4" />
        </>
      )}
      {glyph === 'moss' && (
        <>
          <circle cx="22" cy="44" r="13" fill={color} />
          <circle cx="43" cy="44" r="13" fill={color} opacity="0.88" />
          <circle cx="32" cy="33" r="14" fill={color} />
          <circle cx="27" cy="29" r="3" fill="#fff" opacity="0.28" />
          <circle cx="40" cy="40" r="2.4" fill="#0b1026" opacity="0.25" />
          <circle cx="20" cy="47" r="2.4" fill="#0b1026" opacity="0.25" />
        </>
      )}
      {glyph === 'crystal' && (
        <>
          <path d="M32 5 L51 24 L42 57 H22 L13 24 Z" fill={color} />
          <path d="M13 24 H51 M32 5 L24 24 L26 57 M32 5 L40 24 L38 57" stroke="#0b1026" strokeOpacity="0.22" strokeWidth="2.2" fill="none" />
          <path d="M20 24 L27 12 L22 24 Z" fill="#fff" opacity="0.4" />
        </>
      )}
      {glyph === 'feather' && (
        <>
          <path d="M13 53 C17 27 34 11 55 8 C51 35 36 51 15 55 Z" fill={color} />
          <path d="M14 53 Q30 34 49 14 M22 44 L20 34 M30 36 L29 26 M38 28 L37 19" stroke="#0b1026" strokeOpacity="0.28" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </>
      )}
      {glyph === 'amber' && (
        <>
          <path d="M32 6 L51 21 L45 52 L19 52 L13 21 Z" fill={color} fillOpacity="0.86" />
          <path d="M13 21 H51 M32 6 L24 21 L26 52 M32 6 L40 21 L38 52" stroke="#0b1026" strokeOpacity="0.26" strokeWidth="2.2" fill="none" />
          <ellipse cx="24" cy="30" rx="3.5" ry="6" fill="#fff" opacity="0.4" transform="rotate(24 24 30)" />
        </>
      )}
    </svg>
  );
}

export function CauldronArt({ size = 150, liquid = '#7AD6A4' }: { size?: number; liquid?: string }) {
  return (
    <svg width={size} height={size * 0.86} viewBox="0 0 160 138" aria-hidden="true" className="cauldron-art">
      <ellipse cx="80" cy="127" rx="58" ry="8" fill="#000" opacity="0.35" />
      <path d="M33 54 Q28 44 19 42 M127 54 Q132 44 141 42" stroke="#c9d3e8" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M30 56 H130 Q126 109 100 121 H60 Q34 109 30 56 Z" fill="#1c2340" stroke="#8f9bc7" strokeWidth="3" />
      <ellipse cx="80" cy="56" rx="52" ry="12" fill="#2b3358" stroke="#8f9bc7" strokeWidth="3" />
      <ellipse cx="80" cy="57" rx="42" ry="8" fill={liquid} opacity="0.86" />
      <g className="cauldron-art__bubbles">
        <circle cx="62" cy="55" r="4" fill="#fff" opacity="0.6" />
        <circle cx="84" cy="52" r="5.5" fill="#fff" opacity="0.5" />
        <circle cx="99" cy="58" r="3.2" fill="#fff" opacity="0.55" />
      </g>
      <path d="M57 121 L51 132 M103 121 L109 132" stroke="#8f9bc7" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
