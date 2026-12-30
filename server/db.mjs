// Store database: one SQLite file, no separate database server to look after.
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const DATA_DIR = process.env.DATA_DIR || join(process.cwd(), '.data');
export const UPLOADS = join(DATA_DIR, 'uploads');
mkdirSync(UPLOADS, { recursive: true });

const db = new DatabaseSync(join(DATA_DIR, 'store.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=4000;
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, name TEXT NOT NULL, login TEXT NOT NULL UNIQUE COLLATE NOCASE, pass TEXT NOT NULL, role TEXT NOT NULL, created TEXT NOT NULL, last_login TEXT);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS collections(id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, position INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY, name TEXT NOT NULL, kind TEXT NOT NULL, collection TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'draft',
  prices TEXT NOT NULL, compare TEXT NOT NULL DEFAULT '{}', sku TEXT NOT NULL DEFAULT '', track INTEGER NOT NULL DEFAULT 0, stock INTEGER NOT NULL DEFAULT 0, bg TEXT NOT NULL DEFAULT '#d3def9', frame TEXT, body TEXT, art TEXT, clear INTEGER NOT NULL DEFAULT 0, builtin INTEGER NOT NULL DEFAULT 0,
  image_a TEXT, image_b TEXT, position INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL, updated TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS customers(id INTEGER PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', note TEXT NOT NULL DEFAULT '', created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, created TEXT NOT NULL, currency TEXT NOT NULL, subtotal INTEGER NOT NULL, discount INTEGER NOT NULL DEFAULT 0, discount_code TEXT, shipping INTEGER, total INTEGER NOT NULL,
  customer_id INTEGER REFERENCES customers(id), name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', address TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', staff_note TEXT NOT NULL DEFAULT '', method TEXT NOT NULL, payment TEXT NOT NULL DEFAULT 'pending', fulfilment TEXT NOT NULL DEFAULT 'unfulfilled', cancelled INTEGER NOT NULL DEFAULT 0, test INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS order_items(id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, product_id TEXT, name TEXT NOT NULL, variant TEXT NOT NULL DEFAULT '', bg TEXT, price INTEGER NOT NULL, qty INTEGER NOT NULL, custom TEXT);
CREATE TABLE IF NOT EXISTS shipments(order_id INTEGER PRIMARY KEY REFERENCES orders(id) ON DELETE CASCADE, courier TEXT NOT NULL DEFAULT '', tracking TEXT NOT NULL DEFAULT '', url TEXT NOT NULL DEFAULT '', eta TEXT NOT NULL DEFAULT '', status TEXT NOT NULL, shipped TEXT, delivered TEXT, updated TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE, at TEXT NOT NULL, who TEXT NOT NULL, text TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS inquiries(id INTEGER PRIMARY KEY, created TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL DEFAULT '', topic TEXT NOT NULL DEFAULT '', order_number TEXT NOT NULL DEFAULT '', message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', note TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS subscribers(email TEXT PRIMARY KEY COLLATE NOCASE, created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS waitlist(id INTEGER PRIMARY KEY, email TEXT NOT NULL COLLATE NOCASE, items TEXT NOT NULL DEFAULT '[]', currency TEXT NOT NULL DEFAULT '', created TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS visits(day TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, visitors INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS discounts(code TEXT PRIMARY KEY COLLATE NOCASE, percent INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1, ends TEXT, max_uses INTEGER, uses INTEGER NOT NULL DEFAULT 0, created TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS orders_created ON orders(created); CREATE INDEX IF NOT EXISTS items_order ON order_items(order_id); CREATE INDEX IF NOT EXISTS events_order ON events(order_id);`);

export const now = () => new Date().toISOString();
const cache = new Map();
const prep = (sql) => cache.get(sql) ?? (cache.set(sql, db.prepare(sql)), cache.get(sql));
export const all = (sql, ...a) => prep(sql).all(...a);
export const get = (sql, ...a) => prep(sql).get(...a);
export const run = (sql, ...a) => prep(sql).run(...a);
export const tx = (fn) => {
  db.exec('BEGIN IMMEDIATE');
  try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
};

export const CURRENCIES = ['USD', 'GBP', 'EUR', 'AUD', 'CAD'];
const defaults = {
  storeName: 'Casentiq', email: '', phone: '', whatsapp: '',
  checkout: 'test', // 'test' | 'live' | 'off'
  methods: { cod: false, link: true, online: false },
  // while stock is on its way: checkout only asks for an email address and the bag is kept for follow-up
  waitlist: { on: true, title: 'We are currently out of stock.', text: 'Kindly leave your email address, and we’ll notify you as soon as the product is back in stock. Thank you for your patience!' },
  // delivery charge per order, and the order value from which delivery is free
  shipping: { USD: { rate: 0, freeOver: null }, GBP: { rate: 0, freeOver: null }, EUR: { rate: 0, freeOver: null }, AUD: { rate: 0, freeOver: null }, CAD: { rate: 0, freeOver: null } },
  customPrice: { USD: 24, GBP: 18.5, EUR: 22, AUD: 38, CAD: 34 },
  // buy more, save more: the biggest step the bag reaches applies
  multibuyOn: true,
  multibuy: [{ qty: 2, percent: 10 }, { qty: 3, percent: 15 }],
  // buy some, get some free: each offer has its own switch, and all start switched off
  freebies: [{ buy: 1, free: 1, on: false }, { buy: 2, free: 1, on: false }],
  returnDays: 7,
  razorpay: { keyId: '', keySecret: '' },
  lowStock: 5,
  deliveryText: '', returnsText: '', notice: '',
};
const merge = (d, v) => (d && v && typeof d === 'object' && !Array.isArray(d) && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys({ ...d, ...v }).map((k) => [k, k in d ? merge(d[k], v[k]) : v[k]])) : v === undefined ? d : v);
export const settings = () => {
  const s = structuredClone(defaults);
  for (const { key, value } of all('SELECT key,value FROM settings')) if (key in s) s[key] = merge(s[key], JSON.parse(value));
  return s;
};
export const setSetting = (key, value) => run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify(value));
export const settingKeys = Object.keys(defaults);
export const meta = { get: (k) => { const r = get('SELECT value FROM settings WHERE key=?', `_${k}`); return r ? JSON.parse(r.value) : null; }, set: (k, v) => setSetting(`_${k}`, v), del: (k) => run('DELETE FROM settings WHERE key=?', `_${k}`) };

// First start: fill the shop with the 35 launch products
if (!meta.get('seeded')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  tx(() => {
    seed.collections.forEach((c, i) => run('INSERT OR IGNORE INTO collections(name,position) VALUES(?,?)', c, i));
    seed.products.forEach((p, i) => run(`INSERT OR IGNORE INTO products(id,name,kind,collection,description,status,prices,sku,bg,frame,body,art,clear,builtin,position,created,updated) VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,?,1,?,?,?)`,
      p.id, p.name, p.kind, p.set, p.blurb, JSON.stringify(p.prices), `CQ-${p.id.toUpperCase()}`, p.bg, p.frame ?? null, p.body ?? null, p.art ?? null, p.clear ? 1 : 0, i, now(), now()));
    meta.set('seeded', now());
  });
}

// Online payments: the Razorpay order and payment behind an order
for (const c of ['pay_ref', 'pay_id']) if (!all('PRAGMA table_info(orders)').some((x) => x.name === c)) db.exec(`ALTER TABLE orders ADD COLUMN ${c} TEXT`);
for (const c of ['image_c', 'image_d']) if (!all('PRAGMA table_info(products)').some((x) => x.name === c)) db.exec(`ALTER TABLE products ADD COLUMN ${c} TEXT`);

// Round 2: Australian dollars, and delivery charges in place of "to be confirmed"
if (!meta.get('round2')) {
  tx(() => {
    for (const p of all('SELECT id,prices FROM products')) {
      const q = JSON.parse(p.prices);
      if (q.AUD == null && q.USD != null) { q.AUD = Math.round(q.USD * 1.6); run('UPDATE products SET prices=? WHERE id=?', JSON.stringify(q), p.id); }
    }
    const ship = get("SELECT value FROM settings WHERE key='shipping'");
    if (ship && Object.values(JSON.parse(ship.value)).every((v) => v.rate == null)) run("DELETE FROM settings WHERE key='shipping'");
    meta.set('round2', now());
  });
}
// Round 3: Canadian dollars, free delivery everywhere, grown-up prints, no plain clear case, no cash on delivery
if (!meta.get('round3')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  tx(() => {
    for (const p of all('SELECT id,prices FROM products')) {
      const q = JSON.parse(p.prices);
      if (q.CAD == null && q.USD != null) { q.CAD = Math.round(q.USD * 1.4); run('UPDATE products SET prices=? WHERE id=?', JSON.stringify(q), p.id); }
    }
    const custom = get("SELECT value FROM settings WHERE key='customPrice'");
    if (custom) { const c = JSON.parse(custom.value); c.CAD ??= Math.round((c.USD ?? 24) * 1.4); delete c.INR; setSetting('customPrice', c); }
    run("DELETE FROM settings WHERE key='shipping'");
    const m = get("SELECT value FROM settings WHERE key='methods'");
    if (m) setSetting('methods', { ...JSON.parse(m.value), cod: false });
    run("UPDATE products SET status='draft', updated=? WHERE id='clear' AND builtin=1", now());
    const top = get('SELECT MIN(position) m FROM collections').m ?? 0;
    for (const c of seed.collections) if (!get('SELECT 1 FROM collections WHERE name=?', c)) run('INSERT INTO collections(name,position) VALUES(?,?)', c, c === 'Marble' ? top - 1 : 99);
    const first = (get('SELECT MIN(position) m FROM products').m ?? 0) - 20;
    seed.products.filter((p) => ['carrara', 'nerogold', 'rosequartz', 'pearl', 'tortoise', 'leopard', 'wavecheck', 'fernline'].includes(p.id)).forEach((p, i) =>
      run(`INSERT OR IGNORE INTO products(id,name,kind,collection,description,status,prices,sku,bg,frame,body,art,clear,builtin,position,created,updated) VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,0,1,?,?,?)`,
        p.id, p.name, p.kind, p.set, p.blurb, JSON.stringify(p.prices), `CQ-${p.id.toUpperCase()}`, p.bg, p.frame ?? null, p.body ?? null, p.art ?? null, first + i, now(), now()));
    meta.set('round3', now());
  });
}
// Round 3b: nine more grown-up prints; the knitwear and bauble holiday prints come off sale
if (!meta.get('round3b')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  tx(() => {
    const first = (get('SELECT MIN(position) m FROM products').m ?? 0) - 20;
    seed.products.filter((p) => ['toile', 'sagemarble', 'travertine', 'croc', 'zebra', 'cafedot', 'linen', 'dusk', 'bloom'].includes(p.id)).forEach((p, i) =>
      run(`INSERT OR IGNORE INTO products(id,name,kind,collection,description,status,prices,sku,bg,frame,body,art,clear,builtin,position,created,updated) VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,0,1,?,?,?)`,
        p.id, p.name, p.kind, p.set, p.blurb, JSON.stringify(p.prices), `CQ-${p.id.toUpperCase()}`, p.bg, p.frame ?? null, p.body ?? null, p.art ?? null, first + 8 + i, now(), now()));
    // keep the first eight new prints in front
    seed.products.slice(0, 8).forEach((p, i) => run('UPDATE products SET position=? WHERE id=? AND builtin=1', first + i, p.id));
    run("UPDATE products SET status='draft', updated=? WHERE id IN ('fairisle','bauble','pines','tartan') AND builtin=1", now());
    meta.set('round3b', now());
  });
}
// Round 4: thirty more original prints, added after the first 17 cases; nothing else changes
if (!meta.get('round4')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  const ids = ['emerald','ivoryvein','merlot','walnut','midnightpeony','rosegarden','rosebud','bluelace','paintedmeadow','ditsyblush','bubblegum','icecream','blackgingham','bluegingham','littlehearts','butter','blondetortoise','fawnspot','horseshoe','starlit','frostblackdot','frostwhitedot','cranberrygingham','heritageplaid','hollydot','swanlake','burgundystripe','sundaystripe','confettidot','berrydot'];
  tx(() => {
    for (const c of seed.collections) if (!get('SELECT 1 FROM collections WHERE name=?', c)) run('INSERT INTO collections(name,position) VALUES(?,?)', c, 99);
    const at = (get("SELECT position p FROM products WHERE id='bloom'")?.p ?? (get('SELECT MIN(position) m FROM products').m ?? 0)) + 0.5;
    run('UPDATE products SET position=position+40 WHERE position>?', at);
    seed.products.filter((p) => ids.includes(p.id)).forEach((p, i) =>
      run(`INSERT OR IGNORE INTO products(id,name,kind,collection,description,status,prices,sku,bg,frame,body,art,clear,builtin,position,created,updated) VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,0,1,?,?,?)`,
        p.id, p.name, p.kind, p.set, p.blurb, JSON.stringify(p.prices), `CQ-${p.id.toUpperCase()}`, p.bg, p.frame ?? null, p.body ?? null, p.art ?? null, Math.ceil(at) + i, now(), now()));
    meta.set('round4', now());
  });
}
// Round 5 (29 Dec 2026): the shop keeps only the thirty round-4 prints. Every other product is deleted,
// after a full copy of the database is saved beside it. Orders, customers and the waiting list are kept.
if (!meta.get('round5')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  const keep = seed.products.map((p) => p.id);
  const old = get(`SELECT COUNT(*) n FROM products WHERE id NOT IN (${keep.map(() => '?').join(',')})`, ...keep).n;
  if (old) db.exec(`VACUUM INTO '${join(DATA_DIR, `store-before-round5-${Date.now()}.db`).replace(/'/g, "''")}'`);
  tx(() => {
    run(`DELETE FROM products WHERE id NOT IN (${keep.map(() => '?').join(',')})`, ...keep);
    keep.forEach((id, i) => run('UPDATE products SET position=? WHERE id=?', i, id));
    run('DELETE FROM collections WHERE name NOT IN (SELECT DISTINCT collection FROM products)');
    seed.collections.forEach((c, i) => run('UPDATE collections SET position=? WHERE name=?', i, c));
    meta.set('round5', now());
  });
}

// Round 6 (29 Dec 2026): the shop's thirty products are replaced by the thirty in Rajeev's
// Casentiq_30_Original_Products sheet (seed.json). Every other product is deleted, after a full copy of
// the database is saved beside it. Orders, customers and the waiting list are kept.
if (!meta.get('round6')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  const keep = seed.products.map((p) => p.id), marks = keep.map(() => '?').join(',');
  if (get(`SELECT COUNT(*) n FROM products WHERE id NOT IN (${marks})`, ...keep).n) db.exec(`VACUUM INTO '${join(DATA_DIR, `store-before-round6-${Date.now()}.db`).replace(/'/g, "''")}'`);
  tx(() => {
    run(`DELETE FROM products WHERE id NOT IN (${marks})`, ...keep);
    for (const c of seed.collections) if (!get('SELECT 1 FROM collections WHERE name=?', c)) run('INSERT INTO collections(name,position) VALUES(?,?)', c, 99);
    seed.products.forEach((p, i) => run(`INSERT OR IGNORE INTO products(id,name,kind,collection,description,status,prices,sku,bg,frame,body,art,clear,builtin,position,created,updated) VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,0,1,?,?,?)`,
      p.id, p.name, p.kind, p.set, p.blurb, JSON.stringify(p.prices), p.id.toUpperCase(), p.bg, p.frame ?? null, p.body ?? null, p.art ?? null, i, now(), now()));
    keep.forEach((id, i) => run('UPDATE products SET position=? WHERE id=?', i, id));
    run('DELETE FROM collections WHERE name NOT IN (SELECT DISTINCT collection FROM products)');
    seed.collections.forEach((c, i) => run('UPDATE collections SET position=? WHERE name=?', i, c));
    meta.set('round6', now());
  });
}

// Round 7 (29 Dec 2026): product 31, Polka Dot Flower Pots, joins the end of the shop. Nothing is removed.
if (!meta.get('round7')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  tx(() => {
    for (const c of seed.collections) if (!get('SELECT 1 FROM collections WHERE name=?', c)) run('INSERT INTO collections(name,position) VALUES(?,?)', c, 99);
    let end = (get('SELECT MAX(position) m FROM products').m ?? 0) + 1;
    for (const p of seed.products) if (!get('SELECT 1 FROM products WHERE id=?', p.id))
      run(`INSERT INTO products(id,name,kind,collection,description,status,prices,sku,bg,frame,body,art,clear,builtin,position,created,updated) VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,0,1,?,?,?)`,
        p.id, p.name, p.kind, p.set, p.blurb, JSON.stringify(p.prices), p.id.toUpperCase(), p.bg, p.frame ?? null, p.body ?? null, p.art ?? null, end++, now(), now());
    meta.set('round7', now());
  });
}

// Round 8 (30 Dec 2026): 25 more designs (products 32-56) join the end of the shop. Nothing is removed.
if (!meta.get('round8')) {
  const seed = JSON.parse(readFileSync(new URL('./seed.json', import.meta.url)));
  tx(() => {
    seed.collections.forEach((c, i) => { if (!get('SELECT 1 FROM collections WHERE name=?', c)) run('INSERT INTO collections(name,position) VALUES(?,?)', c, i); });
    let end = (get('SELECT MAX(position) m FROM products').m ?? 0) + 1;
    for (const p of seed.products) if (!get('SELECT 1 FROM products WHERE id=?', p.id))
      run(`INSERT INTO products(id,name,kind,collection,description,status,prices,sku,bg,frame,body,art,clear,builtin,position,created,updated) VALUES(?,?,?,?,?,'active',?,?,?,?,?,?,0,1,?,?,?)`,
        p.id, p.name, p.kind, p.set, p.blurb, JSON.stringify(p.prices), p.id.toUpperCase(), p.bg, p.frame ?? null, p.body ?? null, p.art ?? null, end++, now(), now());
    meta.set('round8', now());
  });
}
export default db;
