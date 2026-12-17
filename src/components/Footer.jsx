import { useState } from 'react';
import { useShop } from '../lib/shop.jsx';
import { send } from '../lib/api.js';
import { filters, online, store } from '../data/products.js';
import { CurrencyPicker } from './Header.jsx';
import { FooterLogo } from './Logo.jsx';
import { PayMarks } from './Info.jsx';

export default function Footer() {
  const { goShop, setPanel } = useShop();
  const [done, setDone] = useState('');
  const join = async (e) => {
    e.preventDefault();
    const email = new FormData(e.currentTarget).get('email');
    try { await send('/api/subscribe', { email }); setDone('Thanks, you are on the list.'); } catch (x) { setDone(online ? x.message : 'Sign-up works on the live site.'); }
  };
  return (
    <footer className="footer">
      <div className="wrap foot-top">
        <form className="news" onSubmit={join}>
          <label htmlFor="email">New prints, by email</label>
          {done ? <p role="status">{done}</p> : <div><input id="email" name="email" type="email" required placeholder="you@example.com" autoComplete="email" /><button className="btn light">Sign up</button></div>}
        </form>
        <nav aria-label="Shop links"><h3>Shop</h3>{filters.slice(1, 8).map((f) => <button key={f} onClick={() => goShop(f)}>{f}</button>)}</nav>
        <nav aria-label="Help links"><h3>Help</h3>{[['Shipping and delivery', 'delivery'], ['Returns and refunds', 'returns'], ['Free shipping and offers', 'offers'], ['Size guide', 'size'], ['Ways to pay', 'payments'], ['Track an order', 'track'], ['Contact', 'contact']].map(([t, p]) => <button key={t} onClick={() => setPanel(p)}>{t}</button>)}</nav>
        <div className="foot-cur"><h3>Prices in</h3><CurrencyPicker id="currency-foot" /><h3>We accept</h3><PayMarks /></div>
      </div>
      <FooterLogo />
      <div className="wrap legal">
        {store.checkout === 'test' && <p>Preview store. Prices, stock and product details are samples until launch, and no payment is taken.</p>}
        <p>iPhone and MagSafe are trademarks of Apple Inc. Galaxy is a trademark of Samsung. Pixel is a trademark of Google LLC. Casentiq is not affiliated with them.</p>
      </div>
    </footer>
  );
}
