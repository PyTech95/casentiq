import { useEffect, useMemo, useState } from 'react';
import { del, patch, post } from './api.js';
import { Btn, Card, Empty, Field, Loading, Page, Pill, Sure, Tabs, go, money, useAction, useLoad, when } from './ui.jsx';

export function Inquiries({ open, refresh }) {
  const { data, error, load, set } = useLoad('/inquiries');
  const [tab, setTab] = useState('todo'), [q, setQ] = useState(''), [note, setNote] = useState(null), [busy, act] = useAction();
  const all = data?.inquiries ?? [], now = all.find((i) => String(i.id) === open);
  useEffect(() => setNote(null), [open]);
  if (!data) return <Page title="Inquiries"><Loading error={error} retry={load} /></Page>;
  const w = q.toLowerCase().trim();
  const list = all.filter((i) => (tab === 'all' || (tab === 'todo' ? i.status !== 'closed' : i.status === 'closed')) && (!w || `${i.name} ${i.email} ${i.phone} ${i.message} ${i.order_number}`.toLowerCase().includes(w)));
  const change = async (id, d, ok) => { if (await act(() => patch(`/inquiries/${id}`, d), ok)) { set({ inquiries: all.map((x) => (x.id === id ? { ...x, ...d } : x)) }); refresh(); return true; } };
  const look = (i) => { go(`/inquiries/${i.id}`); if (i.status === 'new') change(i.id, { status: 'open' }); };
  const wa = now?.phone.replace(/\D/g, '');
  return (
    <Page title="Inquiries" sub="Messages from the contact form on your site.">
      <div className="mailbox" data-open={!!now || undefined}>
        <Card flush>
          <Tabs label="Show inquiries" value={tab} onChange={setTab} list={[['todo', 'To answer', all.filter((i) => i.status !== 'closed').length], ['closed', 'Closed'], ['all', 'All']]} />
          <div className="tools"><input type="search" aria-label="Search inquiries" placeholder="Search name, email or text" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          {list.length ? <ul className="rows msgs">{list.map((i) => <li key={i.id} data-on={i === now || undefined}><button onClick={() => look(i)}><span><strong>{i.name}</strong> {i.topic}<small className="clip-line">{i.message}</small></span><span className="right"><small>{when(i.created)}</small>{i.status !== 'open' && <Pill s={i.status} />}</span></button></li>)}</ul> : <Empty title={all.length ? 'Nothing here' : 'No inquiries yet'}>{!all.length && 'When someone writes to you from the site, it shows up here.'}</Empty>}
        </Card>
        {now && <Card title={now.topic || 'Message'} action={<a className="back-list" href="#/inquiries">Back to list</a>}>
          <dl className="facts"><div><dt>From</dt><dd>{now.name}</dd></div><div><dt>Email</dt><dd><a href={`mailto:${now.email}`}>{now.email}</a></dd></div>{now.phone && <div><dt>Phone</dt><dd><a href={`tel:${now.phone}`}>{now.phone}</a></dd></div>}{now.order_number && <div><dt>Order</dt><dd><a href={`#/orders/find-${encodeURIComponent(now.order_number)}`}>{now.order_number}</a></dd></div>}<div><dt>Sent</dt><dd>{when(now.created, true)}</dd></div></dl>
          <p className="pre message">{now.message}</p>
          <div className="row"><Btn kind="primary" href={`mailto:${now.email}?subject=${encodeURIComponent(`Re: ${now.topic || 'your message'}`)}&body=${encodeURIComponent(`Hello ${now.name},\n\n\n\n> ${now.message.split('\n').join('\n> ')}`)}`}>Reply by email</Btn>{wa?.length > 9 && <Btn href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer">Reply on WhatsApp</Btn>}{now.status === 'closed' ? <Btn disabled={busy} onClick={() => change(now.id, { status: 'open' }, 'Reopened')}>Reopen</Btn> : <Btn disabled={busy} onClick={() => change(now.id, { status: 'closed' }, 'Closed')}>Mark as closed</Btn>}<Sure onYes={async () => { if (await act(() => del(`/inquiries/${now.id}`), 'Deleted')) { go('/inquiries'); load(); refresh(); } }}>Delete</Sure></div>
          <Field label="Team note" as="textarea" rows={3} value={note ?? now.note} maxLength={2000} onChange={(e) => setNote(e.target.value)} />
          {note != null && note !== now.note && <Btn disabled={busy} onClick={async () => { if (await change(now.id, { note }, 'Note saved')) setNote(null); }}>Save note</Btn>}
        </Card>}
      </div>
    </Page>
  );
}

export function Customers() {
  const { data, error, load } = useLoad('/customers');
  const [q, setQ] = useState('');
  const list = useMemo(() => { const w = q.toLowerCase().trim(); return (data?.customers ?? []).filter((c) => !w || `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(w)); }, [data, q]);
  if (!data) return <Page title="Customers"><Loading error={error} retry={load} /></Page>;
  return (
    <Page title="Customers" sub="Everyone who has placed an order.">
      <Card flush>
        <div className="tools"><input type="search" aria-label="Search customers" placeholder="Search name, email or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {!list.length ? <Empty title={q ? 'Nobody matches that' : 'No customers yet'} /> : <div className="scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Last order</th><th className="num">Spent</th></tr></thead><tbody>{list.map((c) => <tr key={c.id} onClick={(e) => !e.target.closest('a') && go(`/orders/find-${encodeURIComponent(c.email)}`)}><td><a href={`#/orders/find-${encodeURIComponent(c.email)}`}>{c.name}</a></td><td><a href={`mailto:${c.email}`}>{c.email}</a></td><td>{c.phone}</td><td>{c.orders}</td><td>{when(c.last)}</td><td className="num">{data.spend.filter((s) => s.id === c.id).map((s) => money(s.total, s.currency)).join(' + ') || '–'}</td></tr>)}</tbody></table></div>}
      </Card>
    </Page>
  );
}

export function Discounts() {
  const { data, error, load } = useLoad('/discounts');
  const [busy, act] = useAction();
  if (!data) return <Page title="Discounts"><Loading error={error} retry={load} /></Page>;
  const run = async (fn, ok) => { if (await act(fn, ok)) { load(); return true; } };
  const today = new Date().toISOString().slice(0, 10);
  const add = async (e) => { e.preventDefault(); const form = e.currentTarget, f = Object.fromEntries(new FormData(form)); if (await run(() => post('/discounts', f), 'Code added')) form.reset(); };
  return (
    <Page title="Discounts" sub="Codes shoppers can type at checkout.">
      <Card title="New code"><form onSubmit={add}><div className="cols four"><Field label="Code" name="code" required minLength={3} maxLength={24} pattern="[A-Za-z0-9\-]+" placeholder="WELCOME10" /><Field label="Percent off" name="percent" type="number" min={1} max={100} step={1} required /><Field label="Last day (optional)" name="ends" type="date" min={today} /><Field label="Most uses (optional)" name="max_uses" type="number" min={1} step={1} /></div><button className="btn primary" disabled={busy}>Add code</button></form></Card>
      <Card flush>{!data.discounts.length ? <Empty title="No codes yet" /> : <div className="scroll"><table><thead><tr><th>Code</th><th>Discount</th><th>Used</th><th>Last day</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead><tbody>{data.discounts.map((d) => { const over = (d.ends && d.ends < today) || (d.max_uses && d.uses >= d.max_uses); return <tr key={d.code}><td><strong>{d.code}</strong></td><td>{d.percent}% off</td><td>{d.uses}{d.max_uses ? ` of ${d.max_uses}` : ''}</td><td>{d.ends ? when(`${d.ends}T12:00:00`, true).split(',')[0] : '–'}</td><td><Pill s={over ? 'closed' : d.active ? 'active' : 'draft'}>{over ? 'Finished' : d.active ? 'On' : 'Off'}</Pill></td><td className="num"><Btn disabled={busy} onClick={() => run(() => patch(`/discounts/${encodeURIComponent(d.code)}`, { active: !d.active }), d.active ? 'Switched off' : 'Switched on')}>{d.active ? 'Switch off' : 'Switch on'}</Btn> <Sure onYes={() => run(() => del(`/discounts/${encodeURIComponent(d.code)}`), 'Deleted')}>Delete</Sure></td></tr>; })}</tbody></table></div>}</Card>
    </Page>
  );
}

export function Subscribers() {
  const { data, error, load } = useLoad('/subscribers');
  const [, act] = useAction();
  if (!data) return <Page title="Email list"><Loading error={error} retry={load} /></Page>;
  return (
    <Page title="Email list" narrow sub="People who signed up in the footer of your site." actions={data.subscribers.length > 0 && <Btn href="/api/admin/export/subscribers.csv">Download as CSV</Btn>}>
      <Card flush>{!data.subscribers.length ? <Empty title="Nobody has signed up yet" /> : <ul className="rows">{data.subscribers.map((s) => <li key={s.email}><div><span><strong>{s.email}</strong><small>{when(s.created)}</small></span><Sure ask="Yes, remove" onYes={async () => { if (await act(() => del(`/subscribers/${encodeURIComponent(s.email)}`), 'Removed')) load(); }}>Remove</Sure></div></li>)}</ul>}</Card>
    </Page>
  );
}

export function Waitlist() {
  const { data, error, load } = useLoad('/waitlist');
  const [, act] = useAction();
  if (!data) return <Page title="Waiting list"><Loading error={error} retry={load} /></Page>;
  const list = data.waitlist;
  return (
    <Page title="Waiting list" sub="Shoppers who reached checkout while stock was out, with what was in their bag." actions={list.length > 0 && <Btn href="/api/admin/export/waitlist.csv">Download as CSV</Btn>}>
      <Card flush>{!list.length ? <Empty title="Nobody yet">When a shopper leaves their email address at checkout, it shows up here.</Empty> : <div className="scroll"><table><thead><tr><th>Email</th><th>Bag</th><th>Currency</th><th>Left on</th><th><span className="sr">Actions</span></th></tr></thead><tbody>{list.map((w) => <tr key={w.id}><td><a href={`mailto:${w.email}`}>{w.email}</a></td><td>{w.items.length ? w.items.map((i, n) => <div key={n}>{i.qty} × {i.name}{i.note && <small className="muted"> · {i.note}</small>}</div>) : '–'}</td><td>{w.currency || '–'}</td><td>{when(w.created)}</td><td className="num"><Sure ask="Yes, remove" onYes={async () => { if (await act(() => del(`/waitlist/${w.id}`), 'Removed')) load(); }}>Remove</Sure></td></tr>)}</tbody></table></div>}</Card>
    </Page>
  );
}
