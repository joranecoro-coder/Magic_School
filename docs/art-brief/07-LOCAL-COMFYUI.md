# 07 · Локальный ComfyUI (бесплатная генерация на ПК)

## Что установлено

- **ComfyUI Portable (NVIDIA)** — `C:\AI\ComfyUI\ComfyUI_windows_portable\` (Python и PyTorch внутри).
- **Модель:** `DreamShaperXL_Turbo_v2_1.safetensors` (SDXL Turbo, ~6,9 ГБ) → `ComfyUI\models\checkpoints\`.
- **Скрипты OpenCode:**
  - `scripts\comfyui-start.ps1` — запуск сервера ComfyUI на `http://127.0.0.1:8188`.
  - `scripts\artgen.mjs` — генерация картинки из командной строки через API ComfyUI.
- **Архивы/установщики:** `C:\AI\downloads\` (после установки можно удалить `.7z`, чтобы освободить ~2 ГБ).

## Запуск

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File scripts\comfyui-start.ps1
```

Сервер поднимается ~20–60 секунд, после чего доступен веб-интерфейс: `http://127.0.0.1:8188`.

## Генерация из OpenCode

```powershell
node scripts\artgen.mjs --prompt "A complete original heraldic achievement, crimson shield with golden lion rampant, steel helm, acanthus mantling, painterly stylized 3D animated-feature concept art, rich textures, cinematic lighting, no text" --neg "flat vector, cartoon, text, watermark, Harry Potter, Hogwarts" --width 896 --height 1152 --steps 7 --cfg 2 --seed 123 --out art\generated\crest-ardenor-test.png
```

Параметры:
- `--width` / `--height` — 896×1152 (3:4), 896×1120 (4:5), 1024×1024 (1:1);
- `--steps` 6–8, `--cfg` 2.0 (режим SDXL Turbo);
- `--seed -1` — случайный, или число для повторяемости;
- `--batch 4` — сразу несколько вариантов;
- `--ckpt` — другое имя файла модели из `models\checkpoints`;
- рядом с картинкой сохраняется `.json` с параметрами.

## Модели и папки

- Чекпоинты: `C:\AI\ComfyUI\ComfyUI_windows_portable\ComfyUI\models\checkpoints\`
- Output самого ComfyUI: `...\ComfyUI\output\`
- Результаты из `artgen.mjs`: `art\generated\` или `art\incoming\...`

## Ограничения ПК

- RTX 3060 12 ГБ, 31 ГБ ОЗУ — SDXL Turbo работает комфортно (7 шагов, 896×1152 ≈ 10–25 с).
- Свободное место на C: ограничено (после установки ~5–7 ГБ). Для видео-моделей (Wan/LTX) и Flux понадобится освободить ещё 10–20 ГБ или использовать внешний диск.
- Анимация: на 12 ГБ возможны короткие image-to-video модели (LTX-Video, Wan 2.2) — медленно; либо бесплатные веб-кредиты Kling/Hailuo/Pika для 2–3-секундных роликов.
