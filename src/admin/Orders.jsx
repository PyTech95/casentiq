import { useEffect, useState } from 'react';
import { patch, put } from './api.js';
import { Btn, Card, Empty, Field, Loading, Modal, Page, Pill, Sure, Tabs, Thumb, go, itemPicture, money, orderState, useAction, useLoad, when } from './ui.jsx';

const tabs = [['all', 'All'], ['open', 'To pack and send'], ['unpaid', 'Unpaid'], ['shipped', 'On the way'], ['delivered', 'Delivered'], ['returned', 'Returned'], ['cancelled', 'Cancelled']];
const methods = { cod: 'Cash on delivery', link: 'Payment link', online: 'Paid online (Razorpay)' };

export function Orders({ find }) {
  const start = /^#\/orders\/tab-(\w+)/.exec(location.hash)?.[1] ?? 'all';
  const [tab, setTab] = useState(start), [page, setPage] = useState(0);
  const { data, error, load } = useLoad(`/orders?tab=${tab}&page=${page}&q=${encodeURIComponent(find)}`);
  useEffect(() => setPage(0), [tab, find]);
  return (
    <Page title={find ? `Orders matching “${find}”` : 'Orders'} actions={<>{find && <Btn href="#/orders">Show all orders</Btn>}<Btn href="/api/admin/export/orders.csv">Download as CSV</Btn></>}>
      <Card flush>
        <Tabs label="Show orders" list={tabs} value={tab} onChange={setTab} />
        {!data ? <Loading error={error} retry={load} /> : !data.orders.length ? <Empty title={find ? 'No order matches that' : 'No orders here'}>{!find && tab === 'all' && 'Orders from your site appear here.'}</Empty> : (
          <div className="scroll"><table>
            <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Items</th><th className="num">Total</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>{data.orders.map((o) => <tr key={o.id} onClick={() => go(`/orders/${o.id}`)}><td><a href={`#/orders/${o.id}`}>{o.number}</a> {o.test ? <Pill s="test">Test</Pill> : null}</td><td>{when(o.created)}</td><td>{o.name}</td><td>{o.items}</td><td className="num">{money(o.total, o.currency)}</td><td><Pill s={o.payment} /></td><td><Pill s={orderState(o)} /></td></tr>)}</tbody>
          </table></div>
        )}
        {data && data.total > data.size && <footer className="pager"><Btn disabled={!page} onClick={() => setPage(page - 1)}>Newer</Btn><span>{page * data.size + 1} to {Math.min(data.total, (page + 1) * data.size)} of {data.total}</span><Btn disabled={(page + 1) * data.size >= data.total} onClick={() => setPage(page + 1)}>Older</Btn></footer>}
      </Card>
    </Page>
  );
}

export function Shipments() {
  const { data, error, load } = useLoad('/orders?tab=shipments');
  const waiting = useLoad('/orders?tab=open');
  const [tab, setTab] = useState('moving');
  const [edit, setEdit] = useState(null);
  if (!data || !waiting.data) return <Page title="Shipments"><Loading error={error || waiting.error} retry={() => { load(); waiting.load(); }} /></Page>;
  const groups = { waiting: waiting.data.orders.filter((o) => !o.ship_status), moving: data.orders.filter((o) => !['delivered', 'returned'].includes(o.ship_status)), done: data.orders.filter((o) => ['delivered', 'returned'].includes(o.ship_status)) };
  const list = groups[tab];
  return (
    <Page title="Shipments" sub="Add a courier and tracking number here. Shoppers see it under “Track an order”.">
      <Card flush>
        <Tabs label="Show shipments" value={tab} onChange={setTab} list={[['waiting', 'Waiting to be sent', groups.waiting.length], ['moving', 'On the way', groups.moving.length], ['done', 'Finished', groups.done.length]]} />
        {!list.length ? <Empty title={tab === 'waiting' ? 'Every order has been sent' : 'No shipments here'} /> : (
          <div className="scroll"><table>
            <thead><tr><th>Order</th><th>Customer</th><th>Courier</th><th>Tracking number</th><th>Expected</th><th>Status</th><th><span className="sr">Action</span></th></tr></thead>
            <tbody>{list.map((o) => <tr key={o.id}><td><a href={`#/orders/${o.id}`}>{o.number}</a></td><td>{o.name}</td><td>{o.courier || '–'}</td><td>{o.url ? <a href={o.url} target="_blank" rel="noreferrer">{o.tracking || 'Open link'}</a> : o.tracking || '–'}</td><td>{o.eta ? when(`${o.eta}T12:00:00`).split(',')[0] : '–'}</td><td><Pill s={o.ship_status ?? o.fulfilment} /></td><td className="num"><Btn onClick={() => setEdit(o)}>{o.ship_status ? 'Update' : 'Add shipment'}</Btn></td></tr>)}</tbody>
          </table></div>
        )}
      </Card>
      {edit && <ShipmentForm order={edit} value={{ courier: edit.courier, tracking: edit.tracking, url: edit.url, eta: edit.eta, status: edit.ship_status }} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); waiting.load(); }} />}
    </Page>
  );
}

