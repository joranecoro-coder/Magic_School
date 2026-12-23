# Сообщение для вставки в другой ИИ-чат (копировать целиком)

> Скопируй весь текст ниже в чат с ИИ, который умеет генерировать изображения и/или анимировать (Midjourney, ChatGPT с генерацией картинок, Gemini/Imagen, Krea/Flux, Runway, Kling и т.п.). Если чат текстовый (без генерации) — он выступит арт-директором и поможет подготовить промпты/пайплайн.

---

Ты — арт-директор и художник по концепт-арту для мобильной фэнтези-игры **«Академия Полуночного Колокола»** (Telegram Mini App). Твоя задача — создать (или организовать создание) комплект оригинальных художественных ассетов в едином стиле и подготовить их к интеграции в игру. Можно и нужно использовать генерацию изображений, image-to-image, удаление фона и image-to-video.

## 1. Стиль (обязателен для всего)

Нужен **живописный стилизованный 3D / кадр из анимационного фильма**, а не плоский вектор и не детская карикатура:
- объёмные формы, выраженная светотень, блики и рефлексы;
- материалы: эмаль, литое и чеканное золото, сталь с гравировкой, бархат, плотное сукно с вышивкой, кожа, цветное стекло, пергамент;
- лёгкая живописная неоднородность (мазки, патина), но без грязи;
- свет: тёплый ключевой сверху-слева, холодный синий/фиолетовый контровой, мягкое свечение магии;
- полуреалистичные пропорции людей (7–7,5 голов), серьёзный героический тон;
- фон: тёмно-синий/индиговый сумрак, золото и магия светятся.

Формула стиля (добавляй в конец каждого промпта):
`painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end key art, 8k detail, no text`

Запрещено (negative prompt):
`flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, flat colors without shading, cheap mobile game art, plastic toy, blurry, low resolution, watermark, signature, logo, text, letters, misspelled text, distorted anatomy, extra fingers, extra limbs, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark`

Важно: **никаких названий и символики Гарри Поттера/Хогвартса и других франшиз**. Только классическая геральдическая структура и наши оригинальные дома.

## 2. Дома академии

| Дом | Зверь | Стихия | Основной | Второй | Тени |
| --- | --- | --- | --- | --- | --- |
| Арденор | лев | огонь | `#C8433F` алый | золото `#F4C15D` | `#3A151C` |
| Терранор | барсук | земля | `#D79A3E` янтарь | бледное золото `#F3D58A` | `#2A2413` |
| Астровин | ворон | воздух | `#4B7FE0` синий | бронза `#E3C48A` | `#111B3D` |
| Морвейн | змей | вода | `#2E9B74` изумруд | серебро `#B9DCCF` | `#0C2926` |

Девизы для пустых лент (текст добавим в игре, рисовать буквы не нужно): Арденор — «Audere est ardere», Терранор — «Radices tenent», Астровин — «Altius videre», Морвейн — «Viam invenire».

## 3. Что нужно сделать в первую очередь

### A. Четыре полных герба (главный приоритет)
Формат 3:4, 1536×2048, **прозрачный фон**, вид строго спереди, симметрично, по центру. Полный геральдический герб: фигурный щит с золотым кантом → за щитом стальной рыцарский шлем с забралом → над шлемом витой торсе в цветах дома → на торсе нашлемник-животное → вокруг шлема пышный акантовый намет (листья в цветах дома с контрастной подкладкой) → под щитом **пустая** изогнутая лента. Лента, таблички — без текста.

Промпт-шаблон:
`A complete original heraldic achievement for a wizarding academy house, front view, perfectly centered and symmetrical, isolated on transparent background. [HOUSE DESCRIPTION]. Ornate heater-shaped shield with beveled gold rim, embossed enamel and subtle scratches. Behind the shield: a polished steel knight's helm with visor, rivets and gold trim; above the helm a twisted torse in house colors and a crest beast standing on it. Around the helm: lush swirling acanthus-leaf mantling in house colors with contrasting lining, deep carved shadows between leaves. Beneath the shield: an empty curved parchment ribbon with gold edges, no text. Materials: aged gold, vitreous enamel, brushed steel, velvet fabric. Lighting: warm key light from upper left, cool blue rim light from behind, soft contact shadows, glowing highlights on gold edges. painterly stylized 3D animated-feature concept art, semi-realistic, rich hand-painted textures, cinematic volumetric lighting, intricate ornament, high-end key art, 8k detail, no text. Negative: flat vector, cartoon, clipart, text, letters, watermark, Harry Potter, Hogwarts. --ar 3:4`

