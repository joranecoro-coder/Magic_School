# Академия Полуночного Колокола — полный список игровых ассетов и промптов

Этот файл можно целиком передать другому ИИ-художнику: внутри — единый стиль, негативный промпт, технические требования и готовые английские промпты для **всех** игровых картинок. Рядом лежит машинно-читаемый `game-assets-manifest.json` с теми же данными.

## 1. Сколько чего есть в игре

### Коллекционные предметы — 36
| Тип | Обычные | Элитные | Мифические | Всего |
| --- | ---: | ---: | ---: | ---: |
| Метла (`broom`) | 4 | 4 | 4 | 12 |
| Артефакт (`artifact`) | 4 | 4 | 4 | 12 |
| Питомец (`pet`) | 4 | 4 | 4 | 12 |
| **Итого** | **12** | **12** | **12** | **36** |

### Остальные игровые ассеты
| Категория | Количество | Что это | Статус |
| --- | ---: | --- | --- |
| Палочки распределения | 8 | Полноразмерные картинки `public/wands/<id>.webp` | 8 активных файлов уже есть; 4 старых файла лежат в папке без использования |
| Портреты учеников | 8 | Полноразмерные портреты `public/students/<portrait>.webp` | 8 файлов уже есть |
| Базовые образы учеников | 4 | Запасные образы без портрета (сейчас SVG) | опционально |
| Гербы факультетов | 4 | `public/game-crests/<slug>.webp` | 4 файла уже есть |
| Сундуки | 3 (+3 открытых кадра) | `travel`, `forged`, `star`; закрытый и открытый кадр для анимации | растровых файлов нет, сейчас SVG |
| Предметы коллекции | 36 | Метлы, артефакты, питомцы | растровых файлов нет, сейчас SVG |
| Ингредиенты зельеварения | 12 | `content/study.json` | растровых файлов нет, сейчас SVG |
| Зелья (рецепты) | 4 | `sleep`, `vigor`, `fog`, `ink` | растровых файлов нет, опционально |

**Итого промптов в этом файле:** 82 (79 основных + 3 открытых кадра сундуков).
**Уже есть растровых WebP в `public/`:** 24 файла: 4 герба, 8 портретов, 12 файлов палочек (8 актуальных + 4 старых).
**Нужно сгенерировать/заменить:** 36 предметов, 3 сундука (лучше по 2 кадра), 12 ингредиентов, 4 зелья; при желании — перегенерировать 8 палочек, 8 портретов и 4 герба в новом едином стиле.

## 2. Единый стиль и правила для другого ИИ

