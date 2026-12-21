# 05 · Мир, предметы коллекции, интерфейс и сторис

## 1. Холл академии (главный экран)

Нужны **два слоя**, чтобы герб выбранного дома подставлялся динамически:

**A. Фон холла без герба и без окна-витража** (16:9, 2560×1440, JPEG/WebP, без текста, без людей):
```
A grand gothic hall of a northern wizarding academy at night, interior, eye-level wide shot, empty of people. Ancient dark stone walls with carved pillars and pointed arches, a large empty pointed-arch alcove on the right side reserved for a stained-glass window (plain dark stone wall inside the arch), a wide empty stone wall area on the left reserved for a large wall plaque (clean dark wall, no decorations), wrought-iron torches with warm flickering flames, floating candles and tiny glowing motes in the air, worn stone floor with subtle reflections, deep indigo and midnight-blue shadows, warm gold light pooling from the torches, faint mist, cinematic volumetric light, painterly stylized 3D animated-feature quality, rich hand-painted textures, high detail, no text, no characters, no crests, no banners. STYLE CORE. Negative: flat vector, cartoon, text, people, watermark, Harry Potter, Hogwarts. --ar 16:9
```
Файл: `art/incoming/world/hall-bg-empty.png`.
(Дополнительно можно сразу сделать «полный» вариант `hall-bg-full.png` — тот же зал, но с готовым витражом и панелью Арденора; пригодится для сторис.)

**B. Витраж-окно** — 4 варианта из `01-CREST-HALL.md` (по дому). Формат 3:4, 1536×2048.

**C. Настенная панель с гербом** — 4 варианта из `01-CREST-HALL.md` (по дому). Формат 1:1, 2048×2048.

Как это собирается в игре: на фон `hall-bg-empty.png` накладываются `plaque-<house>.png` (слева) и `window-<house>.png` (справа) с лёгким покачиванием блика и свечением; поверх — персонаж (WebM с альфой) и питомец. Поэтому фон должен быть без перспективных искажений под наложения: стена слева и арка справа — фронтально.

**D. Письмо-приглашение и церемония** (по желанию, 16:9, без текста):
- `bg-letter.png`: `a dark wooden desk by a tall window at night, sealed parchment envelope with a red wax seal, quill and ink bottle, scattered golden dust, warm candlelight, cozy mysterious mood, view from above, no text.`
- `bg-sorting.png`: `a majestic candlelit great hall at night, four long tables in deep shadow, floating candles above, a raised stone dais with an ancient ornate hat-like ceremonial artifact? (no — use: with an ancient carved wooden bowl of glowing runes and floating golden motes), deep blue shadows and warm gold light, no people, no text.` — лучше без «шляпы»: `a raised circular stone dais with an ancient carved bronze brazier glowing with four colored flames (crimson, amber, blue, emerald), floating candles, tall stained-glass windows with abstract light, no people, no text.`

Файлы: `art/incoming/world/bg-letter.png`, `bg-sorting.png`.

---

## 2. Сундуки (3 штуки)

Формат 1:1, 1024×1024, прозрачный фон, вид спереди-3/4, закрытые, богатая проработка дерева/металла/самоцветов.
Шаблон:
```
An ornate magical treasure chest, [DESCRIPTION], closed, slightly angled three-quarter front view, centered, isolated on transparent background, painterly stylized 3D animated-feature quality, rich wood grain, hammered metal, glowing accents, warm key light from upper left, cool rim light, crisp detail, 1:1. STYLE CORE. Negative: flat vector, cartoon, text, watermark, open lid, coins spilling.
```

| id | Название | Описание | Промпт |
| --- | --- | --- | --- |
| `travel` | Дорожный сундук | бирюзово-зелёное дерево, латунь, дорожные наклейки-без-текста | `a weathered travel chest of teal-green painted wood with worn brass corners and straps, a coiled rope and a faded blank map tucked under the lid, soft aqua-green glow seeping from the lock, small heather sprig emblem` |
| `forged` | Кованый сундук | тёмный дуб, кованое железо, янтарное свечение | `a sturdy forged chest of dark oak reinforced with thick blackened iron bands and rivets, heavy bronze lock with a glowing amber gem, warm golden light leaking through the seams, subtle ember sparks` |
| `stellar` | Звёздный сундук | синий лак, серебро, самоцветы, звёзды | `a magnificent stellar chest of deep sapphire-blue lacquered wood with silver filigree bands shaped like constellations, small glowing star sapphires and tiny points of starlight, soft blue-violet glow, elegant and magical` |

