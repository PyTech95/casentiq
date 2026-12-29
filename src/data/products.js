// The shop's catalogue. It comes from the admin panel (/api/store); the list that ships
// with the code is only used when the server cannot be reached, such as in a static preview.
import seed from '../../server/seed.json';
import photoBg from './photo-bg.json';

// The store wears quiet colours: every product colour is mixed most of the way into warm stone
const STONE = [243, 240, 235];
export const tone = (hex, keep = 0.22) => {
  if (!/^#[0-9a-f]{6}$/i.test(hex ?? '')) return hex;
  const c = [1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * keep + STONE[k] * (1 - keep)));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
};
/** The white studio backdrop of each product's own photos: cards and the photo area use it, so the photos have no edge */
const wells = photoBg;
const calm = (p) => ({ ...p, hue: p.bg, bg: tone(p.bg), well: wells[p.id]?.bg ?? tone(p.bg), views: wells[p.id]?.names });

const shots = import.meta.glob('../assets/shots/*.webp', { eager: true, import: 'default' });
const arts = import.meta.glob('../assets/art/*.webp', { eager: true, import: 'default' });
const thumbs = import.meta.glob('../assets/thumb/*.webp', { eager: true, import: 'default' });
const styled = import.meta.glob('../assets/styles/*.webp', { eager: true, import: 'default' });
/** A print shown in one case style (classic, slim, tough, luxe), or null when there is no such picture */
export const styleShot = (id, style) => styled[`../assets/styles/${id}_${style}.webp`] ?? null;

/** Artwork and colours of the launch designs. Sections that show off a print use these even if it is not for sale. */
export const base = Object.fromEntries(seed.products.map((p) => [p.id, calm(p)]));
export const art = (id) => arts[`../assets/art/${id}.webp`];
export const thumb = (id) => thumbs[`../assets/thumb/${id}.webp`];

export let products = seed.products.map(calm);
export let byId = base;
export let printed = products.filter((p) => p.art);
export let filters = ['All', ...seed.collections];
export let store = { checkout: 'test', methods: { cod: false, link: true, online: false }, waitlist: { on: true, title: 'We are currently out of stock.', text: 'Kindly leave your email address, and we’ll notify you as soon as the product is back in stock. Thank you for your patience!' }, shipping: { USD: { rate: 0 }, GBP: { rate: 0 }, EUR: { rate: 0 }, AUD: { rate: 0 }, CAD: { rate: 0 } }, freebies: [], multibuy: [{ qty: 2, percent: 10 }, { qty: 3, percent: 15 }], returnDays: 7, customPrice: { USD: 24, GBP: 18.5, EUR: 22, AUD: 38, CAD: 34 }, storeName: 'Casentiq', email: '', phone: '', whatsapp: '', deliveryText: '', returnsText: '', notice: '' };
export let online = false;

/** Pictures of a product, in order: the ones uploaded in the admin panel, or the launch photos */
const VIEWS = ['a', 'b', 'c', 'd'];
/** Launch photos from the product sheet, 4 per product (5 for Polka Dot Flower Pots). A product can name its own views in photo-bg.json */
export const SHOT_VIEWS = ['a', 'b', 'c', 'd', 'e'];
export const SHOT_NAMES = ['Back', 'Angled back', 'Front and back', 'Edge and ports'];
export const gallery = (id) => {
  const p = byId[id];
  const uploaded = VIEWS.map((v) => p?.[v]).filter(Boolean);
  if (uploaded.length) return uploaded;
  return SHOT_VIEWS.map((v) => shots[`../assets/shots/${id}_${v}.webp`]).filter(Boolean);
};
export const shot = (id, view = 'a') => {
  const g = gallery(id);
  const b = shots[`../assets/shots/${id}_b.webp`];
  return (view === 'b' ? (byId[id]?.b ?? b ?? g[1] ?? g[0]) : g[0]) ?? null;
};

export async function loadStore() {
  try {
    const r = await fetch('/api/store', { signal: AbortSignal.timeout(4000) });
    if (!r.ok || !r.headers.get('content-type')?.includes('json')) return;
    const d = await r.json();
    products = d.products.map(calm);
    byId = Object.fromEntries(products.map((p) => [p.id, p]));
    printed = products.filter((p) => p.art);
    filters = ['All', ...d.collections.filter((c) => products.some((p) => p.set === c))];
    store = { ...store, ...d.settings };
    online = true;
  } catch {
    /* no server: carry on with the built-in list */
  }
}