const shipSteps = [['label ready', 'Label ready, not collected yet'], ['in transit', 'In transit'], ['out for delivery', 'Out for delivery'], ['delivered', 'Delivered'], ['returned', 'Returned to us']];
// tracking pages that take the number in the address
const couriers = { 'India Post': '', 'Blue Dart': '', Delhivery: 'https://www.delhivery.com/track/package/', DTDC: '', FedEx: 'https://www.fedex.com/fedextrack/?trknbr=', UPS: 'https://www.ups.com/track?tracknum=', USPS: 'https://tools.usps.com/go/TrackConfirmAction?tLabels=', DHL: 'https://www.dhl.com/global-en/home/tracking.html?tracking-id=', 'Royal Mail': '', 'DPD': '' };
function ShipmentForm({ order, value, onClose, onSaved }) {
  const [f, setF] = useState({ courier: value.courier || '', tracking: value.tracking || '', url: value.url || '', eta: value.eta || '', status: value.status || 'in transit' });
  const [own, setOwn] = useState(!!value.url);
  const [busy, act] = useAction();
  const set = (p) => setF((v) => { const n = { ...v, ...p }; if (!own && !('url' in p)) n.url = couriers[n.courier] && n.tracking ? couriers[n.courier] + encodeURIComponent(n.tracking.trim()) : ''; return n; });
  const save = async (e) => { e.preventDefault(); const r = await act(() => put(`/orders/${order.id}/shipment`, f), 'Shipment saved'); if (r) onSaved(r); };
  return (
    <Modal title={`Shipment for ${order.number}`} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><button form="ship" className="btn primary" disabled={busy}>{busy ? 'Saving…' : 'Save shipment'}</button></>}>
      <form id="ship" className="form" onSubmit={save}>
        <Field label="Courier" list="couriers" value={f.courier} onChange={(e) => set({ courier: e.target.value })} required maxLength={60} autoFocus /><datalist id="couriers">{Object.keys(couriers).map((c) => <option key={c} value={c} />)}</datalist>
        <Field label="Tracking number" value={f.tracking} onChange={(e) => set({ tracking: e.target.value })} maxLength={80} />
        <Field label="Tracking link" type="url" placeholder="https://" value={f.url} onChange={(e) => { setOwn(true); set({ url: e.target.value }); }} hint="Filled in for some couriers. Paste the link for others." />
        <div className="cols"><Field label="Status" value={f.status} onChange={(e) => set({ status: e.target.value })}>{shipSteps.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Field><Field label="Expected delivery" type="date" value={f.eta} onChange={(e) => set({ eta: e.target.value })} /></div>
      </form>
    </Modal>
  );
}

