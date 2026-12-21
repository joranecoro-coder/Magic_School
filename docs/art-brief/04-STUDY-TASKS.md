# 04 · Элементы заданий (Уроки: Заклинания, Зельеварение, Травология)

Все иконки заданий — **1:1**, 1024×1024 (минимум 512×512), **прозрачный фон**, объект в центре с запасом 8–10%, читаемы при 48–64 px. Свет тёплый сверху-слева, холодный контровой снизу-справа. Без текста и подписей.

Базовый шаблон:
```
A single collectible game icon of [OBJECT], centered, isolated on transparent background, painterly stylized 3D animated-feature quality, rich hand-painted materials, soft inner magic glow, warm key light from upper left, cool rim light, crisp focal details, readable silhouette at small size, 1:1. STYLE CORE. Negative: flat vector, clipart, cartoon for kids, text, letters, label, watermark, multiple objects, border, frame.
```

## 1. Руны заклинаний (6 плиток)

Формат 1:1, 1024×1024, прозрачный фон, **плитка-жетон**: тёмный обсидиан/бронза с вырезанным светящимся символом. Символы должны быть простыми и различимыми.

| id | Название | Цвет | Описание символа | Промпт (добавить к шаблону) |
| --- | --- | --- | --- | --- |
| `flame` | Искра | `#FF8A5C` | язык пламени | `a round carved obsidian-and-bronze rune tile with a glowing warm orange flame glyph in the center (#FF8A5C), tiny embers drifting, inner fire glow` |
| `wave` | Волна | `#6EC6F2` | волна с завитком | `a round carved obsidian-and-bronze rune tile with a glowing cyan-blue curling wave glyph (#6EC6F2), tiny water droplets, cool inner glow` |
| `wind` | Ветер | `#B9C8F2` | три изогнутых потока ветра | `a round carved obsidian-and-bronze rune tile with a glowing pale-blue triple wind swirl glyph (#B9C8F2), tiny air sparkles, soft silver glow` |
| `stone` | Камень | `#D6B27A` | кристалл/скала с гранью | `a round carved obsidian-and-bronze rune tile with a glowing warm sand-gold faceted stone glyph (#D6B27A), floating grit, steady amber glow` |
| `star` | Звезда | `#F6D27A` | четырёхлучевая звезда | `a round carved obsidian-and-bronze rune tile with a glowing golden four-pointed star glyph (#F6D27A), stardust, warm bright glow` |
| `moon` | Луна | `#C9B6F5` | серп луны | `a round carved obsidian-and-bronze rune tile with a glowing pale-violet crescent moon glyph (#C9B6F5), tiny silver stars, mystical lavender glow` |

Файлы: `art/incoming/study/rune-flame.png`, `rune-wave.png`, `rune-wind.png`, `rune-stone.png`, `rune-star.png`, `rune-moon.png`.

## 2. Ингредиенты для зелий (10 штук)

Формат 1:1, 1024×1024, прозрачный фон; каждый предмет лежит на маленькой тёмной бархатной подушечке или без неё (лучше без подложки — просто предмет).

