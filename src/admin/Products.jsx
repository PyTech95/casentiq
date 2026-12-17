import { useMemo, useRef, useState } from 'react';
import { del, patch, post, put, upload } from './api.js';
import { Btn, CURRENCIES, Card, Check, Empty, Field, Icon, Loading, Modal, Page, Pill, Sure, Tabs, Thumb, go, picture, useAction, useLoad, useUnsaved } from './ui.jsx';

const kinds = { case: 'Phone case', wallet: 'Wallet', glass: 'Screen protector', other: 'Other' };
const price = (p) => `$${p.prices.USD}`;

export function Products() {
  const { data, error, load, set } = useLoad('/products');
  const [tab, setTab] = useState('all'), [q, setQ] = useState(''), [col, setCol] = useState(''), [sort, setSort] = useState('shop');
  const [picked, setPicked] = useState(new Set()), [bulk, setBulk] = useState(null);
  const [busy, act] = useAction();
  const all = data?.products ?? [];
  const list = useMemo(() => {
    const w = q.toLowerCase().trim();
    const l = all.filter((p) => (tab === 'all' || (tab === 'low' ? p.track && p.stock <= data.lowStock : p.status === tab)) && (!col || p.set === (col === '-' ? '' : col)) && (!w || `${p.name} ${p.sku} ${p.set}`.toLowerCase().includes(w)));
    if (sort === 'name') l.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'price') l.sort((a, b) => a.prices.USD - b.prices.USD);
    if (sort === 'stock') l.sort((a, b) => (a.track ? a.stock : 1e9) - (b.track ? b.stock : 1e9));
    return l;
  }, [all, tab, q, col, sort, data]);
  if (!data) return <Page title="Products"><Loading error={error} retry={load} /></Page>;
  const ids = [...picked].filter((id) => all.some((p) => p.id === id));
  const change = async (d, ok) => { if (await act(() => patch('/products', { ids, ...d }), ok)) { setBulk(null); setPicked(new Set()); load(); } };
  const move = async (p, by) => { const l = [...all], i = l.indexOf(p), j = i + by; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; set({ ...data, products: l }); if (!(await act(() => post('/products/order', { ids: l.map((x) => x.id) })))) load(); };
  const every = list.length > 0 && list.every((p) => picked.has(p.id));
  const sorting = sort === 'shop' && tab === 'all' && !q && !col;
  return (
    <Page title="Products" actions={<Btn kind="primary" icon="plus" href="#/products/new">Add product</Btn>}>
      <Card flush>
        <Tabs label="Show products" value={tab} onChange={setTab} list={[['all', 'All', all.length], ['active', 'On sale', all.filter((p) => p.status === 'active').length], ['draft', 'Drafts', all.filter((p) => p.status === 'draft').length], ['low', 'Low stock', all.filter((p) => p.track && p.stock <= data.lowStock).length]]} />
        <div className="tools">
          <input type="search" aria-label="Search products" placeholder="Search by name or SKU" value={q} onChange={(e) => setQ(e.target.value)} />
          <select aria-label="Collection" value={col} onChange={(e) => setCol(e.target.value)}><option value="">All collections</option>{data.collections.map((c) => <option key={c.id}>{c.name}</option>)}<option value="-">No collection</option></select>
          <select aria-label="Sort" value={sort} onChange={(e) => setSort(e.target.value)}><option value="shop">Shop order</option><option value="name">Name</option><option value="price">Price, low first</option><option value="stock">Stock, low first</option></select>
        </div>
        {ids.length > 0 && <div className="bulk" role="status"><strong>{ids.length} selected</strong><Btn disabled={busy} onClick={() => change({ status: 'active' }, 'Put on sale')}>Put on sale</Btn><Btn disabled={busy} onClick={() => change({ status: 'draft' }, 'Moved to drafts')}>Take off sale</Btn><Btn onClick={() => setBulk('price')}>Change prices</Btn><Btn onClick={() => setBulk('stock')}>Set stock</Btn><Btn onClick={() => setBulk('set')}>Move to collection</Btn><Btn onClick={() => setPicked(new Set())}>Clear</Btn></div>}
        {!list.length ? <Empty title="No products here">{q && 'Try a shorter search.'}</Empty> : (
          <div className="scroll"><table className="products">
            <thead><tr><th><input type="checkbox" aria-label="Select all" checked={every} onChange={() => setPicked(every ? new Set() : new Set(list.map((p) => p.id)))} /></th><th>Product</th><th>Status</th><th>Stock</th><th>Collection</th><th className="num">Price</th>{sorting && <th><span className="sr">Order</span></th>}</tr></thead>
            <tbody>{list.map((p) => <tr key={p.id} onClick={(e) => { if (!e.target.closest('input,button,a')) go(`/products/${encodeURIComponent(p.id)}`); }}>
              <td><input type="checkbox" aria-label={`Select ${p.name}`} checked={picked.has(p.id)} onChange={() => setPicked((s) => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })} /></td>
              <td><a className="prod" href={`#/products/${encodeURIComponent(p.id)}`}><Thumb src={picture(p)} bg={p.bg} /><span>{p.name}<small>{kinds[p.kind]}{p.sku && `, ${p.sku}`}</small></span></a></td>
              <td><Pill s={p.status}>{p.status === 'active' ? 'On sale' : 'Draft'}</Pill></td><td>{!p.track ? <span className="muted">Not tracked</span> : p.stock ? p.stock : <span className="out">Sold out</span>}</td><td>{p.set || '–'}</td><td className="num">{price(p)}</td>
              {sorting && <td className="move"><button className="icon-btn" aria-label={`Move ${p.name} up`} onClick={() => move(p, -1)}><Icon name="up" size={16} /></button><button className="icon-btn" aria-label={`Move ${p.name} down`} onClick={() => move(p, 1)}><Icon name="down" size={16} /></button></td>}
            </tr>)}</tbody>
          </table></div>
        )}
      </Card>
      {bulk && <Bulk kind={bulk} n={ids.length} busy={busy} collections={data.collections} onClose={() => setBulk(null)} onSave={change} />}
    </Page>
  );
}

