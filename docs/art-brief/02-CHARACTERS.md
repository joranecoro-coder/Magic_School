# 02 · Персонажи и анимации для холла

Нужны 4 аватара-ученика в едином стиле. Герой стоит в холле (на главной), дышит, осматривается, иногда (раз в 8–15 секунд) делает **жест 2–3 секунды** — поднимает палочку, рисует ею светящуюся дугу и возвращается в покой.

## Базовые требования к персонажу (одинаково для всех)

- **4:5**, 1080×1350 (или 1536×2048), **прозрачный фон** (PNG/WebP alpha).
- В полный рост, в кадре целиком: от макушки до подошв, по центру, ступни на 2–3% выше нижнего края, запас по бокам 10–14%.
- Ракурс: **3/4, лицом к зрителю**, стоит свободно, вес на одной ноге, вторая рука на поясе или свободно опущена.
- Пропорции: **полуреалистичные, 7–7,5 голов**, не чиби, не огромные глаза, не резиновые конечности.
- Одежда: тёмно-синяя/индиговая академическая мантия с золотой вышивкой, под ней жилет и рубашка, кожаный пояс с сумкой и склянками, наручи, высокие сапоги. **Цвет мантии, шарфа и подкладки — по дому** (см. ниже), но лицо, причёска и поза не меняются.
- В руке — резная деревянная палочка с тёплым янтарным кристаллом (в правой руке, если смотреть на персонажа; для зрителя — слева).
- Свет: тёплый ключевой сверху-слева, холодный синий контровой справа; лёгкое свечение от кристалла палочки; **без земли и без тени на фоне** (тень добавим в игре).
- На картинке не должно быть текста, рамок, подписей.

### Шаблон базового промпта

```
Full-body character design of a young wizarding academy student, [CHARACTER DESCRIPTION], standing in a relaxed confident three-quarter pose facing the viewer, weight on one leg, one hand resting on the hip, the other hand holding an intricately carved wooden wand with a softly glowing amber crystal. Wearing a dark indigo academy robe with fine gold embroidery and a high collar, layered over a dark waistcoat, cream shirt, leather belt with a small pouch and two glowing potion vials, leather bracers, tall leather boots with brass buckles. The robe's inner lining, scarf and trim are [HOUSE COLORS]. Detailed face with realistic proportions, natural eyes, individual hair strands, expressive hands with correct five fingers. STYLE CORE. Negative: chibi, cartoon for kids, huge eyes, flat vector, anime schoolgirl, extra fingers, extra limbs, weapon, text, watermark, background scenery. Isolated on transparent background, full body in frame, 4:5.
```

Палитры дома (подставлять в `[HOUSE COLORS]`):

| Дом | Текст для промпта |
| --- | --- |
| Арденор | `crimson red (#C8433F) with antique gold (#F4C15D) lining and embroidery, warm ember accents` |
| Терранор | `warm amber (#D79A3E) with pale gold (#F3D58A) lining and umber brown embroidery, autumn leaf motifs` |
| Астровин | `cobalt blue (#4B7FE0) with antique bronze (#E3C48A) lining and silver star embroidery, wind motifs` |
| Морвейн | `deep emerald green (#2E9B74) with pale silver (#B9DCCF) lining and wave embroidery, pearl accents` |

## Персонажи

### 1. Алдер — главный герой (Арденор по умолчанию)

```
CHARACTER: Alder, a calm and determined young man about 19 years old, warm tan skin (#E8B48F), short slightly tousled dark chestnut-brown hair (#3A2A25), calm deep green eyes (#4E7A5A), straight nose, defined jawline, subtle confident half-smile, lean athletic build, height 7.5 heads. A small gold hair clasp. Right hand holding a slender carved rowan-wood wand with a glowing amber crystal (like a small faceted ember inside an openwork gold cage). Left hand resting on the belt. HOUSE COLORS: crimson red and antique gold.
```

Файл: `art/incoming/characters/char-alder.png`.
Дополнительно сделай 4 версии в цветах домов (лицо, поза, палочка — те же, меняется только цвет мантии/шарфа/подкладки): `char-alder-ardenor.png`, `char-alder-terranor.png`, `char-alder-astrovin.png`, `char-alder-morveyn.png`.