Файлы: `art/incoming/items/chest-travel.png`, `chest-forged.png`, `chest-stellar.png`.

---

## 3. Мётлы (6 штук)

Формат 1:1, 1024×1024, прозрачный фон, метла лежит по диагонали (ручка вверх-вправо, прутья вниз-влево), детализированные прутья, обмотка, металл.
Шаблон:
```
A magical flying broomstick, [DESCRIPTION], diagonal composition, handle at upper right, bristles at lower left, centered, isolated on transparent background, painterly stylized 3D animated-feature quality, rich polished wood, detailed twigs, leather binding, brass details, subtle magical glow, warm key light, cool rim light, 1:1. STYLE CORE. Negative: flat vector, cartoon, text, watermark, person.
```

| id | Название | Промпт |
| --- | --- | --- |
| `broom-starter` | Учебная метла «Вересковый прут» | `a simple sturdy student broom of pale heather-wood with a rough twig bundle bound in teal cloth, a small sprig of purple heather tied near the handle, faint green glow, modest and well-used` |
| `broom-herald` | Метла «Вестник зари» | `a graceful dawn messenger broom of warm golden ash wood with copper bands, bristles tipped with soft rose-gold light, a tiny brass bell and a white feather charm, gentle sunrise glow` |
| `broom-azure` | Метла «Лазурный вихрь» | `a sleek azure broom of lacquered blue wood with swirling silver inlays, bristles streaked with pale blue light, small wind swirls and sparkles around it, cool cyan glow` |
| `broom-ember` | Метла «Алый метеор» | `a bold racing broom of dark crimson wood with scorched-black tips and brass flame-shaped fittings, bristles with glowing ember-orange streaks, small sparks trailing, warm fiery glow` |
| `broom-moon` | Метла «Лунный серп» | `an elegant crescent-moon broom of pale silver-blue wood, handle ending in a slender crescent moon finial, silvery bristles shimmering like moonlit water, soft lunar glow and tiny stars` |
| `broom-starfall` | Метла «Звездопад» | `a magnificent mythic broom of deep violet-black wood with constellations inlaid in glowing gold, comet-like bristles trailing star dust and tiny falling stars, radiant purple-gold glow` |

Файлы: `art/incoming/items/broom-starter.png`, `broom-herald.png`, `broom-azure.png`, `broom-ember.png`, `broom-moon.png`, `broom-starfall.png`.

---

## 4. Палочки

### А. Палочки с распределения (8 штук, `content/wands.json`)

Формат 1:1, 1024×1024, прозрачный фон, палочка по диагонали (кончик вверху-справа), с индивидуальным свечением и характером.
Шаблон:
```
An intricately carved magical wand, [WOOD & DESIGN], [CORE GLOW], placed diagonally from lower left to upper right, centered, isolated on transparent background, painterly stylized 3D animated-feature quality, realistic wood grain, polished and aged details, beautiful ornate handle, subtle glowing tip, warm key light upper left, cool rim light, 1:1. STYLE CORE. Negative: flat vector, cartoon, text, watermark, hand, person.
```

| id | Название | Дерево / ядро | Промпт-описание |
| --- | --- | --- | --- |
| `rowan-spark` | Рябиновый страж | рябина / искра грозы | `slender rowan wood of warm reddish-brown with carved rowan-leaf spiral, small clusters of red berries inlaid near the guard, a tiny stormy violet-white spark crystal at the tip` |
| `willow-moon` | Ивовый шёпот | ива / лунная соль | `graceful pale willow wood with a gentle curve, silver filigree tendrils wrapping the handle, a softly glowing pearl-white moonstone crystal, pale blue shimmer` |
| `cedar-lantern` | Кедровый маяк | кедр / светлячковая пыльца | `sturdy warm cedar wood with geometric carved bands, small brass lantern-like cage at the tip holding glowing golden firefly dust, warm amber sparkles` |
| `juniper-wind` | Можжевельниковый странник | можжевельник / шёпот ветра | `twisted juniper wood with tiny blue-grey berries inlaid along the handle, openwork silver spiral cage around a pale green wind crystal, swirling air wisps` |
| `alder-tide` | Ольховый судья | ольха / жемчуг прилива | `smooth alder wood of cool grey-brown with wave-carved grooves, a luminous pearl set in a bronze wave-shaped guard, faint teal water shimmer` |
| `ash-star` | Ясеневый исследователь | ясень / звёздная пыль | `elegant straight ash wood with fine star-map engravings filled with gold, a faceted sapphire star crystal surrounded by tiny orbiting gold rings, cool starlight glow` |
| `birch-sun` | Берёзовый рассвет | берёза / солнечная смола | `bright pale birch wood with dark lenticel marks, honey-gold spiral filigree, a teardrop of glowing golden amber resin at the tip, warm sunrise glow` |
| `maple-bell` | Кленовый звонарь | клён / эхо колокола | `rich reddish maple wood with carved bell-like flutes, a tiny silver bell and clapper hidden in the ornate guard, a glowing rose-bronze crystal, faint circular sound ripples` |

