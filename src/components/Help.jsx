import { useState } from 'react';
import { motion } from 'motion/react';
import { useShop } from '../lib/shop.jsx';
import { useDialog } from '../lib/hooks.js';
import { send } from '../lib/api.js';
import { online, store } from '../data/products.js';
import { Close } from './Icons.jsx';

export function Panel({ title, children }) {
  const { setPanel } = useShop();
  const close = () => setPanel(null);
  const ref = useDialog(true, close);
  return (
    <div className="over">
      <motion.div className="scrim" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.aside className="drawer help" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.42, ease: [0.2, 0.8, 0.2, 1] }}>
        <header><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><Close /></button></header>
        <div className="help-body">{children}</div>
      </motion.aside>
    </div>
  );
}

export function Contact() {
  const [state, setState] = useState({});
  const go = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState({ busy: true });
    try { await send('/api/inquiry', f); setState({ done: f.email }); } catch (x) { setState({ error: online ? x.message : 'Messages can be sent from the live site.' }); }
  };
  const wa = store.whatsapp.replace(/\D/g, '');
  if (state.done) return <Panel title="Message sent"><p className="big-line">Thanks. We will write back to {state.done}.</p></Panel>;
  return (
    <Panel title="Contact us">
      {(store.email || store.phone || wa) && <ul className="reach">{store.email && <li><a href={`mailto:${store.email}`}>{store.email}</a></li>}{store.phone && <li><a href={`tel:${store.phone}`}>{store.phone}</a></li>}{wa && <li><a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a></li>}</ul>}
      <form className="stack" onSubmit={go}>
        <label className="field"><span>Your name</span><input name="name" required autoComplete="name" maxLength={100} /></label>
        <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" maxLength={160} /></label>
        <label className="field"><span>Phone (optional)</span><input name="phone" type="tel" autoComplete="tel" maxLength={30} /></label>
        <label className="field"><span>What is it about?</span><select name="topic"><option>A product</option><option>My order</option><option>Bulk or business order</option><option>A custom design</option><option>Something else</option></select></label>
        <label className="field"><span>Order number (optional)</span><input name="order" placeholder="CQ1001" maxLength={20} /></label>
        <label className="field"><span>Message</span><textarea name="message" rows="5" required maxLength={3000} /></label>
        <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <button className="btn" disabled={state.busy}>{state.busy ? 'Sending…' : 'Send message'}</button>
      </form>
    </Panel>
  );
}

const steps = [['unfulfilled', 'Order received'], ['packed', 'Packed'], ['shipped', 'On its way'], ['delivered', 'Delivered']];
export function Track() {
  const [state, setState] = useState({});
  const go = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState({ busy: true });
    try { setState({ o: await send('/api/track', f) }); } catch (x) { setState({ error: online ? x.message : 'Tracking works on the live site.' }); }
  };
  const { o } = state, at = o && steps.findIndex(([k]) => k === o.fulfilment), s = o?.shipment;
  const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return (
    <Panel title="Track an order">
      <form className="stack" onSubmit={go}>
        <label className="field"><span>Order number</span><input name="number" required placeholder="CQ1001" maxLength={20} /></label>
        <label className="field"><span>Email used for the order</span><input name="email" type="email" required autoComplete="email" maxLength={160} /></label>
        {state.error && <p className="form-error" role="alert">{state.error}</p>}
        <button className="btn" disabled={state.busy}>{state.busy ? 'Looking…' : 'Find my order'}</button>
      </form>
      {o && (
        <div className="tracked" role="status">
          <h3>{o.number}, placed {day(o.created)}</h3>
          {o.cancelled ? <p>This order was cancelled.</p> : o.fulfilment === 'returned' ? <p>This order was returned.</p> : <ol>{steps.map(([k, t], i) => <li key={k} data-done={i <= at || undefined}>{t}</li>)}</ol>}
          {s && <p>{s.courier}{s.tracking && <>, tracking number <strong>{s.tracking}</strong></>}{s.eta && o.fulfilment !== 'delivered' && <>. Expected {day(s.eta)}</>}.</p>}
          {s?.url && <a className="btn small" href={s.url} target="_blank" rel="noreferrer">See it on the courier’s site</a>}
          <ul>{o.items.map((i, n) => <li key={n}>{i.qty} × {i.name}{i.variant && `, ${i.variant}`}</li>)}</ul>
        </div>
      )}
    </Panel>
  );
}

export function Policy({ which }) {
  const { setPanel } = useShop();
  const text = which === 'delivery' ? store.deliveryText : store.returnsText;
  return (
    <Panel title={which === 'delivery' ? 'Delivery' : 'Returns'}>
      {text ? <p className="policy">{text}</p> : <><p className="policy">We are still writing this page. Send us a message and we will answer your question directly.</p><button className="btn" onClick={() => setPanel('contact')}>Contact us</button></>}
    </Panel>
  );
}

/** While stock is on its way: checkout only asks for an email address, and keeps what was in the bag */
export function OutOfStock() {
  const { setPanel, bag, currency } = useShop();
  const close = () => setPanel(null);
  const ref = useDialog(true, close);
  const [state, setState] = useState({});
  const w = store.waitlist ?? {};
  const go = async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    setState({ busy: true });
    try {
      await send('/api/waitlist', { ...f, currency, items: bag.map((x) => ({ id: x.id, name: x.name, note: x.note, qty: x.qty })) });
      setState({ done: f.email });
    } catch (x) { setState({ error: online ? x.message : 'This works on the live site.' }); }
  };
  return (
    <div className="over centre">
      <motion.div className="scrim" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div className="notice-box" role="dialog" aria-modal="true" aria-labelledby="oos-title" tabIndex={-1} ref={ref} initial={{ opacity: 0, y: 24, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16 }} transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}>
        <button className="icon notice-close" aria-label="Close" onClick={close}><Close /></button>
        {state.done ? (
          <>
            <h2 id="oos-title">Thank you</h2>
            <p>We will email {state.done} as soon as your items are back in stock.</p>
            <button className="btn wide" onClick={close}>Keep browsing</button>
          </>
        ) : (
          <form onSubmit={go}>
            <h2 id="oos-title">{w.title || 'We are currently out of stock.'}</h2>
            <p>{w.text || 'Kindly leave your email address, and we’ll notify you as soon as the product is back in stock. Thank you for your patience!'}</p>
            <label className="field"><span>Email address</span><input name="email" type="email" required autoComplete="email" maxLength={160} placeholder="you@example.com" autoFocus /></label>
            <input name="website" tabIndex={-1} autoComplete="off" className="trap" aria-hidden="true" />
            {state.error && <p className="form-error" role="alert">{state.error}</p>}
            <button className="btn wide" disabled={state.busy}>{state.busy ? 'Sending…' : 'Notify me'}</button>
          </form>
        )}
      </motion.div>
    </div>
  );
}
