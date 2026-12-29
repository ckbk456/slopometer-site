"""Turns capture.sh's see-through PNGs into the lossless WebPs the site serves.

uv run --with pillow python tools/capture/webp.py <captured folder>
"""

import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image

source = Path(sys.argv[1])
target = Path(__file__).resolve().parents[2] / "public" / "shots"


def convert(png: Path) -> int:
    out = (target / png.relative_to(source)).with_suffix(".webp")
    out.parent.mkdir(parents=True, exist_ok=True)
    Image.open(png).save(out, lossless=True, quality=100, method=6)
    return out.stat().st_size


with ThreadPoolExecutor(4) as pool:
    sizes = list(pool.map(convert, sorted(source.glob("*/*.png"))))
print(f"{len(sizes)} pictures, {sum(sizes) / 1024:.0f} KB")
