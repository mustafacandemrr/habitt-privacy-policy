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

def cut(src, box, scale, step=7, far=34):
    im = Image.open(src).convert('RGB').crop(box)
    im = im.resize((im.width * scale, im.height * scale), Image.LANCZOS)
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            q.append((x, y, px[x, y]))
    for y in range(h):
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
    for name, src, box, scale in JOBS:
        img = cut(src, box, scale)
        img.save('assets/mascots/' + name)
        print(name, img.size)
    a = avatar(R + 'profile-screens.png', (24, 95, 104, 175), 4)
    a.save('assets/mascots/cat-avatar.png')
    print('cat-avatar.png', a.size)
