import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { useShop } from '../lib/shop.jsx';
import { useDialog } from '../lib/hooks.js';
import { send } from '../lib/api.js';
import { online, store } from '../data/products.js';
import { CurrencyPicker } from './Header.jsx';
import { amount } from '../lib/money.js';
import { Close } from './Icons.jsx';

import { cityList, countries, dialCodes, postcodeRule, regions } from '../data/geo.js';
import { PayMarks } from './Info.jsx';

const methods = {
  online: ['Pay online now', 'Card, UPI, net banking or wallet, through Razorpay'],
  cod: ['Cash on delivery', 'Pay the courier when it arrives. India only.'],
  link: ['Payment link', 'We check your order and email you a secure link to pay'],
};
const Req = () => <b className="req" aria-hidden="true">*</b>;
const F = ({ label, name, wide, required, hint, ...p }) => <label className={`field ${wide ? 'wide-field' : ''}`}><span>{label}{required && <Req />}</span><input name={name} required={required} {...p} />{hint && <small>{hint}</small>}</label>;
const homeCountry = { INR: 'IN', GBP: 'GB', AUD: 'AU', EUR: 'DE', USD: 'US' };
let razorpay;
const loadRazorpay = () => (razorpay ??= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = () => ok(window.Razorpay); s.onerror = () => { razorpay = null; no(new Error('The payment window could not open. Check your connection and try again.')); }; document.head.appendChild(s); }));

function Address({ country, setCountry }) {
  const [region, setRegion] = useState('');
  const [zip, setZip] = useState('');
  const [zipError, setZipError] = useState('');
  const [rLabel, rNeeded, rList] = regions[country] ?? ['State or region', false, null];
  const [zLabel, zRule, zEx] = postcodeRule(country);
  const towns = cityList(country, region || undefined);
  const check = (v) => {
    const bad = zRule && v && !zRule.test(v.trim());
    setZipError(bad ? `Enter a valid ${zLabel}${zEx ? `, such as ${zEx}` : ''}.` : '');
    return bad;
  };
  return (
    <div className="fields">
      <label className="field wide-field"><span>Country<Req /></span><select name="country" required autoComplete="country" value={country} onChange={(e) => { setCountry(e.target.value); setRegion(''); setZip(''); setZipError(''); }}>{countries.map(([c, n]) => <option key={c} value={c}>{n}</option>)}</select></label>
      <F wide label="House number and street" name="line1" autoComplete="address-line1" required maxLength={160} />
      <F wide label="Flat, floor or landmark (optional)" name="line2" autoComplete="address-line2" maxLength={160} />
      {rList ? (
        <label className="field"><span>{rLabel}{rNeeded && <Req />}</span><select name="region" required={rNeeded} autoComplete="address-level1" value={region} onChange={(e) => setRegion(e.target.value)}><option value="">Choose…</option>{rList.map((r) => <option key={r}>{r}</option>)}</select></label>
      ) : <F label="State or region (optional)" name="region" autoComplete="address-level1" maxLength={80} />}
      <label className="field"><span>City or town<Req /></span><input name="city" list="city-list" required autoComplete="address-level2" maxLength={80} placeholder={towns.length ? 'Pick or type' : ''} /><datalist id="city-list">{towns.map((c) => <option key={c} value={c} />)}</datalist></label>
      <label className="field"><span>{zLabel}{zRule && <Req />}</span><input name="postcode" required={!!zRule} autoComplete="postal-code" maxLength={12} value={zip} placeholder={zEx} inputMode={/^[\d -]+$/.test(zEx) ? 'numeric' : 'text'} aria-invalid={!!zipError || undefined}
        onChange={(e) => { setZip(e.target.value); if (zipError) check(e.target.value); }} onBlur={(e) => check(e.target.value)}
        onInvalid={(e) => { check(e.target.value); e.target.setCustomValidity(''); }} pattern={zRule ? zRule.source : undefined} title={zRule ? `${zLabel}${zEx ? `, such as ${zEx}` : ''}` : undefined} />{zipError && <small className="form-error">{zipError}</small>}</label>
      <input type="hidden" name="dial" value={dialCodes[country] ?? ''} />
    </div>
  );
}

