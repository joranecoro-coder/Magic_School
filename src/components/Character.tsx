import { useMemo } from 'react';
import type { Character as CharacterModel, EquipmentSlot, House, Item } from '@shared/types';
import { ArtifactGlyphPaths, artifactAssetPath, broomAssetPath, GrimoireArt, PetGlyphPaths, petAssetPath, wandAssetPath } from './Art';
import { cx } from './Ui';

/**
 * Анимированная векторная модель ученика.
 *
 * Один и тот же SVG используется и в интерфейсе, и при сборке картинки-результата:
 * все цвета заданы атрибутами, поэтому модель корректно отрисовывается без CSS.
 * Анимации включаются классами (дыхание, ветер в мантии, свечение палочки, питомец).
 */

let nextUid = 0;

function star(cx: number, cy: number, r: number): string {
  const k = r * 0.22;
  return `M ${cx} ${cy - r} Q ${cx + k} ${cy - k} ${cx + r} ${cy} Q ${cx + k} ${cy + k} ${cx} ${cy + r} Q ${cx - k} ${cy + k} ${cx - r} ${cy} Q ${cx - k} ${cy - k} ${cx} ${cy - r} Z`;
}

interface CharacterProps {
  character: CharacterModel;
  house?: House | null;
  equipped?: Partial<Record<EquipmentSlot, Item | null>>;
  /** Цвет палочки, если в руке стартовая палочка (не предмет гардероба). */
  wandColor?: string;
  wandId?: string;
  size?: number;
  className?: string;
  animated?: boolean;
  casting?: boolean;
  /** Показывать палочку в руке в спокойной стойке (гардероб). */
  showWand?: boolean;
  /** Показать базовую палочку из портрета (экран выбора персонажа), даже если палочка уже выбрана. */
  baseWand?: boolean;
  /** Подпись для скринридеров; в декоративных местах можно отключить. */
  ariaLabel?: string;
  /** Показывать ли надетые предметы поверх портрета (в гардеробе и гостиной они вынесены в сцену). */
  showEquipment?: boolean;
}

/**
 * UI renderer for the newer full-body character portraits. Legacy characters
 * keep the layered SVG rig; selected house portraits use the generated artwork.
 */
