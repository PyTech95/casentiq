import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useShop } from '../lib/shop.jsx';
import { currencies } from '../lib/money.js';
import { Bag, Close, Menu, Search } from './Icons.jsx';
import { HeaderLogo } from './Logo.jsx';

export function CurrencyPicker({ id = 'currency' }) {
  const { currency, setCurrency } = useShop();
  return (
    <label className="currency" htmlFor={id}>
      <span className="sr">Currency</span>
      <span aria-hidden="true" className="currency-mark">{currencies[currency].symbol}</span>
      <select id={id} value={currency} onChange={(e) => setCurrency(e.target.value)}>
        {Object.entries(currencies).map(([code, c]) => <option key={code} value={code}>{code} {c.label}</option>)}
      </select>
      <span aria-hidden="true">{currency}</span>
    </label>
  );
}

export default function Header() {
  const { panel, setPanel, count, goShop } = useShop();
  const [solid, setSolid] = useState(false);
  useEffect(() => {
    const on = () => setSolid(scrollY > 40);
    on();
    addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);
  const links = [
    ['Cases', () => goShop('All')],
    ['Wallets', () => goShop('Wallets')],
    ['Screen protectors', () => goShop('Screen protectors')],
    ['Design your own', () => { setPanel(null); requestAnimationFrame(() => document.getElementById('studio')?.scrollIntoView({ behavior: 'smooth' })); }],
  ];
  const open = panel === 'menu';
  return (
    <header className="header" data-solid={solid || open || undefined}>
      <div className="header-in">
        <button className="icon only-small" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setPanel(open ? null : 'menu')}>{open ? <Close /> : <Menu />}</button>
        <a href="#top" className="logo-link" aria-label="Casentiq, back to top"><HeaderLogo /></a>
        <nav className="nav" aria-label="Main">
          {links.map(([t, go]) => <button key={t} onClick={go}>{t}</button>)}
        </nav>
        <div className="header-tools">
          <CurrencyPicker />
          <button className="icon" aria-label="Search" onClick={() => setPanel('search')}><Search /></button>
          <button className="icon bag-button" id="bag-button" aria-label={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`} onClick={() => setPanel('bag')}>
            <Bag />
            <AnimatePresence mode="popLayout">
              {count > 0 && <motion.span key={count} className="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={{ type: 'spring', stiffness: 600, damping: 18 }}>{count}</motion.span>}
            </AnimatePresence>
          </button>
        </div>
      </div>
      <AnimatePresence>
        {open && (
          <motion.nav className="drop" aria-label="Menu" initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
            <div>{links.map(([t, go]) => <button key={t} onClick={go}>{t}</button>)}</div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