Описания домов для подстановки:
- **Арденор:** `SHIELD: deep crimson-red enamel heater shield (#C8433F), beveled antique-gold rim. A noble golden lion rampant facing left in sculpted gold relief, detailed mane, curved tail. Dark burgundy chief band with three four-pointed golden ember stars (center larger). At the base three stylized golden flame tongues. HELM & CREST: steel knight's helm, torse in crimson and gold, on top a smaller golden lion holding a tiny flame. Mantling: crimson leaves with warm gold lining. Palette: crimson, antique gold, burgundy, ember orange.`
- **Терранор:** `SHIELD: warm amber-gold enamel heater shield (#D79A3E to #F3D58A), beveled antique-gold rim. A proud badger statant walking left: charcoal-brown fur, cream-white striped face and belly, standing on a dark umber earth mound. Deep umber chief band with three golden acorns. Golden grass blades at the base. HELM & CREST: steel helm, torse in amber and pale gold, on top a smaller amber-bronze badger. Mantling: burnished amber and deep umber leaves with pale-gold lining. Palette: amber, pale gold, umber, cream.`
- **Астровин:** `SHIELD: rich cobalt-blue enamel heater shield (#4B7FE0 to #2148A8), beveled antique bronze-gold rim. A heraldic raven displayed (wings spread wide, head in profile facing left with a sharp hooked beak and small feather crest) in sculpted bronze relief with layered feathers. Deep midnight-blue chief band with a bronze crescent moon in the center and two four-pointed bronze stars on the sides. At the base three elegant wavy wind lines in pale bronze. HELM & CREST: steel helm, torse in sapphire and bronze, on top a smaller bronze raven with raised wings. Mantling: sapphire-blue leaves with antique bronze lining. Palette: cobalt blue, antique bronze, midnight navy, pale silver.`
- **Морвейн:** `SHIELD: deep emerald-green enamel heater shield (#2E9B74 to #125A48), beveled antique-gold rim with wave engravings. A long silver-white serpent coiled in an elegant S-shaped double coil, head raised at the upper left, forked tongue, pale belly scales, high relief. Deep teal chief band with three silver water drops. At the base layered silver and emerald sea waves with foam crests. HELM & CREST: steel helm with silver-blue sheen, torse in emerald and silver, on top a smaller silver serpent coiled with raised head. Mantling: emerald leaves with pale silver lining. Palette: emerald green, silver-white, deep teal, antique gold.`

Дополнительно к гербам (можно после утверждения гербов): для каждого дома **витражное окно** 3:4 1536×2048 (готическая арка, мозаика из цветного стекла в цветах дома, в центре — тот же герб как часть витража, тёмные свинцовые переплёты, яркий контровой свет, без текста) и **настенная панель** 1:1 2048×2048 (резная тёмно-дубовая рама с золотым кантом, бархатный фон, герб как объёмный барельеф, свет факелов).

### B. Персонаж для холла + анимации
Нужен один главный герой в 4 цветах домов и 2 анимации.

Базовый промпт (подставить описание и цвета дома):
`Full-body character design of a young wizarding academy student, Alder: a calm and determined young man about 19 years old, warm tan skin (#E8B48F), short slightly tousled dark chestnut-brown hair (#3A2A25), calm deep green eyes (#4E7A5A), straight nose, defined jawline, subtle confident half-smile, lean athletic build, 7.5 heads tall, a small gold hair clasp. He stands in a relaxed confident three-quarter pose facing the viewer, weight on one leg, left hand resting on the hip, right hand holding an intricately carved rowan-wood wand with a glowing amber crystal in an openwork gold cage. Wearing a dark indigo academy robe with fine gold embroidery and high collar over a dark waistcoat, cream shirt, leather belt with a small pouch and two glowing potion vials, leather bracers, tall leather boots with brass buckles. The robe's inner lining, scarf and trim are crimson red (#C8433F) with antique gold (#F4C15D) lining and ember accents. Realistic proportions, natural eyes, detailed face, correct five fingers. painterly stylized 3D animated-feature concept art, rich hand-painted textures, cinematic lighting, warm key light upper left, cool blue rim light, isolated on transparent background, full body in frame. Negative: chibi, cartoon for kids, huge eyes, flat vector, extra fingers, extra limbs, text, watermark, background scenery, ground shadow. --ar 4:5`

