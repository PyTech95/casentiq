import { useState } from 'react';
import { useShop } from '../lib/shop.jsx';
import { send } from '../lib/api.js';
import { filters, online, store } from '../data/products.js';
import { CurrencyPicker } from './Header.jsx';
import { FooterLogo } from './Logo.jsx';
import { PayMarks } from './Info.jsx';

const icons = {
  drop: <><path d="M20 4l13 5v10c0 9-6 15-13 17C13 34 7 28 7 19V9l13-5z" /><path d="M14 20l4 4 8-8" /></>,
  mag: <><circle cx="20" cy="20" r="12" /><circle cx="20" cy="20" r="5" /><path d="M20 32v5" /></>,
  lip: <><rect x="10" y="4" width="20" height="32" rx="5" /><path d="M6 10v20M34 10v20" /></>,
  truck: <><path d="M3 10h22v18H3zM25 16h7l5 6v6H25z" /><circle cx="11" cy="30" r="3" /><circle cx="30" cy="30" r="3" /></>,
};
const feats = [
  ['drop', 'Drop protection', 'Air-cushion corners and a raised bezel protect screen and lenses.'],
  ['mag', 'MagSafe ready', 'Strong built-in magnets for chargers, wallets and car mounts.'],
  ['lip', 'Slim, precise fit', 'Cut for each model, with clicky buttons and open ports.'],
  ['truck', 'Fast local shipping', 'Dispatched promptly, with reliable tracking on every order.'],
];

export default function Footer() {
  const { goShop, setPanel } = useShop();
  const [done, setDone] = useState('');
  const join = async (e) => {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get('email');
    try { await send('/api/subscribe', { email }); setDone('Thanks, you are on the list.'); } catch (x) { setDone(online ? x.message : 'Sign-up works on the live site.'); }
  };
  return (
    <>
      <section className="feats-band" aria-label="Why Casentiq">
        <ul className="wrap feats">{feats.map(([i, h, t]) => <li key={h}><svg viewBox="0 0 40 40" aria-hidden="true">{icons[i]}</svg><h3>{h}</h3><p>{t}</p></li>)}</ul>
      </section>
      <section className="drop-band" aria-labelledby="drop-title">
        <div className="wrap">
          <div><h2 id="drop-title">Be first to the next drop</h2><p>New colourways, restocks and member-only offers.</p></div>
          {done ? <p role="status" className="drop-done">{done}</p> : (
            <form onSubmit={join}><input name="email" type="email" required placeholder="Your email address" aria-label="Email address" autoComplete="email" /><button className="btn">Subscribe</button></form>
          )}
        </div>
      </section>
      <footer className="footer">
        <div className="wrap foot-top">
          <div className="foot-brand"><FooterLogo /><p>Premium phone cases designed to protect what you carry and show who you are.</p></div>
          <nav aria-label="Shop links"><h3>Shop</h3><button onClick={() => goShop('All')}>All cases</button>{filters.slice(1, 7).map((f) => <button key={f} onClick={() => goShop(f)}>{f}</button>)}<a href="#studio">Design your own</a></nav>
          <nav aria-label="Help links"><h3>Help</h3>{[['Contact us', 'contact'], ['Shipping', 'delivery'], ['Returns', 'returns'], ['Offers', 'offers'], ['Size guide', 'size'], ['Track an order', 'track']].map(([t, p]) => <button key={t} onClick={() => setPanel(p)}>{t}</button>)}</nav>
          <div className="foot-cur"><h3>Prices in</h3><CurrencyPicker id="currency-foot" /><h3>Ways to pay</h3><button className="foot-link" onClick={() => setPanel('payments')}>Payment options</button></div>
        </div>
        <div className="wrap foot-base">
          <p>© {new Date().getFullYear()} Casentiq. All rights reserved.</p>
          <PayMarks />
        </div>
        <div className="wrap legal">
          {store.checkout === 'test' && <p>Preview store. Prices, stock and product details are samples until launch, and no payment is taken.</p>}
          <p>iPhone and MagSafe are trademarks of Apple Inc. Galaxy is a trademark of Samsung. Pixel is a trademark of Google LLC. Casentiq is not affiliated with them.</p>
        </div>
      </footer>
    </>
  );
}
