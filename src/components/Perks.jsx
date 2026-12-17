import { useShop } from '../lib/shop.jsx';
import { store } from '../data/products.js';
import { format } from '../lib/money.js';

export default function Perks() {
  const { currency, setPanel } = useShop();
  const r = store.shipping?.[currency], tier = store.multibuy?.[0];
  const items = [
    ['offers', r?.rate === 0 ? 'Free shipping' : r?.freeOver != null ? `Free shipping over ${format(r.freeOver, currency)}` : 'Tracked shipping', 'India 3–6 days, worldwide 7–12'],
    ['offers', tier ? `Buy ${tier.qty}, save ${tier.percent}%` : 'Multi-buy offers', (store.multibuy ?? [])[1] ? `Buy ${store.multibuy[1].qty}, save ${store.multibuy[1].percent}%` : 'On everything in your bag'],
    ['returns', `${store.returnDays ?? 7}-day easy returns`, 'Damaged on arrival? Free replacement'],
    ['payments', 'Secure payment', 'Cards, UPI, net banking, COD in India'],
  ];
  return (
    <section className="perks" aria-label="Shipping, offers and returns">
      <ul className="wrap">{items.map(([go, t, s]) => <li key={t}><button onClick={() => setPanel(go)}><strong>{t}</strong><span>{s}</span></button></li>)}</ul>
    </section>
  );
}