### Style core — вставлять в каждый промпт
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text
```

### Negative prompt — вставлять в каждый промпт
```text
flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark
```

### Технические требования
- **Фон:** для всех предметов, персонажей, палочек, сундуков, ингредиентов и гербов — прозрачный PNG/WebP с альфой. Никаких белых/чёрных подложек, рамок и водяных знаков.
- **Текст:** не рисовать. Ленты гербов, этикетки и таблички — пустые; названия и девизы добавляются кодом.
- **Свет:** тёплый ключевой сверху-слева, холодный синий/фиолетовый контровой справа-сзади; тёмно-синяя/индиговая среда, золото и магия светятся.
- **Композиция:** объект по центру, с запасом 6–10% от краёв, ничего не обрезано; у персонажей ступни не обрезаны, отступ снизу 2–3%.
- **Серийность:** сначала сгенерируй один пробный ассет (например, герб Арденора или метлу «Полуночный прут»), зафиксируй стиль/референс/сид, потом генерируй остальные той же серией.
- **Персонажи и палочки:** в портретах учеников **не рисуй палочку**: правая рука должна быть пустой, слегка приподнятой у пояса/груди, с мягко согнутыми пальцами — приложение накладывает выбранную игроком палочку отдельным слоем. Это нужно, чтобы в руке всегда была правильная палочка.
- **Анимация сундуков:** генерируй закрытый кадр и открытый кадр с тем же ракурсом/масштабом; из них можно собрать плавное открытие и свечение кодом. По желанию — 4 кадра открытия единым листом.
- **Анимация персонажей:** для «чуть двигались» лучше отдать слои или короткие циклы: тело/голова/рука/плащ/глаза отдельно, либо видео/секвенцию с неподвижной камерой на однотонном фоне. В игре уже есть CSS-анимации для портретов; новые ассеты можно встроить в них.
- **Форматы для возврата:** PNG/WebP с альфой; исходники складывать в `art/incoming/` по папкам из раздела 11. Финальную оптимизацию под Telegram сделаю я.

## 3. Гербы факультетов — 4
| Файл | Название | Символ | Цвета |
| --- | --- | --- | --- |
| `public/game-crests/vspolokh.webp` | Арденор | Золотой лев | #C8433F / #F4C15D / #3A151C |
| `public/game-crests/korney.webp` | Терранор | Янтарный барсук | #D79A3E / #F3D58A / #2A2413 |
| `public/game-crests/zerkala.webp` | Астровин | Лазурный ворон | #4B7FE0 / #E3C48A / #111B3D |
| `public/game-crests/tumana.webp` | Морвейн | Серебряная змея | #2E9B74 / #B9DCCF / #0C2926 |

### Герб: Арденор (`vspolokh`)
- **Файл:** `public/game-crests/vspolokh.webp` (сейчас есть; можно заменить на новый).
- **Девиз:** «Гореть — значит выбирать» / Audere est ardere. На гербе девиз не рисуем — лента пустая.
- **Стихия и ветер:** Огонь, Южный ветер.
- **Описание:** Дом смелых, честных и решительных, согретый южным ветром. Здесь не ждут, пока буря утихнет, — здесь учатся танцевать в её центре, а золотой лев на гербе напоминает: гореть — значит выбирать. Арденор первым встречает рассвет над Южной часовней. Его ученики спорят громче всех, первыми идут вперёд и дольше всех помнят данное слово.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. A deep crimson-red enamel heater shield (#C8433F) with a broad beveled antique-gold rim and fine engraved filigree. A noble golden lion rampant stands on its hind legs facing left in sculpted gold relief, detailed mane and curved tail, on a dark burgundy chief band three four-pointed golden ember stars. At the base three stylized golden flame tongues and tiny glowing embers. Behind the shield a polished steel knight helmet with a closed visor, twisted crimson-and-gold torse, a small golden lion crest figure on top, lush crimson-red acanthus mantling with warm gold lining, and a curved blank parchment ribbon below. Palette: crimson, antique gold, burgundy, ember orange. Complete heraldic achievement, centered, symmetrical, full shield and crest visible with 6-8% margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end fantasy game heraldry, 3:4 vertical composition. All ribbons and scrolls are completely blank, no text, no letters. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Герб: Терранор (`korney`)
- **Файл:** `public/game-crests/korney.webp` (сейчас есть; можно заменить на новый).
- **Девиз:** «Держать, пока держится мир» / Radices tenent. На гербе девиз не рисуем — лента пустая.
- **Стихия и ветер:** Земля, Восточный ветер.
- **Описание:** Дом верных, терпеливых и заботливых, хранимый восточным ветром. Здесь знают: большое вырастает не за ночь, а из ежедневной заботы и честного труда, — и янтарный барсук на гербе бережно хранит эти корни. Терранор ухаживает за садом, который держит остров в небе. Его ученики первыми приходят на помощь, последними гасят свет и помнят дни рождения всех бумажных журавликов.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. A warm amber-gold enamel heater shield (#D79A3E to #F3D58A) with a beveled antique-gold rim and embossed leaf pattern. A proud badger statant walking left in sculpted relief: charcoal-brown fur, cream-white striped face and belly, standing on a dark umber earth mound. Deep umber chief band with three golden acorns, small golden grass blades at the base. Behind the shield a polished steel knight helmet, twisted amber-and-pale-gold torse, a small amber-bronze badger crest figure on top, burnished amber and deep umber acanthus mantling with pale-gold lining, and a curved blank parchment ribbon below. Palette: amber, pale gold, umber, cream. Complete heraldic achievement, centered, symmetrical, full shield and crest visible with 6-8% margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end fantasy game heraldry, 3:4 vertical composition. All ribbons and scrolls are completely blank, no text, no letters. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Герб: Астровин (`zerkala`)
- **Файл:** `public/game-crests/zerkala.webp` (сейчас есть; можно заменить на новый).
- **Девиз:** «Смотреть глубже, чем принято» / Altius videre. На гербе девиз не рисуем — лента пустая.
- **Стихия и ветер:** Воздух, Северный ветер.
- **Описание:** Дом любознательных, ясных умом и изобретательных, ведомый северным ветром. Здесь любят точные вопросы и не боятся ответов, которые всё меняют, а лазурный ворон на гербе уносит мысли выше привычных границ. Астровин хранит библиотеку, где книги спорят друг с другом. Его ученики умеют услышать тишину между словами и собрать из осколков цельную картину.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. A rich cobalt-blue enamel heater shield (#4B7FE0 to #2148A8) with a beveled antique bronze-gold rim and engraved stars. A heraldic raven displayed with wide spread wings, head in profile facing left, sharp hooked beak and small feather crest, sculpted in bronze relief with layered feathers and cool blue reflections. A deep midnight-blue chief band with a bronze crescent moon in the center and two four-pointed bronze stars on the sides, three elegant wavy wind lines in pale bronze at the base. Behind the shield a polished steel knight helmet with antique bronze-gold trim, sapphire-and-bronze torse, a small bronze raven crest with raised wings, lush sapphire-blue acanthus mantling with antique bronze lining, and a curved blank silver-parchment ribbon below. Palette: cobalt blue, antique bronze, midnight navy, pale silver. Complete heraldic achievement, centered, symmetrical, full shield and crest visible with 6-8% margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end fantasy game heraldry, 3:4 vertical composition. All ribbons and scrolls are completely blank, no text, no letters. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Герб: Морвейн (`tumana`)
- **Файл:** `public/game-crests/tumana.webp` (сейчас есть; можно заменить на новый).
- **Девиз:** «Видеть путь там, где его нет» / Viam invenire. На гербе девиз не рисуем — лента пустая.
- **Стихия и ветер:** Вода, Западный ветер.
- **Описание:** Дом амбициозных, находчивых и проницательных, следующий за западным ветром. Здесь ценят гибкий ум, умение ждать и смелость хотеть большего, а серебряная змея на гербе учит находить путь там, где его нет. Морвейн не спорит с препятствием — он находит щель. Его ученики раньше других замечают, куда дует ветер перемен, и умеют договориться даже с ним.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. A deep emerald-green enamel heater shield (#2E9B74 to #125A48) with a beveled antique-gold rim and wave engravings. A long silver-white serpent coiled in an elegant S-shaped double coil, head raised at upper left with a small open mouth and forked tongue, pale belly scales and blue-green reflections, sculpted in high relief. Deep teal chief band with three silver water drops, layered silver and emerald sea waves with white foam crests at the base. Behind the shield a polished steel knight helmet with a silver-blue sheen, emerald-and-silver torse, a small silver serpent crest coiled with raised head, lush emerald-green acanthus mantling with pale-silver lining, and a curved blank silver-parchment ribbon below. Palette: emerald green, silver-white, deep teal, antique gold. Complete heraldic achievement, centered, symmetrical, full shield and crest visible with 6-8% margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end fantasy game heraldry, 3:4 vertical composition. All ribbons and scrolls are completely blank, no text, no letters. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 4. Портреты учеников — 8
Все 8 портретов уже есть в `public/students/`, но их можно перегенерировать в едином стиле. В каждом промпте специально указано: **правая рука пустая, палочку не рисуем** — её накладывает приложение.

### Юноша · Арденор — `a1-ardenor`
- **ID персонажа:** `portrait-a1` · **Факультет:** Арденор (Золотой лев) · **Пол:** юноша.
- **Файл:** `public/students/a1-ardenor.webp` (сейчас есть).
- **Цвета:** кожа `#E8C4A5`, волосы `#D4A45F`, глаза `#4E7A5A`, акцент `#C8433F`, причёска: short.
- **Описание:** Смелый и прямой. Носит алую мантию сдержанно, но всегда готов первым защитить товарища.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a brave, direct 19-year-old male wizarding academy student, warm light skin (#E8C4A5), short golden-brown hair (#D4A45F), calm deep green eyes (#4E7A5A), wearing a dark indigo academy robe with crimson-red (#C8433F) lining and antique-gold (#F4C15D) trim, a small golden lion crest embroidered on the chest, crimson house scarf. He stands confidently in a relaxed three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed at his side; subtle confident half-smile, natural friendly expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Девушка · Арденор — `a2-ardenor`
- **ID персонажа:** `portrait-a2` · **Факультет:** Арденор (Золотой лев) · **Пол:** девушка.
- **Файл:** `public/students/a2-ardenor.webp` (сейчас есть).
- **Цвета:** кожа `#8A5740`, волосы `#211716`, глаза `#5B8F5E`, акцент `#F4C15D`, причёска: curly.
- **Описание:** Весёлая, решительная и не боится быть первой. Золотая нить на её алой мантии напоминает о смелых поступках.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a cheerful, determined 19-year-old female wizarding academy student, deep brown skin (#8A5740), short curly black hair (#211716), bright green eyes (#5B8F5E), wearing a dark indigo academy robe with crimson-red (#C8433F) lining and gold (#F4C15D) thread embroidery, a small golden lion crest on the chest, crimson house scarf with gold edging. She stands in a lively three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; warm confident smile. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Юноша · Терранор — `t1-terranor`
- **ID персонажа:** `portrait-t1` · **Факультет:** Терранор (Янтарный барсук) · **Пол:** юноша.
- **Файл:** `public/students/t1-terranor.webp` (сейчас есть).
- **Цвета:** кожа `#B77A58`, волосы `#2B211B`, глаза `#5D4A37`, акцент `#D79A3E`, причёска: short.
- **Описание:** Терпеливый и надёжный. Предпочитает действовать основательно и замечает то, что другие упускают.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a patient, reliable 19-year-old male wizarding academy student, warm tan skin (#B77A58), short dark brown hair (#2B211B), steady warm brown eyes (#5D4A37), wearing a dark indigo academy robe with warm amber (#D79A3E) lining and pale-gold (#F3D58A) trim, a small amber badger crest embroidered on the chest, amber house scarf. He stands grounded and calm in a relaxed three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed at his side; gentle dependable expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Девушка · Терранор — `t2-terranor`
- **ID персонажа:** `portrait-t2` · **Факультет:** Терранор (Янтарный барсук) · **Пол:** девушка.
- **Файл:** `public/students/t2-terranor.webp` (сейчас есть).
- **Цвета:** кожа `#F0CCB0`, волосы `#30252B`, глаза `#584B3E`, акцент `#F3D58A`, причёска: short.
- **Описание:** Практичная и наблюдательная. Умеет сохранять спокойствие, когда другим хочется торопиться.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a practical, observant 19-year-old female wizarding academy student, fair skin (#F0CCB0), short dark brown hair (#30252B), calm brown eyes (#584B3E), wearing a dark indigo academy robe with warm amber (#D79A3E) lining and pale-gold (#F3D58A) trim, a small amber badger crest on the chest, amber house scarf. She stands in a composed three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; thoughtful quiet expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Юноша · Астровин — `s1-astrovin`
- **ID персонажа:** `portrait-s1` · **Факультет:** Астровин (Лазурный ворон) · **Пол:** юноша.
- **Файл:** `public/students/s1-astrovin.webp` (сейчас есть).
- **Цвета:** кожа `#E9C0A2`, волосы `#2C2526`, глаза `#718DAA`, акцент `#4B7FE0`, причёска: short.
- **Описание:** Любознательный и дальновидный. Смотрит выше башен и задаёт вопросы, до которых остальные ещё не дошли.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a curious, far-sighted 19-year-old male wizarding academy student, light warm skin (#E9C0A2), short dark brown hair (#2C2526), clear blue-grey eyes (#718DAA), wearing a dark indigo academy robe with cobalt-blue (#4B7FE0) lining and antique-bronze (#E3C48A) trim, a small bronze raven crest with spread wings embroidered on the chest, blue house scarf. He stands in an open three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; inquisitive thoughtful expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Девушка · Астровин — `s2-astrovin`
- **ID персонажа:** `portrait-s2` · **Факультет:** Астровин (Лазурный ворон) · **Пол:** девушка.
- **Файл:** `public/students/s2-astrovin.webp` (сейчас есть).
- **Цвета:** кожа `#F1D3BC`, волосы `#30232F`, глаза `#4C7BB8`, акцент `#E3C48A`, причёска: short.
- **Описание:** Внимательная к деталям и тихо уверенная. Верит, что хороший вопрос открывает больше дверей, чем быстрый ответ.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of an attentive, quietly confident 19-year-old female wizarding academy student, fair skin (#F1D3BC), short dark brown hair (#30232F), bright blue eyes (#4C7BB8), wearing a dark indigo academy robe with cobalt-blue (#4B7FE0) lining and antique-bronze (#E3C48A) trim, a small bronze raven crest on the chest, blue house scarf. She stands in a poised three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; calm intelligent expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Юноша · Морвейн — `m1-morveyn`
- **ID персонажа:** `portrait-m1` · **Факультет:** Морвейн (Серебряная змея) · **Пол:** юноша.
- **Файл:** `public/students/m1-morveyn.webp` (сейчас есть).
- **Цвета:** кожа `#B77A58`, волосы `#241B18`, глаза `#53665F`, акцент `#2E9B74`, причёска: short.
- **Описание:** Добродушный и надёжный. Умеет слушать и всегда находит путь в запутанной ситуации.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a kind, reliable 19-year-old male wizarding academy student, warm tan skin (#B77A58), short dark brown hair (#241B18), calm grey-green eyes (#53665F), wearing a dark indigo academy robe with emerald-green (#2E9B74) lining and pale-silver (#B9DCCF) trim, a small silver serpent crest embroidered on the chest, emerald house scarf. He stands in a friendly relaxed three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; warm reassuring expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Девушка · Морвейн — `m2-morveyn`
- **ID персонажа:** `portrait-m2` · **Факультет:** Морвейн (Серебряная змея) · **Пол:** девушка.
- **Файл:** `public/students/m2-morveyn.webp` (сейчас есть).
- **Цвета:** кожа `#71412F`, волосы `#191311`, глаза `#513A2D`, акцент `#B9DCCF`, причёска: curly.
- **Описание:** Спокойная и чуткая. Умеет услышать то, что скрывает тишина, и найти дорогу даже в тумане.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a calm, sensitive 19-year-old female wizarding academy student, deep brown skin (#71412F), short curly black hair (#191311), dark warm brown eyes (#513A2D), wearing a dark indigo academy robe with emerald-green (#2E9B74) lining and pale-silver (#B9DCCF) trim, a small silver serpent crest on the chest, emerald house scarf. She stands in a graceful three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; serene attentive expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 5. Базовые образы учеников — 4 (опционально)
Сейчас это запасные SVG-образы без растровых портретов. Можно сгенерировать для единого стиля.

### alder — Спокойный и упорный
- **Файл (если генерировать):** `public/students/alder.webp` (опционально).
- **Описание:** Рано приходит в библиотеку и поздно уходит из мастерской. Верит, что характер — это привычка не сдаваться.
- **Цвета:** кожа `#E8B48F`, волосы `#3A2A25`, глаза `#4E7A5A`, акцент `#D24A43`, причёска: short.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a calm, persistent 19-year-old male wizarding academy student, warm tan skin (#E8B48F), short slightly tousled dark chestnut hair (#3A2A25), deep green eyes (#4E7A5A), wearing a dark indigo academy robe with fine gold embroidery and high collar, crimson-red (#D24A43) lining, a simple leather belt with a small pouch and potion vials, tall leather boots. He stands in a relaxed confident three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; quiet determined expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### rowan — Смешливая и решительная
- **Файл (если генерировать):** `public/students/rowan.webp` (опционально).
- **Описание:** Первой вызывается на спор и последней признаёт поражение. Говорит, что веснушки — это искры, которые не поместились в палочку.
- **Цвета:** кожа `#F4CDB0`, волосы `#B5532D`, глаза `#5B8F5E`, акцент `#E8B86A`, причёска: braid.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a cheerful, determined 19-year-old female wizarding academy student, fair skin with light freckles (#F4CDB0), copper-red hair in a long braid (#B5532D), warm green eyes (#5B8F5E), wearing a dark indigo academy robe with fine gold embroidery, warm golden-amber (#E8B86A) lining, a simple leather belt with potion vials and tall leather boots. She stands in a lively three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; bright mischievous smile. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### linnea — Внимательная к деталям
- **Файл (если генерировать):** `public/students/linnea.webp` (опционально).
- **Описание:** Замечает то, что пропускают остальные: дрогнувшую тень, лишнюю запятую, несказанное слово.
- **Цвета:** кожа `#F1D3BC`, волосы `#E3C27A`, глаза `#4C7BB8`, акцент `#8EA4F2`, причёска: long.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of an attentive, detail-loving 19-year-old female wizarding academy student, fair skin (#F1D3BC), long golden-blonde hair (#E3C27A), clear blue eyes (#4C7BB8), wearing a dark indigo academy robe with fine gold embroidery, periwinkle-blue (#8EA4F2) lining, a small leather satchel and potion vials, tall leather boots. She stands in a graceful three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; observant gentle expression. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### casper — Добродушный и надёжный
- **Файл (если генерировать):** `public/students/casper.webp` (опционально).
- **Описание:** Тот, к кому приходят за советом и чашкой чая. Умеет дружить так, что рядом с ним становится спокойнее.
- **Цвета:** кожа `#8C5A3C`, волосы `#181418`, глаза `#3B2A20`, акцент `#2E9B74`, причёска: curly.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. Full-body portrait of a good-natured, dependable 19-year-old male wizarding academy student, deep brown skin (#8C5A3C), short curly black hair (#181418), warm dark brown eyes (#3B2A20), wearing a dark indigo academy robe with fine gold embroidery, emerald-green (#2E9B74) lining, a simple leather belt with a pouch and potion vials, tall leather boots. He stands in a relaxed friendly three-quarter pose, weight on one leg, RIGHT HAND held slightly raised near waist level with fingers gently curled as if holding a wand — NO wand drawn, left hand relaxed; warm gentle smile. Full body from head to feet, natural realistic proportions, centered, feet uncropped with 3% bottom margin, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game character art, 4:5 vertical composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 6. Палочки — 8
Актуальные палочки распределения. В `public/wands/` уже есть 8 актуальных WebP (плюс 4 старых неиспользуемых файла: `wand-birch.webp`, `wand-dawn.webp`, `wand-emerald.webp`, `wand-sunfeather.webp`).

### Рябиновый страж — `rowan-spark`
- **Файл:** `public/wands/rowan-spark.webp` (сейчас есть).
- **Характеристики:** древесина — Рябина; сердцевина — Искра грозы; длина — 30 см; свойство — Защитник; цвет — `#E45C4F`.
- **Описание:** Смелость без расчёта — просто искра. Смелость, подкреплённая верностью, — уже щит. Эта палочка первой оказывается в руке, когда нужно заслонить кого-то.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a slender rowan wood wand (#E45C4F) with fine rowan-berry and lightning-bolt carvings, storm-spark core glowing at the tip, crimson crystal, elegant tapered silhouette, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Ивовый шёпот — `willow-moon`
- **Файл:** `public/wands/willow-moon.webp` (сейчас есть).
- **Характеристики:** древесина — Ива; сердцевина — Лунная соль; длина — 27 см; свойство — Дипломат; цвет — `#8BA7D9`.
- **Описание:** Слышит то, что не сказано вслух, и умеет превращать неловкое молчание в общий язык. Лучше всего работает в сумерках и в трудных разговорах.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a graceful willow wand (#8BA7D9) with flowing curved lines, a silver crescent-moon ornament, moon-salt crystal glowing cool blue, soft willow-leaf details, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Кедровый маяк — `cedar-lantern`
- **Файл:** `public/wands/cedar-lantern.webp` (сейчас есть).
- **Характеристики:** древесина — Кедр; сердцевина — Светлячковая пыльца; длина — 32 см; свойство — Наставник; цвет — `#E8B45A`.
- **Описание:** Не ослепляет, а освещает дорогу. Её обладателю проще всего даётся терпение, а окружающие почему-то начинают верить в себя рядом с ним.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a warm cedar wood wand (#E8B45A) with a carved lantern-like grip and firefly-pollen core, glowing golden tip, tiny floating light motes, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Можжевельниковый странник — `juniper-wind`
- **Файл:** `public/wands/juniper-wind.webp` (сейчас есть).
- **Характеристики:** древесина — Можжевельник; сердцевина — Шёпот ветра; длина — 29 см; свойство — Путешественник; цвет — `#7CC7A6`.
- **Описание:** Не ищет дорогу — узнаёт её по звуку. С такой палочкой легче решиться на неизвестное и заметить чудо по пути.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a light juniper wood wand (#7CC7A6) with spiral wind carvings, whisper-of-wind core, mint-green crystal and tiny swirling breezes, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Ольховый судья — `alder-tide`
- **Файл:** `public/wands/alder-tide.webp` (сейчас есть).
- **Характеристики:** древесина — Ольха; сердцевина — Жемчуг прилива; длина — 31 см; свойство — Стратег; цвет — `#4FA6A0`.
- **Описание:** Терпелива, как вода, которая точит камень. Любит просчитывать ходы на три шага вперёд и не прощает небрежности к деталям.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. an elegant alder wood wand (#4FA6A0) with wave-like carvings, pearl-of-tide core, teal crystal and water-ripple filigree, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Ясеневый исследователь — `ash-star`
- **Файл:** `public/wands/ash-star.webp` (сейчас есть).
- **Характеристики:** древесина — Ясень; сердцевина — Звёздная пыль; длина — 33 см; свойство — Исследователь; цвет — `#8EA4F2`.
- **Описание:** Задаёт вопросы, на которые ещё нет ответов. В её искрах иногда видны созвездия, которых нет на картах, — пока что.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a slim ash wood wand (#8EA4F2) with constellation engravings, stardust core, periwinkle crystal and tiny stars orbiting the tip, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Берёзовый рассвет — `birch-sun`
- **Файл:** `public/wands/birch-sun.webp` (сейчас есть).
- **Характеристики:** древесина — Берёза; сердцевина — Солнечная смола; длина — 26 см; свойство — Целитель; цвет — `#F0C86A`.
- **Описание:** Согревает и чинит то, что устало: мысли, бумагу, пораненные чувства. Требует бережности и щедро отзывается на заботу.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a pale birch wood wand (#F0C86A) with delicate sun-ray carvings, solar-resin core, warm golden crystal glowing softly, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Кленовый звонарь — `maple-bell`
- **Файл:** `public/wands/maple-bell.webp` (сейчас есть).
- **Характеристики:** древесина — Клён; сердцевина — Эхо колокола; длина — 28 см; свойство — Хранитель; цвет — `#D98B5F`.
- **Описание:** Помнит звук, который связывает всех. Умеет замечать связи между людьми и держать общее дело, когда остальные уже готовы сдаться.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a warm maple wood wand (#D98B5F) with tiny bell-shaped carvings and a small silver bell guard, echo-of-bell core, warm amber crystal, faint sound ripples, diagonal lower-left to upper-right, full wand visible. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 7. Предметы коллекции — 36
### Метла — 12

#### Обычный (4)
##### Учебная метла «Полуночный прут» — `broom-starter`
- **Файл:** `public/items/broom-starter.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#9A6A3E`, отделка `#D9C7A3`.
- **Описание:** Тёплый ясеневый прут с мягкой кистью из сумеречного мха. Слушается каждого, кто крепко держится и не боится высоты.
- **Фраза:** Первая метла не забудет тебя, даже когда ты пересядешь на что-то побыстрее.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a simple warm ash-wood student broom with a soft twilight-moss bristle bundle and pale cream binding (#9A6A3E wood, #D9C7A3 trim), modest friendly beginner design, a few floating dust motes, diagonal lower-left to upper-right, full broom visible, common-rarity collectible with #9A6A3E main color and #D9C7A3 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Метла «Вестник зари» — `broom-herald`
- **Файл:** `public/items/broom-herald.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#B8733A`, отделка `#F1D08A`.
- **Описание:** Лёгкая метла с медным ободом и пышной кистью. Любит утренние тренировки над башнями.
- **Фраза:** Она летит туда, где встаёт солнце, даже если ты просил обратного.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a light dawn-themed broom with a warm copper ferrule and fluffy amber-gold bristles, polished reddish-brown wood (#B8733A) with pale gold trim (#F1D08A), tiny sunrise glow, diagonal lower-left to upper-right, full broom visible, common-rarity collectible with #B8733A main color and #F1D08A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Учебная метла «Ясеневая искра» — `broom-common-ash`
- **Файл:** `public/items/broom-common-ash.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#7A5A3E`, отделка `#E7D2A8`.
- **Описание:** Учебная метла «Ясеневая искра» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Ясеневая искра — простая форма, тёплый характер.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a simple practical student broom of light ash wood (#7A5A3E) with cream binding (#E7D2A8) and neat obedient bristles, a small amber spark at the tip, diagonal lower-left to upper-right, full broom visible, common-rarity collectible with #7A5A3E main color and #E7D2A8 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Учебная метла «Тростниковый ветер» — `broom-common-reed`
- **Файл:** `public/items/broom-common-reed.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#8C6B45`, отделка `#D7D2B0`.
- **Описание:** Учебная метла «Тростниковый ветер» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Тростниковый ветер — всегда выручит в нужный момент.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a simple reed-brown student broom (#8C6B45) with pale straw binding (#D7D2B0) and a tidy windswept bristle tail, a slight breeze swirl, diagonal lower-left to upper-right, full broom visible, common-rarity collectible with #8C6B45 main color and #D7D2B0 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

#### Элитный (4)
##### Метла «Лазурный вихрь» — `broom-azure`
- **Файл:** `public/items/broom-azure.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#3E7BD6`, отделка `#CFE3FF`.
- **Описание:** Стройная гоночная метла с синей лакированной рукоятью. Разворачивается быстрее, чем успеваешь передумать.
- **Фраза:** Ветер не догоняет её — он просто летит рядом из уважения.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a sleek racing broom with a glossy cobalt-blue lacquered shaft (#3E7BD6) and silver-blue trim (#CFE3FF), streamlined bristles with wind wisps, silver footrests, dynamic diagonal lower-left to upper-right, full broom visible, elite-rarity collectible with #3E7BD6 main color and #CFE3FF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Метла «Нефритовый сквозняк» — `broom-jade`
- **Файл:** `public/items/broom-jade.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#2C7A65`, отделка `#B9EFD9`.
- **Описание:** Метла «Нефритовый сквозняк» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Нефритовый сквозняк — с ней любой день чуть ярче.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. an elegant lightweight broom of deep jade-green lacquered wood (#2C7A65) with pale mint trim (#B9EFD9), translucent green bristles, a swirl of fresh wind, diagonal lower-left to upper-right, full broom visible, elite-rarity collectible with #2C7A65 main color and #B9EFD9 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Метла «Медный вихрь» — `broom-copper`
- **Файл:** `public/items/broom-copper.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#8A5630`, отделка `#F0C088`.
- **Описание:** Метла «Медный вихрь» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Медный вихрь — выбор тех, кто замечает детали.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. an elite copper-bound broom with burnished copper shaft (#8A5630) and warm gold trim (#F0C088), ribbed copper ferrule, finely layered bristles, subtle ember glow, diagonal lower-left to upper-right, full broom visible, elite-rarity collectible with #8A5630 main color and #F0C088 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Метла «Серебряный росчерк» — `broom-silver`
- **Файл:** `public/items/broom-silver.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#66758F`, отделка `#E1E8F7`.
- **Описание:** Метла «Серебряный росчерк» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Серебряный росчерк — скромное сокровище коллекционера.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a graceful silver-grey broom (#66758F) with icy white-silver trim (#E1E8F7), slim polished shaft and silky bristles with moonlight sheen, diagonal lower-left to upper-right, full broom visible, elite-rarity collectible with #66758F main color and #E1E8F7 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

#### Мифический (4)
##### Метла «Звездопад» — `broom-starfall`
- **Файл:** `public/items/broom-starfall.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#3B2F78`, отделка `#FFE08A`.
- **Описание:** Мифическая метла академии: тёмное древко в золотых созвездиях и кисть, рассыпающая искры при каждом взмахе.
- **Фраза:** Когда она взлетает, над башнями на миг становится светлее.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a mythic celestial broom with a dark violet shaft (#3B2F78) inlaid with golden constellations (#FFE08A), bristles scattering glowing stardust and tiny stars, dramatic magical aura, diagonal lower-left to upper-right, full broom visible, mythic-rarity collectible with #3B2F78 main color and #FFE08A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Метла «Солнечный шквал» — `broom-sun`
- **Файл:** `public/items/broom-sun.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#9A4A1E`, отделка `#FFE6A8`.
- **Описание:** Метла «Солнечный шквал» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Солнечный шквал — золотое сияние и древняя тайна.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a mythic radiant broom with a burnished amber-gold shaft (#9A4A1E, #FFE6A8), sunburst ornament at the ferrule, golden bristles flowing like flame, warm radiant glow, diagonal lower-left to upper-right, full broom visible, mythic-rarity collectible with #9A4A1E main color and #FFE6A8 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Метла «Тёмная комета» — `broom-void`
- **Файл:** `public/items/broom-void.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#221B4A`, отделка `#9FD6FF`.
- **Описание:** Метла «Тёмная комета» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Тёмная комета — кажется, время вокруг неё замедляет шаг.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a mythic mysterious broom with a near-black indigo shaft (#221B4A) and icy blue starlight trim (#9FD6FF), bristles trailing a dark comet tail with cyan sparks, diagonal lower-left to upper-right, full broom visible, mythic-rarity collectible with #221B4A main color and #9FD6FF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Метла «Королевский шлейф» — `broom-crown`
- **Файл:** `public/items/broom-crown.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#5E1B2E`, отделка `#FFD48A`.
- **Описание:** Метла «Королевский шлейф» — лёгкая метла с удобной рукоятью и послушной кистью.
- **Фраза:** Королевский шлейф — вещь, которую запоминают навсегда.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a mythic regal broom with a deep wine-crimson shaft (#5E1B2E) and rich gold trim (#FFD48A), crown-like filigree at the grip, long velvet-gold bristles trailing like a royal train, diagonal lower-left to upper-right, full broom visible, mythic-rarity collectible with #5E1B2E main color and #FFD48A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Артефакт — 12

#### Обычный (4)
##### Полуночный компас — `artifact-compass`
- **Файл:** `public/items/artifact-compass.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#8C6B45`, отделка `#E8C98A`.
- **Описание:** Карманный компас, стрелка которого всегда указывает на ближайшее приключение.
- **Фраза:** Даже в тумане он знает, куда идти.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a palm-sized antique brass pocket compass (#8C6B45 body, #E8C98A trim) with a deep midnight-blue dial, glowing golden needle pointing toward adventure, small constellation engravings, open lid, floating gently, common-rarity collectible with #8C6B45 main color and #E8C98A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Фонарь-светлячок — `artifact-lantern`
- **Файл:** `public/items/artifact-lantern.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#C9A36B`, отделка `#FFF0B8`.
- **Описание:** Тёплый фонарик с живым огоньком внутри. Светит ровно столько, сколько нужно.
- **Фраза:** Огонёк не любит, когда его торопят.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small warm brass-and-wood lantern (#C9A36B) with a living firefly-like flame (#FFF0B8) glowing inside glass, tiny sparkles, cozy magical artifact, common-rarity collectible with #C9A36B main color and #FFF0B8 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Чернильница первокурсника — `artifact-inkwell`
- **Файл:** `public/items/artifact-inkwell.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#4F5B8C`, отделка `#D6B77A`.
- **Описание:** Небольшая чернильница с чернилами цвета ночного неба. Конспекты в ней получаются аккуратнее.
- **Фраза:** Первая клякса — тоже начало пути.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small elegant glass inkwell with midnight-blue ink (#4F5B8C) and an ornate pale-gold brass collar (#D6B77A), a quill resting beside it, tiny starry glint in the ink, common-rarity collectible with #4F5B8C main color and #D6B77A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Колокольчик-талисман — `artifact-bell`
- **Файл:** `public/items/artifact-bell.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#7A8B6A`, отделка `#F2D58A`.
- **Описание:** Тихий колокольчик на шнурке. Звенит только тогда, когда рядом случается что-то важное.
- **Фраза:** Его слышат не уши, а сердце.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small silver-green hand bell talisman (#7A8B6A) on a braided cord with a warm gold clapper (#F2D58A), faint sound ripples and tiny sparkles, delicate engraved vine pattern, common-rarity collectible with #7A8B6A main color and #F2D58A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

#### Элитный (4)
##### Морской секстант — `artifact-sextant`
- **Файл:** `public/items/artifact-sextant.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#3E7BD6`, отделка `#CFE3FF`.
- **Описание:** Латунный секстант с синими линзами: измеряет не только углы, но и удачу.
- **Фраза:** По звёздам и волнам — к верной цели.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. an ornate brass nautical sextant with deep blue lenses (#3E7BD6, #CFE3FF), engraved star charts, a tiny glowing navigational gem, held at an elegant angle, elite-rarity collectible with #3E7BD6 main color and #CFE3FF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Ключ тёплых дверей — `artifact-key`
- **Файл:** `public/items/artifact-key.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#8A5630`, отделка `#F0C088`.
- **Описание:** Старинный ключ, который всегда находит дверь, за которой ждут друзья.
- **Фраза:** Не все двери заперты на самом деле.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. an old warm copper-brass key (#8A5630, #F0C088) with an intricate heart-shaped bow and glowing warm edges, small magical sparks, a sense of finding a friendly door, elite-rarity collectible with #8A5630 main color and #F0C088 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Зеркальце тумана — `artifact-mirror`
- **Файл:** `public/items/artifact-mirror.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#3D7C8A`, отделка `#B7E3DF`.
- **Описание:** Овальное зеркальце в речной оправе. Показывает не отражение, а то, что хочется найти.
- **Фраза:** Туман прячет лица, но не мысли.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. an oval hand mirror with a carved river-teal frame (#3D7C8A) and pale aqua trim (#B7E3DF), mist swirling inside the glass and a faint starry reflection, elegant magical artifact, elite-rarity collectible with #3D7C8A main color and #B7E3DF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Перо попутного ветра — `artifact-feather`
- **Файл:** `public/items/artifact-feather.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#5C6B8A`, отделка `#D7E3FA`.
- **Описание:** Серебристое перо, которое тихо подсказывает, откуда подует ветер.
- **Фраза:** Лёгкое, как обещание хорошей погоды.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a long silver-blue feather (#5C6B8A, #D7E3FA) with fine barbs, soft wind swirls around it, gentle luminous tip, floating upright, elite-rarity collectible with #5C6B8A main color and #D7E3FA trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

#### Мифический (4)
##### Венец звёздного часа — `artifact-mythic-crown`
- **Файл:** `public/items/artifact-mythic-crown.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#2C235E`, отделка `#F0D48A`.
- **Описание:** Тонкий венец из тёмного золота: на его зубцах застыли настоящие звёзды.
- **Фраза:** Час, когда небо склоняется к тебе.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a delicate dark-gold crown (#2C235E, #F0D48A) with real tiny stars frozen on its points, floating in a soft indigo aura, regal and arcane, mythic-rarity collectible with #2C235E main color and #F0D48A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Сердце солнечной короны — `artifact-mythic-heart`
- **Файл:** `public/items/artifact-mythic-heart.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#8E4A1D`, отделка `#FFE29A`.
- **Описание:** Пылающий кристалл в золотой оправе, хранящий тепло полуденного солнца.
- **Фраза:** Свет, который невозможно погасить.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a blazing amber-gold crystal heart (#8E4A1D, #FFE29A) set in ornate golden filigree, glowing from within like noon sunlight, floating, mythic-rarity collectible with #8E4A1D main color and #FFE29A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Око бездонного неба — `artifact-mythic-eye`
- **Файл:** `public/items/artifact-mythic-eye.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#161B4A`, отделка `#8EE7FF`.
- **Описание:** Тёмный амулет с голубым зрачком, в котором отражаются далёкие галактики.
- **Фраза:** Бездна тоже умеет смотреть с нежностью.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a dark obsidian amulet with a luminous cyan-blue eye pupil (#161B4A, #8EE7FF) reflecting distant galaxies, silver-gold rim, mysterious cosmic aura, mythic-rarity collectible with #161B4A main color and #8EE7FF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Комета алой зари — `artifact-mythic-comet`
- **Файл:** `public/items/artifact-mythic-comet.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#6B1730`, отделка `#FFD38A`.
- **Описание:** Алый кристалл с золотым хвостом, оставшийся от самой яркой кометы сезона.
- **Фраза:** За ней всегда тянется рассвет.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a crimson-red crystal (#6B1730) with a sweeping golden comet tail (#FFD38A), glowing embers around it, dynamic diagonal composition, mythic-rarity collectible with #6B1730 main color and #FFD38A trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Питомец — 12

#### Обычный (4)
##### Бумажный журавлик — `pet-paper-crane`
- **Файл:** `public/items/pet-paper-crane.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#F4E6C8`.
- **Описание:** Маленький оригами-журавлик, который складывает крылья, когда вы рядом, и любит сидеть на краю чернильницы.
- **Фраза:** Он не умеет говорить, зато отлично умеет возвращаться.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small origami paper crane made of warm cream parchment (#F4E6C8) with softly folded wings, tiny golden eye dots, floating with subtle magical glow, charming and delicate, common-rarity collectible with #F4E6C8 main color. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Домовый воробей — `pet-common-sparrow`
- **Файл:** `public/items/pet-common-sparrow.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#B99A7A`, отделка `#E8D8BC`.
- **Описание:** Домовый воробей — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Домовый воробей — уют и лёгкость в каждой детали.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small fluffy house sparrow with warm brown and cream feathers (#B99A7A, #E8D8BC), bright curious eyes, tiny wings slightly open, hovering with gentle golden rim light, common-rarity collectible with #B99A7A main color and #E8D8BC trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Тихий мотылёк — `pet-common-moth`
- **Файл:** `public/items/pet-common-moth.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#D8C7E8`, отделка `#F4EAFF`.
- **Описание:** Тихий мотылёк — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Тихий мотылёк — первый шаг к большим чудесам.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a quiet dreamy moth with soft lavender-white wings (#D8C7E8, #F4EAFF), delicate wing dust pattern, gentle glowing wing edges, hovering, common-rarity collectible with #D8C7E8 main color and #F4EAFF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Садовая черепашка — `pet-common-turtle`
- **Файл:** `public/items/pet-common-turtle.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#9DB37A`, отделка `#DDE8B8`.
- **Описание:** Садовая черепашка — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Садовая черепашка — тихая гордость начинающего волшебника.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small garden turtle with an olive-moss shell (#9DB37A) and pale cream underside (#DDE8B8), tiny bright eyes, gentle magical glow, friendly pose, common-rarity collectible with #9DB37A main color and #DDE8B8 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

#### Элитный (4)
##### Хрустальная ласточка — `pet-glass-swallow`
- **Файл:** `public/items/pet-glass-swallow.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#BFE6FF`.
- **Описание:** Прозрачная птица из тонкого стекла. Летает бесшумно и звенит, только когда радуется.
- **Фраза:** Её крылья сделаны из звука, который ещё не успел стать словом.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a translucent crystal glass swallow (#BFE6FF) with delicate transparent wings and inner blue glow, tiny musical sparkles, hovering gracefully, elite-rarity collectible with #BFE6FF main color. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Снежная лисичка — `pet-frost-fox`
- **Файл:** `public/items/pet-frost-fox.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#D9ECFF`, отделка `#FFFFFF`.
- **Описание:** Снежная лисичка — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Снежная лисичка — ветер перемен будто играет с ней.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a tiny snow-white frost fox with pale ice-blue fur tips (#D9ECFF, #FFFFFF), tiny frost sparkles and a soft snowy aura, cute but semi-realistic, curled fluffy tail, elite-rarity collectible with #D9ECFF main color and #FFFFFF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Янтарная сова — `pet-amber-owl`
- **Файл:** `public/items/pet-amber-owl.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#E8B45A`, отделка `#FFE8B0`.
- **Описание:** Янтарная сова — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Янтарная сова — уверенность в каждом движении.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small amber-gold owl (#E8B45A, #FFE8B0) with luminous honey-colored feathers, large wise eyes, tiny glowing ember motes, perched pose, elite-rarity collectible with #E8B45A main color and #FFE8B0 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Мятный древолаз — `pet-mint-frog`
- **Файл:** `public/items/pet-mint-frog.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#8FDDB8`, отделка `#E1FFF0`.
- **Описание:** Мятный древолаз — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Мятный древолаз — редкий гость в сундуках, частый — в мечтах.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small mint-green tree frog (#8FDDB8, #E1FFF0) with glossy smooth skin, tiny friendly eyes, a faint dew glow, sitting on a tiny leaf, elite-rarity collectible with #8FDDB8 main color and #E1FFF0 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

#### Мифический (4)
##### Феникс «Аврора» — `pet-phoenix`
- **Файл:** `public/items/pet-phoenix.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#FFB347`.
- **Описание:** Мифический питомец академии. Перья цвета рассвета вспыхивают, когда он расправляет крылья, а рядом с ним любая неудача кажется началом нового дня.
- **Фраза:** Аврора не обещает, что будет легко. Она обещает, что рассвет придёт.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a majestic small phoenix named Aurora with dawn-colored feathers (#FFB347) blending rose, gold and orange, wings spread, embers and warm sunrise glow, semi-realistic fantasy creature, mythic-rarity collectible with #FFB347 main color. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Золотой грифончик — `pet-gold-griffin`
- **Файл:** `public/items/pet-gold-griffin.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#F2C14E`, отделка `#FFF0B8`.
- **Описание:** Золотой грифончик — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Золотой грифончик — в её глубине мерцает целое созвездие.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small golden griffin cub with a golden eagle head and wings (#F2C14E, #FFF0B8), lion-like body, noble little pose, tiny sun sparkles, mythic-rarity collectible with #F2C14E main color and #FFF0B8 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Небесный дракончик — `pet-celestial-dragon`
- **Файл:** `public/items/pet-celestial-dragon.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#8EA4F2`, отделка `#E4EBFF`.
- **Описание:** Небесный дракончик — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Небесный дракончик — о ней поют ветра над башнями.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small celestial dragon with periwinkle-blue scales (#8EA4F2, #E4EBFF), tiny translucent wings, a constellation pattern on its flank, floating amid stardust, mythic-rarity collectible with #8EA4F2 main color and #E4EBFF trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

##### Изумрудный крылатый змей — `pet-emerald-serpent`
- **Файл:** `public/items/pet-emerald-serpent.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвета:** основной `#4FC7A0`, отделка `#D7FFF0`.
- **Описание:** Изумрудный крылатый змей — маленький спутник, который всегда рядом и умеет удивлять.
- **Фраза:** Изумрудный крылатый змей — высшая ступень волшебной коллекции.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small emerald winged serpent (#4FC7A0, #D7FFF0) with delicate feathered wings, bright intelligent eyes, graceful S-curve pose, soft emerald glow, mythic-rarity collectible with #4FC7A0 main color and #D7FFF0 trim. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 8. Сундуки — 3 + открытые кадры для анимации
### Дорожный сундук — `travel`
- **Подзаголовок:** Первый шаг в коллекцию
- **Описание:** Дорожный сундук: 85% обычных, 14% элитных и 1% мифических находок.
- **Источники:** Приветственный подарок, Серия из 3 дней, Награда за вход в занятия, Обмен пыли.
- **Цвет свечения:** `#8FD3C0`.
- **Закрытый кадр:** `public/chests/travel.webp` (нужно сгенерировать; сейчас SVG).
- **Prompt (closed):**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. A modest traveler's chest of warm ash wood with soft teal-mint metal corners and trim (#8FD3C0), worn leather straps, a simple brass clasp and a faint refreshing mint glow, closed lid, slightly angled three-quarter front view, main glow color #8FD3C0. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```
- **Открытый кадр для анимации:** `public/chests/travel-open.webp`
- **Prompt (open burst):**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. The same modest ash-wood traveler's chest with teal-mint metal trim (#8FD3C0), lid open, a soft fresh mint-gold magical light and a few gentle sparkles rising from inside, empty interior with no objects, slightly angled three-quarter front view, main glow color #8FD3C0. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Кованый сундук — `forged`
- **Подзаголовок:** Награда за упорство
- **Описание:** Кованый сундук: 50% обычных, 40% элитных и 10% мифических находок.
- **Источники:** Серия входов, Приглашение друга, Покупка за Telegram Stars, Обмен пыли.
- **Цвет свечения:** `#E8B45A`.
- **Закрытый кадр:** `public/chests/forged.webp` (нужно сгенерировать; сейчас SVG).
- **Prompt (closed):**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. An ornate forged chest of dark wood and blackened iron with antique-gold trim (#E8B45A), rivets, hammered metal plates, a sturdy golden lock and a warm ember glow from within the seams, closed lid, slightly angled three-quarter front view, main glow color #E8B45A. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```
- **Открытый кадр для анимации:** `public/chests/forged-open.webp`
- **Prompt (open burst):**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. The same ornate dark wood and blackened iron chest with antique-gold trim (#E8B45A), lid open, a warm golden ember glow and a burst of small magical sparks rising from inside, empty interior with no objects, slightly angled three-quarter front view, main glow color #E8B45A. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Звёздный сундук — `star`
- **Подзаголовок:** Когда небо особенно щедро
- **Описание:** Звёздный сундук: 0% обычных, 70% элитных и 30% мифических находок. Каждый 5-й сундук гарантирует мифический предмет.
- **Источники:** Серия из 14 дней, Серия из 28 дней, Покупка за Telegram Stars, Обмен пыли.
- **Цвет свечения:** `#8EA4F2`.
- **Закрытый кадр:** `public/chests/star.webp` (нужно сгенерировать; сейчас SVG).
- **Prompt (closed):**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. A celestial midnight-blue chest with silver and gold star ornaments, glowing indigo-blue trim (#8EA4F2), a crystal star-shaped lock and a soft constellation aura with tiny floating stars, closed lid, slightly angled three-quarter front view, main glow color #8EA4F2. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```
- **Открытый кадр для анимации:** `public/chests/star-open.webp`
- **Prompt (open burst):**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. The same celestial midnight-blue chest with silver and gold stars and indigo-blue trim (#8EA4F2), lid open, a radiant blue-gold starlight burst and tiny stars rising from inside, empty interior with no objects, slightly angled three-quarter front view, main glow color #8EA4F2. Centered, full object visible with 8% margin on every side, isolated on a clean transparent background (PNG/WebP with alpha), high-end mobile game collectible asset, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 9. Ингредиенты зельеварения — 12
### Мята-туманница — `mint`
- **Файл:** `public/ingredients/mint.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#7AD6A4`; глиф: `leaf`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a fresh sprig of pale green mint with dewy leaves and soft wisps of cool fog (#7AD6A4), magical herb, delicate veins and tiny dew drops, dominant color #7AD6A4. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Тлеющий уголёк — `ember`
- **Файл:** `public/ingredients/ember.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#FF8A5C`; глиф: `ember`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small smoldering charcoal chunk with glowing orange cracks and a tiny curling wisp of smoke (#FF8A5C), magical ember, dominant color #FF8A5C. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Утренняя роса — `dew`
- **Файл:** `public/ingredients/dew.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#8FD3E8`; глиф: `drop`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a single luminous crystal-clear morning dew drop resting on a tiny green leaf (#8FD3E8), cool inner glow and tiny highlights, dominant color #8FD3E8. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Корень шептуна — `root`
- **Файл:** `public/ingredients/root.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#C99762`; глиф: `root`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a twisted ancient brown root with small branching tendrils and a faint earthy glow (#C99762), magical root, dominant color #C99762. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Шляпка полуночницы — `mushroom`
- **Файл:** `public/ingredients/mushroom.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#B591E8`; глиф: `mushroom`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small purple midnight mushroom with a luminous spotted cap and delicate pale stem (#B591E8), magical fungus, soft violet glow, dominant color #B591E8. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Ягода зарянки — `berry`
- **Файл:** `public/ingredients/berry.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#F27A8A`; глиф: `berry`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a cluster of bright red-pink forest berries on a tiny twig with one green leaf (#F27A8A), juicy highlights and a faint magical shimmer, dominant color #F27A8A. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Осколок льда — `crystal`
- **Файл:** `public/ingredients/crystal.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#A9D8F5`; глиф: `crystal`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a sharp translucent shard of pale blue ice (#A9D8F5) with faceted edges, frosty mist and cold inner glow, magical ice crystal, dominant color #A9D8F5. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Перо ветра — `feather`
- **Файл:** `public/ingredients/feather.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#E8D9B8`; глиф: `feather`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a soft cream-colored wind feather with delicate barbs and a faint airy swirl around it (#E8D9B8), magical feather, dominant color #E8D9B8. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Лепесток огнецвета — `petal`
- **Файл:** `public/ingredients/petal.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#F2A65C`; глиф: `flower`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a single glowing orange fireflower petal with delicate veins and a tiny warm ember light (#F2A65C), magical petal, dominant color #F2A65C. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Шип дикого тёрна — `thorn`
- **Файл:** `public/ingredients/thorn.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#9AA678`; глиф: `thorn`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a curved dark olive-green wild thorn with a sharp tip and small attached leaf (#9AA678), magical thorned twig, dominant color #9AA678. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Мох тихой заводи — `moss`
- **Файл:** `public/ingredients/moss.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#7FAE7A`; глиф: `moss`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small rounded clump of soft moss with tiny leaves and a faint pond-green glow (#7FAE7A), magical moss, dominant color #7FAE7A. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Янтарная слеза — `amber`
- **Файл:** `public/ingredients/amber.webp` (нужно сгенерировать; сейчас SVG-глиф).
- **Цвет:** `#E8B86A`; глиф: `amber`.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a golden amber teardrop with a tiny suspended spark inside, translucent honey-colored glow (#E8B86A), magical amber tear, dominant color #E8B86A. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 10. Зелья из рецептов — 4
Необязательные, но полезные картинки для экрана рецепта/результата зельеварения.

### Сонный отвар — `sleep`
- **Файл:** `public/potions/sleep.webp` (опционально).
- **Описание:** Тянет в сон и пахнет прохладной мятой.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small round glass potion bottle filled with pale lavender-mint sleepy elixir, a soft cool vapor drifting from the cork, tiny crescent-moon reflection, gentle sleepy glow. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Отвар бодрости — `vigor`
- **Файл:** `public/potions/vigor.webp` (опционально).
- **Описание:** Искрится и возвращает ясность мыслей.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a small faceted glass potion bottle filled with sparkling golden-cyan energy elixir, bright bubbles and tiny electric sparks, radiant invigorating glow. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Зелье тумана — `fog`
- **Файл:** `public/potions/fog.webp` (опционально).
- **Описание:** Густеет на глазах и прячет от чужих взглядов.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a round glass potion bottle filled with thick swirling grey-blue fog, wisps of mist leaking around the stopper, mysterious cool glow. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

### Чернильный эликсир — `ink`
- **Файл:** `public/potions/ink.webp` (опционально).
- **Описание:** Тёмный, как ночное небо, и стойкий, как клятва.
- **Prompt:**
```text
STYLE CORE: painterly stylized 3D animated-feature concept art, semi-realistic proportions, rich hand-painted textures, cinematic volumetric lighting, strong value contrast, intricate ornament, crisp focal details, deep indigo shadows with warm gold highlights, magical academy fantasy, high-end game key art, 8k detail, no text. a slender dark glass potion bottle filled with midnight-blue starry ink elixir, tiny constellation sparkles inside the liquid, deep indigo glow. Centered, isolated on a clean transparent background (PNG/WebP with alpha), clean readable game icon at 48-64 px, 1:1 square composition. Negative: flat vector, 2D clipart, emoji, cartoon for kids, chibi, childish doodle, thick uniform outlines, simple shapes, flat colors without shading, cheap mobile game art, plastic toy, oversaturated rainbow, messy composition, distorted anatomy, extra fingers, extra limbs, blurry, low resolution, jpeg artifacts, watermark, signature, logo, UI frame, text, letters, captions, misspelled text, Harry Potter, Hogwarts, Gryffindor, Slytherin, Hufflepuff, Ravenclaw, Quidditch, copied crest, trademark.
```

## 11. Куда складывать готовые файлы
```
art/incoming/
  crests/        crest-ardenor.png, crest-terranor.png, crest-astrovin.png, crest-morveyn.png
  students/      a1-ardenor.png, a2-ardenor.png, t1-terranor.png … (по именам файлов из public/students/)
  wands/         rowan-spark.png, willow-moon.png … (по именам из content/wands.json)
  items/         broom-starter.png, artifact-compass.png, pet-phoenix.png …
  chests/        travel.png, travel-open.png, forged.png, forged-open.png, star.png, star-open.png
  ingredients/   mint.png, ember.png, dew.png …
  potions/       sleep.png, vigor.png, fog.png, ink.png (опционально)
  animations/    опционально: видео/секвенции/спрайт-листы для персонажей и сундуков
```

Если другой ИИ отдаёт файлы архивом — просто положи архив в `art/incoming/` и скажи мне; я проверю, нарежу, оптимизирую в WebP/WebM и встрою в игру. Имена могут немного отличаться — главное, чтобы было понятно, к какому `id` относится файл.

## 12. Приоритет генерации
1. Один пробный герб Арденора + одна пробная метла + один пробный предмет — утвердить стиль.
2. 4 герба, 8 портретов, 8 палочек — если хочешь обновить существующие картинки.
3. 36 предметов коллекции (сначала обычные, потом элитные, потом мифические).
4. 3 сундука в двух кадрах (closed + open) — для анимации открытия.
5. 12 ингредиентов и 4 зелья.
6. Базовые 4 персонажа — по желанию.

