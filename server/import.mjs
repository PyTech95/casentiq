// Loads products from server/imports/products.json (made from the product sheet by tools/sheet-to-json.py).
// Runs every time the API starts, so a deploy picks it up. Also runs by hand: `node server/import.mjs`.
// New products are added. A product already imported is updated only when its sheet row changed.
// Nothing is ever deleted or hidden: products not in the file stay exactly as they are.
import { copyFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CURRENCIES, UPLOADS, get, meta, now, run, tx } from './db.mjs';

const HERE = fileURLToPath(new URL('./imports/', import.meta.url));
const RATE = { USD: 1, GBP: 0.8, EUR: 0.93, AUD: 1.6, CAD: 1.4 };
const KINDS = { case: 'case', wallet: 'wallet', glass: 'glass', 'screen protector': 'glass', other: 'other' };

export function importProducts(file = join(HERE, 'products.json')) {
  if (!existsSync(file)) return { added: 0, updated: 0, skipped: [] };
  const rows = JSON.parse(readFileSync(file, 'utf8')).products ?? [];
  const out = { added: 0, updated: 0, skipped: [] };
  tx(() => {
    let top = (get('SELECT MIN(position) m FROM products').m ?? 0) - rows.length - 1;
    for (const r of rows) {
      const id = String(r.id ?? '').trim().toLowerCase();
      const kind = KINDS[String(r.kind ?? 'case').toLowerCase()];
      if (!/^[a-z0-9][a-z0-9-]{0,47}$/.test(id) || !r.name || !kind) { out.skipped.push(`${id || '?'}: code, name or type missing`); continue; }
      const usd = Number(r.prices?.USD);
      if (!(usd > 0)) { out.skipped.push(`${id}: no USD price`); continue; }
      const prices = Object.fromEntries(CURRENCIES.map((c) => [c, Number(r.prices?.[c]) > 0 ? Number(r.prices[c]) : Math.round(usd * RATE[c])]));
      // photos: local files shipped in imports/photos only, copied into the uploads folder
      const pics = [];
      for (const name of (r.photos ?? []).slice(0, 4)) {
        const f = basename(String(name));
        if (!/^[\w.-]+\.(jpe?g|png|webp)$/i.test(f) || !existsSync(join(HERE, 'photos', f))) { out.skipped.push(`${id}: photo ${f} not found`); continue; }
        const dest = `imp-${f.toLowerCase().replace(/\.jpeg$/, '.jpg')}`;
        if (!existsSync(join(UPLOADS, dest))) copyFileSync(join(HERE, 'photos', f), join(UPLOADS, dest));
        pics.push(`/uploads/${dest}`);
      }
      const status = r.status === 'active' && pics.length ? 'active' : 'draft';
      const collection = String(r.collection ?? '').slice(0, 60);
      if (collection && !get('SELECT 1 FROM collections WHERE name=?', collection)) run('INSERT INTO collections(name,position) VALUES(?,?)', collection, 98);
      const bg = /^#[0-9a-f]{6}$/i.test(r.bg ?? '') ? r.bg : '#eeeae4';
      const hash = createHash('sha1').update(JSON.stringify([r, pics])).digest('hex');
      const seen = meta.get(`import:${id}`);
      const f = [String(r.name).slice(0, 90), kind, collection, String(r.description ?? '').slice(0, 3000), status, JSON.stringify(prices), bg, pics[0] ?? null, pics[1] ?? null, pics[2] ?? null, pics[3] ?? null, now()];
      if (!get('SELECT 1 FROM products WHERE id=?', id)) {
        run(`INSERT INTO products(name,kind,collection,description,status,prices,bg,image_a,image_b,image_c,image_d,updated,id,sku,position,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, ...f, id, `CQ-${id.toUpperCase()}`, top++, now());
        out.added++;
      } else if (seen && seen !== hash) {
        run('UPDATE products SET name=?,kind=?,collection=?,description=?,status=?,prices=?,bg=?,image_a=COALESCE(?,image_a),image_b=COALESCE(?,image_b),image_c=COALESCE(?,image_c),image_d=COALESCE(?,image_d),updated=? WHERE id=?', ...f, id);
        out.updated++;
      } else if (!seen) { out.skipped.push(`${id}: already on the site, left as it is`); }
      meta.set(`import:${id}`, hash);
    }
  });
  return out;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) console.log(importProducts(process.argv[2]));
