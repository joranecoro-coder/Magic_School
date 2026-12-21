#!/usr/bin/env python
"""Use hand-set shield silhouettes to remove AI studio backdrops cleanly."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "art" / "generated" / "game-crests"
PUBLIC = ROOT / "public" / "game-crests"
PUBLIC.mkdir(parents=True, exist_ok=True)

# Outer silhouette points for the four approved G1 badges, at 896x1152.
SHAPES = {
    "ardenor": (
        SOURCE / "G1-A-ardenor.png",
        [(448, 55), (780, 165), (801, 370), (789, 590), (742, 805), (655, 963), (448, 1095), (241, 963), (154, 805), (107, 590), (95, 370), (116, 165)],
    ),
    "terranor": (
        SOURCE / "badger-v1.png",
        [(448, 48), (680, 62), (786, 185), (817, 445), (801, 725), (730, 925), (610, 1060), (448, 1104), (286, 1060), (166, 925), (95, 725), (79, 445), (110, 185), (216, 62)],
    ),
    "astrovin": (
        SOURCE / "G1-S-astrovin.png",
        [(448, 118), (747, 205), (797, 415), (782, 650), (701, 866), (590, 1015), (448, 1090), (306, 1015), (195, 866), (114, 650), (99, 415), (149, 205)],
    ),
    "morveyn": (
        SOURCE / "G1-M-morveyn.png",
        [(448, 48), (778, 172), (806, 390), (792, 620), (735, 830), (650, 980), (448, 1098), (246, 980), (161, 830), (104, 620), (90, 390), (118, 172)],
    ),
}

for house, (src, points) in SHAPES.items():
    if not src.exists():
        raise FileNotFoundError(src)
    image = Image.open(src).convert("RGBA")
    mask = Image.new("L", image.size, 0)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(radius=1.0))
    image.putalpha(mask)
    target = PUBLIC / f"{house}.webp"
    image.save(target, "WEBP", quality=94, method=6)
    print(f"{house}: {target.stat().st_size:,} bytes")
