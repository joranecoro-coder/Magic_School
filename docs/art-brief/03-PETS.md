# 03 · Питомцы

В игре уже есть 5 питомцев-предметов коллекции. Для каждого нужен:
1. **Статичный портрет** 1024×1024, прозрачный фон, по центру, с запасом 8–10% от краёв.
2. **Анимация покоя** 2–4 с, бесшовный цикл (парит/дышит/машет крыльями/мерцает) — WebM VP9 alpha или спрайт-лист.
3. **Анимация радости/реакции** 1,5–2,5 с (по желанию, для карточек и коллекции).

Единый стиль: как персонажи — живописный 3D, полуреалистичные формы, тёплый ключевой свет, холодный контровой, мягкое магическое свечение, без «детского клипарта». Фон прозрачный, без текста.

Шаблон:
```
A magical pet companion for a wizarding academy collection, [PET DESCRIPTION], full body, centered, isolated on transparent background, painterly stylized 3D animated-feature quality, rich hand-painted textures, rim light, soft inner glow, high detail, 1:1. STYLE CORE. Negative: flat vector, clipart, cartoon for kids, text, watermark, Harry Potter, Hogwarts.
```

---

## 1. Бумажный журавлик (обычный)

```
PET: a magical origami paper crane, folded from warm parchment pages covered with tiny illegible ink handwriting and gold-leaf edges, crisp creases, slightly raised wings, a soft warm golden glow emanating from inside the folded body, delicate floating paper feathers, a thin red thread tied around its neck. Looks fragile, clever and alive.
```

Файл: `art/incoming/pets/pet-paper-crane.png`.
Анимация покоя (2–3 с): `Animate this exact paper crane: it hovers gently in place, slowly flaps its origami wings once, tilts its head, paper feathers drift down, warm golden glow pulses from inside. Static camera, transparent or plain dark background, seamless loop, keep design identical, no text.`

## 2. Хрустальная ласточка (редкий)

```
PET: an elegant translucent crystal-glass swallow in mid-flight, body and spread wings carved from clear faceted crystal with pale blue-silver inner light, tiny sparkling glints on the facet edges, a small bright star-like core glowing inside its chest, a trail of sparkling glass dust. Sleek forked tail, graceful wings.
```

Файл: `art/incoming/pets/pet-glass-swallow.png`.
Анимация покоя: `Animate this exact crystal swallow: it hovers with graceful, slow wingbeats, facets catch the light and sparkle, a soft blue glow pulses inside, tiny glass dust particles drift behind it. Static camera, seamless loop, keep design identical.`

## 3. Огненная саламандра (эпический)

```
PET: a small friendly fire salamander with glossy obsidian-black skin cracked with glowing ember-orange veins, bright molten-gold eyes, a crown of tiny flame plumes on its head and tail, small lizard legs with little claws, sitting alert with its head raised, tiny sparks and embers floating around it. Cute but noble, not goofy.
```

Файл: `art/incoming/pets/pet-fire-salamander.png`.
Анимация покоя: `Animate this exact fire salamander: it sits and breathes, its tail curls slowly like a flame, ember veins pulse brighter and dimmer, sparks rise from its back, it blinks and tilts its head. Static camera, seamless loop, keep design identical, dark background.`

## 4. Лунный журавль (легендарный)

```
PET: an ethereal moon crane, tall and elegant, with pearl-white and silver-blue feathers that fade into translucency at the wing tips, a delicate silver crescent-moon mark on its forehead, long slender neck and legs, half-spread wings as if floating in mid-air, a soft pale-blue lunar halo behind it, tiny star specks drifting around.
```

Файл: `art/incoming/pets/pet-lunar-crane.png`.
Анимация покоя: `Animate this exact moon crane: it floats in mid-air with slow majestic wingbeats, feathers shimmer like moonlight, the crescent mark glows softly, star specks orbit slowly, neck sways gracefully. Static camera, seamless loop, keep design identical.`

## 5. Феникс «Аврора» (мифический)

```
PET: a magnificent small phoenix named Aurora, plumage glowing like dawn — crimson and rose at the chest blending into warm gold, violet and teal at the wing tips, ember-bright golden eyes, long sweeping tail feathers trailing sparks and ribbons of light, wings half-raised, regal and warm, tiny embers swirling around it.
```

Файл: `art/incoming/pets/pet-phoenix.png`.
Анимация покоя: `Animate this exact phoenix: it hovers with powerful slow wingbeats, dawn-colored feathers ripple with light, tail feathers trail sparks and glowing ribbons, embers swirl upward. Static camera, seamless loop, keep design identical, dark background.`
Доп. анимация «рождение/вспышка» (2 с): `the phoenix folds its wings in a burst of golden-violet flame and reappears with wings spread, scattering sparks` — опционально.

---

## Технические параметры

- Портреты: 1024×1024 PNG/WebP alpha (для мифических можно 1536×1536).
- Анимация: 24–30 fps, 2–4 с, 768×768 или 1024×1024, нейтральный тёмный фон или хромакей, камера неподвижна.
- Формат: `pet-<id>-idle.webm` (VP9 alpha) + `pet-<id>-idle-sheet.png` (спрайт-лист) + PNG-секвенция по желанию.
- Имена файлов: `pet-paper-crane`, `pet-glass-swallow`, `pet-fire-salamander`, `pet-lunar-crane`, `pet-phoenix`.

## Что вернуть

`art/incoming/pets/pet-*.png` (5 штук) и по возможности `art/incoming/pets/anim/pet-*-idle.webm` + спрайт-листы.