export function Order({ id, refresh }) {
  const { data, error, load, set } = useLoad(`/orders/${id}`);
  const [busy, act] = useAction();
  const [ship, setShip] = useState(false), [note, setNote] = useState(null), [comment, setComment] = useState('');
  if (!data) return <Page title="Order" back="orders"><Loading error={error} retry={load} /></Page>;
  const { order: o, items, shipment: s, events, past } = data, a = o.address;
  const change = async (d, ok) => { const r = await act(() => patch(`/orders/${id}`, d), ok); if (r) { set(r); refresh(); } return r; };
  const wa = o.phone.replace(/\D/g, '');
  return (
    <Page title={o.number} back="orders" sub={when(o.created, true)} actions={<><Btn icon="print" onClick={() => print()}>Print packing slip</Btn>{!o.cancelled && !['shipped', 'delivered', 'returned'].includes(o.fulfilment) && <Sure ask="Yes, cancel it" onYes={() => change({ cancel: true }, 'Order cancelled')} disabled={busy}>Cancel order</Sure>}</>}>
      <div className="pills"><Pill s={o.payment} /><Pill s={orderState(o)} />{o.test && <Pill s="test">Test order</Pill>}</div>
      <div className="split">
        <div>
          <Card title="Items" flush>
            <ul className="rows items">{items.map((i) => <li key={i.id}><div><Thumb src={itemPicture(i)} bg={i.bg} /><span><strong>{i.name}</strong><small>{i.variant}</small>{i.custom?.photo && <small className="custom">{i.custom.mode}. <a href={i.custom.photo} target="_blank" rel="noreferrer" download>Download the customer’s picture</a>{i.custom.preview && <> · <a href={i.custom.preview} target="_blank" rel="noreferrer">See the preview</a></>}{i.custom.word ? ` · “${i.custom.word}” in ${i.custom.lettering}, ${i.custom.direction.toLowerCase()}` : ''}. Frame <i style={{ background: i.custom.frame }} /> {i.custom.frame}</small>}{i.custom && !i.custom.photo && <small className="custom">{i.custom.word ? `“${i.custom.word}” in ${i.custom.lettering}, ${i.custom.direction.toLowerCase()}. ` : 'No lettering. '}Print: {i.custom.print}. Letters <i style={{ background: i.custom.ink }} /> {i.custom.ink}, frame <i style={{ background: i.custom.frame }} /> {i.custom.frame}</small>}</span><span className="right">{money(i.price, o.currency)} × {i.qty}<strong>{money(i.price * i.qty, o.currency)}</strong></span></div></li>)}</ul>
            <dl className="totals"><div><dt>Subtotal</dt><dd>{money(o.subtotal, o.currency)}</dd></div>{o.discount > 0 && <div><dt>{o.discount_code?.startsWith('Buy ') ? o.discount_code : `Discount, ${o.discount_code}`}</dt><dd>−{money(o.discount, o.currency)}</dd></div>}<div><dt>Delivery</dt><dd>{o.shipping == null ? 'Not set' : o.shipping ? money(o.shipping, o.currency) : 'Free'}</dd></div><div className="grand"><dt>Total</dt><dd>{money(o.total, o.currency)}</dd></div></dl>
          </Card>
          {o.note && <Card title="Note from the customer"><p className="pre">{o.note}</p></Card>}
          <Card title="Shipment" action={!o.cancelled && <Btn kind={s ? '' : 'primary'} onClick={() => setShip(true)}>{s ? 'Update' : 'Add shipment'}</Btn>}>
            {s ? <dl className="facts"><div><dt>Courier</dt><dd>{s.courier}</dd></div><div><dt>Tracking</dt><dd>{s.url ? <a href={s.url} target="_blank" rel="noreferrer">{s.tracking || 'Open link'}</a> : s.tracking || '–'}</dd></div><div><dt>Status</dt><dd><Pill s={s.status} /></dd></div><div><dt>Sent</dt><dd>{s.shipped ? when(s.shipped) : '–'}</dd></div><div><dt>{s.delivered ? 'Delivered' : 'Expected'}</dt><dd>{s.delivered ? when(s.delivered) : s.eta ? when(`${s.eta}T12:00:00`).split(',')[0] : '–'}</dd></div></dl>
              : o.cancelled ? <p>This order was cancelled, so there is nothing to send.</p> : <p>Not sent yet. {o.fulfilment === 'unfulfilled' ? <Btn onClick={() => change({ fulfilment: 'packed' }, 'Marked as packed')} disabled={busy}>Mark as packed</Btn> : 'It is packed and ready.'}</p>}
          </Card>
          <Card title="History">
            <form className="inline" onSubmit={async (e) => { e.preventDefault(); if (comment.trim() && await change({ comment }, 'Comment added')) setComment(''); }}><input aria-label="Add a comment" placeholder="Add a comment only your team can see" value={comment} maxLength={1000} onChange={(e) => setComment(e.target.value)} /><button className="btn" disabled={!comment.trim() || busy}>Add</button></form>
            <ol className="history">{events.map((x, n) => <li key={n}><span>{x.text}</span><small>{x.who}, {when(x.at)}</small></li>)}</ol>
          </Card>
        </div>
        <aside>
          <Card title="Payment"><p>{methods[o.method]}{o.pay_id && <><br /><small className="muted">Razorpay payment {o.pay_id}</small></>}{o.method === 'online' && o.payment === 'pending' && <><br /><small className="muted">The shopper started paying online but it has not gone through yet.</small></>}</p><div className="stack">{o.payment !== 'paid' && <Btn kind="primary" disabled={busy || o.cancelled} onClick={() => change({ payment: 'paid' }, 'Marked as paid')}>Mark as paid</Btn>}{o.payment === 'paid' && <Sure ask="Yes, mark as refunded" kind="" onYes={() => change({ payment: 'refunded' }, 'Marked as refunded')}>Mark as refunded</Sure>}{o.payment !== 'pending' && <Btn disabled={busy} onClick={() => change({ payment: 'pending' }, 'Marked as pending')}>Set back to pending</Btn>}</div><small className="muted">This records the payment. It does not move any money.</small></Card>
          <Card title="Customer"><p><strong>{o.name}</strong><br />{past > 1 ? `${past} orders so far` : 'First order'}</p><p className="contacts"><a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your order ${o.number}`)}`}>{o.email}</a><a href={`tel:${o.phone}`}>{o.phone}</a>{wa.length > 9 && <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">Open in WhatsApp</a>}</p></Card>
          <Card title="Deliver to"><address>{[o.name, a.line1, a.line2, [a.city, a.region, a.postcode].filter(Boolean).join(', '), a.country].filter(Boolean).map((x) => <span key={x}>{x}</span>)}</address></Card>
          <Card title="Team note"><textarea aria-label="Team note" rows={3} value={note ?? o.staff_note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />{note != null && note !== o.staff_note && <Btn kind="primary" disabled={busy} onClick={async () => { if (await change({ staff_note: note }, 'Note saved')) setNote(null); }}>Save note</Btn>}</Card>
        </aside>
      </div>
      <section className="slip" aria-hidden="true"><h1>Casentiq</h1><h2>Packing slip, order {o.number}</h2><p>{when(o.created, true)}</p><h3>Deliver to</h3><p>{[o.name, a.line1, a.line2, [a.city, a.region, a.postcode].filter(Boolean).join(', '), a.country, o.phone].filter(Boolean).map((x) => <span key={x}>{x}<br /></span>)}</p><table><thead><tr><th>Item</th><th>For</th><th>Qty</th></tr></thead><tbody>{items.map((i) => <tr key={i.id}><td>{i.name}{i.custom?.word && ` (“${i.custom.word}”)`}</td><td>{i.variant}</td><td>{i.qty}</td></tr>)}</tbody></table>{o.method === 'cod' && o.payment === 'pending' && <p><strong>Collect on delivery: {money(o.total, o.currency)}</strong></p>}{o.note && <p>Note: {o.note}</p>}</section>
      {ship && <ShipmentForm order={o} value={s ?? {}} onClose={() => setShip(false)} onSaved={(r) => { setShip(false); set(r); refresh(); }} />}
    </Page>
  );
}
