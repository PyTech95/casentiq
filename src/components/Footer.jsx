import { useState } from 'react';
import { useShop } from '../lib/shop.jsx';
import { CurrencyPicker } from './Header.jsx';
import { FooterLogo } from './Logo.jsx';

export default function Footer() {
  const { goShop, say } = useShop();
  const [done, setDone] = useState(false);
  const soon = (t) => () => say(`${t} page comes with the full site`);
  return (
    <footer className="footer">
      <div className="wrap foot-top">
        <form className="news" onSubmit={(e) => { e.preventDefault(); setDone(true); }}>
          <label htmlFor="email">New prints, by email</label>
          {done ? <p role="status">Thanks. Sign-up switches on when the store goes live.</p> : <div><input id="email" type="email" required placeholder="you@example.com" autoComplete="email" /><button className="btn light">Sign up</button></div>}
        </form>
        <nav aria-label="Shop links"><h3>Shop</h3>{['Garden', 'Patterns', 'Holiday', 'Clear', 'Wallets', 'Screen protectors'].map((f) => <button key={f} onClick={() => goShop(f)}>{f}</button>)}</nav>
        <nav aria-label="Help links"><h3>Help</h3>{['Delivery', 'Returns', 'Track an order', 'Contact'].map((t) => <button key={t} onClick={soon(t)}>{t}</button>)}</nav>
        <div className="foot-cur"><h3>Prices in</h3><CurrencyPicker id="currency-foot" /></div>
      </div>
      <FooterLogo />
      <div className="wrap legal">
        <p>Demo store. Prices, stock and product details are samples until launch.</p>
        <p>iPhone and MagSafe are trademarks of Apple Inc. Galaxy is a trademark of Samsung. Pixel is a trademark of Google LLC. Casentiq is not affiliated with them.</p>
      </div>
    </footer>
  );
}
