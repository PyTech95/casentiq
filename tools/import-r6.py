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

def case_box(im):
    """Where the case (and its shadow) is in the photo: everything that is not the plain backdrop."""
    a = np.asarray(im).astype(int); bg = np.array(border(im))
    m = np.abs(a - bg).sum(2) > 24
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))) > 0  # ignore noise
    ys, xs = np.nonzero(m)
    return xs.min(), ys.min(), xs.max(), ys.max()

def portrait(im, col):
    """The original photo, uncut and still square (shop cards fill themselves with it). Between each edge and the case the
    photo fades smoothly into the product's backdrop colour, which the site also shows around the photos
    (src/data/photo-bg.json), so no square, band or seam shows on the product page either."""
    W, H = im.size; x0, y0, x1, y1 = case_box(im)
    def ramp(n, lo, hi):  # 0 at the picture's edge, 1 just outside the case
        i = np.arange(n, dtype=np.float32); lo, hi = max(lo - 8, 10), min(hi + 8, n - 11)
        t = np.minimum(np.clip(i / lo, 0, 1), np.clip((n - 1 - i) / (n - 1 - hi), 0, 1)); return t * t * (3 - 2 * t)
    m = np.outer(ramp(H, y0, y1), ramp(W, x0, x1))[..., None]
    p = np.asarray(im).astype(np.float32) * m + np.array(col, np.float32) * (1 - m)
    return Image.fromarray(np.clip(p, 0, 255).astype(np.uint8))

def run(ix):
    best, start = (ix[0], ix[0]), ix[0]
    for p, q in zip(ix, ix[1:]):
        if q != p + 1: start = q
        if q - start > best[1] - best[0]: best = (start, q)
    return best