### 2. Роуэн

```
CHARACTER: Rowan, a cheerful and daring young woman about 18 years old, fair skin with a dusting of freckles (#F4CDB0), copper-red hair (#B5532D) in a thick braid falling over one shoulder with a few loose strands, bright green eyes (#5B8F5E), mischievous confident smirk, petite athletic build, height 7 heads. Right hand holding a carved willow wand with a softly glowing pale-moon crystal. Left hand on hip. HOUSE COLORS: crimson red and gold (neutral version) — or a neutral indigo robe with warm gold lining if house is not specified.
```

Файл: `art/incoming/characters/char-rowan.png`.

### 3. Линнея

```
CHARACTER: Linnea, an attentive and thoughtful young woman about 18 years old, pale porcelain skin (#F1D3BC), long straight golden-blonde hair (#E3C27A) with soft waves falling past her shoulders, clear blue eyes (#4C7BB8), gentle observant expression, slender graceful build, height 7.2 heads. Right hand holding a carved birch wand with a small starlight crystal, close to her shoulder; left hand holding a tiny leather notebook. HOUSE COLORS: neutral indigo academy robe with soft blue-silver (#8EA4F2) lining and silver star embroidery.
```

Файл: `art/incoming/characters/char-linnea.png`.

### 4. Каспер

```
CHARACTER: Casper, a kind and dependable young man about 19 years old, deep brown skin (#8C5A3C), short black curly hair (#181418), warm brown eyes (#3B2A20), broad shoulders, friendly open smile, sturdy build, height 7.3 heads. Right hand holding a carved cedar wand with a warm lantern-like crystal; left hand resting on the belt. HOUSE COLORS: neutral indigo academy robe with emerald-green (#2E9B74) lining and subtle leaf embroidery.
```

Файл: `art/incoming/characters/char-casper.png`.

## Лист выражений (по желанию, помогает для UI и сторис)

Формат 1024×1024, прозрачный фон, 4 головы/бюста в ряд или сеткой 2×2:
`neutral calm` · `warm smile` · `surprised / amazed` · `focused / determined` + отдельно `blink` (глаза закрыты) и `eyes looking left`.
Промпт-шаблон:

```
Expression sheet of the same character [NAME] from the reference image, four head-and-shoulders portraits in a 2x2 grid: calm neutral, warm smile, amazed surprise, focused determination; plus one closed-eyes blink version. Identical face, hair, lighting and painterly style, flat transparent background, no text, no frame lines.
```

Файлы: `art/incoming/characters/expressions-alder.png` и т.д.

---

## Анимации для холла

### Что нужно от героя

| Анимация | Длительность | Поведение | Формат |
| --- | --- | --- | --- |
| `idle` (покой) | 4–6 с, бесшовный цикл | дыхание, лёгкое покачивание, ткань мантии и шарф колышутся, пряди волос шевелятся, 1–2 моргания, взгляд чуть скользит | WebM VP9 alpha + PNG-секвенция + спрайт-лист |
| `cast` (взмах палочкой) | **2,5–3 с** | из позы покоя: плавно поднимает палочку, описывает ею дугу/круг, из кристалла вырывается светящаяся искра и дуга заклинания, мантия и шарф взлетают от порыва, лицо озаряется тёплым светом, возвращается в исходную позу | WebM VP9 alpha + PNG-секвенция |
| `greet` (приветствие, опционально) | 2–3 с | короткий поклон головой и лёгкая улыбка, свободная рука у сердца | WebM VP9 alpha |

Важно: **камера неподвижна**, фон однотонный (тёмно-синий `#0B1030` или хромакей `#00B140`), персонаж не выходит за границы кадра, лицо и детали костюма не «плывут», в конце `cast` персонаж возвращается в позу из `idle` (чтобы анимации стыковались).

### Промпт для image-to-video (вставлять в Kling / Runway / Luma / Veo / Pika вместе с референсом персонажа)