export function CharacterVisual(props: CharacterProps) {
  const { character, house, equipped, size = 260, className, animated = true, ariaLabel, casting, showWand, showEquipment = true } = props;
  const uid = useMemo(() => `cp${++nextUid}`, []);
  const portraitMatchesHouse = !character.houseSlug || character.houseSlug === house?.slug;
  if (character.portrait && portraitMatchesHouse) {
    const height = Math.round((size * 1152) / 896);
    const isPairPortrait = character.portrait === 'boy' || character.portrait === 'girl';
    if (isPairPortrait) {
      // Новые персонажи: пропорция 1:2. Сохраняем прежнюю высоту показа, чтобы не ломать сцены.
      const width = Math.round(height / 2);
      const houseSlug = house?.slug && ['vspolokh', 'korney', 'zerkala', 'tumana'].includes(house.slug) ? house.slug : null;
      const portraitBase = houseSlug ? `/students/${houseSlug}/${character.portrait}` : `/students/${character.portrait}`;
      const artifact = equipped?.artifact ?? null;
      const broom = equipped?.broom ?? null;
      const broomPath = broom ? broomAssetPath(broom.id) : undefined;
      const pet = equipped?.pet ?? null;
      const grimoire = equipped?.grimoire ?? null;
      return (
        <span
          className={cx(
            'student-portrait-frame',
            animated && 'student-portrait-frame--animated',
            casting && 'student-portrait-frame--casting',
            className,
          )}
          data-portrait-kind="tall"
          style={{ width, height }}
        >
          {showEquipment && broom && (
            broomPath ? (
              <img
                className="student-portrait__broom student-portrait__broom--asset"
                src={broomPath}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
              />
            ) : (
              <svg className="student-portrait__broom" viewBox="0 0 320 380" preserveAspectRatio="none" aria-hidden="true">
                <PortraitBroom broom={broom} />
              </svg>
            )
          )}
          <img
            src={`${portraitBase}.webp`}
            width={width}
            height={height}
            className={cx('student-portrait', animated && 'student-portrait--animated')}
            alt={ariaLabel ?? 'Твой образ'}
            loading="lazy"
            decoding="async"
          />
          {showEquipment && pet && (
            <svg className="student-portrait__pet" viewBox="0 0 320 380" preserveAspectRatio="none" aria-hidden="true">
              {petAssetPath(pet.id) ? (
                <image href={petAssetPath(pet.id)} x="236" y="92" width="88" height="88" preserveAspectRatio="xMidYMid meet" />
              ) : (
                <>
                  <defs>
                    <radialGradient id={`pet-glow-${uid}`} cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={pet.color ?? '#f4e6c8'} stopOpacity="0.5" />
                      <stop offset="100%" stopColor={pet.color ?? '#f4e6c8'} stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <PetArt pet={pet} uid={uid} animated={false} />
                </>
              )}
            </svg>
          )}
          {showEquipment && artifact && (
            <svg className="student-portrait__artifact" viewBox="0 0 320 380" aria-hidden="true">
              {artifactAssetPath(artifact.id) ? (
                <image href={artifactAssetPath(artifact.id)} x="220" y="206" width="96" height="96" preserveAspectRatio="xMidYMid meet" />
              ) : (
                <g transform="translate(232 224) scale(1.45)">
                  <ArtifactGlyphPaths item={artifact} />
                </g>
              )}
            </svg>
          )}
          {showEquipment && grimoire && (
            <span className="student-portrait__grimoire" aria-hidden="true">
              <GrimoireArt item={grimoire} />
            </span>
          )}
          <span className="student-portrait__spark" aria-hidden="true" />
        </span>
      );
    }
    const wandPath = wandAssetPath(props.wandId);
    const artifact = equipped?.artifact ?? null;
    const broom = equipped?.broom ?? null;
    const broomPath = broom ? broomAssetPath(broom.id) : undefined;
    const pet = equipped?.pet ?? null;
    const grimoire = equipped?.grimoire ?? null;
    return (
      <span
        className={cx(
          'student-portrait-frame',
          animated && 'student-portrait-frame--animated',
          casting && 'student-portrait-frame--casting',
          className,
        )}
        style={{ width: size, height }}
      >
        {showEquipment && broom &&
          (broomPath ? (
            <img
              className="student-portrait__broom student-portrait__broom--asset"
              src={broomPath}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <svg className="student-portrait__broom" viewBox="0 0 320 380" preserveAspectRatio="none" aria-hidden="true">
              <PortraitBroom broom={broom} />
            </svg>
          ))}
        <img
          src={`/students/${character.portrait}.webp`}
          width={size}
          height={height}
          className={cx('student-portrait', animated && 'student-portrait--animated')}
          alt={ariaLabel ?? 'Твой образ'}
          loading="lazy"
          decoding="async"
        />
        {wandPath && (
          <img
            className={cx('student-portrait__wand', showWand && 'is-visible')}
            src={wandPath}
            alt=""
            aria-hidden="true"
          />
        )}
        {showEquipment && pet && (
          <svg className="student-portrait__pet" viewBox="0 0 320 380" preserveAspectRatio="none" aria-hidden="true">
            {petAssetPath(pet.id) ? (
              <image href={petAssetPath(pet.id)} x="236" y="92" width="88" height="88" preserveAspectRatio="xMidYMid meet" />
            ) : (
              <>
                <defs>
                  <radialGradient id={`pet-glow-${uid}`} cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={pet.color ?? '#f4e6c8'} stopOpacity="0.5" />
                    <stop offset="100%" stopColor={pet.color ?? '#f4e6c8'} stopOpacity="0" />
                  </radialGradient>
                </defs>
                <PetArt pet={pet} uid={uid} animated={false} />
              </>
            )}
          </svg>
        )}
        {showEquipment && artifact && (
          <svg className="student-portrait__artifact" viewBox="0 0 320 380" aria-hidden="true">
            {artifactAssetPath(artifact.id) ? (
              <image href={artifactAssetPath(artifact.id)} x="220" y="206" width="96" height="96" preserveAspectRatio="xMidYMid meet" />
            ) : (
              <g transform="translate(232 224) scale(1.45)">
                <ArtifactGlyphPaths item={artifact} />
              </g>
            )}
          </svg>
        )}
        {showEquipment && grimoire && (
          <span className="student-portrait__grimoire" aria-hidden="true">
            <GrimoireArt item={grimoire} />
          </span>
        )}
        <span className="student-portrait__spark" aria-hidden="true" />
      </span>
    );
  }
  return <Character {...props} />;
}

