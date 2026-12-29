import { useState } from 'react';
import { freebieLabel } from '../lib/offers.js';
import { del, post, put } from './api.js';
import { Btn, CURRENCIES, Card, Check, Field, Loading, Page, Pill, Sure, useAction, useLoad, useUnsaved, when } from './ui.jsx';

export default function Settings({ user }) {
  const owner = user.role === 'owner';
  return <Page title="Settings" narrow>{owner && <Store />}{owner && <Staff />}<Password /></Page>;
}

function Store() {
  const { data, error, load, set: put_ } = useLoad('/settings');
  const [edit, setEdit] = useState({}), [busy, act] = useAction();
  const dirty = Object.keys(edit).length > 0;
  useUnsaved(dirty);
  if (!data) return <Loading error={error} retry={load} />;
  const s = { ...data.settings, ...edit }, set = (d) => setEdit((v) => ({ ...v, ...d }));
  const save = async (e) => { e.preventDefault(); const r = await act(() => put('/settings', edit), 'Settings saved'); if (r) { put_({ ...data, settings: r.settings }); setEdit({}); } };
  const ship = (c, k, v) => set({ shipping: { ...s.shipping, [c]: { ...s.shipping[c], [k]: v } } });
  const free = (i, d) => set({ freebies: s.freebies.map((x, j) => (j === i ? { ...x, ...d } : x)) });
  return (
    <form onSubmit={save}>
      <Card title="Out of stock sign-up">
        <Check label="Ask for an email address instead of taking orders" hint="When a shopper goes to checkout, they see this message and can leave their email address. Nothing else is asked. The emails and what was in their bag are listed under Waiting list." checked={s.waitlist.on} onChange={(e) => set({ waitlist: { ...s.waitlist, on: e.target.checked } })} />
        <Field label="Heading" value={s.waitlist.title} maxLength={120} required onChange={(e) => set({ waitlist: { ...s.waitlist, title: e.target.value } })} />
        <Field label="Message" as="textarea" rows={3} value={s.waitlist.text} maxLength={600} required onChange={(e) => set({ waitlist: { ...s.waitlist, text: e.target.value } })} />
      </Card>
      <Card title="Checkout">
        <fieldset className="choices"><legend className="sr">Checkout</legend>{[['test', 'Test mode', 'Shoppers can try the checkout. Orders are marked as tests and stock does not change.'], ['live', 'Live', 'Real orders. Switch this on when prices, stock and delivery are right.'], ['off', 'Closed', 'The shop can be seen, but nobody can order.']].map(([k, t, d]) => <label key={k} data-on={s.checkout === k || undefined}><input type="radio" name="checkout" checked={s.checkout === k} onChange={() => set({ checkout: k })} /><span><strong>{t}</strong>{d}</span></label>)}</fieldset>
        <h3>Ways to pay</h3>
        <Check label="Pay online with Razorpay" hint={s.razorpay.keyId && (s.razorpay.saved || s.razorpay.keySecret) ? 'Cards, UPI, net banking and wallets. Needs the keys below.' : 'Add your Razorpay keys below to switch this on.'} checked={s.methods.online} disabled={!s.razorpay.keyId || !(s.razorpay.saved || s.razorpay.keySecret)} onChange={(e) => set({ methods: { ...s.methods, online: e.target.checked } })} />
        <Check label="Cash on delivery" hint="Only offered for addresses in India." checked={s.methods.cod} onChange={(e) => set({ methods: { ...s.methods, cod: e.target.checked } })} />
        <Check label="Payment link" hint="You send the customer a link yourself after checking the order." checked={s.methods.link} onChange={(e) => set({ methods: { ...s.methods, link: e.target.checked } })} />
        {data.tests > 0 && <p className="row"><span>{data.tests} test {data.tests === 1 ? 'order' : 'orders'} saved.</span><Sure ask="Yes, delete all test orders" onYes={async () => { if (await act(() => del('/orders/tests'), 'Test orders deleted')) load(); }}>Delete test orders</Sure></p>}
      </Card>
      <Card title="Online payments (Razorpay)">
        <p className="muted">In Razorpay, open Account and Settings, then API Keys, and generate a key. Use the test key first: test payments go through without real money. For dollars, pounds, euros and Australian dollars, ask Razorpay to turn on International Payments.</p>
        <div className="cols"><Field label="Key ID" value={s.razorpay.keyId} placeholder="rzp_live_…" autoComplete="off" onChange={(e) => set({ razorpay: { ...s.razorpay, keyId: e.target.value.trim() } })} /><Field label="Key secret" type="password" autoComplete="new-password" value={s.razorpay.keySecret} placeholder={s.razorpay.saved ? 'Saved. Type a new one to change it.' : ''} onChange={(e) => set({ razorpay: { ...s.razorpay, keySecret: e.target.value.trim() } })} /></div>
      </Card>
      <Card title="Offers">
        <p className="muted">Offers that are on show across the shop and come off the bag by themselves. They never add up: if a bag fits more than one offer, or the shopper has a discount code, only the one that saves the most is used.</p>
        <h3>Buy some, get some free</h3>
        {s.freebies.map((o, i) => <div className="offer" key={i}><Check label={freebieLabel(o)} hint={o.on ? 'On. The cheapest items in the bag are the free ones.' : 'Off'} checked={o.on} onChange={(e) => free(i, { on: e.target.checked })} /><div className="cols"><Field label="Buy" type="number" min={1} max={20} step={1} required value={o.buy} onChange={(e) => free(i, { buy: e.target.value })} /><Field label="Get free" type="number" min={1} max={20} step={1} required value={o.free} onChange={(e) => free(i, { free: e.target.value })} /><Btn onClick={() => set({ freebies: s.freebies.filter((x, j) => j !== i) })}>Remove</Btn></div></div>)}
        {s.freebies.length < 6 && <Btn onClick={() => set({ freebies: [...s.freebies, { buy: 3, free: 1, on: false }] })}>Add an offer</Btn>}
        <h3>Multi-buy savings</h3>
        <Check label="Percent off when shoppers buy more" hint="The biggest step the bag reaches is used." checked={s.multibuyOn} onChange={(e) => set({ multibuyOn: e.target.checked })} />
        {s.multibuy.map((t, i) => <div className="cols" key={i}><Field label="Items in the bag" type="number" min={2} max={50} step={1} required value={t.qty} onChange={(e) => set({ multibuy: s.multibuy.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)) })} /><Field label="Percent off" type="number" min={1} max={90} step={1} required value={t.percent} onChange={(e) => set({ multibuy: s.multibuy.map((x, j) => (j === i ? { ...x, percent: e.target.value } : x)) })} /><Btn onClick={() => set({ multibuy: s.multibuy.filter((x, j) => j !== i) })}>Remove</Btn></div>)}
        {s.multibuy.length < 4 && <Btn onClick={() => set({ multibuy: [...s.multibuy, { qty: (Number(s.multibuy.at(-1)?.qty) || 1) + 1, percent: 20 }] })}>Add a step</Btn>}
        <Field label="Days to return an item" type="number" min={0} max={90} step={1} value={s.returnDays} onChange={(e) => set({ returnDays: e.target.value })} />
      </Card>
      <Card title="Contact details">
        <Field label="Store name" value={s.storeName} required maxLength={200} onChange={(e) => set({ storeName: e.target.value })} />
        <div className="cols"><Field label="Email" type="email" value={s.email} onChange={(e) => set({ email: e.target.value })} /><Field label="Phone" type="tel" value={s.phone} onChange={(e) => set({ phone: e.target.value })} /></div>
        <Field label="WhatsApp number" type="tel" value={s.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} hint="With the country code, such as +91 98765 43210. Leave empty to hide it." />
      </Card>
      <Card title="Delivery charges">
        <div className="prices">{Object.entries(CURRENCIES).map(([c, [sym, name]]) => <div key={c}><h3>{name}</h3><Field label="Charge" prefix={sym} type="number" min={0} step="0.01" value={s.shipping[c].rate ?? ''} onChange={(e) => ship(c, 'rate', e.target.value)} /><Field label="Free from" prefix={sym} type="number" min={0} step="0.01" value={s.shipping[c].freeOver ?? ''} onChange={(e) => ship(c, 'freeOver', e.target.value)} /></div>)}</div>
        <small className="muted">Put 0 for free delivery. “Free from” is the order value from which delivery is free; it is shown across the shop. If the charge is empty, checkout says “To be confirmed”.</small>
      </Card>
      <Card title="Design-your-own case"><div className="prices">{Object.entries(CURRENCIES).map(([c, [sym, name]]) => <Field key={c} label={name} prefix={sym} type="number" min={0} step="0.01" required value={s.customPrice[c]} onChange={(e) => set({ customPrice: { ...s.customPrice, [c]: e.target.value } })} />)}</div></Card>
      <Card title="Pages"><p className="muted">The shipping, returns, size guide and payment pages are written for you. Anything you add here is shown at the end of those pages.</p><Field label="Extra note on the shipping page" as="textarea" rows={5} value={s.deliveryText} maxLength={6000} onChange={(e) => set({ deliveryText: e.target.value })} /><Field label="Extra note on the returns page" as="textarea" rows={5} value={s.returnsText} maxLength={6000} onChange={(e) => set({ returnsText: e.target.value })} /></Card>
      <Card title="Stock"><Field label="Warn me when stock is at or below" type="number" min={0} step={1} value={s.lowStock} onChange={(e) => set({ lowStock: e.target.value })} /></Card>
      <div className="savebar" data-on={dirty || undefined}><span>You have unsaved changes</span><Btn onClick={() => setEdit({})}>Undo</Btn><button className="btn primary" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save settings'}</button></div>
    </form>
  );
}

