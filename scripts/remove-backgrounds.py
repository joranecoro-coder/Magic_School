#!/usr/bin/env python
"""Batch background removal for generated full-body student portraits."""
from __future__ import annotations

import argparse
from pathlib import Path
from PIL import Image
from rembg import new_session, remove


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--model", default="u2net_human_seg")
    parser.add_argument("--files", nargs="*", default=[])
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    session = new_session(args.model)
    files = [args.input_dir / name for name in args.files] if args.files else sorted(args.input_dir.glob("*.png"))
    for source in files:
        if not source.exists():
            raise FileNotFoundError(source)
        with Image.open(source) as image:
            cutout = remove(image.convert("RGBA"), session=session, post_process_mask=True)
            cutout = cutout.convert("RGBA")
            output = args.output_dir / f"{source.stem}.webp"
            cutout.save(output, "WEBP", quality=94, method=6)
            alpha = cutout.getchannel("A")
            print(f"{source.name} -> {output.name} ({output.stat().st_size:,} bytes), alpha={alpha.getextrema()}")


if __name__ == "__main__":
    main()