function PortraitBroom({ broom }: { broom: Item }) {
  const wood = broom.color ?? '#9A6A3E';
  const trim = broom.trim ?? '#D9C7A3';
  return (
    <g transform="translate(34 268) rotate(-74)">
      <rect x="0" y="-4.5" width="138" height="9" rx="4.5" fill={wood} />
      <rect x="3" y="-3.2" width="132" height="2.4" rx="1.2" fill="#fff" opacity="0.2" />
      <rect x="108" y="-6.5" width="26" height="13" rx="5" fill={trim} opacity="0.9" />
      <path
        d="M0 -6.5 C-16 -25 -30 -29 -46 -28 C-30 -19 -18 -10 -6 0 C-20 0 -33 6 -44 15 C-28 14 -15 10 -2 7 C-13 13 -22 21 -29 29 C-16 24 -6 19 2 12 C-1 20 -3 26 -3 34 C3 21 6 10 6 0 Z"
        fill={trim}
      />
      <path
        d="M-3 -6.5 C-17 -10 -30 -16 -40 -23 M-3 1 C-17 2 -31 7 -40 11 M-2 8 C-12 14 -20 20 -27 27"
        fill="none"
        stroke={wood}
        strokeWidth="1.5"
        opacity="0.5"
        strokeLinecap="round"
      />
      <rect x="-4" y="-7.5" width="14" height="15" rx="3.5" fill={wood} />
      <path d="M1 -6.5 V 7 M6 -6.5 V 7" stroke={trim} strokeWidth="1.3" opacity="0.75" />
    </g>
  );
}

const SKIN_SHADOW = 'rgba(90, 40, 30, 0.18)';