function Staff() {
  const { data, error, load } = useLoad('/staff');
  const [busy, act] = useAction(), [open, setOpen] = useState(false);
  if (!data) return <Loading error={error} retry={load} />;
  const add = async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.currentTarget)); if (await act(() => post('/staff', f), 'Team member added')) { setOpen(false); load(); } };
  return (
    <Card title="Team" action={<Btn onClick={() => setOpen(!open)}>{open ? 'Close' : 'Add a person'}</Btn>}>
      <p className="muted">Team members can work with orders, products and inquiries. Only the owner can change settings and the team.</p>
      {open && <form className="boxed" onSubmit={add}><Field label="Name" name="name" required maxLength={80} autoComplete="off" /><Field label="Login ID" name="login" required minLength={3} autoComplete="off" /><Field label="Password" name="password" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters. Share it with them privately; they can change it here." /><button className="btn primary" disabled={busy}>Add</button></form>}
      <ul className="rows boxed">{data.staff.map((u) => <li key={u.id}><div><span><strong>{u.name}</strong><small>{u.login}, last seen {u.last_login ? when(u.last_login) : 'never'}</small></span>{u.role === 'owner' ? <Pill s="active">Owner</Pill> : <Sure ask="Yes, remove" onYes={async () => { if (await act(() => del(`/staff/${u.id}`), 'Removed')) load(); }}>Remove</Sure>}</div></li>)}</ul>
    </Card>
  );
}

function Password() {
  const [busy, act] = useAction();
  const save = async (e) => { e.preventDefault(); const form = e.currentTarget, f = Object.fromEntries(new FormData(form)); if (await act(() => post('/password', f), 'Password changed. Other devices have been signed out.')) form.reset(); };
  return <Card title="Your password"><form className="form" onSubmit={save}><input type="text" name="username" autoComplete="username" hidden readOnly /><Field label="Current password" name="current" type="password" required autoComplete="current-password" /><Field label="New password" name="next" type="password" required minLength={10} autoComplete="new-password" hint="At least 10 characters" /><button className="btn primary" disabled={busy}>Change password</button></form></Card>;
}
