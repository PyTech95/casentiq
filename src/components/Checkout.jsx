import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useShop } from '../lib/shop.jsx';
import { useDialog } from '../lib/hooks.js';
import { send } from '../lib/api.js';
import { online, store } from '../data/products.js';
import { CurrencyPicker } from './Header.jsx';
import { Close } from './Icons.jsx';

const countries = ['United States', 'India', 'United Kingdom', 'Australia', 'Austria', 'Belgium', 'Canada', 'Denmark', 'Finland', 'France', 'Germany', 'Ireland', 'Italy', 'Netherlands', 'New Zealand', 'Norway', 'Poland', 'Portugal', 'Singapore', 'Spain', 'Sweden', 'Switzerland', 'United Arab Emirates'];
const methods = { cod: ['Cash on delivery', 'Pay the courier when it arrives'], link: ['Payment link', 'We send you a link after checking your order'] };
const F = ({ label, name, wide, ...p }) => <label className={`field ${wide ? 'wide-field' : ''}`}><span>{label}</span><input name={name} {...p} /></label>;

export default function Checkout() {
  const { bag, count, currency, cents, setPanel, clearBag } = useShop();
  const close = () => setPanel(null);
  const ref = useDialog(true, close);
  const open = Object.keys(methods).filter((m) => store.methods[m]);
  const [method, setMethod] = useState(open[0]);
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState('');
  const [sum, setSum] = useState(null);
  const [error, setError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const ticket = useRef(0);
  const items = bag.map((x) => ({ id: x.id, name: x.name, note: x.note, qty: x.qty, custom: x.custom }));
  const key = JSON.stringify([items, currency, applied]);

  useEffect(() => {
    if (!online || !items.length || done) return;
    const t = ++ticket.current;
    send('/api/quote', { items, currency, discount: applied }).then(
      (q) => { if (t === ticket.current) { setSum(q); setError(''); } },
      (e) => { if (t !== ticket.current) return; if (applied) { setApplied(''); setCodeError(e.message); } else setError(e.message); }
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const place = async (e) => {
    e.preventDefault();
    if (busy) return;
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true); setError('');
    try {
      const r = await send('/api/checkout', {
        items, currency, discount: applied, method, note: f.note, website: f.website,
        customer: { name: f.name, email: f.email, phone: f.phone },
        address: { line1: f.line1, line2: f.line2, city: f.city, region: f.region, postcode: f.postcode, country: f.country },
      });
      setDone({ ...r, email: f.email }); clearBag(); ref.current?.scrollTo(0, 0);
    } catch (x) { setError(x.message); }
    setBusy(false);
  };

  return (
    <div className="over">
      <motion.div className="checkout" role="dialog" aria-modal="true" aria-label="Checkout" tabIndex={-1} ref={ref} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>
        <header><h2>{done ? 'Thank you' : 'Checkout'}</h2><button className="icon" aria-label="Close checkout" onClick={close}><Close /></button></header>
        {done ? (
          <div className="thanks">
            <p className="big-line">Your order number is <strong>{done.number}</strong>.</p>
            <p>{done.test ? 'This was a test order: no payment is taken and nothing will be sent.' : method === 'link' ? 'We will check your order and send a payment link to your email.' : 'Please keep the exact amount ready for the courier.'}</p>
            <p>Total: <span className="price">{cents(done.total, done.currency)}</span>{done.shipping == null && ', delivery charge to be confirmed'}</p>
            <p>You can follow it any time under “Track an order” with this number and {done.email}.</p>
            <div className="row"><button className="btn" onClick={() => setPanel('track')}>Track an order</button><button className="btn ghost" onClick={close}>Keep looking</button></div>
          </div>
        ) : !count ? (
          <div className="thanks"><p className="big-line">Your bag is empty.</p><button className="btn" onClick={close}>Find a case</button></div>
        ) : (
          <form className="checkout-grid" onSubmit={place}>
            <div className="checkout-form">
              {store.checkout === 'test' && <p className="test-note">Test checkout. You can place an order to try it: no payment is taken and nothing is sent.</p>}
              {!online && <p className="test-note">Ordering works on the live site.</p>}
              <h3>Contact</h3>
              <div className="fields"><F label="Full name" name="name" autoComplete="name" required maxLength={100} /><F label="Phone" name="phone" type="tel" autoComplete="tel" required maxLength={30} /><F wide label="Email" name="email" type="email" autoComplete="email" required maxLength={160} /></div>
              <h3>Delivery address</h3>
              <div className="fields">
                <label className="field wide-field"><span>Country</span><select name="country" autoComplete="country-name" defaultValue={{ INR: 'India', GBP: 'United Kingdom' }[currency] ?? (currency === 'EUR' ? 'Germany' : 'United States')}>{countries.map((c) => <option key={c}>{c}</option>)}</select></label>
                <F wide label="Address" name="line1" autoComplete="address-line1" required maxLength={160} /><F wide label="Flat, floor or landmark (optional)" name="line2" autoComplete="address-line2" maxLength={160} />
                <F label="City" name="city" autoComplete="address-level2" required maxLength={80} /><F label="State or region" name="region" autoComplete="address-level1" maxLength={80} /><F label="Postcode, ZIP or PIN" name="postcode" autoComplete="postal-code" required maxLength={20} />
              </div>
              <h3>Payment</h3>
              <div className="pay">{open.map((m) => <label key={m} data-on={m === method || undefined}><input type="radio" name="pay" checked={m === method} onChange={() => setMethod(m)} /><span><strong>{methods[m][0]}</strong>{methods[m][1]}</span></label>)}</div>
              <label className="field"><span>Note for us (optional)</span><textarea name="note" rows="2" maxLength={500} /></label>
              <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            </div>
            <aside className="checkout-sum">
              <div className="sum-head"><h3>{count} {count === 1 ? 'item' : 'items'}</h3><CurrencyPicker id="currency-checkout" /></div>
              <ul>{bag.map((x) => <li key={x.key}><span className="line-img" style={{ background: x.bg }}><img src={x.image} alt="" /></span><span><strong>{x.name}</strong>{x.note}<br />Qty {x.qty}</span><span className="price">{cents(Math.round((x.prices[currency] ?? 0) * 100) * x.qty)}</span></li>)}</ul>
              <div className="code"><input aria-label="Discount code" placeholder="Discount code" value={code} maxLength={24} onChange={(e) => { setCode(e.target.value); setCodeError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setApplied(code.trim()); } }} /><button type="button" className="btn small ghost" disabled={!code.trim()} onClick={() => setApplied(code.trim())}>Apply</button></div>
              {codeError && <p className="form-error" role="alert">{codeError}</p>}
              <dl>
                <div><dt>Subtotal</dt><dd className="price">{sum ? cents(sum.subtotal, sum.currency) : '…'}</dd></div>
                {sum?.discount > 0 && <div><dt>Discount {sum.code}</dt><dd className="price">−{cents(sum.discount, sum.currency)}</dd></div>}
                <div><dt>Delivery</dt><dd>{!sum ? '…' : sum.shipping == null ? 'To be confirmed' : sum.shipping === 0 ? 'Free' : <span className="price">{cents(sum.shipping, sum.currency)}</span>}</dd></div>
                <div className="grand"><dt>Total</dt><dd className="price big">{sum ? cents(sum.total, sum.currency) : '…'}</dd></div>
              </dl>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="btn wide" disabled={busy || !online || !sum}>{busy ? 'Placing your order…' : 'Place order'}</button>
            </aside>
          </form>
        )}
      </motion.div>
    </div>
  );
}