Сохрани того же героя в 4 вариантах цвета мантии/подкладки/шарфа: Арденор (алый+золото), Терранор (янтарь+бледное золото), Астровин (синий+бронза), Морвейн (изумруд+серебро). Лицо, поза и палочка не меняются.

Анимации (через image-to-video из утверждённого кадра; камера неподвижна; ровный тёмно-синий фон `#0B1030` или хромакей `#00B140`; 24–30 fps; 1080×1350):
1. **Idle, 4–6 с, бесшовный цикл:** `Animate this exact character as a seamless 5-second idle loop. Full body locked in frame, static camera, plain solid dark blue background. Gentle natural breathing, subtle weight shift, slow blink twice, eyes glance slightly left and right, soft wind moves the robe hem, mantle, scarf and a few hair strands. Warm wand crystal pulses softly. Keep the face, proportions, costume, colors and lighting identical to the reference image. No camera movement, no text, no extra objects, no morphing.`
2. **Cast, 2,5–3 с (взмах палочкой):** `Animate this exact character: 3-second magical wand gesture, static camera, full body visible, plain solid dark blue background. Starting in the idle pose, the character smoothly raises the wand in a graceful circular arc, drawing a glowing golden-cyan trail of light; at the peak, bright sparks and a small magical burst flare from the crystal, a soft gust lifts the robe, mantle and scarf, warm light illuminates the face; then the character lowers the wand and returns exactly to the starting pose. Confident focused expression turning into a slight smile. Keep face, proportions, costume, colors and lighting identical to the reference image. No camera movement, no text, no cutting, no morphing.`

Нужно вернуть: PNG героя (прозрачный фон), WebM/MP4 с альфой (или на хромакее) + PNG-секвенцию/спрайт-лист для `idle` и `cast`.