export function Character({
  character,
  house,
  equipped,
  wandColor,
  size = 260,
  className,
  animated = true,
  showEquipment = true,
  ariaLabel,
}: CharacterProps) {
  const uid = useMemo(() => `ch${++nextUid}`, []);
  const anim = (name: string) => (animated ? `char__${name}` : undefined);

  const broom = equipped?.broom ?? null;
  const pet = equipped?.pet ?? null;
  const artifact = equipped?.artifact ?? null;

  const houseAccent = house?.colors.primary ?? character.accent;
  const houseSoft = house?.colors.soft ?? '#f6d9a4';
  const robeColor = house ? house.colors.deep : '#232a4a';
  const robeTrim = house ? houseSoft : '#e8b86a';
  const wandTint = wandColor ?? '#e8c98a';
  const broomColor = broom?.color ?? '#8a5a35';
  const broomTrim = broom?.trim ?? '#d9c7a3';

  const hair = character.hair;
  const skin = character.skin;
  const eyes = character.eyes;
  const style = character.hairStyle;

  const height = Math.round((size * 380) / 320);

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 320 380"
      preserveAspectRatio="xMidYMax meet"
      className={cx('char', animated && 'char--animated', className)}
      role={ariaLabel ? 'img' : undefined}
      aria-label={ariaLabel}
      aria-hidden={ariaLabel ? undefined : true}
    >
      <defs>
        <radialGradient id={`wand-glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={wandTint} stopOpacity="0.75" />
          <stop offset="45%" stopColor={wandTint} stopOpacity="0.3" />
          <stop offset="100%" stopColor={wandTint} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`pet-glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={pet?.color ?? '#f4e6c8'} stopOpacity="0.5" />
          <stop offset="100%" stopColor={pet?.color ?? '#f4e6c8'} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`robe-${uid}`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={robeColor} />
          <stop offset="100%" stopColor={robeColor} stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id={`broom-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={broomTrim} />
          <stop offset="100%" stopColor={broomColor} />
        </linearGradient>
      </defs>

      {/* Метла за спиной */}
      {showEquipment && broom && (
        <g transform="translate(258 342) rotate(-10)">
          <g className={anim('broom')}>
            <rect x="-5" y="-236" width="10" height="238" rx="5" fill={`url(#broom-${uid})`} />
            <rect x="-9" y="-240" width="18" height="28" rx="9" fill={broomTrim} />
            <rect x="-4" y="-208" width="8" height="18" rx="4" fill={broomTrim} opacity="0.7" />
            <path d="M-5 0 Q-32 20 -26 44 Q-14 33 0 46 Q14 33 26 44 Q32 20 5 0 Z" fill={broomTrim} />
            <path d="M-20 12 L-12 42 M-8 8 L-3 44 M4 8 L8 44 M16 12 L18 42" stroke={broomColor} strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          </g>
        </g>
      )}

      {/* Тень на земле */}
      <ellipse cx="160" cy="346" rx="76" ry="13" fill="#000" opacity="0.32" />

      <g className={anim('breath')}>
        {/* Ноги и обувь */}
        <path d="M141 246 h17 v72 h-17 Z" fill="#232840" />
        <path d="M162 246 h17 v72 h-17 Z" fill="#232840" />
        <path d="M140 266 h18 v6 h-18 Z" fill="#2f3658" opacity="0.8" />
        <path d="M162 266 h18 v6 h-18 Z" fill="#2f3658" opacity="0.8" />
        <rect x="132" y="316" width="30" height="18" rx="8" fill="#171a2c" />
        <rect x="158" y="316" width="32" height="18" rx="8" fill="#171a2c" />
        <rect x="132" y="316" width="30" height="5" rx="2.5" fill={robeTrim} opacity="0.45" />
        <rect x="158" y="316" width="32" height="5" rx="2.5" fill={robeTrim} opacity="0.45" />

        {/* Рубашка, жилет и галстук */}
        <path d="M122 170 Q160 154 198 170 L192 252 Q160 262 128 252 Z" fill="#efe3c9" />
        <path d="M122 170 Q142 164 160 186 L160 254 Q140 256 128 252 Z" fill="#232a4a" />
        <path d="M198 170 Q178 164 160 186 L160 254 Q180 256 192 252 Z" fill="#232a4a" />
        <path d="M160 182 L150 190 L160 205 L170 190 Z" fill={houseAccent} />
        <path d="M160 203 L152 238 L160 250 L168 238 Z" fill={houseAccent} />
        <path d="M152 238 L160 250 L168 238" fill="none" stroke={houseSoft} strokeWidth="1.6" opacity="0.7" />

        {/* Мантия */}
        <g className={anim('robe')}>
          <path d="M122 166 Q146 158 160 186 L148 306 Q126 302 110 292 Z" fill={`url(#robe-${uid})`} />
          <path d="M198 166 Q174 158 160 186 L172 306 Q194 302 210 292 Z" fill={`url(#robe-${uid})`} />
          <path d="M122 166 Q160 150 198 166" fill="none" stroke={robeTrim} strokeWidth="5" strokeLinecap="round" />
          <path d="M122 166 Q146 158 160 186 L148 306" fill="none" stroke={robeTrim} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M198 166 Q174 158 160 186 L172 306" fill="none" stroke={robeTrim} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M148 306 Q160 310 172 306" fill="none" stroke={robeTrim} strokeWidth="3" opacity="0.8" />
          <circle cx="160" cy="188" r="5.5" fill={robeTrim} />
          <circle cx="160" cy="188" r="2.4" fill={robeColor} />
          {/* Складки */}
          <path d="M132 240 Q138 276 136 300 M188 240 Q182 276 184 300" stroke="#000" strokeOpacity="0.14" strokeWidth="2" fill="none" />
        </g>

        {/* Правая рука (опущена) */}
        <path d="M198 168 Q218 190 216 244 L198 250 Q190 210 184 180 Z" fill={robeColor} />
        <path d="M198 250 Q210 252 216 246" fill="none" stroke={robeTrim} strokeWidth="3" opacity="0.85" />
        <ellipse cx="210" cy="256" rx="9" ry="10" fill={skin} />
        <path d="M203 252 Q210 248 217 252" fill="none" stroke={SKIN_SHADOW} strokeWidth="1.4" />

        {/* Левая рука с палочкой */}
        <path d="M122 168 Q100 176 90 196 L78 208 L90 226 Q108 212 118 196 Z" fill={robeColor} />
        <path d="M90 224 Q82 218 78 208" fill="none" stroke={robeTrim} strokeWidth="3" opacity="0.85" />
        <g transform="rotate(-28 86 214)">
          <rect x="82.5" y="102" width="7" height="116" rx="3.5" fill={wandTint} />
          <rect x="81" y="96" width="10" height="16" rx="5" fill={wandTint} />
          <rect x="80" y="186" width="12" height="30" rx="6" fill="#2a2140" />
          <path d="M80 198 h12 M80 206 h12" stroke={wandTint} strokeWidth="1.4" opacity="0.8" />
        </g>
        <ellipse cx="86" cy="214" rx="9" ry="10" fill={skin} />
        <path d="M79 210 Q86 206 93 210" fill="none" stroke={SKIN_SHADOW} strokeWidth="1.4" />
        <g className={anim('wand-glow')}>
          <circle cx="36" cy="116" r="34" fill={`url(#wand-glow-${uid})`} />
          <circle cx="36" cy="116" r="12" fill={wandTint} opacity="0.35" />
          <path d={star(36, 116, 10)} fill="#fff6e2" />
          <path d={star(22, 98, 4)} fill={wandTint} opacity="0.9" />
          <path d={star(52, 92, 3)} fill="#fff6e2" opacity="0.8" />
        </g>

        {/* Шарф дома */}
        {house && (
          <g>
            <path d="M136 146 Q160 138 184 146 L184 158 Q160 150 136 158 Z" fill={houseAccent} />
            <path d="M172 154 L180 188 L166 183 Z" fill={houseAccent} />
            <path d="M172 154 L180 188" stroke={houseSoft} strokeWidth="2" opacity="0.55" />
          </g>
        )}

        {/* Шея и голова */}
        <rect x="150" y="134" width="20" height="30" rx="9" fill={skin} />
        <path d="M150 148 Q160 158 170 148 V160 Q160 166 150 160 Z" fill={SKIN_SHADOW} opacity="0.5" />

        <HairBack style={style} hair={hair} animated={animated} />

        <ellipse cx="122" cy="108" rx="7" ry="10" fill={skin} />
        <ellipse cx="198" cy="108" rx="7" ry="10" fill={skin} />
        <ellipse cx="122" cy="108" rx="3" ry="5" fill={SKIN_SHADOW} />
        <ellipse cx="198" cy="108" rx="3" ry="5" fill={SKIN_SHADOW} />

        <path d="M124 106 Q124 62 160 58 Q196 62 196 106 Q196 146 160 150 Q124 146 124 106 Z" fill={skin} />
        <path d="M130 132 Q145 148 160 148 Q175 148 190 132 Q182 152 160 154 Q138 152 130 132 Z" fill={SKIN_SHADOW} opacity="0.45" />

        {/* Глаза */}
        <g>
          <ellipse cx="143" cy="108" rx="8.4" ry="7.4" fill="#fff8ee" />
          <ellipse cx="177" cy="108" rx="8.4" ry="7.4" fill="#fff8ee" />
          <circle cx="143.6" cy="109" r="4" fill={eyes} />
          <circle cx="176.4" cy="109" r="4" fill={eyes} />
          <circle cx="143.6" cy="109" r="1.9" fill="#171320" />
          <circle cx="176.4" cy="109" r="1.9" fill="#171320" />
          <circle cx="145" cy="106.6" r="1.3" fill="#fff" />
          <circle cx="177.8" cy="106.6" r="1.3" fill="#fff" />
        </g>
        {animated && (
          <g className="char__blink">
            <ellipse cx="143" cy="108" rx="8.6" ry="7.6" fill={skin} />
            <ellipse cx="177" cy="108" rx="8.6" ry="7.6" fill={skin} />
          </g>
        )}

        {/* Брови, нос, рот */}
        <path d="M134 97 Q143 93 152 97" fill="none" stroke={hair} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M168 97 Q177 93 186 97" fill="none" stroke={hair} strokeWidth="2.4" strokeLinecap="round" />
        <path d="M160 110 Q157 119 161 120" fill="none" stroke={SKIN_SHADOW} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M150 130 Q160 136 170 130" fill="none" stroke="#8a4a3a" strokeWidth="2.2" strokeLinecap="round" />
        {character.id === 'rowan' && (
          <g fill="#b8785a" opacity="0.75">
            <circle cx="133" cy="119" r="1.1" />
            <circle cx="139" cy="122" r="1.1" />
            <circle cx="129" cy="124" r="1.1" />
            <circle cx="187" cy="119" r="1.1" />
            <circle cx="181" cy="122" r="1.1" />
            <circle cx="191" cy="124" r="1.1" />
          </g>
        )}

        <HairFront style={style} hair={hair} animated={animated} />
      </g>

      {/* Питомец и артефакт */}
      {showEquipment && pet && (petAssetPath(pet.id) ? (
        <image href={petAssetPath(pet.id)} x="236" y="92" width="88" height="88" preserveAspectRatio="xMidYMid meet" />
      ) : (
        <PetArt pet={pet} uid={uid} animated={animated} />
      ))}
      {showEquipment && artifact && (artifactAssetPath(artifact.id) ? (
        <image href={artifactAssetPath(artifact.id)} x="222" y="218" width="96" height="96" preserveAspectRatio="xMidYMid meet" />
      ) : (
        <g transform="translate(238 236) scale(1.35)">
          <ArtifactGlyphPaths item={artifact} />
        </g>
      ))}
    </svg>
  );
}

