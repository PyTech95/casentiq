"""Round 6: replaces the shop's products with the 30 in Casentiq_30_Original_Products.xlsx and its images folder.
    python3 tools/import-r6.py EXTRACTED_ZIP_DIR
Writes server/seed.json, the 4 photos of each product (src/assets/shots/<id>_a..d.webp, from the sheet's Photo 1-4),
and a flat print cut from the main photo (src/assets/art, src/assets/thumb) for the 3D sections of the home page."""
import json, sys
from pathlib import Path
import numpy as np
import openpyxl
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
A = ROOT / 'src/assets'

def border(im):
    a = np.asarray(im).astype(int)
    return tuple(int(v) for v in np.median(np.concatenate([a[:4].reshape(-1, 3), a[-4:].reshape(-1, 3), a[:, :4].reshape(-1, 3), a[:, -4:].reshape(-1, 3)]), 0))

def cutout(im):
    """The studio photo with its white backdrop taken out; the soft shadow stays as see-through grey."""
    f = im.copy()
    W, H = im.size  # start from every few pixels along the edge, and just inside it (some photos have a faint frame line)
    for d in (0, 6):
        for t in range(0, max(W, H), 8):
            for c in [(min(t, W - 1), d), (min(t, W - 1), H - 1 - d), (d, min(t, H - 1)), (W - 1 - d, min(t, H - 1))]:
                if f.getpixel(c) != (255, 0, 255) and sum(f.getpixel(c)) > 600: ImageDraw.floodfill(f, c, (255, 0, 255), thresh=70)
    back = np.all(np.asarray(f) == (255, 0, 255), axis=2)
    a8 = np.asarray(im).astype(int); pale = (a8.min(2) >= 215) & (a8.max(2) - a8.min(2) < 14)
    for _ in range(300):  # grow into pale patches the fill could not reach; the dark bumper keeps it out of the case
        grow = (np.asarray(Image.fromarray((back * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0) & pale & ~back
        if not grow.any(): break
        back |= grow
    fg = Image.fromarray(((~back) * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))  # drops specks
    back = np.asarray(fg.filter(ImageFilter.MaxFilter(3))) == 0  # and keeps the case's own edge
    a = np.asarray(im).astype(np.float32); bg = np.array(border(im), np.float32)
    shade = np.clip(1 - a.min(2) / bg.min(), 0, 1) * 1.6  # how much darker than the backdrop
    alpha = np.where(back, np.clip((shade - 0.05) * 1.3, 0, 0.55), 1.0)
    alpha[:4], alpha[-4:], alpha[:, :4], alpha[:, -4:] = 0, 0, 0, 0  # the photo's own edge
    rgb = np.where(back[..., None], 40, a)
    return Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), 'RGBA')

def portrait(im):
    """The cut-out photo on a see-through 2:3 canvas, so shop cards crop nothing and show the product's colour behind it."""
    c = Image.new('RGBA', (im.width, im.width * 3 // 2)); c.paste(cutout(im), (0, (c.height - im.height) // 2)); return c

def run(ix):
    best, start = (ix[0], ix[0]), ix[0]
    for p, q in zip(ix, ix[1:]):
        if q != p + 1: start = q
        if q - start > best[1] - best[0]: best = (start, q)
    return best

def flat_print(im):
    """The printed back of the case in the straight-on main photo, inside the bumper, stretched to the 3D model's print size."""
    f = im.copy()
    for c in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1), (im.width // 2, im.height - 1), (2, im.height // 2), (im.width - 3, im.height // 2)]:
        ImageDraw.floodfill(f, c, (255, 0, 255), thresh=40)
    m = np.all(np.asarray(f) != (255, 0, 255), axis=2)
    (x0, x1), (y0, y1) = run(np.nonzero(m.mean(0) > 0.6)[0]), run(np.nonzero(m.mean(1) > 0.3)[0])
    i = int((x1 - x0) * 0.075)
    return im.crop((x0 + i, y0 + i, x1 - i, y1 - i)).resize((1024, 2140), Image.LANCZOS)

src = Path(sys.argv[1])
wb = openpyxl.load_workbook(src / 'Casentiq_30_Original_Products.xlsx', read_only=True, data_only=True)
rows = [r for r in wb['Products'].iter_rows(min_row=3, values_only=True) if r[0]]
products, collections = [], []
for r in rows:
    pid = str(r[0]).strip().lower()
    name = str(r[1]).replace('– Phone Case', '').replace('- Phone Case', '').strip()
    if r[3] not in collections: collections.append(r[3])
    photos = [Image.open(src / p).convert('RGB') for p in r[12:16]]
    for v, im in zip('abcd', photos): portrait(im).save(A / f'shots/{pid}_{v}.webp', quality=86)
    art = flat_print(photos[0]); art.save(A / f'art/{pid}.webp', quality=88); art.resize((260, 543), Image.LANCZOS).save(A / f'thumb/{pid}.webp', quality=82)
    products.append({'id': pid, 'name': name, 'kind': 'case', 'set': r[3], 'bg': r[16], 'frame': '#1c1c1e', 'body': '#8e8b86', 'blurb': r[4], 'art': pid, 'photos': 4,
                     'prices': {'USD': r[6], 'GBP': r[7], 'EUR': r[8], 'AUD': r[9], 'CAD': r[10]}})
    print(pid)
json.dump({'collections': collections, 'products': products}, open(ROOT / 'server/seed.json', 'w'), indent=1, ensure_ascii=False)
keep = {p['id'] for p in products}
gone = [f for d in ('shots', 'art', 'thumb', 'styles') for f in (A / d).glob('*.webp') if f.stem.split('_')[0] not in keep]
for f in gone: f.unlink()
print(len(products), 'products,', len(collections), 'collections,', len(gone), 'old pictures removed')
