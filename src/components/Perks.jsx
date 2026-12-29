import { useShop } from '../lib/shop.jsx';
import { store } from '../data/products.js';
import { format } from '../lib/money.js';
import { freebieLabel } from '../lib/offers.js';

export default function Perks() {
  const { currency, setPanel } = useShop();
  const r = store.shipping?.[currency];
  const [first, second] = [...(store.freebies ?? []).map(freebieLabel), ...(store.multibuy ?? []).map((t, i, list) => `Buy ${t.qty}${list.length > 1 && i === list.length - 1 ? ' or more' : ''}, save ${t.percent}%`)];
  const items = [
    ['offers', r?.rate === 0 ? 'Free shipping' : r?.freeOver != null ? `Free shipping over ${format(r.freeOver, currency)}` : 'Tracked shipping', ''],
    first ? ['offers', first, second ?? 'Mix any cases you like'] : ['delivery', 'Delivery in 5 to 7 days', 'With tracking'],
    ['returns', `${store.returnDays ?? 7}-day easy returns`, 'Damaged on arrival? Free replacement'],
    ['payments', 'Secure payment', 'Cards and net banking'],
  ];
  return (
    <section className="perks" aria-label="Shipping, offers and returns">
      <ul className="wrap">{items.map(([go, t, s]) => <li key={t}><button onClick={() => setPanel(go)}><strong>{t}</strong>{s && <span>{s}</span>}</button></li>)}</ul>
    </section>
  );
}
