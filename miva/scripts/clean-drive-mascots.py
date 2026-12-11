"""Clean Drive mascot crops: drop small ink fragments that touch the border (neighbours from the sheet),
then trim to content with a small transparent margin. Usage: clean_mascots.py SRC_DIR OUT_DIR"""
import sys, os
from collections import deque
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
for name in ['welcome', 'laptop', 'saving', 'celebrate', 'shopping']:
    im = Image.open(os.path.join(src, name + '.png')).convert('RGBA')
    w, h = im.size
    px = im.load()
    seen = [[False] * w for _ in range(h)]
    comps = []
    for y in range(h):
        for x in range(w):
            if seen[y][x] or px[x, y][3] <= 20:
                continue
            q = deque([(x, y)]); seen[y][x] = True; pts = []
            while q:
                cx, cy = q.popleft(); pts.append((cx, cy))
                for nx, ny in ((cx+1, cy), (cx-1, cy), (cx, cy+1), (cx, cy-1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny][nx] and px[nx, ny][3] > 20:
                        seen[ny][nx] = True; q.append((nx, ny))
            comps.append(pts)
    big = max(len(c) for c in comps)
    removed = 0
    for c in comps:
        border = any(x <= 1 or y <= 1 or x >= w - 2 or y >= h - 2 for x, y in c)
        if len(c) < big * 0.15 and border:
            for x, y in c:
                px[x, y] = (0, 0, 0, 0)
            removed += 1
    bbox = im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()
    im = im.crop(bbox)
    pad = 6
    canvas = Image.new('RGBA', (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(im, (pad, pad))
    canvas.save(os.path.join(out, f'cat-{name}.png'), optimize=True)
    print(name, 'removed', removed, 'fragments ->', canvas.size)