**Idle:**
```
Animate this exact character as a seamless 5-second idle loop. Full body locked in frame, static camera, plain solid dark blue background. Gentle natural breathing, subtle weight shift, slow blink twice, eyes glance slightly left and right, soft wind moves the robe hem, mantle, scarf and a few hair strands. Warm wand crystal pulses softly. Keep the face, proportions, costume, colors and lighting identical to the reference image. No camera movement, no text, no extra objects, no morphing, no walking.
```

**Cast (взмах палочкой, 2,5–3 секунды):**
```
Animate this exact character: 3-second magical wand gesture, static camera, full body visible, plain solid dark blue background. Starting in the idle pose, the character smoothly raises the wand in a graceful circular arc, drawing a glowing golden-cyan trail of light; at the peak, bright sparks and a small magical burst flare from the crystal, a soft gust lifts the robe, mantle and scarf, warm light illuminates the face; then the character lowers the wand and returns exactly to the starting pose. Confident focused expression turning into a slight smile. Keep face, proportions, costume, colors and lighting identical to the reference image. No camera movement, no text, no cutting, no morphing.
```

**Greet (по желанию):**
```
Animate this exact character: 2.5-second friendly greeting, static camera, full body, plain solid dark background. The character gives a small respectful nod, smiles warmly, places the free hand over the heart with a slight bow, then returns to the idle pose. Keep everything else identical to the reference. No camera movement, no text.
```

### Технические параметры анимации

- 24 или 30 fps; длительность `idle` 4–6 с, `cast` 2,5–3 с.
- Разрешение 1080×1350 (допустимо 720×900 для мобильного, если инструмент не даёт больше).
- Приоритетный формат для игры: **WebM (VP9, alpha, без звука)**, 30 fps, качество высокое; дополнительно — **PNG-секвенция** (папка `frames/0001.png …`) и один **спрайт-лист** (сетка, например 6×6 для 36 кадров).
- Если инструмент не умеет альфу — рендерь на ровном хромакее `#00B140` или тёмно-синем `#0B1030` (без градиента и теней на фоне), я вырежу.
- Для `cast` в конце обязательно вернуться в стартовую позу — тогда в игре можно переключать `idle → cast → idle` без рывка.

### Как это делать (проверенная схема)

1. **Базовый кадр** (Midjourney/Flux/GPT-image) → выбрать лучший, убрать фон (remove.bg/Photoshop) → `char-alder.png`.
2. **Апскейл** до 1080×1350 (Topaz/Krea/Real-ESRGAN).
3. **Image-to-video**: загрузить `char-alder.png` как стартовый кадр, вставить промпт `idle` → получить 5 с видео. Затем тем же способом `cast`.
4. Проверить, что лицо не поехало; при необходимости прогнать через face-lock / reference.
5. **Удалить фон** у видео (Runway/Kling часто дают альфу; иначе хромакей + после вырезания в After Effects/CapCut/DaVinci).
6. Экспорт: WebM VP9 alpha + PNG-секвенция + превью-GIF/MP4.

Альтернатива для 3D-уровня (если хочется настоящий объём и поворот камеры):
- сгенерировать персонажа в A-pose на прозрачном фоне → **Meshy / Tripo / Rodin** (image-to-3D) → GLB → риг в **Mixamo / AccuRIG / Blender** → анимации Idle / Wave / Spell Cast → экспорт GLB/FBX. Это дольше и капризнее по лицу, зато персонаж будет реально 3D.

### Что вернуть

- `char-alder.png`, `char-alder-ardenor/terranor/astrovin/morveyn.png`, `char-rowan.png`, `char-linnea.png`, `char-casper.png`.
- `anim/anim-alder-idle.webm`, `anim-alder-idle-frames/…`, `anim-alder-idle-sheet.png`.
- `anim/anim-alder-cast.webm`, `anim-alder-cast-frames/…`, `anim-alder-cast-sheet.png`.
- По желанию — `expressions-*.png`.
- Для остальных персонажей анимации можно не делать сразу: в холле достаточно главного героя, остальные — статичные портреты/фигуры.