function HairBack({ style, hair, animated }: { style: CharacterModel['hairStyle']; hair: string; animated: boolean }) {
  const className = animated ? 'char__hair' : undefined;
  if (style === 'short') {
    return (
      <g className={className}>
        <path d="M120 104 Q118 60 160 56 Q202 60 200 104 Q192 78 160 72 Q128 78 120 104 Z" fill={hair} />
      </g>
    );
  }
  if (style === 'curly') {
    return (
      <g className={className} fill={hair}>
        <circle cx="132" cy="72" r="16" />
        <circle cx="160" cy="62" r="18" />
        <circle cx="188" cy="72" r="16" />
        <circle cx="116" cy="92" r="13" />
        <circle cx="204" cy="92" r="13" />
        <circle cx="124" cy="120" r="11" />
        <circle cx="196" cy="120" r="11" />
      </g>
    );
  }
  if (style === 'long') {
    return (
      <g className={className}>
        <path d="M116 104 Q112 56 160 52 Q208 56 204 104 L208 196 Q184 172 160 170 Q136 172 112 196 Z" fill={hair} />
        <path d="M124 96 Q128 66 160 62 Q192 66 196 96 Q180 80 160 78 Q140 80 124 96 Z" fill={hair} opacity="0.85" />
      </g>
    );
  }
  return (
    <g className={className}>
      <path d="M118 104 Q114 56 160 52 Q206 56 202 104 L206 170 Q186 156 160 154 Q134 156 114 170 Z" fill={hair} />
      <g fill={hair}>
        <circle cx="202" cy="142" r="9" />
        <circle cx="207" cy="160" r="8" />
        <circle cx="210" cy="178" r="7" />
        <circle cx="212" cy="194" r="6" />
      </g>
      <rect x="207" y="198" width="10" height="9" rx="4" fill="#c96a4a" />
    </g>
  );
}

