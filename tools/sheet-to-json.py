"""Turns the filled product sheet into server/imports/products.json and copies its photos.

    python3 tools/sheet-to-json.py products.xlsx [folder-with-photos]

Reads the "Products" tab (row 1 headings, row 2 hints, products from row 3).
Photos must be local files named in the Photo columns; web links are refused.
Existing entries in products.json are kept and rows with the same code replace them.
"""
import json, shutil, sys
from pathlib import Path
from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parent.parent / 'server' / 'imports'
COLS = {'Product code': 'id', 'Product name': 'name', 'Type': 'kind', 'Collection': 'collection', 'Description': 'description',
        'Status': 'status', 'Background colour': 'bg', 'Photo source / permission': 'source'}
CUR = ['USD', 'GBP', 'EUR', 'AUD', 'CAD']

def main(xlsx, photos=None):
    (ROOT / 'photos').mkdir(parents=True, exist_ok=True)
    ws = load_workbook(xlsx, data_only=True)['Products']
    head = [str(c.value or '').strip() for c in ws[1]]
    out = json.loads((ROOT / 'products.json').read_text()) if (ROOT / 'products.json').exists() else {'products': []}
    byid = {p['id']: p for p in out['products']}
    problems = []
    for n, row in enumerate(ws.iter_rows(min_row=3, values_only=True), 3):
        v = dict(zip(head, row))
        code = str(v.get('Product code') or '').strip().lower()
        if not code: continue
        p = {k: (str(v.get(h)).strip() if v.get(h) is not None else '') for h, k in COLS.items()}
        p['id'] = code
        p['status'] = p['status'].lower() or 'active'
        p['prices'] = {c: v.get(f'Price {c}') for c in CUR if isinstance(v.get(f'Price {c}'), (int, float))}
        p['photos'] = []
        for h in ('Photo 1 (main)', 'Photo 2', 'Photo 3', 'Photo 4'):
            f = str(v.get(h) or '').strip()
            if not f or f == '(on site)': continue
            if '://' in f or f.startswith('www.'):
                problems.append(f'row {n} {code}: {h} is a web link; send the photo file instead'); continue
            src = Path(photos or '.') / f
            if not src.exists():
                problems.append(f'row {n} {code}: {f} not found'); continue
            shutil.copyfile(src, ROOT / 'photos' / src.name); p['photos'].append(src.name)
        byid[code] = p
    out['products'] = list(byid.values())
    (ROOT / 'products.json').write_text(json.dumps(out, indent=1, ensure_ascii=False) + '\n')
    print(f"{len(out['products'])} products in {ROOT / 'products.json'}")
    for x in problems: print('  !', x)

if __name__ == '__main__':
    main(*sys.argv[1:3])