Файлы: `art/incoming/items/wand-<id>.png` (например `wand-rowan-spark.png`).

### Б. Палочки-предметы коллекции (4 штуки)

- `wand-birch` — «Берёзовый рассвет» (можно переиспользовать `wand-birch-sun.png`).
- `wand-emerald` — «Изумрудный шёпот»: `a graceful dark-green wood wand with silver vines and a glowing emerald crystal, misty green light`.
- `wand-sunfeather` — «Солнечное перо»: `an elegant golden-wood wand with feather-shaped gold wings around a radiant amber crystal, warm golden light, tiny feathers of light`.
- `wand-dawn` — «Заря»: `a majestic pale rose-gold wand with a fine carved spiral, a crystal glowing like a sunrise (rose, gold, violet), floating sparks, legendary radiance`.

Файлы: `art/incoming/items/wand-emerald.png`, `wand-sunfeather.png`, `wand-dawn.png`.

---

## 5. Рамки аватара (3 штуки)

Формат 1:1, 1024×1024, прозрачный фон, **рамка по краю квадрата с прозрачным центром** (центральная область 70–80% полностью прозрачная, чтобы вставить портрет), орнамент объёмный.
Шаблон:
```
An ornate decorative avatar frame, square, centered, only the border ring with a fully transparent empty center, [DESCRIPTION], painterly stylized 3D animated-feature quality, rich embossed materials, subtle glow, isolated on transparent background, 1:1. Negative: face, portrait inside, solid center, flat vector, cartoon, text, watermark.
```

| id | Название | Промпт |
| --- | --- | --- |
| `frame-ink` | «Перо и чернила» | `an antique bronze-and-dark-wood frame with feather quills and a small ink bottle at the bottom corner, parchment scroll motifs, warm candlelit gold accents` |
| `frame-frost` | «Морозный узор» | `a silver-blue ice crystal frame with delicate frost fern patterns and tiny frozen sparkles, cool pale-blue inner glow, faceted ice gems at the corners` |
| `frame-seven-winds` | «Семь ветров» | `a mythic wind-themed frame of pale gold and silver with seven curved wind swirls, tiny compass stars and soft cyan-gold glow, elegant airy filigree` |

Файлы: `art/incoming/items/frame-ink.png`, `frame-frost.png`, `frame-seven-winds.png`.

---

## 6. Мантии (9 штук: 4 стартовых + 5 коллекционных)

Формат 1:1, 1024×1024, прозрачный фон: мантия на невидимой подставке/манекене (без лица и тела) или красиво разложена, вид спереди; богатая ткань, вышивка, подкладка, застёжка. Шаблон:
```
A magnificent wizarding academy robe displayed on an invisible mannequin, front view, [DESCRIPTION], isolated on transparent background, painterly stylized 3D animated-feature quality, rich woven fabric, embroidery, velvet lining, metallic clasps, warm key light upper left, cool rim light, 1:1. STYLE CORE. Negative: person, face, flat vector, cartoon, text, watermark.
```

