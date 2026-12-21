#!/usr/bin/env python
"""Quick alpha matte for generated wand product renders on charcoal backgrounds."""
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "art" / "generated" / "wands"
TARGET = ROOT / "public" / "wands"
TARGET.mkdir(parents=True, exist_ok=True)

for src in sorted(SOURCE.glob("*.png")):
    image = Image.open(src).convert("RGBA")
    rgb = image.convert("RGB")
    pixels = list(rgb.getdata())
    matte = Image.new("L", image.size)
    # Keep colored wood/gems and bright metal highlights; charcoal studio backdrop
    # is near-neutral and dark. Dilate a few pixels to preserve fine metal edges.
    matte.putdata([
        255 if (max(p) - min(p) >= 20 or max(p) >= 132) else 0
        for p in pixels
    ])
    matte = matte.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(0.65))
    image.putalpha(matte)
    image.save(TARGET / f"{src.stem}.webp", "WEBP", quality=92, method=6)
    print(f"{src.name} -> {src.stem}.webp")

# Common collection item shares the same birch design as the sorting wand.
birch = TARGET / "birch-sun.webp"
if birch.exists():
    image = Image.open(birch).convert("RGBA")
    image.save(TARGET / "wand-birch.webp", "WEBP", quality=92, method=6)