| id | Название | Цвет | Промпт |
| --- | --- | --- | --- |
| `mint` | Мята-туманница | `#7AD6A4` | `a sprig of magical frost-mint with silver-green serrated leaves covered in tiny frost crystals and a faint cool mist curling around it, fresh pale-green glow (#7AD6A4)` |
| `ember` | Тлеющий уголёк | `#FF8A5C` | `a single rough glowing ember coal, dark crust cracked with fiery orange veins (#FF8A5C), tiny flame licking from its top, warm sparks around` |
| `dew` | Утренняя роса | `#8FD3E8` | `a plump crystal-clear morning dew drop resting on a small curved green leaf, pale blue inner light (#8FD3E8), tiny sparkling highlights, tiny secondary droplets` |
| `root` | Корень шептуна | `#C99762` | `a twisted gnarled brown root with knots that vaguely resemble a whispering face, pale rootlets, warm sand-brown glow (#C99762), a few grains of soil` |
| `mushroom` | Шляпка полуночницы | `#B591E8` | `a magical midnight mushroom with a deep violet glowing cap (#B591E8) speckled with tiny star-like dots, pale luminous gills underneath, short curved stem, faint purple glow` |
| `berry` | Ягода зарянки | `#F27A8A` | `a small cluster of glowing dawn-red berries (#F27A8A) on a slender twig with two green leaves, each berry with a warm inner light and a tiny highlight` |
| `crystal` | Осколок льда | `#A9D8F5` | `a jagged faceted shard of eternal ice, translucent pale blue crystal (#A9D8F5) with sharp facets, frost mist and a soft cold glow inside` |
| `feather` | Перо ветра | `#E8D9B8` | `an elegant pale-cream feather (#E8D9B8) gracefully curved, barbs dissolving into thin wind swirls at the tip, tiny air sparkles, soft silver-breeze glow` |
| `petal` | Лепесток огнецвета | `#F2A65C` | `a single large curved flame-flower petal, vivid orange-gold (#F2A65C) with a glowing ember-red base, thin smoke wisp and tiny sparks rising from it` |
| `thorn` | Шип дикого тёрна | `#9AA678` | `a dark twisted wild blackthorn branch with several long sharp thorns, muted olive-green bark (#9AA678) and a few tiny dark leaves, faint dangerous reddish glow on the thorn tips` |

Файлы: `art/incoming/study/ing-<id>.png` (например `ing-mint.png`).

## 3. Растения для Травологии (12 штук)

Часть совпадает с ингредиентами (мятa, роса, уголёк, корень, гриб, ягода, шип) — используются те же файлы. Дополнительно нужны:

| id | Название | Цвет | Промпт |
| --- | --- | --- | --- |
| `chamomile` | Ромашка-зарянка | `#F6D27A` | `a magical chamomile flower with golden-yellow petals (#F6D27A) around a warm amber center, slender green stem with tiny leaves, a soft golden dawn glow and a honey bee made of light hovering above` |
| `currant` | Лист смородины | `#9AD67A` | `a fresh lobed currant leaf, rich green (#9AD67A) with visible veins and tiny dew beads, slightly curled edges, warm daylight sheen` |
| `linden` | Липовый цвет | `#E8D08A` | `a delicate linden blossom cluster: pale creamy-gold flowers (#E8D08A) with a narrow papery bract and a few tiny buds, soft warm honey glow` |
| `nightshade` | Падь-черника | `#5D4BB5` | `a cluster of dark indigo-black poisonous berries (#5D4BB5) with a violet sheen on a curved stem with dull green leaves, an ominous purple mist and a faint sickly glow` |
| `ashmoss` | Серый мох | `#9AA3A8` | `a clump of pale grey-green ash moss (#9AA3A8) growing on a piece of dark volcanic stone, tiny glowing spore dust, subtle cold mist` |
| `thorn` | Шип дикого тёрна | `#9AA678` | (см. ингредиенты, файл `ing-thorn.png`) |

Файлы: `art/incoming/study/plant-<id>.png` для дополнительных или общий `ing-<id>.png` для совпадающих (укажи в README, что использовано).

## 4. Зелья (4 штуки)

Формат 1:1, 1024×1024, прозрачный фон: изящная стеклянная колба/флакон с пробкой, светящееся содержимое, **этикетка пустая** (без текста).