def case_rect(im):
    """The case's outline in a straight-on photo: floodfill from the edges, or the not-backdrop box when that misses."""
    f = im.copy()
    for c in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1), (im.width // 2, im.height - 1), (2, im.height // 2), (im.width - 3, im.height // 2)]:
        ImageDraw.floodfill(f, c, (255, 0, 255), thresh=40)
    m = np.all(np.asarray(f) != (255, 0, 255), axis=2)
    (x0, x1), (y0, y1) = run(np.nonzero(m.mean(0) > 0.6)[0]), run(np.nonzero(m.mean(1) > 0.3)[0])
    if x1 - x0 > im.width * 0.3 and 1.85 < (y1 - y0) / (x1 - x0) < 2.25: return x0, y0, x1, y1
    return case_box(im)

def save_art(pid, im):
    """Thumb: the case's back as photographed, camera included (the print wall). Art: the print alone, for the 3D case,
    which has its own camera: the part below the photographed camera, filling the print area, so no second camera shows."""
    x0, y0, x1, y1 = case_rect(im); i = int((x1 - x0) * 0.075)
    im.crop((x0 + i, y0 + i, x1 - i, y1 - i)).resize((260, 543), Image.LANCZOS).save(A / f'thumb/{pid}.webp', quality=82)
    l, r, t, b = x0 + i, x1 - i, y0 + i + int((y1 - y0 - 2 * i) * 0.31), y1 - i
    w = (b - t) * 1024 / 2140; c = (l + r) / 2
    if w > r - l: h = (r - l) * 2140 / 1024; t, w = b - h, r - l
    im.crop((int(c - w / 2), int(t), int(c + w / 2), b)).resize((1024, 2140), Image.LANCZOS).save(A / f'art/{pid}.webp', quality=88)

def flat_print(im):
    """The printed back of the case in the straight-on main photo, inside the bumper, stretched to the 3D model's print size."""
    f = im.copy()
    for c in [(0, 0), (im.width - 1, 0), (0, im.height - 1), (im.width - 1, im.height - 1), (im.width // 2, im.height - 1), (2, im.height // 2), (im.width - 3, im.height // 2)]:
        ImageDraw.floodfill(f, c, (255, 0, 255), thresh=40)
    m = np.all(np.asarray(f) != (255, 0, 255), axis=2)
    (x0, x1), (y0, y1) = run(np.nonzero(m.mean(0) > 0.6)[0]), run(np.nonzero(m.mean(1) > 0.3)[0])
    i = int((x1 - x0) * 0.075)
    return im.crop((x0 + i, y0 + i, x1 - i, y1 - i)).resize((1024, 2140), Image.LANCZOS)

# Product 31 (29 Dec 2026): Polka Dot Flower Pots, from Casentiq_Individual_Product_Views.xlsx. Its views 1, 2, 3, 4 and 6
# are used; view 5 (exploded, showing a magnet ring) is left out until the client confirms the cases have magnets.
EXTRA = {'id': 'ctq-polka-dot-flower-pots', 'name': 'Polka Dot Flower Pots', 'set': 'Playful Studio', 'bg': '#F3EADB', 'frame': '#22305e',
         'blurb': 'Little pots of hydrangea, daisies and lavender tied with pink bows, scattered over soft cream with navy polka dots.',
         'views': [1, 2, 3, 4, 6], 'names': ['Back', 'Angled back', 'Three cases', 'Front and back', 'Side buttons and port']}

def sheet_images(xlsx):
    """The pictures embedded in a workbook, in the order they sit on the sheet (left to right)."""
    import re, zipfile, io
    z = zipfile.ZipFile(xlsx); d = z.read('xl/drawings/drawing1.xml').decode(); r = z.read('xl/drawings/_rels/drawing1.xml.rels').decode()
    rel = {m.group(1): m.group(2) for m in re.finditer(r'Id="(rId\d+)"[^>]*Target="\.\./media/([^"]+)"', r)}
    rel.update({m.group(2): m.group(1) for m in re.finditer(r'Target="\.\./media/([^"]+)"[^>]*Id="(rId\d+)"', r)})
    pics = sorted((int(c), int(rw), rel[e]) for c, rw, e in re.findall(r'<xdr:from><xdr:col>(\d+)</xdr:col>.*?<xdr:row>(\d+)</xdr:row>.*?r:embed="(rId\d+)"', d, re.S))
    return [Image.open(io.BytesIO(z.read(f'xl/media/{n}'))).convert('RGB') for _, _, n in pics]

def trim(im, k=8):
    """Takes off the sheet's cell border lines at the picture's edge."""
    return im.crop((k, k, im.width - k, im.height - k))


# Products 32-56 (30 Dec 2026): 25 designs from Casentiq-25-designs.zip, one folder each with 6 views
# (back, angle-3d, multiple, front-back, exploded, sides-ports). All six are used, as Rajeev asked.
R8 = {
 'Fruit and Treats': {'strawberry-picnic': 'Ripe strawberries on a pink picnic gingham.', 'lemon-grove': 'Sunny lemons on soft blue and white stripes.',
   'cherry-kiss': 'Pairs of glossy cherries scattered over blush pink.', 'gelato-day': 'Scoops of pastel gelato in crisp cones on mint.',
   'cupcake-party': 'Frosted cupcakes with cherries on top, on lilac.', 'tea-time': 'Little teacups on a warm cream gingham.',
   'watermelon-slice': 'Juicy watermelon slices on mint and white stripes.', 'avocado-love': 'Halved avocados on a fresh lime grid.'},
 'Garden and Critters': {'butterfly-garden': 'Pastel butterflies fluttering over pale lavender.', 'daisy-meadow': 'White daisies with sunny centres on sage green.',
   'mushroom-woods': 'Red-capped toadstools dotted over warm sand.', 'desert-cactus': 'Potted cacti in terracotta on a peach backdrop.',
   'tulip-field': 'Rows of bright tulips on a soft cream stripe.', 'honey-bee': 'Busy little bees buzzing over buttery yellow.',
   'tropical-leaf': 'Leafy green motifs scattered on cream.', 'paw-prints': 'Brown paw prints padding across warm beige.'},
 'Sky and Sea': {'starry-night': 'Golden moons and stars on deep midnight navy.', 'rainbow-sky': 'Little rainbows and clouds on baby blue.',
   'ocean-fish': 'Colourful fish swimming through teal waves.', 'seashell-shore': 'Pastel seashells on gentle cream waves.',
   'winter-frost': 'Navy and white snowflakes on icy blue.', 'space-planets': 'Ringed planets and stars on a deep violet sky.'},
 'Party and Love': {'sweetheart': 'Pink and red hearts on a cream grid.', 'balloon-fest': 'Bunches of bright balloons floating on white.',
   'coquette-bows': 'Pink ribbon bows scattered over midnight navy.'},
}
R8_NAMES = ['Back', 'Angled back', 'Three cases', 'Front and back', 'Layers', 'Sides and ports']

def print_colour(im):
    """The main colour of the print: the middle of the case back in the straight-on photo."""
    a = np.asarray(im.resize((64, 64))).reshape(-1, 3)[[r * 64 + c for r in range(36, 52) for c in range(26, 38)]]
    return '#%02x%02x%02x' % tuple(int(v) for v in np.median(a, 0))

src = Path(sys.argv[1])
wb = openpyxl.load_workbook(src / 'Casentiq_30_Original_Products.xlsx', read_only=True, data_only=True)
rows = [r for r in wb['Products'].iter_rows(min_row=3, values_only=True) if r[0]]
products, collections, wells, names = [], [], {}, {}
for r in rows:
    pid = str(r[0]).strip().lower()
    name = str(r[1]).replace('– Phone Case', '').replace('- Phone Case', '').strip()
    if r[3] not in collections: collections.append(r[3])
    photos = [Image.open(src / p).convert('RGB') for p in r[12:16]]
    col = border(photos[0]); wells[pid] = '#%02x%02x%02x' % col
    for v, im in zip('abcd', photos): portrait(im, col).save(A / f'shots/{pid}_{v}.webp', quality=88)
    save_art(pid, photos[0])
    products.append({'id': pid, 'name': name, 'kind': 'case', 'set': r[3], 'bg': r[16], 'frame': '#1c1c1e', 'body': '#8e8b86', 'blurb': r[4], 'art': pid, 'photos': 4,
                     'prices': {'USD': r[6], 'GBP': r[7], 'EUR': r[8], 'AUD': r[9], 'CAD': r[10]}})
    print(pid)
if len(sys.argv) > 2:
    e = EXTRA; pid = e['id']; views = sheet_images(sys.argv[2])
    photos = [trim(views[n - 1]) for n in e['views']]
    col = border(photos[0]); wells[pid] = '#%02x%02x%02x' % col
    for v, im in zip('abcde', photos): portrait(im, col).save(A / f'shots/{pid}_{v}.webp', quality=88)
    save_art(pid, photos[0])
    if e['set'] not in collections: collections.append(e['set'])
    products.append({'id': pid, 'name': e['name'], 'kind': 'case', 'set': e['set'], 'bg': e['bg'], 'frame': e['frame'], 'body': '#c9ccd3', 'blurb': e['blurb'], 'art': pid,
                     'photos': len(photos), 'prices': dict(products[0]['prices'])})
    names[pid] = e['names']; print(pid)
if len(sys.argv) > 3:
    base = Path(sys.argv[3]); first = dict(products[0]['prices'])
    for coll, items in R8.items():
        if coll not in collections: collections.append(coll)
        for slug, blurb in items.items():
            d = next(base.glob(f'*-{"-".join(w.capitalize() for w in slug.split("-"))}'))
            files = [next(d.glob(f'*_{k}-*.jpg')) for k in range(1, 7)]
            photos = [Image.open(f).convert('RGB').resize((900, 900), Image.LANCZOS) for f in files]
            pid = f'ctq-{slug}'; col = border(photos[0]); wells[pid] = '#%02x%02x%02x' % col; names[pid] = R8_NAMES
            for v, im in zip('abcdef', photos): portrait(im, col).save(A / f'shots/{pid}_{v}.webp', quality=84)
            save_art(pid, photos[0])
            products.append({'id': pid, 'name': d.name.split('-', 1)[1].replace('-', ' '), 'kind': 'case', 'set': coll, 'bg': print_colour(photos[0]), 'frame': '#22305e',
                             'body': '#c9ccd3', 'blurb': blurb, 'art': pid, 'photos': 6, 'prices': first})
            print(pid)
json.dump({'collections': collections, 'products': products}, open(ROOT / 'server/seed.json', 'w'), indent=1, ensure_ascii=False)
json.dump({k: {'bg': v, **({'names': names[k]} if k in names else {})} for k, v in wells.items()}, open(ROOT / 'src/data/photo-bg.json', 'w'), indent=1)
keep = {p['id'] for p in products}
gone = [f for d in ('shots', 'art', 'thumb', 'styles') for f in (A / d).glob('*.webp') if f.stem.split('_')[0] not in keep]
for f in gone: f.unlink()
print(len(products), 'products,', len(collections), 'collections,', len(gone), 'old pictures removed')
