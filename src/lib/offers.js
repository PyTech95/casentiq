// Automatic offers, worked out from what is in the bag. Shared by the shop and the server, so the bag,
// the checkout and the saved order always agree. `store` holds only the offers that are switched on.
//   freebies: [{ buy, free }]    buy 2, get 1 free: of every 3 items, 1 is free (always the cheapest ones)
//   multibuy: [{ qty, percent }] buy 3 or more, save 15% on the whole bag

export const freebieLabel = (o) => `Buy ${o.buy}, get ${o.free} free`;

/** How many of n items are free. A part-filled last group counts once the paid items are in it. */
export const freeCount = (o, n) => Math.floor(n / (o.buy + o.free)) * o.free + Math.max(0, (n % (o.buy + o.free)) - o.buy);

/** Best single offer for lines of { price (in cents), qty }. Offers never add up. */
export function bestOffer(lines, store) {
  const units = lines.flatMap((l) => Array(l.qty).fill(l.price)).sort((a, b) => a - b);
  const subtotal = units.reduce((n, p) => n + p, 0);
  const found = [
    ...(store.freebies ?? []).map((o) => ({ label: freebieLabel(o), discount: units.slice(0, freeCount(o, units.length)).reduce((n, p) => n + p, 0) })),
    ...(store.multibuy ?? []).filter((t) => units.length >= t.qty).map((t) => ({ label: `Buy ${t.qty}+, save ${t.percent}%`, discount: Math.round((subtotal * t.percent) / 100) })),
  ];
  const best = found.reduce((a, b) => (b.discount > a.discount ? b : a), { label: null, discount: 0 });
  return { subtotal, count: units.length, ...best };
}

/** True when one more item in the bag would make another item free */
export const oneMoreIsFree = (n, store) => n > 0 && (store.freebies ?? []).some((o) => freeCount(o, n + 1) > freeCount(o, n));

/** The offers that are on, in words */
export const offerTexts = (store) => [
  ...(store.freebies ?? []).map((o) => `${freebieLabel(o)}. The cheapest ${o.free === 1 ? 'one is' : 'ones are'} free.`),
  ...(store.multibuy ?? []).map((t, i, list) => `Buy ${t.qty}${i === list.length - 1 ? ' or more' : ''}, save ${t.percent}% on the whole bag.`),
];