function HairFront({ style, hair, animated }: { style: CharacterModel['hairStyle']; hair: string; animated: boolean }) {
  const className = animated ? 'char__hair-front' : undefined;
  if (style === 'short') {
    return (
      <g className={className}>
        <path d="M124 102 Q122 64 160 60 Q198 64 196 102 Q184 84 168 80 Q162 92 154 94 Q146 92 140 80 Q130 86 124 102 Z" fill={hair} />
        <path d="M132 74 Q150 62 176 66" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  }
  if (style === 'curly') {
    return (
      <g className={className} fill={hair}>
        <circle cx="136" cy="78" r="14" />
        <circle cx="160" cy="68" r="15" />
        <circle cx="184" cy="78" r="14" />
        <circle cx="126" cy="96" r="10" />
        <circle cx="194" cy="96" r="10" />
      </g>
    );
  }
  if (style === 'long') {
    return (
      <g className={className}>
        <path d="M124 100 Q122 62 160 58 Q198 62 196 100 Q186 82 170 78 Q160 92 150 94 Q138 90 132 78 Q126 86 124 100 Z" fill={hair} />
        <path d="M136 70 Q156 58 180 66" fill="none" stroke="#fff" strokeOpacity="0.18" strokeWidth="4" strokeLinecap="round" />
      </g>
    );
  }
  return (
    <g className={className}>
      <path d="M122 102 Q120 60 160 56 Q200 60 198 102 Q188 84 172 80 Q162 96 154 98 Q144 94 136 80 Q126 88 122 102 Z" fill={hair} />
      <path d="M134 72 Q154 60 178 66" fill="none" stroke="#fff" strokeOpacity="0.16" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

function FrameAura({
  frame,
  accent,
  soft,
  uid,
  animated,
}: {
  frame: Item | null;
  accent: string;
  soft: string;
  uid: string;
  animated: boolean;
}) {
  const className = animated ? 'char__aura' : undefined;
  if (!frame) {
    return (
      <g opacity="0.5">
        <circle cx="160" cy="188" r="132" fill="none" stroke={accent} strokeOpacity="0.18" strokeWidth="2" strokeDasharray="2 8" />
      </g>
    );
  }

  if (frame.id === 'frame-ink') {
    return (
      <g className={className}>
        <rect x="18" y="24" width="284" height="332" rx="30" fill="none" stroke={accent} strokeOpacity="0.55" strokeWidth="2.5" />
        <rect x="28" y="34" width="264" height="312" rx="24" fill="none" stroke={accent} strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="5 7" />
        <path d={star(40, 46, 8)} fill={accent} opacity="0.8" />
        <path d={star(280, 46, 8)} fill={accent} opacity="0.8" />
        <path d={star(40, 334, 8)} fill={accent} opacity="0.8" />
        <path d={star(280, 334, 8)} fill={accent} opacity="0.8" />
      </g>
    );
  }

  if (frame.id === 'frame-frost') {
    return (
      <g className={className}>
        <circle cx="160" cy="188" r="146" fill="none" stroke={accent} strokeOpacity="0.5" strokeWidth="2" />
        <circle cx="160" cy="188" r="138" fill="none" stroke={accent} strokeOpacity="0.22" strokeWidth="6" strokeDasharray="3 12" />
        {Array.from({ length: 8 }, (_, index) => (
          <g key={index} transform={`rotate(${index * 45} 160 188)`}>
            <path d="M160 44 L160 66 M154 52 L160 44 L166 52" fill="none" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="160" cy="74" r="2.4" fill={soft} />
          </g>
        ))}
        <path d={star(160, 34, 6)} fill={soft} />
      </g>
    );
  }

  if (frame.id === 'frame-seven-winds') {
    return (
      <g className={className}>
        <circle cx="160" cy="188" r="150" fill="none" stroke={accent} strokeOpacity="0.4" strokeWidth="1.5" strokeDasharray="14 10" />
        <circle cx="160" cy="188" r="136" fill="none" stroke={soft} strokeOpacity="0.22" strokeWidth="5" strokeDasharray="2 16" />
        <circle cx="160" cy="188" r="122" fill="none" stroke={accent} strokeOpacity="0.16" strokeWidth="1.2" />
        {Array.from({ length: 7 }, (_, index) => {
          const angle = (index * Math.PI * 2) / 7 - Math.PI / 2;
          const x = 160 + Math.cos(angle) * 146;
          const y = 188 + Math.sin(angle) * 146;
          return <path key={index} d={star(x, y, index % 2 === 0 ? 7 : 4.5)} fill={index % 2 === 0 ? accent : soft} opacity="0.85" />;
        })}
        <circle cx="160" cy="188" r="118" fill={`url(#wand-glow-${uid})`} opacity="0.16" />
      </g>
    );
  }

  return (
    <g className={className}>
      <circle cx="160" cy="188" r="144" fill="none" stroke={accent} strokeOpacity="0.45" strokeWidth="2" />
      <circle cx="160" cy="188" r="134" fill="none" stroke={accent} strokeOpacity="0.2" strokeWidth="8" strokeDasharray="4 10" />
      <path d={star(160, 40, 7)} fill={accent} opacity="0.8" />
    </g>
  );
}

function PetArt({ pet, uid, animated }: { pet: Item; uid: string; animated: boolean }) {
  const color = pet.color ?? '#f4e6c8';
  const className = animated ? 'char__pet' : undefined;

  if (pet.id === 'pet-phoenix') {
    return (
      <g className={className} transform="translate(280 82) scale(0.92)" style={{ color }}>
        <circle cx="0" cy="0" r="46" fill={`url(#pet-glow-${uid})`} />
        <g fill={color}>
          <path d="M0 -28 C4 -16 14 -12 26 -8 C36 -4 42 6 42 18 C32 14 24 14 16 18 C22 28 22 38 14 48 C12 36 6 30 0 28 C-6 30 -12 36 -14 48 C-22 38 -22 28 -16 18 C-24 14 -32 14 -42 18 C-42 6 -36 -4 -26 -8 C-14 -12 -4 -16 0 -28 Z" />
          <path d="M0 -10 C4 0 10 6 8 16 C6 24 2 26 0 26 C-2 26 -6 24 -8 16 C-10 6 -4 0 0 -10 Z" fill="#fff3dc" opacity="0.6" />
        </g>
      </g>
    );
  }

  return (
    <g className={className} transform="translate(274 92) scale(1.3)" style={{ color }}>
      <circle cx="0" cy="0" r="36" fill={`url(#pet-glow-${uid})`} />
      <g transform="translate(-24 -24)">
        <PetGlyphPaths item={pet} />
      </g>
    </g>
  );
}
