// The shop's catalogue. It comes from the admin panel (/api/store); the list that ships
// with the code is only used when the server cannot be reached, such as in a static preview.
import seed from '../../server/seed.json';

const shots = import.meta.glob('../assets/shots/*.webp', { eager: true, import: 'default' });
const arts = import.meta.glob('../assets/art/*.webp', { eager: true, import: 'default' });
const thumbs = import.meta.glob('../assets/thumb/*.webp', { eager: true, import: 'default' });

/** Artwork and colours of the launch designs. Sections that show off a print use these even if it is not for sale. */
export const base = Object.fromEntries(seed.products.map((p) => [p.id, p]));
export const art = (id) => arts[`../assets/art/${id}.webp`];
export const thumb = (id) => thumbs[`../assets/thumb/${id}.webp`];

export let products = seed.products;
export let byId = base;
export let printed = products.filter((p) => p.art);
export let filters = ['All', ...seed.collections];
export let store = { checkout: 'test', methods: { cod: true, link: true }, shipping: {}, customPrice: { USD: 24, GBP: 18.5, EUR: 22, INR: 2249 }, storeName: 'Casentiq', email: '', phone: '', whatsapp: '', deliveryText: '', returnsText: '', notice: '' };
export let online = false;

/** Picture of a product: the one uploaded in the admin panel, or the launch photo */
export const shot = (id, view = 'a') => {
  const p = byId[id];
  return (view === 'b' ? p?.b || (p?.a ? p.a : null) : p?.a) || shots[`../assets/shots/${id}_${view}.webp`] || shots[`../assets/shots/${id}_a.webp`];
};

export async function loadStore() {
  try {
    const r = await fetch('/api/store', { signal: AbortSignal.timeout(4000) });
    if (!r.ok || !r.headers.get('content-type')?.includes('json')) return;
    const d = await r.json();
    products = d.products;
    byId = Object.fromEntries(products.map((p) => [p.id, p]));
    printed = products.filter((p) => p.art);
    filters = ['All', ...d.collections.filter((c) => products.some((p) => p.set === c))];
    store = { ...store, ...d.settings };
    online = true;
  } catch {
    /* no server: carry on with the built-in list */
  }
}
