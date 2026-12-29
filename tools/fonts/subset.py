"""Cuts the page's typefaces down to the characters it uses.

uv run --with fonttools --with brotli python tools/fonts/subset.py

Reads the pinned Fontsource packages from node_modules and writes src/fonts/. The characters are
all of ASCII plus a little typography; `npm run generate:check` fails when the page needs more.
"""

from io import BytesIO
from pathlib import Path

from fontTools.subset import Options, Subsetter, load_font, save_font
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

root = Path(__file__).resolve().parents[2]
CHARACTERS = [*map(chr, range(0x20, 0x7F)), *"\u00a0©·×–—‘’“”…"]
FONTS = {
    "inter": "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
    "instrument-serif": "@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
    "instrument-serif-italic": "@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
}

options = Options(flavor="woff2", hinting=False, lazy=False)
options.layout_features = ["kern", "mark", "ccmp", "locl", "liga", "calt", "tnum"]

for name, source in FONTS.items():
    font = load_font(str(root / "node_modules" / source), options)
    subsetter = Subsetter(options)
    subsetter.populate(text="".join(CHARACTERS))
    subsetter.subset(font)
    if "fvar" in font:
        # The page's lightest and boldest weights. (Read back first: the subset is half unread.)
        cut = BytesIO()
        font.save(cut)
        font = instantiateVariableFont(TTFont(cut, lazy=False), {"wght": (400, 700)}, inplace=True)
    target = root / "src" / "fonts" / f"{name}.woff2"
    save_font(font, str(target), options)
    print(f"{name}: {target.stat().st_size / 1024:.1f} KB")
