"""Builds the extra product photos (e-j) from the RGBA renders of tools/render.js:
e four phone colours in a row, f back and front, g phone sliding in, h side, front and back,
i inside of the case, j angled close-up.
    python3 tools/gallery.py RENDERS_DIR SHOTS_RENDERS_DIR OUT_DIR ids..."""
import json, sys
from pathlib import Path
from PIL import Image
sys.path.insert(0, str(Path(__file__).parent)); from studio import studio

W, H = 640, 960
def cut(path):
    im = Image.open(path).convert('RGBA'); return im.crop(im.getbbox())
def fit(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)
def row(parts, h, gap, y=None):
    parts = [fit(p, h) for p in parts]
    total = sum(p.width for p in parts) + gap * (len(parts) - 1)
    if total > W * 0.98:  # shrink to fit the width
        parts = [fit(p, round(h * W * 0.98 / total)) for p in parts]
        total = sum(p.width for p in parts) + gap * (len(parts) - 1) * W * 0.98 / total
    c = Image.new('RGBA', (W, H)); x = (W - total) / 2
    for p in parts:
        c.alpha_composite(p, (round(x), round((H - p.height) / 2 if y is None else y))); x += p.width + gap
    return c

if __name__ == '__main__':
    r, s, out, ids = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3]), sys.argv[4:]
    bg = {p['id']: p['bg'] for p in json.load(open(Path(__file__).parent.parent / 'server/seed.json'))['products']}
    for i in ids:
        v = {
            'e': row([cut(r / f'{i}_col{k}.png') for k in range(4)], 600, -185),
            'f': row([cut(s / f'{i}_a.png'), cut(s / f'{i}_d.png')], 820, 24),
            'g': Image.open(r / f'{i}_slide.png'),
            'h': row([cut(s / f'{i}_c.png'), cut(s / f'{i}_d.png'), cut(s / f'{i}_a.png')], 700, 18),
            'i': Image.open(r / f'{i}_inside.png'),
        }
        for k, im in v.items():
            studio(im, bg[i], k=0.92 if k in 'efh' else 0.8).save(out / f'{i}_{k}.webp', quality=84)
        studio(Image.open(r / f'{i}_detail.png'), bg[i], k=1).save(out / f'{i}_j.webp', quality=84)
        print(i)