export default function Checkout() {
  const { bag, count, currency, cents, setPanel, clearBag } = useShop();
  const close = () => setPanel(null);
  const ref = useDialog(true, close);
  const [country, setCountry] = useState(homeCountry[currency] ?? 'US');
  const open = Object.keys(methods).filter((m) => store.methods[m] && (m !== 'cod' || country === 'IN'));
  const [picked, setMethod] = useState(null);
  const method = open.includes(picked) ? picked : open[0];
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
    const phone = f.phone.trim().startsWith('+') || !f.dial ? f.phone : `${f.dial} ${f.phone}`;
    setBusy(true); setError('');
    try {
      const r = await send('/api/checkout', {
        items, currency, discount: applied, method, note: f.note, website: f.website,
        customer: { name: f.name, email: f.email, phone },
        address: { line1: f.line1, line2: f.line2, city: f.city, region: f.region, postcode: f.postcode, country: f.country },
      });
      if (r.pay) {
        const Razorpay = await loadRazorpay();
        await new Promise((ok, no) => {
          const w = new Razorpay({
            key: r.pay.key, order_id: r.pay.order, amount: r.pay.amount, currency: r.pay.currency, name: r.pay.name, description: `Order ${r.number}`, prefill: r.pay.prefill, theme: { color: '#1c1c21' },
            handler: (res) => send('/api/pay/verify', { number: r.number, ...res }).then(ok, no),
            modal: { ondismiss: () => no(new Error(`Your order ${r.number} is saved but not paid yet. Press Place order to try again, or contact us.`)) },
          });
          w.on('payment.failed', (x) => no(new Error(x?.error?.description || 'The payment did not go through. Please try again.')));
          w.open();
        });
        r.paid = true;
      }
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
            <p>{done.test ? 'This was a test order: no payment is taken and nothing will be sent.' : done.paid ? 'Your payment went through. We will email you when your order is on its way.' : method === 'link' ? 'We will check your order and send a payment link to your email.' : 'Please keep the exact amount ready for the courier.'}</p>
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
              <p className="small-print">Fields marked <Req /> are needed to deliver your order.</p>
              <h3>Contact</h3>
              <div className="fields"><F label="Full name" name="name" autoComplete="name" required maxLength={100} /><F label="Mobile number" name="phone" type="tel" autoComplete="tel" required minLength={7} maxLength={30} hint="For the courier. Add the country code if it is not your delivery country's." /><F wide label="Email" name="email" type="email" autoComplete="email" required maxLength={160} hint="We send your order confirmation and tracking here." /></div>
              <h3>Delivery address</h3>
              <Address country={country} setCountry={setCountry} />
              <h3>Payment</h3>
              <PayMarks />
              <div className="pay">{open.map((m) => <label key={m} data-on={m === method || undefined}><input type="radio" name="pay" checked={m === method} onChange={() => setMethod(m)} /><span><strong>{methods[m][0]}</strong>{methods[m][1]}</span></label>)}</div>
              <label className="field"><span>Note for us (optional)</span><textarea name="note" rows="2" maxLength={500} /></label>
              <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
            </div>
            <aside className="checkout-sum">
              <div className="sum-head"><h3>{count} {count === 1 ? 'item' : 'items'}</h3><CurrencyPicker id="currency-checkout" /></div>
              <ul>{bag.map((x) => <li key={x.key}><span className="line-img" style={{ background: x.bg }}><img src={x.image} alt="" /></span><span><strong>{x.name}</strong>{x.note}<br />Qty {x.qty}</span><span className="price">{cents(Math.round(amount(x.prices, currency) * 100) * x.qty)}</span></li>)}</ul>
              <div className="code"><input aria-label="Discount code" placeholder="Discount code" value={code} maxLength={24} onChange={(e) => { setCode(e.target.value); setCodeError(''); }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); setApplied(code.trim()); } }} /><button type="button" className="btn small ghost" disabled={!code.trim()} onClick={() => setApplied(code.trim())}>Apply</button></div>
              {codeError && <p className="form-error" role="alert">{codeError}</p>}
              <dl>
                <div><dt>Subtotal</dt><dd className="price">{sum ? cents(sum.subtotal, sum.currency) : '…'}</dd></div>
                {sum?.discount > 0 && <div><dt>{sum.code ? `Discount ${sum.code}` : sum.offer}</dt><dd className="price">−{cents(sum.discount, sum.currency)}</dd></div>}
                <div><dt>Delivery</dt><dd>{!sum ? '…' : sum.shipping == null ? 'To be confirmed' : sum.shipping === 0 ? 'Free' : <span className="price">{cents(sum.shipping, sum.currency)}</span>}</dd></div>
                <div className="grand"><dt>Total</dt><dd className="price big">{sum ? cents(sum.total, sum.currency) : '…'}</dd></div>
              </dl>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button className="btn wide" disabled={busy || !online || !sum}>{busy ? 'Placing your order…' : method === 'online' ? 'Place order and pay' : 'Place order'}</button>
            </aside>
          </form>
        )}
      </motion.div>
    </div>
  );
}
