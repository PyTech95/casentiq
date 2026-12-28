import { useMemo, useState } from 'react';
import { Card, Empty, Icon, Loading, Page, Pill, money, orderState, useLoad, when } from './ui.jsx';

/** Orders per day for two weeks. One measure, one colour; hover or tap a day for its number. */
function Days({ rows }) {
  const days = useMemo(() => Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10); return { d, n: rows.find((r) => r.day === d)?.n ?? 0 }; }), [rows]);
  const [at, setAt] = useState(null);
  const top = Math.max(4, ...days.map((x) => x.n)), total = days.reduce((s, x) => s + x.n, 0);
  const name = (d, long) => new Date(`${d}T12:00:00`).toLocaleDateString('en-GB', long ? { weekday: 'short', day: 'numeric', month: 'short' } : { day: 'numeric' });
  return (
    <figure className="days">
      <figcaption><strong>{at == null ? total : days[at].n}</strong> {at == null ? `${total === 1 ? 'order' : 'orders'} in the last 14 days` : `${days[at].n === 1 ? 'order' : 'orders'} on ${name(days[at].d, true)}`}</figcaption>
      <div className="plot" onMouseLeave={() => setAt(null)}>
        {days.map((x, i) => <button key={x.d} type="button" aria-label={`${name(x.d, true)}: ${x.n} orders`} data-on={i === at || undefined} onMouseEnter={() => setAt(i)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} onClick={() => setAt(i)}><i style={{ height: `${(x.n / top) * 100}%` }} /><span>{name(x.d)}</span></button>)}
      </div>
    </figure>
  );
}

export default function Home({ user }) {
  const { data: d, error, load } = useLoad('/home');
  if (!d) return <Page title="Home"><Loading error={error} retry={load} /></Page>;
  const views = d.visits ?? [], sum = (k, n) => views.filter((v) => v.day >= new Date(Date.now() - (n - 1) * 864e5).toISOString().slice(0, 10)).reduce((s, v) => s + v[k], 0);
  const todo = [['orders/tab-open', d.toShip, 'to pack and send', 'orders'], ['orders/tab-unpaid', d.unpaid, 'waiting for payment', 'percent'], ['inquiries', d.inquiries, d.inquiries === 1 ? 'new inquiry' : 'new inquiries', 'chat']];
  return (
    <Page title={`Hello, ${user.name.split(' ')[0]}`} sub={new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}>
      {d.checkout !== 'live' && <p className="banner">{d.checkout === 'test' ? 'Checkout is in test mode: shoppers can try it, but orders are marked as tests and stock does not change.' : 'Checkout is switched off, so nobody can order.'} {user.role === 'owner' && <a href="#/settings">Change this in settings</a>}</p>}
      <div className="todo">{todo.map(([to, n, t, icon]) => <a key={to} href={`#/${to}`}><Icon name={icon} /><strong>{n}</strong><span>{t}</span></a>)}</div>
      <Card title="Visitors"><ul className="plain sales visits">{[[1, 'today'], [7, 'last 7 days'], [30, 'last 30 days']].map(([n, t]) => <li key={n}><strong>{sum('visitors', n)}</strong><span>{sum('visitors', n) === 1 ? 'visitor' : 'visitors'} {t}, {sum('views', n)} page {sum('views', n) === 1 ? 'view' : 'views'}</span></li>)}<li><strong>{d.waiting}</strong><span><a href="#/waitlist">left their email at checkout</a></span></li></ul><p className="muted">Counted without names, emails or addresses: one visitor is one browser on one day.</p></Card>
      <div className="two">
        <Card title="Orders"><Days rows={d.days} /></Card>
        <Card title="Sales, last 30 days">{d.sales.length ? <ul className="plain sales">{d.sales.map((s) => <li key={s.currency}><strong>{money(s.total, s.currency)}</strong><span>{s.n} {s.n === 1 ? 'order' : 'orders'} in {s.currency}</span></li>)}</ul> : <Empty title="No sales yet">Test orders are not counted here.</Empty>}</Card>
      </div>
      <div className="two">
        <Card title="Latest orders" action={<a href="#/orders">See all</a>} flush>{d.recent.length ? <ul className="rows">{d.recent.map((o) => <li key={o.id}><a href={`#/orders/${o.id}`}><span><strong>{o.number}</strong> {o.name}<small>{when(o.created)}</small></span><span className="right">{money(o.total, o.currency)}<Pill s={orderState(o)} /></span></a></li>)}</ul> : <Empty title="No orders yet">They show up here as soon as someone checks out.</Empty>}</Card>
        <Card title="Latest inquiries" action={<a href="#/inquiries">See all</a>} flush>{d.messages.length ? <ul className="rows">{d.messages.map((m) => <li key={m.id}><a href={`#/inquiries/${m.id}`}><span><strong>{m.name}</strong> {m.topic}<small className="clip-line">{m.message}</small></span><Pill s={m.status} /></a></li>)}</ul> : <Empty title="No inquiries yet">Messages from the contact form on your site land here.</Empty>}</Card>
      </div>
      <div className="two">
        <Card title="Running low" flush>{d.low.length ? <ul className="rows">{d.low.map((p) => <li key={p.id}><a href={`#/products/${p.id}`}><strong>{p.name}</strong><span className={p.stock ? '' : 'out'}>{p.stock ? `${p.stock} left` : 'Sold out'}</span></a></li>)}</ul> : <Empty title="Nothing is running low">Only products with stock tracking on are watched.</Empty>}</Card>
        <Card title="Most ordered, last 30 days" flush>{d.top.length ? <ul className="rows">{d.top.map((p) => <li key={p.name}><div><strong>{p.name}</strong><span>{p.n}</span></div></li>)}</ul> : <Empty title="Nothing ordered yet" />}</Card>
      </div>
    </Page>
  );
}
