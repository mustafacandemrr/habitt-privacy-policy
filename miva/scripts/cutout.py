"""Provisional mascot cut-outs from reference images (see assets/mascots/README.md).
Background is removed by region growing from the crop border: a pixel joins the background when it is
close to the neighbour it was reached from (smooth pastel gradients) and close to the border colour.
Usage: python3 scripts/cutout.py  (writes assets/mascots/*.png)"""
from collections import deque
from PIL import Image, ImageDraw, ImageFilter

R = 'references/latest/'
JOBS = [
    # key file, source, crop box, scale
    ('cat-chart.png', R + 'stats-dashboard.png', (149, 84, 243, 186), 4),
    ('cat-jar.png', R + 'savings-ui-collage.png', (228, 157, 369, 283), 3),
]
SILHOUETTES = [
    ('cat-megaphone.png', R + 'settings-suite.png', (428, 96, 572, 194), 3),
    ('cat-coins.png', R + 'savings-ui-collage.png', (1254, 448, 1418, 566), 3),
    ('cat-plane.png', R + 'savings-ui-collage.png', (530, 466, 662, 552), 3, dict(clear=[(0.9, 0, 1, 0.45), (0, 0.66, 0.3, 1)])),
]

def dist(a, b):
    return max(abs(a[0] - b[0]), abs(a[1] - b[1]), abs(a[2] - b[2]))

def drop_islands(m, w, h, min_px):
    """Remove small opaque fragments (clipped sparkles, text) left at the crop edge."""
    done = bytearray(w * h)
    for sy in range(h):
        for sx in range(w):
            if done[sy * w + sx] or not m[sx, sy]:
                continue
            comp, q = [], deque([(sx, sy)])
            done[sy * w + sx] = 1
            while q:
                x, y = q.popleft()
                comp.append((x, y))
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not done[ny * w + nx] and m[nx, ny]:
                        done[ny * w + nx] = 1
                        q.append((nx, ny))
            if len(comp) < min_px:
                for x, y in comp:
                    m[x, y] = 0

def cut(src, box, scale, step=7, far=34, seed_bottom=True):
    im = Image.open(src).convert('RGB').crop(box)
    im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in ((0, h - 1) if seed_bottom else (0,)):
            q.append((x, y, px[x, y]))
    for y in range(h if seed_bottom else h * 2 // 3):
        for x in (0, w - 1):
            q.append((x, y, px[x, y]))
    while q:
        x, y, ref = q.popleft()
        i = y * w + x
        if seen[i]:
            continue
        c = px[x, y]
        if dist(c, ref) > step or dist(c, (252, 228, 238)) > far:
            continue
        seen[i] = 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx]:
                q.append((nx, ny, c))
    mask = Image.new('L', (w, h), 255)
    m = mask.load()
    for y in range(h):
        for x in range(w):
            if seen[y * w + x]:
                m[x, y] = 0
    drop_islands(m, w, h, min_px=w * h // 60)
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    out = im.convert('RGBA')
    out.putalpha(mask)
    return out.crop(out.getbbox())

def silhouette(src, box, scale, ink=40, close=9, island=60, clear=()):
    """For white mascots on a near-white background: close the outline (dilate the ink), flood the outside
    from the top and sides, then shrink back. Keeps the white body that plain region growing would eat."""
    im = Image.open(src).convert('RGB').crop(box)
    im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    w, h = im.size
    bg = im.getpixel((2, 2))
    ink_m = Image.new('L', (w, h), 0)
    px, m = im.load(), ink_m.load()
    for y in range(h):
        for x in range(w):
            if dist(px[x, y], bg) > ink:
                m[x, y] = 255
    # The crop cuts the sitting cat at the bottom: close it with a base line under its outline.
    for base in range(h - 1, 0, -1):
        xs = [x for x in range(w) if m[x, base]]
        if xs and max(xs) - min(xs) > w // 4:
            for x in range(min(xs), max(xs) + 1):
                m[x, base] = 255
            break
    closed = ink_m.filter(ImageFilter.MaxFilter(close))
    c = closed.load()
    outside = bytearray(w * h)
    q = deque([(x, 0) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)])
    while q:
        x, y = q.popleft()
        i = y * w + x
        if outside[i] or c[x, y]:
            continue
        outside[i] = 1
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < w and 0 <= ny < h and not outside[ny * w + nx]:
                q.append((nx, ny))
    mask = Image.new('L', (w, h), 0)
    mm = mask.load()
    for y in range(h):
        for x in range(w):
            if not outside[y * w + x]:
                mm[x, y] = 255
    mask = mask.filter(ImageFilter.MinFilter(close - 2))
    drop_islands(mask.load(), w, h, min_px=w * h // island)
    # `clear`: boxes (fractions of the crop) holding background doodles that touch the mascot, e.g. clouds.
    for (x0, y0, x1, y1) in clear:
        ImageDraw.Draw(mask).rectangle((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)), fill=0)
    mask = mask.filter(ImageFilter.GaussianBlur(1.2))
    out = im.convert('RGBA')
    out.putalpha(mask)
    return out.crop(out.getbbox())

def avatar(src, box, scale):
    """Round avatar: the reference already shows the cat inside a pink circle, so keep the circle."""
    im = Image.open(src).convert('RGB').crop(box)
    im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).ellipse((2, 2, im.width - 3, im.height - 3), fill=255)
    out = im.convert('RGBA')
    out.putalpha(mask.filter(ImageFilter.GaussianBlur(1)))
    return out

if __name__ == '__main__':
    for name, src, box, scale, *opts in JOBS:
        img = cut(src, box, scale, **(opts[0] if opts else {}))
        img.save('assets/mascots/' + name)
        print(name, img.size)
    for name, src, box, scale, *opts in SILHOUETTES:
        img = silhouette(src, box, scale, **(opts[0] if opts else {}))
        img.save('assets/mascots/' + name)
        print(name, img.size)
    a = avatar(R + 'profile-screens.png', (24, 95, 104, 175), 4)
    a.save('assets/mascots/cat-avatar.png')
    print('cat-avatar.png', a.size)
