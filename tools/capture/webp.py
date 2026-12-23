"""Turns capture.sh's PNGs into the WebPs the site serves: lossless, except the menu bar
scene, whose wallpaper gradient would be five times larger that way.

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
    lossless = png.stem != "menu"
    Image.open(png).save(out, lossless=lossless, quality=100 if lossless else 92, method=4)
    return out.stat().st_size


with ThreadPoolExecutor(4) as pool:
    sizes = list(pool.map(convert, sorted(source.glob("*/*.png"))))
print(f"{len(sizes)} pictures, {sum(sizes) / 1024:.0f} KB")