function Bulk({ kind, n, busy, collections, onClose, onSave }) {
  const [v, setV] = useState(kind === 'set' ? collections[0]?.name ?? '' : '');
  const save = (e) => { e.preventDefault(); if (kind === 'price') onSave({ percent: +v }, 'Prices changed'); if (kind === 'stock') onSave({ stock: +v }, 'Stock updated'); if (kind === 'set') onSave({ set: v }, 'Moved'); };
  return <Modal title={{ price: `Change prices of ${n} products`, stock: `Set stock of ${n} products`, set: `Move ${n} products` }[kind]} onClose={onClose} footer={<><Btn onClick={onClose}>Cancel</Btn><button form="bulk" className="btn primary" disabled={busy}>Save</button></>}>
    <form id="bulk" className="form" onSubmit={save}>{kind === 'price' ? <Field label="Change by percent" type="number" min={-90} max={500} step={1} required value={v} onChange={(e) => setV(e.target.value)} autoFocus hint="10 makes them 10% dearer, -10 makes them 10% cheaper. All four currencies change, rounded to neat numbers." /> : kind === 'stock' ? <Field label="Pieces of each" type="number" min={0} step={1} required value={v} onChange={(e) => setV(e.target.value)} autoFocus hint="This also switches stock tracking on." /> : <Field label="Collection" value={v} onChange={(e) => setV(e.target.value)}>{collections.map((c) => <option key={c.id}>{c.name}</option>)}</Field>}</form>
  </Modal>;
}

const blank = { name: '', kind: 'case', set: '', blurb: '', status: 'draft', prices: { USD: '', GBP: '', EUR: '', AUD: '', INR: '' }, compare: {}, sku: '', track: true, stock: 0, bg: '#d3def9', a: null, b: null };
export function Product({ id }) {
  const isNew = id === 'new' || id.startsWith('copy-');
  const { data, error, load } = useLoad('/products');
  if (!data) return <Page title="Product" back="products"><Loading error={error} retry={load} /></Page>;
  const from = data.products.find((p) => p.id === (id.startsWith('copy-') ? id.slice(5) : id));
  if (!from && id !== 'new') return <Page title="Product" back="products"><Empty title="This product was not found">It may have been deleted.</Empty></Page>;
  const start = id === 'new' ? blank : id.startsWith('copy-') ? { ...from, name: `${from.name} copy`, status: 'draft', sku: '', builtin: false } : from;
  return <ProductForm key={id} start={start} id={isNew ? null : id} collections={data.collections} />;
}

