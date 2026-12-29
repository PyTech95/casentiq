import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync, writeFileSync } from 'node:fs';
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize } from 'node:path';
import { checkAddress } from './address.mjs';
import { bestOffer } from '../src/lib/offers.js';
import { importProducts } from './import.mjs';
import { CURRENCIES, UPLOADS, all, get, meta, now, run, setSetting, settingKeys, settings, tx } from './db.mjs';
import { checkPassword, cookie, currentUser, dummy, hashPassword, makeSetup, readToken, setupOk, sha, startSession } from './auth.mjs';

const PORT = +(process.env.PORT || 4310), HOST = process.env.HOST || '127.0.0.1';
const PROXIED = process.env.BEHIND_PROXY === '1', STATIC = process.env.SERVE_STATIC;

/* ---------- helpers ---------- */
class Bad extends Error { constructor(message, status = 400) { super(message); this.status = status; } }
const str = (v, max, label, need) => {
  const s = typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '';
  if (need && !s) throw new Bad(`${label} is missing`);
  if (s.length > max) throw new Bad(`${label} is too long (up to ${max} characters)`);
  return s;
};
const email = (v) => { const s = str(v, 160, 'Email', true).toLowerCase(); if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/.test(s)) throw new Bad('That email address does not look right'); return s; };
const oneOf = (v, list, label) => { if (!list.includes(v)) throw new Bad(`${label} is not valid`); return v; };
const int = (v, min, max, label) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > max) throw new Bad(`${label} must be a whole number from ${min} to ${max}`); return n; };
const link = (v) => { const s = str(v, 400, 'Tracking link'); if (s && !/^https?:\/\//i.test(s)) throw new Bad('Tracking link must start with https://'); return s; };
const cents = (n) => Math.round(n * 100);
const money = (v, label) => { const n = Number(v); if (v === '' || v == null || !Number.isFinite(n) || n < 0 || n > 1e7) throw new Bad(`${label} must be a number, 0 or more`); return Math.round(n * 100) / 100; };
const priceOf = (prices, c) => prices?.[c] ?? (c === 'AUD' && prices?.USD != null ? Math.round(prices.USD * 1.6) : 0);
const priceSet = (o, label) => Object.fromEntries(CURRENCIES.map((c) => [c, money(o?.[c], `${label} in ${c}`)]));
const colour = (v, d) => (/^#[0-9a-f]{6}$/i.test(v ?? '') ? v : d);
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'product';
const changes = (r) => { if (!r.changes) throw new Bad('Not found', 404); };

const buckets = new Map();
const limit = (req, name, max, minutes) => {
  const key = `${name}|${req.ip}`, t = Date.now(), b = buckets.get(key);
  if (!b || b.until < t) { buckets.set(key, { n: 1, until: t + minutes * 6e4 }); return; }
  if (++b.n > max) throw new Bad('Too many tries. Please wait a few minutes.', 429);
};
setInterval(() => { const t = Date.now(); for (const [k, b] of buckets) if (b.until < t) buckets.delete(k); }, 6e5).unref();

const body = (req, max) => new Promise((ok, no) => {
  const parts = []; let n = 0;
  req.on('data', (d) => { n += d.length; if (n > max) { no(new Bad('That file is too large', 413)); req.destroy(); } else parts.push(d); });
  req.on('end', () => ok(Buffer.concat(parts))); req.on('error', no);
});

/* ---------- shapes ---------- */
const product = (p) => ({ id: p.id, name: p.name, kind: p.kind, set: p.collection, blurb: p.description, prices: JSON.parse(p.prices), compare: JSON.parse(p.compare), bg: p.bg, frame: p.frame, body: p.body, art: p.art, clear: !!p.clear, builtin: !!p.builtin, a: p.image_a, b: p.image_b, c: p.image_c, d: p.image_d, soldOut: !!p.track && p.stock < 1 });
const adminProduct = (p) => ({ ...product(p), status: p.status, sku: p.sku, track: !!p.track, stock: p.stock, updated: p.updated });
const orderRow = (o) => ({ ...o, address: JSON.parse(o.address), cancelled: !!o.cancelled, test: !!o.test });
const log = (id, who, text) => run('INSERT INTO events(order_id,at,who,text) VALUES(?,?,?,?)', id, now(), who, text);

const payOnline = (s) => !!(s.methods.online && s.razorpay.keyId && s.razorpay.keySecret);
const upload = (v) => { const u = typeof v === 'string' ? v : ''; if (u && !/^\/uploads\/c-[\w-]+\.(webp|jpg|png)$/.test(u)) throw new Bad('Your picture could not be used. Please upload it again.'); return u || null; };
// only the offers that are switched on
const offersOn = (s) => ({ freebies: s.freebies.filter((o) => o.on).map(({ buy, free }) => ({ buy, free })), multibuy: s.multibuyOn ? s.multibuy : [] });
const publicStore = () => {
  const s = settings();
  return {
    products: all("SELECT * FROM products WHERE status='active' ORDER BY position, created").map(product),
    collections: all('SELECT name FROM collections ORDER BY position,id').map((c) => c.name),
    settings: { storeName: s.storeName, email: s.email, phone: s.phone, whatsapp: s.whatsapp, checkout: s.checkout, methods: { ...s.methods, online: payOnline(s) }, shipping: s.shipping, customPrice: s.customPrice, ...offersOn(s), returnDays: s.returnDays, waitlist: s.waitlist, deliveryText: s.deliveryText, returnsText: s.returnsText, notice: s.notice },
  };
};

/* ---------- pricing: always worked out here, never taken from the browser ---------- */
function quote(b) {
  const s = settings(), currency = oneOf(b.currency, CURRENCIES, 'Currency');
  if (!Array.isArray(b.items) || !b.items.length) throw new Bad('Your bag is empty');
  if (b.items.length > 40) throw new Bad('That is too many different items for one order');
  const lines = b.items.map((i) => {
    const qty = int(i.qty, 1, 50, 'Quantity'), variant = str(i.note, 80, 'Phone model');
    if (String(i.id).startsWith('custom-')) {
      const c = i.custom ?? {}, photo = upload(c.photo), preview = upload(c.preview);
      const base = c.print ? get('SELECT * FROM products WHERE id=?', String(c.print)) : null;
      if (!base && !photo) throw new Bad('That custom design is no longer available. Please make it again.');
      const mode = photo ? (c.mode === 'design' ? 'Own artwork' : 'Own photo') : 'Name on a print';
      return { id: 'custom', name: str(i.name, 90, 'Item name', true), variant, qty, bg: base?.bg ?? colour(c.bg, '#eeeae4'), price: cents(priceOf(s.customPrice, currency)), custom: JSON.stringify({ id: base?.id ?? null, mode, print: base?.name ?? '', photo, preview, word: str(c.word, 14, 'Word'), lettering: str(c.lettering, 20, 'Lettering'), direction: str(c.way, 20, 'Direction'), ink: colour(c.ink, ''), frame: colour(c.frame, ''), background: colour(c.bg, '') }) };
    }
    const p = get("SELECT * FROM products WHERE id=? AND status='active'", String(i.id));
    if (!p) throw new Bad(`${str(i.name, 90, 'Item') || 'An item'} is no longer for sale. Please remove it from your bag.`);
    return { id: p.id, name: p.name, variant, qty, bg: p.bg, price: cents(priceOf(JSON.parse(p.prices), currency)), track: p.track, stock: p.stock };
  });
  const want = {};
  for (const l of lines) if (l.track) { want[l.id] = (want[l.id] ?? 0) + l.qty; if (want[l.id] > l.stock) throw new Bad(l.stock > 0 ? `Only ${l.stock} left of ${l.name}` : `${l.name} has just sold out`); }
  // offers and a code do not add up: the one that saves the most is used
  const best = bestOffer(lines, offersOn(s)), { subtotal, count } = best;
  let { discount, label: offer } = best, code = null;
  if (b.discount) {
    const d = get('SELECT * FROM discounts WHERE code=?', str(b.discount, 40, 'Discount code'));
    if (!d || !d.active || (d.ends && d.ends < now().slice(0, 10)) || (d.max_uses && d.uses >= d.max_uses)) throw new Bad('That discount code is not valid');
    const off = Math.round((subtotal * d.percent) / 100);
    if (off >= discount) { discount = off; code = d.code; offer = null; }
  }
  const rule = s.shipping[currency] ?? {}; let shipping = null;
  if (rule.rate != null) shipping = rule.freeOver != null && subtotal - discount >= cents(rule.freeOver) ? 0 : cents(rule.rate);
  return { currency, lines, count, subtotal, discount, code, offer, shipping, total: subtotal - discount + (shipping ?? 0), mode: s.checkout, methods: { ...s.methods, online: payOnline(s) }, s };
}
const publicQuote = ({ currency, subtotal, discount, code, offer, shipping, total }) => ({ currency, subtotal, discount, code, offer, shipping, total });

/* ---------- routes ---------- */
const routes = [];
const on = (method, path, fn, need) => routes.push({ method, rx: new RegExp(`^${path.replace(/:(\w+)/g, '(?<$1>[^/]+)')}$`), fn, need });

on('GET', '/api/store', () => publicStore());
on('POST', '/api/quote', (r) => { limit(r, 'quote', 120, 10); return publicQuote(quote(r.json)); });
/* Razorpay: the order is made on their side first, and only a signed reply marks it paid */
const rzp = async (s, path, data) => {
  const r = await fetch(`https://api.razorpay.com/v1/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Basic ${Buffer.from(`${s.razorpay.keyId}:${s.razorpay.keySecret}`).toString('base64')}` }, body: JSON.stringify(data), signal: AbortSignal.timeout(15000) }).catch(() => null);
  const out = r && (await r.json().catch(() => null));
  if (!r?.ok || !out?.id) { console.error(now(), 'razorpay', r?.status, JSON.stringify(out?.error ?? out)); throw new Bad('Online payment is not available right now. Please pick another way to pay.', 502); }
  return out;
};
on('POST', '/api/checkout', async (r) => {
  limit(r, 'checkout', 12, 30);
  const b = r.json; if (b.website) return { number: 'CQ0000' }; // hidden field: only bots fill it
  const c = b.customer ?? {};
  const name = str(c.name, 100, 'Name', true), mail = email(c.email), phone = str(c.phone, 30, 'Phone', true);
  if ((phone.match(/\d/g) ?? []).length < 7 || !/^[+\d\s()-]+$/.test(phone)) throw new Bad('That phone number does not look right');
  const address = checkAddress(b.address ?? {}, (v, max, label, need) => str(v, max, label, need), Bad);
  const method = oneOf(b.method, ['cod', 'link', 'online'], 'Payment method');
  if (method === 'cod' && address.countryCode !== 'IN') throw new Bad('Cash on delivery is only for orders delivered in India. Please pick another way to pay.');
  let pay = null;
  if (method === 'online') {
    const q = quote(b);
    if (!q.methods.online) throw new Bad('Please pick another payment method');
    pay = await rzp(q.s, 'orders', { amount: q.total, currency: q.currency, receipt: `cq-${Date.now().toString(36)}`, notes: { email: mail } });
  }
  return tx(() => {
    const q = quote(b);
    if (q.mode === 'off') throw new Bad('Orders are closed right now');
    if (!q.methods[method]) throw new Bad('Please pick another payment method');
    if (pay && pay.amount !== q.total) throw new Bad('Prices changed while you were checking out. Please try again.', 409);
    run('INSERT INTO customers(email,name,phone,created) VALUES(?,?,?,?) ON CONFLICT(email) DO UPDATE SET name=excluded.name, phone=excluded.phone', mail, name, phone, now());
    const cid = get('SELECT id FROM customers WHERE email=?', mail).id;
    const number = `CQ${1001 + (get('SELECT MAX(id) m FROM orders').m ?? 0)}`;
    const { lastInsertRowid: id } = run('INSERT INTO orders(number,created,currency,subtotal,discount,discount_code,shipping,total,customer_id,name,email,phone,address,note,method,test,pay_ref) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', number, now(), q.currency, q.subtotal, q.discount, q.code ?? q.offer, q.shipping, q.total, cid, name, mail, phone, JSON.stringify(address), str(b.note, 500, 'Note'), method, q.mode === 'test' ? 1 : 0, pay?.id ?? null);
    for (const l of q.lines) {
      run('INSERT INTO order_items(order_id,product_id,name,variant,bg,price,qty,custom) VALUES(?,?,?,?,?,?,?,?)', id, l.id, l.name, l.variant, l.bg, l.price, l.qty, l.custom ?? null);
      if (l.track && q.mode === 'live') run('UPDATE products SET stock=stock-? WHERE id=?', l.qty, l.id);
    }
    if (q.code) run('UPDATE discounts SET uses=uses+1 WHERE code=?', q.code);
    log(id, 'Website', `${q.mode === 'test' ? 'Test order placed' : 'Order placed'}${pay ? ', waiting for online payment' : ''}`);
    return { number, test: q.mode === 'test', ...publicQuote(q), pay: pay && { key: q.s.razorpay.keyId, order: pay.id, amount: pay.amount, currency: pay.currency, name: q.s.storeName, prefill: { name, email: mail, contact: phone } } };
  });
});
on('POST', '/api/pay/verify', (r) => {
  limit(r, 'verify', 30, 15);
  const s = settings(), b = r.json;
  const o = get('SELECT * FROM orders WHERE number=? AND pay_ref=?', str(b.number, 20, 'Order number', true), str(b.razorpay_order_id, 60, 'Payment', true));
  if (!o) throw new Bad('That payment does not match an order', 404);
  const want = createHmac('sha256', s.razorpay.keySecret).update(`${o.pay_ref}|${str(b.razorpay_payment_id, 60, 'Payment', true)}`).digest();
  const got = Buffer.from(str(b.razorpay_signature, 200, 'Signature', true), 'hex');
  if (got.length !== want.length || !timingSafeEqual(got, want)) throw new Bad('That payment could not be confirmed', 400);
  if (o.payment !== 'paid') { run("UPDATE orders SET payment='paid', pay_id=? WHERE id=?", b.razorpay_payment_id, o.id); log(o.id, 'Razorpay', `Paid online, payment ${b.razorpay_payment_id}`); }
  return { ok: true };
});
on('POST', '/api/custom-upload', (r) => {
  limit(r, 'custom-upload', 20, 30);
  return { url: saveImage(r.raw, 'c-') };
});
on('POST', '/api/track', (r) => {
  limit(r, 'track', 20, 15);
  const o = get('SELECT * FROM orders WHERE number=? AND email=?', str(r.json.number, 20, 'Order number', true).toUpperCase().replace(/^#/, ''), email(r.json.email));
  if (!o) throw new Bad('No order matches that number and email', 404);
  const s = get('SELECT courier,tracking,url,eta,status,shipped,delivered FROM shipments WHERE order_id=?', o.id);
  return { number: o.number, created: o.created, fulfilment: o.fulfilment, cancelled: !!o.cancelled, shipment: s ?? null, items: all('SELECT name,variant,qty FROM order_items WHERE order_id=?', o.id) };
});
on('POST', '/api/inquiry', (r) => {
  limit(r, 'inquiry', 6, 30);
  const b = r.json; if (b.website) return { ok: true };
  run('INSERT INTO inquiries(created,name,email,phone,topic,order_number,message) VALUES(?,?,?,?,?,?,?)', now(), str(b.name, 100, 'Name', true), email(b.email), str(b.phone, 30, 'Phone'), str(b.topic, 60, 'Topic'), str(b.order, 20, 'Order number'), str(b.message, 3000, 'Message', true));
  return { ok: true };
});
/* while stock is on its way, checkout keeps only an email address and what was in the bag */
on('POST', '/api/waitlist', (r) => {
  limit(r, 'waitlist', 8, 30);
  const b = r.json; if (b.website) return { ok: true };
  const mail = email(b.email), currency = CURRENCIES.includes(b.currency) ? b.currency : '';
  const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map((i) => ({ id: str(i.id, 60, 'Item'), name: str(i.name, 90, 'Item name'), note: str(i.note, 80, 'Phone model'), qty: int(i.qty || 1, 1, 50, 'Quantity') }));
  run('INSERT INTO waitlist(email,items,currency,created) VALUES(?,?,?,?)', mail, JSON.stringify(items), currency, now());
  return { ok: true };
});
/* visit count: a number per day and nothing about the person */
on('POST', '/api/visit', (r) => {
  limit(r, 'visit', 120, 10);
  run('INSERT INTO visits(day,views,visitors) VALUES(?,1,?) ON CONFLICT(day) DO UPDATE SET views=views+1, visitors=visitors+excluded.visitors', now().slice(0, 10), r.json?.first ? 1 : 0);
  return { ok: true };
});
on('POST', '/api/subscribe', (r) => { limit(r, 'subscribe', 6, 30); run('INSERT OR IGNORE INTO subscribers VALUES(?,?)', email(r.json.email), now()); return { ok: true }; });

/* --- admin: sign-in --- */
const A = '/api/admin';
const signIn = (r, id) => { r.res.setHeader('Set-Cookie', cookie(startSession(id), PROXIED)); const u = get('SELECT id,name,login,role FROM users WHERE id=?', id); return { user: u }; };
const newPassword = (v) => { if (typeof v !== 'string' || v.length < 10) throw new Bad('Use a password of at least 10 characters'); if (v.length > 200) throw new Bad('That password is too long'); return hashPassword(v); };
const loginName = (v) => { const s = str(v, 120, 'Login ID', true); if (s.length < 3 || /\s/.test(s)) throw new Bad('Login ID needs at least 3 characters and no spaces'); return s; };

on('GET', `${A}/me`, (r) => ({ user: currentUser(r) ? (({ id, name, login, role }) => ({ id, name, login, role }))(currentUser(r)) : null }));
on('POST', `${A}/login`, (r) => {
  limit(r, 'login', 10, 15);
  const u = get('SELECT * FROM users WHERE login=?', str(r.json.login, 120, 'Login ID', true));
  const ok = checkPassword(str(r.json.password, 200, 'Password', true) && r.json.password, u?.pass ?? dummy);
  if (!u || !ok) throw new Bad('Login ID or password is wrong', 401);
  return signIn(r, u.id);
});
on('POST', `${A}/logout`, (r) => { const t = readToken(r); if (t) run('DELETE FROM sessions WHERE hash=?', sha(t)); r.res.setHeader('Set-Cookie', cookie('', PROXIED)); return { ok: true }; });
on('POST', `${A}/setup/check`, (r) => { limit(r, 'setup', 20, 15); return { ok: setupOk(r.json.code), owner: !!get("SELECT 1 FROM users WHERE role='owner'") }; });
on('POST', `${A}/setup`, (r) => {
  limit(r, 'setup', 20, 15);
  if (!setupOk(r.json.code)) throw new Bad('This setup link has been used or has expired', 403);
  const name = str(r.json.name, 80, 'Your name', true), login = loginName(r.json.login), pass = newPassword(r.json.password);
  return tx(() => {
    const o = get("SELECT id FROM users WHERE role='owner'");
    if (get('SELECT 1 FROM users WHERE login=? AND id<>?', login, o?.id ?? 0)) throw new Bad('That login ID is taken');
    let id = o?.id;
    if (o) { run('UPDATE users SET name=?,login=?,pass=? WHERE id=?', name, login, pass, id); run('DELETE FROM sessions WHERE user_id=?', id); }
    else id = run("INSERT INTO users(name,login,pass,role,created) VALUES(?,?,?,'owner',?)", name, login, pass, now()).lastInsertRowid;
    meta.del('setup');
    return signIn(r, id);
  });
});

/* --- admin: home --- */
on('GET', `${A}/home`, () => {
  const from = new Date(Date.now() - 13 * 864e5).toISOString().slice(0, 10), month = new Date(Date.now() - 30 * 864e5).toISOString();
  const s = settings();
  return {
    days: all('SELECT substr(created,1,10) day, COUNT(*) n FROM orders WHERE created>=? AND cancelled=0 GROUP BY day', from),
    sales: all('SELECT currency, SUM(total) total, COUNT(*) n FROM orders WHERE created>=? AND cancelled=0 AND test=0 GROUP BY currency', month),
    toShip: get("SELECT COUNT(*) n FROM orders WHERE cancelled=0 AND fulfilment IN ('unfulfilled','packed')").n,
    unpaid: get("SELECT COUNT(*) n FROM orders WHERE cancelled=0 AND payment='pending'").n,
    inquiries: get("SELECT COUNT(*) n FROM inquiries WHERE status='new'").n,
    low: all("SELECT id,name,stock FROM products WHERE status='active' AND track=1 AND stock<=? ORDER BY stock LIMIT 8", s.lowStock),
    recent: all('SELECT id,number,created,name,currency,total,payment,fulfilment,cancelled,test FROM orders ORDER BY id DESC LIMIT 6'),
    messages: all("SELECT id,created,name,topic,message,status FROM inquiries ORDER BY id DESC LIMIT 4"),
    top: all('SELECT i.name, SUM(i.qty) n FROM order_items i JOIN orders o ON o.id=i.order_id WHERE o.created>=? AND o.cancelled=0 GROUP BY i.name ORDER BY n DESC LIMIT 5', month),
    visits: all('SELECT * FROM visits WHERE day>=? ORDER BY day', new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10)),
    waiting: get('SELECT COUNT(*) n FROM waitlist').n,
    checkout: s.checkout, active: get("SELECT COUNT(*) n FROM products WHERE status='active'").n,
  };
}, 'staff');
on('GET', `${A}/counts`, () => ({ orders: get("SELECT COUNT(*) n FROM orders WHERE cancelled=0 AND fulfilment IN ('unfulfilled','packed')").n, inquiries: get("SELECT COUNT(*) n FROM inquiries WHERE status='new'").n }), 'staff');

/* --- admin: products --- */
on('GET', `${A}/products`, () => ({ products: all('SELECT * FROM products ORDER BY position, created').map(adminProduct), collections: all('SELECT id,name FROM collections ORDER BY position,id'), lowStock: settings().lowStock }), 'staff');
const productFields = (b) => {
  const compare = Object.fromEntries(CURRENCIES.filter((c) => b.compare?.[c] !== '' && b.compare?.[c] != null).map((c) => [c, money(b.compare[c], `Old price in ${c}`)]));
  const set = str(b.set, 60, 'Collection'); if (set && !get('SELECT 1 FROM collections WHERE name=?', set)) throw new Bad('That collection does not exist');
  const img = (v) => { const s = str(v, 120, 'Picture'); if (s && !/^\/uploads\/[\w-]+\.(webp|jpg|png)$/.test(s)) throw new Bad('That picture could not be used. Upload it again.'); return s || null; };
  return [str(b.name, 90, 'Title', true), oneOf(b.kind, ['case', 'wallet', 'glass', 'other'], 'Type'), set, str(b.blurb, 3000, 'Description'), oneOf(b.status, ['active', 'draft'], 'Status'), JSON.stringify(priceSet(b.prices, 'Price')), JSON.stringify(compare), str(b.sku, 40, 'SKU'), b.track ? 1 : 0, int(b.stock || 0, 0, 1e6, 'Stock'), colour(b.bg, '#d3def9'), img(b.a), img(b.b), img(b.c), img(b.d), now()];
};
on('POST', `${A}/products`, (r) => {
  const f = productFields(r.json); if (f[4] === 'active' && !f[11]) throw new Bad('Add a main picture before you publish this product');
  let id = slug(f[0]); while (get('SELECT 1 FROM products WHERE id=?', id)) id = `${slug(f[0]).slice(0, 42)}-${randomBytes(2).toString('hex')}`;
  const first = (get('SELECT MIN(position) m FROM products').m ?? 0) - 1;
  run('INSERT INTO products(name,kind,collection,description,status,prices,compare,sku,track,stock,bg,image_a,image_b,image_c,image_d,updated,id,position,created) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', ...f, id, first, now());
  return { product: adminProduct(get('SELECT * FROM products WHERE id=?', id)) };
}, 'staff');
on('PUT', `${A}/products/:id`, (r) => {
  const p = get('SELECT * FROM products WHERE id=?', r.params.id); if (!p) throw new Bad('Not found', 404);
  const f = productFields(r.json); if (f[4] === 'active' && !f[11] && !p.builtin) throw new Bad('Add a main picture before you publish this product');
  run('UPDATE products SET name=?,kind=?,collection=?,description=?,status=?,prices=?,compare=?,sku=?,track=?,stock=?,bg=?,image_a=?,image_b=?,image_c=?,image_d=?,updated=? WHERE id=?', ...f, p.id);
  return { product: adminProduct(get('SELECT * FROM products WHERE id=?', p.id)) };
}, 'staff');
on('PATCH', `${A}/products`, (r) => {
  const ids = r.json.ids; if (!Array.isArray(ids) || !ids.length || ids.length > 500) throw new Bad('Pick at least one product');
  const { status, stock, set, percent } = r.json;
  return tx(() => {
    for (const id of ids) {
      const p = get('SELECT * FROM products WHERE id=?', String(id)); if (!p) continue;
      if (status) { oneOf(status, ['active', 'draft'], 'Status'); if (status === 'active' && !p.image_a && !p.builtin) throw new Bad(`${p.name} needs a picture before it can be published`); run('UPDATE products SET status=?,updated=? WHERE id=?', status, now(), p.id); }
      if (stock != null) run('UPDATE products SET track=1,stock=?,updated=? WHERE id=?', int(stock, 0, 1e6, 'Stock'), now(), p.id);
      if (set != null) { if (set && !get('SELECT 1 FROM collections WHERE name=?', set)) throw new Bad('That collection does not exist'); run('UPDATE products SET collection=?,updated=? WHERE id=?', set, now(), p.id); }
      if (percent != null) { const k = 1 + int(percent, -90, 500, 'Change') / 100, q = JSON.parse(p.prices); for (const c of CURRENCIES) q[c] = Math.round(q[c] * k * 2) / 2; run('UPDATE products SET prices=?,updated=? WHERE id=?', JSON.stringify(q), now(), p.id); }
    }
    return { ok: true };
  });
}, 'staff');
on('DELETE', `${A}/products/:id`, (r) => { changes(run('DELETE FROM products WHERE id=?', r.params.id)); return { ok: true }; }, 'staff');
on('POST', `${A}/products/order`, (r) => tx(() => { (r.json.ids ?? []).slice(0, 2000).forEach((id, i) => run('UPDATE products SET position=? WHERE id=?', i, String(id))); return { ok: true }; }), 'staff');
const saveImage = (d, prefix = '') => {
  const kind = d.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) ? 'jpg' : d.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ? 'png' : d.subarray(0, 4).toString('latin1') === 'RIFF' && d.subarray(8, 12).toString('latin1') === 'WEBP' ? 'webp' : null;
  if (!kind) throw new Bad('Use a JPG, PNG or WebP picture');
  const file = `${prefix}${Date.now().toString(36)}-${randomBytes(6).toString('hex')}.${kind}`;
  writeFileSync(join(UPLOADS, file), d, { mode: 0o644 });
  return `/uploads/${file}`;
};
on('POST', `${A}/upload`, (r) => ({ url: saveImage(r.raw) }), 'staff');
on('POST', `${A}/collections`, (r) => { const n = str(r.json.name, 60, 'Collection name', true); if (n === 'All' || get('SELECT 1 FROM collections WHERE name=?', n)) throw new Bad('That collection already exists'); run('INSERT INTO collections(name,position) VALUES(?,?)', n, (get('SELECT MAX(position) m FROM collections').m ?? 0) + 1); return { ok: true }; }, 'staff');
on('PUT', `${A}/collections/:id`, (r) => tx(() => {
  const c = get('SELECT * FROM collections WHERE id=?', r.params.id); if (!c) throw new Bad('Not found', 404);
  if (r.json.name != null) { const n = str(r.json.name, 60, 'Collection name', true); if (n === 'All' || get('SELECT 1 FROM collections WHERE name=? AND id<>?', n, c.id)) throw new Bad('That collection already exists'); run('UPDATE products SET collection=? WHERE collection=?', n, c.name); run('UPDATE collections SET name=? WHERE id=?', n, c.id); }
  if (r.json.move) { const list = all('SELECT id FROM collections ORDER BY position,id').map((x) => x.id), i = list.indexOf(c.id), j = i + (r.json.move < 0 ? -1 : 1); if (j >= 0 && j < list.length) { [list[i], list[j]] = [list[j], list[i]]; list.forEach((x, k) => run('UPDATE collections SET position=? WHERE id=?', k, x)); } }
  return { ok: true };
}), 'staff');
on('DELETE', `${A}/collections/:id`, (r) => tx(() => { const c = get('SELECT * FROM collections WHERE id=?', r.params.id); if (!c) throw new Bad('Not found', 404); run("UPDATE products SET collection='' WHERE collection=?", c.name); run('DELETE FROM collections WHERE id=?', c.id); return { ok: true }; }), 'staff');

/* --- admin: orders and shipments --- */
const FILTERS = { all: '1=1', open: "o.cancelled=0 AND o.fulfilment IN ('unfulfilled','packed')", unpaid: "o.cancelled=0 AND o.payment='pending'", shipped: "o.cancelled=0 AND o.fulfilment='shipped'", delivered: "o.cancelled=0 AND o.fulfilment='delivered'", returned: "o.cancelled=0 AND o.fulfilment='returned'", cancelled: 'o.cancelled=1', shipments: 'o.cancelled=0 AND s.order_id IS NOT NULL' };
on('GET', `${A}/orders`, (r) => {
  const where = FILTERS[r.query.get('tab')] ?? FILTERS.all, q = `%${(r.query.get('q') ?? '').slice(0, 80).replace(/[%_\\]/g, '\\$&')}%`, size = 50, page = Math.max(0, parseInt(r.query.get('page') ?? '0', 10) || 0);
  const from = `FROM orders o LEFT JOIN shipments s ON s.order_id=o.id WHERE ${where} AND (o.number LIKE ?1 ESCAPE '\\' OR o.name LIKE ?1 ESCAPE '\\' OR o.email LIKE ?1 ESCAPE '\\' OR o.phone LIKE ?1 ESCAPE '\\' OR s.tracking LIKE ?1 ESCAPE '\\')`;
  const search = q === '%%' ? `FROM orders o LEFT JOIN shipments s ON s.order_id=o.id WHERE ${where}` : from, args = q === '%%' ? [] : [q];
  return { total: get(`SELECT COUNT(*) n ${search}`, ...args).n, size, orders: all(`SELECT o.id,o.number,o.created,o.name,o.email,o.currency,o.total,o.payment,o.fulfilment,o.cancelled,o.test,s.courier,s.tracking,s.url,s.eta,s.status ship_status,s.shipped,(SELECT SUM(qty) FROM order_items WHERE order_id=o.id) items ${search} ORDER BY o.id DESC LIMIT ${size} OFFSET ${page * size}`, ...args) };
}, 'staff');
const fullOrder = (id) => {
  const o = get('SELECT * FROM orders WHERE id=?', id); if (!o) throw new Bad('Not found', 404);
  return { order: orderRow(o), items: all('SELECT i.*, p.image_a, p.builtin FROM order_items i LEFT JOIN products p ON p.id=i.product_id WHERE i.order_id=?', id).map((i) => ({ ...i, custom: i.custom ? JSON.parse(i.custom) : null })), shipment: get('SELECT * FROM shipments WHERE order_id=?', id) ?? null, events: all('SELECT at,who,text FROM events WHERE order_id=? ORDER BY id DESC', id), past: get('SELECT COUNT(*) n FROM orders WHERE customer_id=?', o.customer_id).n };
};
on('GET', `${A}/orders/:id`, (r) => fullOrder(r.params.id), 'staff');
on('PATCH', `${A}/orders/:id`, (r) => tx(() => {
  const o = get('SELECT * FROM orders WHERE id=?', r.params.id); if (!o) throw new Bad('Not found', 404);
  const b = r.json, who = r.user.name;
  if (b.payment && b.payment !== o.payment) { oneOf(b.payment, ['pending', 'paid', 'refunded'], 'Payment'); run('UPDATE orders SET payment=? WHERE id=?', b.payment, o.id); log(o.id, who, `Payment marked as ${b.payment}`); }
  if (b.fulfilment === 'packed' && o.fulfilment === 'unfulfilled') { run("UPDATE orders SET fulfilment='packed' WHERE id=?", o.id); log(o.id, who, 'Packed'); }
  if (b.staff_note != null) run('UPDATE orders SET staff_note=? WHERE id=?', str(b.staff_note, 2000, 'Note'), o.id);
  if (b.comment) log(o.id, who, str(b.comment, 1000, 'Comment', true));
  if (b.cancel && !o.cancelled) {
    if (['shipped', 'delivered'].includes(o.fulfilment)) throw new Bad('This order has already been sent, so it cannot be cancelled');
    run('UPDATE orders SET cancelled=1 WHERE id=?', o.id);
    if (!o.test) for (const i of all('SELECT product_id,qty FROM order_items WHERE order_id=?', o.id)) run('UPDATE products SET stock=stock+? WHERE id=? AND track=1', i.qty, i.product_id ?? '');
    log(o.id, who, o.test ? 'Order cancelled' : 'Order cancelled, stock put back');
  }
  return fullOrder(o.id);
}), 'staff');
const SHIP = ['label ready', 'in transit', 'out for delivery', 'delivered', 'returned'];
on('PUT', `${A}/orders/:id/shipment`, (r) => tx(() => {
  const o = get('SELECT * FROM orders WHERE id=?', r.params.id); if (!o) throw new Bad('Not found', 404);
  if (o.cancelled) throw new Bad('This order is cancelled');
  const b = r.json, old = get('SELECT * FROM shipments WHERE order_id=?', o.id), status = oneOf(b.status, SHIP, 'Shipment status');
  const courier = str(b.courier, 60, 'Courier', true), tracking = str(b.tracking, 80, 'Tracking number'), url = link(b.url), eta = str(b.eta, 10, 'Expected date'); if (eta && !/^\d{4}-\d\d-\d\d$/.test(eta)) throw new Bad('Expected date is not valid');
  const sent = status !== 'label ready';
  run('INSERT INTO shipments VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(order_id) DO UPDATE SET courier=excluded.courier,tracking=excluded.tracking,url=excluded.url,eta=excluded.eta,status=excluded.status,shipped=excluded.shipped,delivered=excluded.delivered,updated=excluded.updated',
    o.id, courier, tracking, url, eta, status, sent ? old?.shipped ?? now() : null, status === 'delivered' ? old?.delivered ?? now() : null, now());
  run('UPDATE orders SET fulfilment=? WHERE id=?', status === 'label ready' ? 'packed' : status === 'delivered' ? 'delivered' : status === 'returned' ? 'returned' : 'shipped', o.id);
  if (old?.status !== status) log(o.id, r.user.name, `Shipment: ${status}${status === 'in transit' && courier ? ` with ${courier}${tracking ? `, ${tracking}` : ''}` : ''}`);
  else log(o.id, r.user.name, 'Shipment details updated');
  return fullOrder(o.id);
}), 'staff');
on('DELETE', `${A}/orders/tests`, () => { const n = run('DELETE FROM orders WHERE test=1').changes; run('DELETE FROM customers WHERE id NOT IN (SELECT customer_id FROM orders)'); return { removed: Number(n) }; }, 'owner');

/* --- admin: people and messages --- */
on('GET', `${A}/inquiries`, () => ({ inquiries: all('SELECT * FROM inquiries ORDER BY id DESC LIMIT 1000') }), 'staff');
on('PATCH', `${A}/inquiries/:id`, (r) => { const b = r.json; if (b.status) changes(run('UPDATE inquiries SET status=? WHERE id=?', oneOf(b.status, ['new', 'open', 'closed'], 'Status'), r.params.id)); if (b.note != null) changes(run('UPDATE inquiries SET note=? WHERE id=?', str(b.note, 2000, 'Note'), r.params.id)); return { ok: true }; }, 'staff');
on('DELETE', `${A}/inquiries/:id`, (r) => { changes(run('DELETE FROM inquiries WHERE id=?', r.params.id)); return { ok: true }; }, 'staff');
on('GET', `${A}/customers`, () => ({ customers: all('SELECT c.*, COUNT(o.id) orders, MAX(o.created) last FROM customers c LEFT JOIN orders o ON o.customer_id=c.id GROUP BY c.id ORDER BY last DESC LIMIT 2000'), spend: all('SELECT customer_id id, currency, SUM(total) total FROM orders WHERE cancelled=0 AND test=0 GROUP BY customer_id, currency') }), 'staff');
on('PATCH', `${A}/customers/:id`, (r) => { changes(run('UPDATE customers SET note=? WHERE id=?', str(r.json.note, 2000, 'Note'), r.params.id)); return { ok: true }; }, 'staff');
on('GET', `${A}/waitlist`, () => ({ waitlist: all('SELECT * FROM waitlist ORDER BY id DESC').map((w) => ({ ...w, items: JSON.parse(w.items) })) }), 'staff');
on('DELETE', `${A}/waitlist/:id`, (r) => { changes(run('DELETE FROM waitlist WHERE id=?', r.params.id)); return { ok: true }; }, 'staff');
on('GET', `${A}/subscribers`, () => ({ subscribers: all('SELECT * FROM subscribers ORDER BY created DESC') }), 'staff');
on('DELETE', `${A}/subscribers/:email`, (r) => { changes(run('DELETE FROM subscribers WHERE email=?', r.params.email)); return { ok: true }; }, 'staff');

/* --- admin: discounts, settings, staff --- */
on('GET', `${A}/discounts`, () => ({ discounts: all('SELECT * FROM discounts ORDER BY created DESC') }), 'staff');
on('POST', `${A}/discounts`, (r) => {
  const b = r.json, code = str(b.code, 24, 'Code', true).toUpperCase(); if (!/^[A-Z0-9-]{3,}$/.test(code)) throw new Bad('Use 3 or more letters and numbers for the code');
  const ends = str(b.ends, 10, 'End date') || null; if (ends && !/^\d{4}-\d\d-\d\d$/.test(ends)) throw new Bad('End date is not valid');
  if (get('SELECT 1 FROM discounts WHERE code=?', code)) throw new Bad('That code already exists');
  run('INSERT INTO discounts(code,percent,ends,max_uses,created) VALUES(?,?,?,?,?)', code, int(b.percent, 1, 100, 'Percent off'), ends, b.max_uses ? int(b.max_uses, 1, 1e6, 'Uses') : null, now()); return { ok: true };
}, 'staff');
on('PATCH', `${A}/discounts/:code`, (r) => { changes(run('UPDATE discounts SET active=? WHERE code=?', r.json.active ? 1 : 0, r.params.code)); return { ok: true }; }, 'staff');
on('DELETE', `${A}/discounts/:code`, (r) => { changes(run('DELETE FROM discounts WHERE code=?', r.params.code)); return { ok: true }; }, 'staff');
on('GET', `${A}/settings`, () => ({ settings: (({ razorpay, ...s }) => ({ ...s, razorpay: { keyId: razorpay.keyId, keySecret: '', saved: !!razorpay.keySecret } }))(settings()), tests: get('SELECT COUNT(*) n FROM orders WHERE test=1').n }), 'staff');
on('PUT', `${A}/settings`, (r) => {
  const b = r.json, out = {};
  for (const k of settingKeys) if (k in b) {
    if (k === 'checkout') out[k] = oneOf(b[k], ['test', 'live', 'off'], 'Checkout');
    else if (k === 'methods') { out[k] = { cod: !!b[k].cod, link: !!b[k].link, online: !!b[k].online }; if (!out[k].cod && !out[k].link && !out[k].online) throw new Bad('Keep at least one payment method on'); }
    else if (k === 'multibuy') { if (!Array.isArray(b[k]) || b[k].length > 4) throw new Bad('Use up to 4 multi-buy steps'); out[k] = b[k].map((t) => ({ qty: int(t.qty, 2, 50, 'Multi-buy quantity'), percent: int(t.percent, 1, 90, 'Multi-buy percent') })).sort((x, y) => x.qty - y.qty); }
    else if (k === 'multibuyOn') out[k] = !!b[k];
    else if (k === 'freebies') { if (!Array.isArray(b[k]) || b[k].length > 6) throw new Bad('Use up to 6 free-item offers'); out[k] = b[k].map((o) => ({ buy: int(o.buy, 1, 20, 'Items to buy'), free: int(o.free, 1, 20, 'Free items'), on: !!o.on })); }
    else if (k === 'waitlist') out[k] = { on: !!b[k].on, title: str(b[k].title, 120, 'Out of stock heading', true), text: str(b[k].text, 600, 'Out of stock message', true) };
    else if (k === 'returnDays') out[k] = int(b[k], 0, 90, 'Return days');
    else if (k === 'razorpay') { const keyId = str(b[k].keyId, 60, 'Razorpay key ID'); if (keyId && !/^rzp_(test|live)_[A-Za-z0-9]+$/.test(keyId)) throw new Bad('The Razorpay key ID starts with rzp_live_ or rzp_test_'); out[k] = { keyId, keySecret: str(b[k].keySecret, 80, 'Razorpay key secret') || settings().razorpay.keySecret }; }
    else if (k === 'shipping') out[k] = Object.fromEntries(CURRENCIES.map((c) => { const v = b[k]?.[c] ?? {}, n = (x, l) => (x === '' || x == null ? null : money(x, l)); return [c, { rate: n(v.rate, `Delivery charge in ${c}`), freeOver: n(v.freeOver, `Free delivery amount in ${c}`) }]; }));
    else if (k === 'customPrice') out[k] = priceSet(b[k], 'Custom case price');
    else if (k === 'lowStock') out[k] = int(b[k], 0, 10000, 'Low stock level');
    else if (k === 'email') out[k] = b[k] ? email(b[k]) : '';
    else out[k] = str(b[k], k.endsWith('Text') ? 6000 : 200, k, k === 'storeName');
  }
  tx(() => { for (const k in out) setSetting(k, out[k]); });
  return { settings: (({ razorpay, ...s }) => ({ ...s, razorpay: { keyId: razorpay.keyId, keySecret: '', saved: !!razorpay.keySecret } }))(settings()) };
}, 'owner');
on('GET', `${A}/staff`, () => ({ staff: all('SELECT id,name,login,role,created,last_login FROM users ORDER BY id') }), 'owner');
on('POST', `${A}/staff`, (r) => { const b = r.json, login = loginName(b.login); if (get('SELECT 1 FROM users WHERE login=?', login)) throw new Bad('That login ID is taken'); run("INSERT INTO users(name,login,pass,role,created) VALUES(?,?,?,'staff',?)", str(b.name, 80, 'Name', true), login, newPassword(b.password), now()); return { ok: true }; }, 'owner');
on('DELETE', `${A}/staff/:id`, (r) => { changes(run("DELETE FROM users WHERE id=? AND role='staff'", r.params.id)); return { ok: true }; }, 'owner');
on('POST', `${A}/password`, (r) => {
  limit(r, 'password', 8, 15);
  const u = get('SELECT * FROM users WHERE id=?', r.user.id); if (!checkPassword(r.json.current ?? '', u.pass)) throw new Bad('Your current password is wrong');
  run('UPDATE users SET pass=? WHERE id=?', newPassword(r.json.next), u.id); run('DELETE FROM sessions WHERE user_id=? AND hash<>?', u.id, sha(readToken(r))); return { ok: true };
}, 'staff');

/* --- admin: downloads --- */
const csv = (rows) => '﻿' + rows.map((r) => r.map((v) => { let s = String(v ?? ''); if (/^[=+\-@\t]/.test(s)) s = `'${s}`; return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\r\n');
const file = (r, name, rows) => { r.res.setHeader('Content-Type', 'text/csv; charset=utf-8'); r.res.setHeader('Content-Disposition', `attachment; filename="${name}"`); r.res.end(csv(rows)); };
on('GET', `${A}/export/orders.csv`, (r) => file(r, 'orders.csv', [['Order', 'Date', 'Name', 'Email', 'Phone', 'Address', 'Items', 'Currency', 'Subtotal', 'Discount', 'Delivery', 'Total', 'Payment', 'Status', 'Courier', 'Tracking', 'Test'], ...all('SELECT o.*, s.courier, s.tracking FROM orders o LEFT JOIN shipments s ON s.order_id=o.id ORDER BY o.id DESC').map((o) => [o.number, o.created, o.name, o.email, o.phone, Object.values(JSON.parse(o.address)).filter(Boolean).join(', '), all('SELECT name,variant,qty FROM order_items WHERE order_id=?', o.id).map((i) => `${i.qty} x ${i.name} (${i.variant})`).join('; '), o.currency, o.subtotal / 100, o.discount / 100, o.shipping == null ? '' : o.shipping / 100, o.total / 100, o.payment, o.cancelled ? 'cancelled' : o.fulfilment, o.courier, o.tracking, o.test ? 'yes' : ''])]), 'staff');
on('GET', `${A}/export/waitlist.csv`, (r) => file(r, 'waiting-list.csv', [['Email', 'Left on', 'Currency', 'Bag'], ...all('SELECT * FROM waitlist ORDER BY id DESC').map((w) => [w.email, w.created, w.currency, JSON.parse(w.items).map((i) => `${i.qty} x ${i.name}${i.note ? ` (${i.note})` : ''}`).join('; ')])]), 'staff');
on('GET', `${A}/export/subscribers.csv`, (r) => file(r, 'subscribers.csv', [['Email', 'Signed up'], ...all('SELECT * FROM subscribers ORDER BY created DESC').map((s) => [s.email, s.created])]), 'staff');

/* ---------- server ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = (res, root, path) => { const f = join(root, normalize(path).replace(/^(\.\.[/\\])+/, '')); if (!f.startsWith(root) || !existsSync(f) || !statSync(f).isFile()) return false; res.writeHead(200, { 'Content-Type': TYPES[extname(f)] ?? 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' }); createReadStream(f).pipe(res); return true; };

{ const r = importProducts(); if (r.added || r.updated || r.skipped.length) console.log('Product import:', JSON.stringify(r)); }

createServer(async (req, res) => {
  let url, path;
  try { url = new URL(req.url, 'http://local'); path = decodeURIComponent(url.pathname); } catch { res.writeHead(400); return res.end(); }
  req.ip = (PROXIED && req.headers['x-real-ip']) || req.socket.remoteAddress; req.res = res; req.query = url.searchParams;
  const send = (status, data) => { if (res.writableEnded) return; res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(data)); };
  try {
    if (!path.startsWith('/api/')) {
      if (path.startsWith('/uploads/') && serve(res, UPLOADS, path.slice(9))) return;
      if (STATIC && (serve(res, STATIC, path === '/' ? 'index.html' : path === '/admin' ? 'admin.html' : path.slice(1)))) return;
      return send(404, { error: 'Not found' });
    }
    const hit = routes.map((r) => r.method === req.method && { r, m: r.rx.exec(path) }).find((x) => x && x.m);
    if (!hit) throw new Bad('Not found', 404);
    req.params = hit.m.groups ?? {};
    if (req.method !== 'GET') {
      // a page on another site can neither send this header nor match this origin
      if (path.startsWith(A) && req.headers['x-casentiq'] !== '1') throw new Bad('Not allowed', 403);
      const origin = req.headers.origin; if (origin && new URL(origin).host !== req.headers.host) throw new Bad('Not allowed', 403);
    }
    if (hit.r.need) { req.user = currentUser(req); if (!req.user) throw new Bad('Please sign in', 401); if (hit.r.need === 'owner' && req.user.role !== 'owner') throw new Bad('Only the owner can do this', 403); }
    if (req.method !== 'GET') {
      const file = path === `${A}/upload` || path === '/api/custom-upload'; req.raw = await body(req, file ? 8e6 : 2e5);
      if (!file) { try { req.json = req.raw.length ? JSON.parse(req.raw) : {}; } catch { throw new Bad('That request could not be read'); } if (!req.json || typeof req.json !== 'object') throw new Bad('That request could not be read'); }
    }
    const out = await hit.r.fn(req);
    if (out !== undefined) send(200, out);
  } catch (e) {
    if (!(e instanceof Bad)) console.error(new Date().toISOString(), req.method, path, e);
    send(e instanceof Bad ? e.status : 500, { error: e instanceof Bad ? e.message : 'Something went wrong on the server. Please try again.' });
  }
}).listen(PORT, HOST, () => {
  console.log(`Casentiq store API on http://${HOST}:${PORT}`);
  // Hosts without a shell (such as a Render demo) print the owner's setup link in the log instead of `npm run admin:link`
  if (process.env.PRINT_SETUP_LINK === '1' && !get("SELECT 1 FROM users WHERE role='owner'")) console.log(`Owner setup link (works once, 72 hours): ${process.env.SITE_URL || ''}/admin#setup-${makeSetup(72)}`);
});
