#!/usr/bin/env python3
"""Cut the site's font files from the packages' own files.

The pages set each face at a few weights only, so the files they load are the
originals with the unused part of each axis removed (and, for Geist, the
alphabets this site never sets). Every other glyph, every OpenType feature
and Newsreader's optical-size axis are kept. See app/fonts/README.md.

    python3 -m venv venv && venv/bin/pip install fonttools brotli
    npm pack geist@1.9.2 @fontsource-variable/newsreader@5.3.1 @fontsource-variable/archivo@5.3.1   # then unpack each .tgz
    venv/bin/python tools/cut-fonts.py <geist dir> <newsreader dir> <archivo dir>

Run it from the repository's root. Before changing the weights the pages
use, widen the ranges below first: a weight outside a file's range is drawn
in a false bold or a false light.
"""
import sys
from io import BytesIO

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

GEIST, NEWSREADER, ARCHIVO = sys.argv[1:4]

# Latin with its accents, Greek, punctuation, super/subscripts, currency, letterlike, number forms,
# arrows, maths, technical, geometric shapes, symbols, dingbats, ligatures. Not kept: Cyrillic, box-drawing.
KEEP = [(0x0000, 0x024F), (0x0259, 0x0259), (0x02B0, 0x03FF), (0x1E00, 0x1EFF), (0x2000, 0x23FF),
        (0x25A0, 0x27BF), (0xFB00, 0xFB06), (0xFEFF, 0xFEFF), (0xFFFD, 0xFFFD)]


def cut(src, dst, limits, latin=False):
    font = TTFont(src)
    average = font["OS/2"].xAvgCharWidth
    font = instancer.instantiateVariableFont(font, limits)
    if latin:
        # the subsetter wants the cut font as a file would give it, not as the instancer leaves it in memory
        held = BytesIO()
        font.save(held)
        font = TTFont(BytesIO(held.getvalue()))
        options = subset.Options()
        options.layout_features = ["*"]
        options.name_IDs = ["*"]
        options.notdef_outline = True
        options.hinting = True
        cutter = subset.Subsetter(options)
        cutter.populate(unicodes=[c for a, b in KEEP for c in range(a, b + 1)])
        cutter.subset(font)
    font["OS/2"].xAvgCharWidth = average   # the instancer recomputes it by another rule; keep the makers' figure
    font.flavor = "woff2"
    font.save(dst)
    print(dst, len(font.getGlyphOrder()), "glyphs")


cut(f"{GEIST}/dist/fonts/geist-sans/Geist-Variable.woff2", "app/fonts/geist-latin-400-600.woff2", {"wght": (400, 600)}, latin=True)
cut(f"{GEIST}/dist/fonts/geist-mono/GeistMono-Variable.woff2", "app/fonts/geist-mono-latin-400-600.woff2", {"wght": (400, 600)}, latin=True)
cut(f"{NEWSREADER}/files/newsreader-latin-opsz-normal.woff2", "app/fonts/newsreader-latin-opsz-400-420.woff2", {"wght": (400, 420)})
for part in ("latin", "latin-ext"):
    cut(f"{ARCHIVO}/files/archivo-{part}-wdth-normal.woff2", f"public/fonts/archivo-{part}-w700-800-wd72-90.woff2", {"wght": (700, 800), "wdth": (72, 90)})
