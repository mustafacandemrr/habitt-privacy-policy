"""Shrink mascot PNGs in place: longest side at most 600 px, then 256-colour palette with libimagequant.

Run after replacing files in assets/mascots/ (keys stay the same):  pip install imagequant pillow
    python3 scripts/optimize-mascots.py
Visual quality was checked side by side on 2026-12-15 (1.7 MB -> 0.6 MB for 13 cats, no visible change).
"""
import glob
import os

import imagequant
from PIL import Image

MAX_SIDE = 600
root = os.path.join(os.path.dirname(__file__), '..', 'assets', 'mascots')
for path in sorted(glob.glob(os.path.join(root, '*.png'))):
    im = Image.open(path).convert('RGBA')
    if max(im.size) > MAX_SIDE:
        k = MAX_SIDE / max(im.size)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    before = os.path.getsize(path)
    out = imagequant.quantize_pil_image(im, dithering_level=1.0, max_colors=256, min_quality=80, max_quality=98)
    tmp = path + '.tmp.png'
    out.save(tmp, optimize=True)
    if os.path.getsize(tmp) < before:
        os.replace(tmp, path)
    else:
        os.remove(tmp)
    print(f'{os.path.basename(path)}: {before // 1024} KB -> {os.path.getsize(path) // 1024} KB')