| id | Название | Промпт |
| --- | --- | --- |
| `mantle-starter-ardenor` | Мантия Дома Арденора | `crimson-red wool robe with antique-gold embroidered lion-and-flame trim along the hem and collar, gold lining with subtle ember pattern, brass clasps, elegant and practical` |
| `mantle-starter-terranor` | Мантия Дома Терранора | `warm amber wool robe with pale-gold embroidery of oak leaves and acorns, umber-brown lining, brass clasps with tiny acorn motifs` |
| `mantle-starter-astrovin` | Мантия Дома Астровина | `deep cobalt-blue wool robe with antique-bronze embroidery of stars and wind swirls, bronze satin lining, star-shaped clasps` |
| `mantle-starter-morveyn` | Мантия Дома Морвейна | `rich emerald-green robe with pale-silver embroidery of waves and serpents, pearl-silver lining, clasps shaped like small waves` |
| `mantle-travel` | Дорожный плащ | `a practical weathered travel cloak of deep teal-green wool with a hood, leather shoulder straps, brass buckles, a few sewn patches, a small heather sprig pinned on the lapel, warm and sturdy` |
| `mantle-midnight` | Мантия полуночного шёлка | `a luxurious midnight-indigo robe of flowing silk with silver constellation embroidery, soft starlight shimmer along the folds, dark silver clasp shaped like a crescent moon, elegant and mysterious` |
| `mantle-sunset` | Мантия закатного стекла | `a spectacular robe of stained-glass-like fabric blending crimson, amber and violet like a sunset, glowing translucent-looking panels with lead-like gold seams, warm ember glow at the hem, ornate gold clasps` |
| `mantle-aurora` | Мантия полярного сияния | `a breathtaking robe of deep night-blue silk with flowing ribbons of aurora light — emerald, cyan and violet — woven through the fabric, tiny glimmering stars, frost-white fur collar, luminous and regal` |
| `mantle-starfall` | Мантия звёздного часа | `a mythic robe of dark violet-black velvet covered with real-looking falling stars and glowing constellations, long translucent star-dust train, golden celestial clasps, radiant purple-gold glow` |

Файлы: `art/incoming/items/mantle-<id>.png` (например `mantle-midnight.png`).

---

## 7. UI-иконки и фоны для сторис

**Иконки 512×512, прозрачный фон, единый набор (painterly 3D, золото/эмаль):**
- `ui-dust.png` — магическая пыльца/пыль: `a small velvet pouch spilling glowing silver-gold magical dust with tiny sparkles`.
- `ui-cup.png` — кубок школы: `an ornate golden academy cup with four colored enamel shields (red, amber, blue, emerald) and a crown on top, glowing`.
- `ui-study.png` — обучение: `an open ancient spellbook with glowing runes and a small floating quill, gold-edged pages`.
- `ui-streak.png` — серия дней: `a small bright magical flame shaped like a golden feather, warm ember glow`.
- `ui-star.png` — очки: `a faceted golden four-pointed star with tiny sparkles, enamel and gold`.
- `ui-chest.png` — сундук (мини-иконка): `a small stylized treasure chest of dark wood and gold with a glowing lock`.
- `ui-pet.png` — питомец: `a small golden paw-print medallion with tiny wings` (или мордочка журавлика).
- `ui-mail.png` — письмо: `a sealed parchment envelope with red wax seal and golden heather sprig, tiny glow`.

**Фоны для сторис/Reels (9:16, 1080×1920, без текста, тёмные края под текст):**
- `share-bg-ardenor.png`: `vertical cinematic background for a magical story card: grand gothic academy hall with a huge stained-glass window glowing crimson and gold, floating embers, soft vignette at top and bottom, dark indigo shadows, dramatic light rays, painterly stylized 3D, no people, no text, no crests`.
- Аналогично `share-bg-terranor.png` (amber/gold, autumn leaves), `share-bg-astrovin.png` (blue/bronze, starry night, raven silhouettes? without crest), `share-bg-morveyn.png` (emerald/silver, misty lake and moon).
- Универсальный: `share-bg-academy.png` — `vertical night view of a many-towered gothic academy on a heather-covered cliff, warm lit windows, starry sky, soft mist, magical atmosphere`.

Файлы: `art/incoming/ui/ui-*.png`, `art/incoming/share/share-bg-*.png`.

---

## Что вернуть

См. `06-HANDOFF.md`. Как минимум для первого этапа: 4 герба, 1–4 персонажа (Алдер + по желанию остальные), 5 питомцев, базовые иконки уроков (руны, ингредиенты, зелья, котёл), фон холла, 3 сундука, 4 стартовые мантии. Остальное — по мере сил.