function ProductForm({ start, id, collections }) {
  const [p, setP] = useState(start), [saved, setSaved] = useState(start);
  const [busy, act] = useAction();
  const dirty = JSON.stringify(p) !== JSON.stringify(saved);
  useUnsaved(dirty);
  const set = (d) => setP((v) => ({ ...v, ...d }));
  const save = async (e) => {
    e.preventDefault();
    const r = await act(() => (id ? put(`/products/${encodeURIComponent(id)}`, p) : post('/products', p)), 'Product saved');
    if (!r) return;
    setP(r.product); setSaved(r.product);
    if (!id) setTimeout(() => go(`/products/${encodeURIComponent(r.product.id)}`), 0);
  };
  return (
    <form onSubmit={save}>
      <Page title={id ? saved.name : 'Add product'} back="products" actions={<>{id && <Btn href={`#/products/copy-${encodeURIComponent(id)}`}>Duplicate</Btn>}<button className="btn primary" disabled={busy || !dirty}>{busy ? 'Saving…' : 'Save'}</button></>}>
        <div className="split">
          <div>
            <Card><Field label="Title" value={p.name} required maxLength={90} onChange={(e) => set({ name: e.target.value })} /><Field label="Description" as="textarea" rows={5} value={p.blurb} maxLength={3000} onChange={(e) => set({ blurb: e.target.value })} /></Card>
            <Card title="Pictures">
              <div className="pics"><Picture label="Main picture" p={p} side="a" set={set} /><Picture label="Second picture, shown on hover" p={p} side="b" set={set} /><Picture label="Third picture (side)" p={p} side="c" set={set} /><Picture label="Fourth picture (front or detail)" p={p} side="d" set={set} /></div>
              <small className="muted">Shoppers see all the pictures in the product window. Use 3 or 4 angles: back, angled, side and front.</small>
              <Field label="Colour behind the picture" type="color" value={p.bg} onChange={(e) => set({ bg: e.target.value })} hint="Shows around pictures that have a see-through background." />
              {p.builtin && !p.a && p.art && <small className="muted">This product also has a live 3D view. Uploading your own main picture replaces it.</small>}
            </Card>
            <Card title="Prices">
              <div className="prices">{Object.entries(CURRENCIES).map(([c, [s, name]]) => <div key={c}><h3>{name}</h3><Field label="Price" prefix={s} type="number" min={0} step="0.01" required value={p.prices[c]} onChange={(e) => set({ prices: { ...p.prices, [c]: e.target.value } })} /><Field label="Old price (optional)" prefix={s} type="number" min={0} step="0.01" value={p.compare[c] ?? ''} onChange={(e) => set({ compare: { ...p.compare, [c]: e.target.value } })} /></div>)}</div>
              <small className="muted">Fill in an old price that is higher than the price to show it crossed out.</small>
            </Card>
            <Card title="Stock"><Check label="Keep track of stock" hint="The shop shows “Sold out” when it reaches 0." checked={p.track} onChange={(e) => set({ track: e.target.checked })} /><div className="cols">{p.track && <Field label="Pieces in stock" type="number" min={0} step={1} value={p.stock} onChange={(e) => set({ stock: e.target.value })} />}<Field label="SKU (your own code)" value={p.sku} maxLength={40} onChange={(e) => set({ sku: e.target.value })} /></div></Card>
          </div>
          <aside>
            <Card title="Status"><Field label="Show in the shop" value={p.status} onChange={(e) => set({ status: e.target.value })}><option value="active">On sale</option><option value="draft">Draft, hidden</option></Field></Card>
            <Card title="Organise"><Field label="Type" value={p.kind} onChange={(e) => set({ kind: e.target.value })}>{Object.entries(kinds).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</Field><Field label="Collection" value={p.set} onChange={(e) => set({ set: e.target.value })}><option value="">None</option>{collections.map((c) => <option key={c.id}>{c.name}</option>)}</Field></Card>
            <div className="preview"><span style={{ background: p.bg }}>{picture(p) ? <img src={picture(p)} alt="" /> : <Icon name="image" size={34} />}</span><strong>{p.name || 'Product name'}</strong><em>{Number(p.compare.USD) > Number(p.prices.USD) && <s>${p.compare.USD}</s>}${p.prices.USD || 0}</em><small>How it looks in the shop</small></div>
            {id && <Sure onYes={async () => { if (await act(() => del(`/products/${encodeURIComponent(id)}`), 'Product deleted')) { setSaved(p); setTimeout(() => go('/products'), 0); } }} disabled={busy}>Delete product</Sure>}
          </aside>
        </div>
      </Page>
    </form>
  );
}

function Picture({ label, p, side, set }) {
  const input = useRef(null), [busy, act] = useAction(), [over, setOver] = useState(false);
  const src = side !== 'a' && p.a && !p[side] ? null : picture(p, side);
  const take = async (file) => { if (!file) return; const url = await act(() => upload(file), 'Picture added. Remember to save.'); if (url) set({ [side]: url }); };
  return (
    <div className="pic" data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
      <button type="button" style={{ background: src ? p.bg : undefined }} onClick={() => input.current.click()} aria-label={`${src ? 'Change' : 'Add'}: ${label}`}>{busy ? <span className="spin" /> : src ? <img src={src} alt="" /> : <span><Icon name="image" size={28} />Drop a picture or click</span>}</button>
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />
      <p>{label}</p>{p[side] && <Btn onClick={() => set({ [side]: null })}>{p.builtin ? 'Go back to the original' : 'Remove'}</Btn>}
    </div>
  );
}

export function Collections() {
  const { data, error, load } = useLoad('/products');
  const [name, setName] = useState(''), [edit, setEdit] = useState(null), [busy, act] = useAction();
  if (!data) return <Page title="Collections"><Loading error={error} retry={load} /></Page>;
  const run = async (fn, ok) => { if (await act(fn, ok)) { load(); return true; } };
  return (
    <Page title="Collections" narrow sub="These are the filter buttons above your products, in this order.">
      <Card flush>
        <form className="tools" onSubmit={async (e) => { e.preventDefault(); if (await run(() => post('/collections', { name }), 'Collection added')) setName(''); }}><input aria-label="New collection" placeholder="New collection, such as Summer" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /><button className="btn primary" disabled={busy}>Add</button></form>
        <ul className="rows">{data.collections.map((c, i) => <li key={c.id}><div>{edit?.id === c.id ? <form className="inline" onSubmit={async (e) => { e.preventDefault(); if (await run(() => put(`/collections/${c.id}`, { name: edit.name }), 'Renamed')) setEdit(null); }}><input aria-label="Name" autoFocus required maxLength={60} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /><button className="btn primary">Save</button><Btn onClick={() => setEdit(null)}>Cancel</Btn></form> : <><span><strong>{c.name}</strong><small>{data.products.filter((p) => p.set === c.name).length} products</small></span><span className="right"><button className="icon-btn" aria-label={`Move ${c.name} up`} disabled={!i || busy} onClick={() => run(() => put(`/collections/${c.id}`, { move: -1 }))}><Icon name="up" size={16} /></button><button className="icon-btn" aria-label={`Move ${c.name} down`} disabled={i === data.collections.length - 1 || busy} onClick={() => run(() => put(`/collections/${c.id}`, { move: 1 }))}><Icon name="down" size={16} /></button><Btn onClick={() => setEdit(c)}>Rename</Btn><Sure onYes={() => run(() => del(`/collections/${c.id}`), 'Collection deleted. Its products are still in the shop.')}>Delete</Sure></span></>}</div></li>)}</ul>
      </Card>
    </Page>
  );
}