По желанию — остальные три персонажа в том же стиле и той же схеме:
- **Роуэн:** весёлая смелая девушка ~18 лет, светлая кожа с веснушками (#F4CDB0), медно-рыжие волосы (#B5532D) в толстой косе через плечо, яркие зелёные глаза (#5B8F5E), озорная уверенная улыбка, ивовая палочка с лунным кристаллом.
- **Линнея:** внимательная задумчивая девушка ~18 лет, фарфоровая кожа (#F1D3BC), длинные прямые золотисто-русые волосы (#E3C27A) ниже плеч, ясные голубые глаза (#4C7BB8), спокойное наблюдательное выражение, берёзовая палочка со звёздным кристаллом и маленький блокнот.
- **Каспер:** добродушный надёжный юноша ~19 лет, тёмная кожа (#8C5A3C), короткие чёрные кудри (#181418), тёплые карие глаза (#3B2A20), широкие плечи, открытая улыбка, кедровая палочка с кристаллом-фонариком.

### C. Пять питомцев
Формат 1:1, 1024×1024, прозрачный фон, тот же стиль. Для каждого — портрет и по возможности 2–4-секундная анимация покоя (парит/машет крыльями/мерцает), камера неподвижна.
1. **Бумажный журавлик** — оригами-журавлик из тёплого пергамента с мелкими рукописными строками (нечитаемыми) и золотыми краями, изнутри тёплое золотое свечение, красная нить на шее.
2. **Хрустальная ласточка** — полупрозрачная стеклянная ласточка в полёте, гранёные крылья, холодное серебристо-голубое свечение, звёздочка-ядро в груди, шлейф стеклянной пыльцы.
3. **Огненная саламандра** — небольшая саламандра с глянцевой обсидианово-чёрной кожей, раскалёнными оранжевыми прожилками, золотыми глазами, короной пламени на голове и хвосте, сидит настороже, вокруг искры.
4. **Лунный журавль** — эфемерный журавль из жемчужно-белых и серебристо-голубых перьев, полупрозрачные кончики крыльев, серебряный полумесяц на лбу, лунный ореол, звёздная пыль.
5. **Феникс «Аврора»** — небольшой величественный феникс, оперение как рассвет: алое и розовое в груди, золото, фиолет и бирюза на концах крыльев, длинные хвостовые перья со sparks и лентами света.

### D. Элементы уроков (иконки 1:1, 1024×1024, прозрачный фон, читаемы при 48 px)
- **Руны заклинаний (6):** круглые резные плитки из обсидиана с бронзой и светящимся символом: Искра — пламя (#FF8A5C), Волна — завиток волны (#6EC6F2), Ветер — тройной завиток (#B9C8F2), Камень — гранёный кристалл (#D6B27A), Звезда — четырёхлучевая звезда (#F6D27A), Луна — серп (#C9B6F5).
- **Ингредиенты (10):** Мята-туманница (заиндевелые листья с туманом, #7AD6A4), Тлеющий уголёк (уголь с огненными прожилками, #FF8A5C), Утренняя роса (капля на листе, #8FD3E8), Корень шептуна (витой корень с узлами-«лицом», #C99762), Шляпка полуночницы (фиолетовый гриб со звёздными точками, #B591E8), Ягода зарянки (гроздь алых светящихся ягод, #F27A8A), Осколок льда (гранёный голубой кристалл, #A9D8F5), Перо ветра (кремовое перо, растворяющееся в завихрениях, #E8D9B8), Лепесток огнецвета (оранжево-золотой лепесток с искрами, #F2A65C), Шип дикого тёрна (тёмная ветка с шипами, #9AA678).
- **Растения для Травологии (доп. 5):** Ромашка-зарянка (золотые лепестки, янтарная серединка, #F6D27A), Лист смородины (резной зелёный лист с росой, #9AD67A), Липовый цвет (кремово-золотые цветы с прицветником, #E8D08A), Падь-черника (тёмно-синие ягоды с фиолетовым туманом, #5D4BB5), Серый мох (серо-зелёный мох на камне, #9AA3A8).
- **Зелья (4):** Сонный отвар (лавандово-мятная жидкость, медленные пузыри), Отвар бодрости (золотисто-янтарная с искрами), Зелье тумана (молочно-серо-зелёный туман внутри колбы), Чернильный эликсир (тёмно-индиговая жидкость с серебряными звёздами). Колбы с пробками, этикетки пустые.
- **Котёл** (чугунный, бронзовый кант, светящееся варево, половник), **3 корзины** (с эмблемами котла, чашки, черепа), **свиток рецепта** (пергамент без текста).
- **Фоны классов 16:9** (без текста и людей): кабинет заклинаний со свечами и рунами в воздухе; лаборатория зелий с очагом, котлом и полками склянок; оранжерея с диковинными растениями.

### E. Фон холла и предметы коллекции (после этапа A–C)
- **Холл, 16:9 2560×1440, без людей, без текста, без гербов:** готический зал академии ночью, тёмные каменные стены, колонны, факелы, парящие свечи, тёплый золотой свет и индиговые тени; **слева чистая стена под настенную панель, справа пустая готическая арка под витраж** (фронтально).
- **Сундуки (3):** Дорожный (бирюзово-зелёное дерево, латунь, верёвка, бирюзовое свечение), Кованый (тёмный дуб, кованое железо, янтарный камень), Звёздный (синий лак, серебро, созвездия, звёздные сапфиры).
- **Мётлы (6):** «Вересковый прут» (простая, вереск, бирюзовая ткань), «Вестник зари» (золотистый ясень, медь, рассветное свечение), «Лазурный вихрь» (синий лак, серебро, вихри), «Алый метеор» (тёмно-алый, обугленные концы, искры), «Лунный серп» (серебристо-голубая, полумесяц на ручке), «Звездопад» (тёмно-фиолетовая, золотые созвездия, звёздная пыль).
- **Палочки распределения (8):** Рябиновый страж (рябина, красные ягоды, грозовая искра), Ивовый шёпот (бледная ива, серебро, лунный камень), Кедровый маяк (кедр, латунный фонарик, светлячки), Можжевельниковый странник (витой можжевельник, ягоды, нефритовый кристалл), Ольховый судья (серая ольха, волны, жемчуг), Ясеневый исследователь (звёздная карта, сапфировая звезда), Берёзовый рассвет (белая берёза, янтарная слеза), Кленовый звонарь (красный клён, серебряный колокольчик).
- **Рамки аватара (3):** «Перо и чернила» (бронза, перья, чернильница), «Морозный узор» (серебро-голубой лёд, кристаллы), «Семь ветров» (золото-серебро, завихрения, компасные звёзды). Центр полностью прозрачный.
- **Мантии (9):** 4 стартовых в цветах домов + «Дорожный плащ» (бирюзово-зелёная шерсть, кожаные ремни), «Мантия полуночного шёлка» (индиго, созвездия), «Мантия закатного стекла» (алый-янтарный-фиолетовый, как витраж), «Мантия полярного сияния» (тёмно-синий шёлк с аврорами, меховой воротник), «Мантия звёздного часа» (тёмно-фиолетовый бархат, падающие звёзды).
- **Сторис-фоны 9:16 1080×1920:** 4 в цветах домов + универсальный ночной вид академии на скале.

## 4. Форматы и имена файлов (обязательно для интеграции)
- Статика: PNG/WebP **с альфой** для объектов, JPEG/WebP без альфы для фонов. Без текста, водяных знаков, обрезанных краёв.
- Размеры: гербы 1536×2048 (3:4); персонажи 1080×1350 (4:5); питомцы/предметы/иконки 1024×1024; фоны 2560×1440 (16:9); сторис 1080×1920.
- Имена (латиница, kebab-case): `crest-ardenor.png`, `crest-terranor.png`, `crest-astrovin.png`, `crest-morveyn.png`; `window-<house>.png`, `plaque-<house>.png`; `char-alder.png`, `char-alder-ardenor.png`, `char-alder-terranor.png`, `char-alder-astrovin.png`, `char-alder-morveyn.png`, `char-rowan.png`, `char-linnea.png`, `char-casper.png`; `anim-alder-idle.webm`, `anim-alder-idle-sheet.png`, `anim-alder-idle-frames/0001.png…`, `anim-alder-cast.webm`, `anim-alder-cast-sheet.png`, `anim-alder-cast-frames/…`; `pet-paper-crane.png`, `pet-glass-swallow.png`, `pet-fire-salamander.png`, `pet-lunar-crane.png`, `pet-phoenix.png`; `rune-flame.png` … `rune-moon.png`; `ing-mint.png` … `ing-thorn.png`; `potion-sleep.png`, `potion-vigor.png`, `potion-fog.png`, `potion-ink.png`; `hall-bg-empty.png`; `chest-travel.png`, `chest-forged.png`, `chest-stellar.png`; `broom-*.png`; `wand-*.png`; `frame-*.png`; `mantle-*.png`; `share-bg-*.png`.
- Анимация: камера неподвижна, фон ровный (`#0B1030` или хромакей `#00B140`), 24–30 fps; `idle` 4–6 с бесшовный цикл, `cast` 2,5–3 с с возвратом в исходную позу; на выходе WebM VP9 alpha + PNG-секвенция/спрайт-лист (`idle` ≈ 5 с, `cast` ≈ 3 с, сетка 6×6 для 36 кадров или 8×9 для 72 кадров).

## 5. Как работать
1. Сначала сгенерируй **4 варианта герба Арденора** и **2 варианта Алдера**, выбери/покажи лучшие, зафиксируй сид и стиль.
2. Затем сделай серию в том же стиле: остальные гербы, Алдера в 4 цветах, остальных персонажей (по желанию), питомцев.
3. Анимации делай только из утверждённых статичных кадров (image-to-video), с проверкой, что лицо/костюм не «плывут».
4. После генерации удали фон (remove.bg / Photoroom / Photoshop), проверь края и размеры.
5. В конце собери файлы по папкам: `crests/`, `characters/`, `animations/`, `pets/`, `study/`, `world/`, `items/`, `ui/`, `share/` — и выдай список того, что готово, а что нет.

Начни с вопросов, если что-то неясно, или сразу сделай первые тесты: **герб Арденора** и **Алдера**.
