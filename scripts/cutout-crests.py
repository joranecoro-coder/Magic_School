#!/usr/bin/env python
"""Flood-fill only the connected neutral studio backdrop around game crest PNGs.

The generated shield itself remains untouched; this is a lightweight local cutout,
not a semantic segmentation model. Preview the output before using in production.
"""
from __future__ import annotations

import argparse
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


MARK = (255, 0, 255)


def neutral(rgb: tuple[int, int, int]) -> bool:
    r, g, b = rgb
    return max(rgb) - min(rgb) < 70 and 2 < (r + g + b) / 3 < 195


def cutout(src: Path, dst: Path, threshold: int = 24) -> None:
    original = Image.open(src).convert("RGB")
    work = original.copy()
    w, h = original.size
    draw = ImageDraw.Draw(work)
    step = max(2, min(w, h) // 180)

    seeds: list[tuple[int, int]] = []
    for x in range(0, w, step):
        seeds.extend([(x, 0), (x, h - 1)])
    for y in range(0, h, step):
        seeds.extend([(0, y), (w - 1, y)])

    for x, y in seeds:
        px = work.getpixel((x, y))
        if px == MARK or not neutral(px):
            continue
        ImageDraw.floodfill(work, (x, y), MARK, thresh=threshold)

    rgb = work.load()
    alpha = Image.new("L", (w, h), 255)
    ap = alpha.load()
    removed = 0
    for y in range(h):
        for x in range(w):
            if rgb[x, y] == MARK:
                ap[x, y] = 0
                removed += 1

    # A very light edge soften reduces jagged pixels without washing out details.
    alpha = alpha.filter(ImageFilter.GaussianBlur(radius=0.55))
    result = original.convert("RGBA")
    result.putalpha(alpha)
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.suffix.lower() == ".webp":
        result.save(dst, format="WEBP", quality=92, method=6)
    else:
        result.save(dst, optimize=True)
    print(f"{src.name}: removed {removed / (w*h):.1%} exterior pixels -> {dst}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--threshold", type=int, default=24)
    args = parser.parse_args()
    cutout(args.input, args.out, args.threshold)


if __name__ == "__main__":
    main()