| id | Название | Промпт |
| --- | --- | --- |
| `sleep` | Сонный отвар | `a round-bellied glass potion bottle with a cork stopper, filled with pale lavender-mint swirling liquid (#B7B8F0 / #9FE0C8) with tiny slow-moving sleepy bubbles, soft mist curling from the neck, gentle cool glow, blank parchment label` |
| `vigor` | Отвар бодрости | `a tall elegant glass potion bottle with a cork stopper, filled with sparkling bright amber-gold liquid (#FFC14D) with lively rising bubbles and tiny lightning sparks, warm radiant glow, blank parchment label` |
| `fog` | Зелье тумана | `a wide glass flask with a round cork, filled with milky grey-green dense fog swirling inside, wisps of mist seeping from the stopper and curling down the glass, mysterious pale teal glow, blank parchment label` |
| `ink` | Чернильный эликсир | `a slender dark glass potion bottle with a black cork, filled with deep indigo-black liquid with silver starry glints and a swirling galaxy reflection, drop of ink on the neck, mysterious violet glow, blank parchment label` |

Файлы: `art/incoming/study/potion-sleep.png`, `potion-vigor.png`, `potion-fog.png`, `potion-ink.png`.

## 5. Котёл, корзины и прочие элементы урока

- **Котёл** (1:1, 1024×1024, прозрачный фон):
```
a heavy black cast-iron cauldron with ornate bronze rim and small runes, bubbling glowing emerald-gold potion inside, wooden ladle resting on the edge, stylized steam and tiny sparks rising, thick soot and hammered metal texture, warm firelight from below. STYLE CORE.
```
Файл: `art/incoming/study/cauldron.png`.

- **Корзины для Травологии** (три иконки 1024×1024, прозрачный фон, единый стиль):
  - `basket-cauldron.png`: `a small dark wicker basket with a carved cauldron emblem on a brass plate, filled with fresh herbs, glowing softly warm-green`.
  - `basket-tea.png`: `a cozy wicker basket with a white porcelain teacup emblem on a brass plate, filled with dried flowers and tea leaves, warm golden light`.
  - `basket-poison.png`: `a dark thorny wicker basket with a pale skull emblem on a brass plate, wrapped with prickly vines, ominous green-violet glow`.

- **Свиток рецепта** (1:1, 1024×1024, прозрачный, **без текста** — только строки-закорючки и пустые кружки-пиктограммы):
```
an unrolled aged parchment scroll with curled ends, a small wax seal, faint magical glowing ingredient symbols drawn in golden ink (simple tiny pictograms, no letters), soft warm light. STYLE CORE.
```
Файл: `art/incoming/study/recipe-scroll.png`.

- **Песочные часы / таймер** (опционально): `an ornate brass hourglass with glowing golden sand, tiny gears and runes, transparent background, icon.`

- **Фон класса** (16:9, 2560×1440, без текста и без людей): 
  - `bg-lesson-spells.png`: `a grand candlelit wizarding classroom at night, stone walls, floating candles, tall arched windows with deep blue night sky, old wooden desks with open books and brass instruments, glowing chalk runes in the air, warm amber light and cool blue shadows, no people, no text.`
  - `bg-lesson-potion.png`: `a cozy alchemy laboratory at night, stone hearth with a fire under a great cauldron, shelves with hundreds of glowing potion bottles, hanging dried herbs, wooden workbench with brass scales, warm firelight and emerald magical glow, no people, no text.`
  - `bg-lesson-herbology.png`: `a magical greenhouse at dusk, glass dome with ornate iron frames, lush rows of exotic glowing plants, hanging lanterns, wooden baskets and terracotta pots, misty warm light, deep blue shadows, no people, no text.`

Файлы: `art/incoming/study/bg-lesson-spells.png`, `bg-lesson-potion.png`, `bg-lesson-herbology.png`.

## Что вернуть

- 6 рун, 10 ингредиентов, 5 дополнительных растений, 4 зелья, котёл, 3 корзины, свиток, 3 фона классов.
- Все иконки — PNG/WebP с альфой и понятными именами `rune-*.png`, `ing-*.png`, `plant-*.png`, `potion-*.png`, `basket-*.png`, `cauldron.png`, `recipe-scroll.png`.
