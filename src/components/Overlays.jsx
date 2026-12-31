import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import CaseStage from '../three/CaseStage.jsx';
import CaseMock from './CaseMock.jsx';
import { cameraOf, PHOTO_LIKE } from '../data/devices.js';
import { useShop } from '../lib/shop.jsx';
import { useDialog } from '../lib/hooks.js';
import { SHOT_NAMES, art, byId, gallery, products, shot, store, styleShot } from '../data/products.js';
import { styleOf, styles } from '../data/styles.js';
import { mm, phones, specsFor, withCase } from '../data/specs.js';
import { oneMoreIsFree } from '../lib/offers.js';
import Info, { DELIVERY, offerLines, topics } from './Info.jsx';
import { DeviceSelect } from './ShopGrid.jsx';
import { Price } from './ProductCard.jsx';
import Checkout from './Checkout.jsx';
import { Contact, OutOfStock, Track } from './Help.jsx';
import { Close, Heart, Minus, Plus, Search, Spin } from './Icons.jsx';

const ease = [0.2, 0.8, 0.2, 1];
const Scrim = ({ onClick }) => <motion.div className="scrim" onClick={onClick} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />;

export default function Overlays() {
  const { panel, sheet, toast, flight } = useShop();
  return (
    <>
      <AnimatePresence>{panel === 'bag' && <BagPanel key="bag" />}</AnimatePresence>
      <AnimatePresence>{panel === 'search' && <SearchPanel key="search" />}</AnimatePresence>
      <AnimatePresence>{panel === 'checkout' && (store.waitlist?.on ? <OutOfStock key="oos" /> : <Checkout key="checkout" />)}</AnimatePresence>
      <AnimatePresence>{panel === 'contact' && <Contact key="contact" />}</AnimatePresence>
      <AnimatePresence>{panel === 'track' && <Track key="track" />}</AnimatePresence>
      <AnimatePresence>{sheet && byId[sheet] && <ProductSheet key="sheet" p={byId[sheet]} />}</AnimatePresence>
      {/* pages opened from the product window sit on top of it */}
      <AnimatePresence>{topics[panel] && <Info key={panel} which={panel} />}</AnimatePresence>
      <AnimatePresence>{toast && <motion.div key={toast} className="toast" role="status" initial={{ y: 60, opacity: 0, x: '-50%' }} animate={{ y: 0, opacity: 1, x: '-50%' }} exit={{ y: 30, opacity: 0, x: '-50%' }} transition={{ type: 'spring', stiffness: 420, damping: 30 }}>{toast}</motion.div>}</AnimatePresence>
      {flight && <Flight key={flight.n} f={flight} />}
    </>
  );
}

function Flight({ f }) {
  const { setFlight } = useShop();
  const to = document.getElementById('bag-button')?.getBoundingClientRect();
  if (!to) return null;
  return (
    <motion.img className="flight" src={f.image} alt="" style={{ left: f.x, top: f.y, width: f.w, height: f.h }}
      initial={{ x: 0, y: 0, scale: 1, rotate: 0, opacity: 1 }}
      animate={{ x: to.left + to.width / 2 - (f.x + f.w / 2), y: to.top + to.height / 2 - (f.y + f.h / 2), scale: 0.06, rotate: 24, opacity: [1, 1, 0.4] }}
      transition={{ duration: 0.75, ease: [0.5, 0, 0.3, 1], y: { duration: 0.75, ease: [0.3, -0.3, 0.4, 1] } }}
      onAnimationComplete={() => setFlight(null)} />
  );
}

function BagPanel() {
  const { bag, setQty, sums, cents, currency, price, setPanel, goShop, count } = useShop();
  const close = () => setPanel(null);
  const ref = useDialog(true, close);
  return (
    <div className="over">
      <Scrim onClick={close} />
      <motion.aside className="drawer" role="dialog" aria-modal="true" aria-label="Your bag" tabIndex={-1} ref={ref} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.42, ease }}>
        <header><h2>Your bag</h2><button className="icon" aria-label="Close bag" onClick={close}><Close /></button></header>
        {!count ? (
          <div className="empty"><p>Nothing in here yet.</p><button className="btn" onClick={() => goShop('All')}>Find a case</button></div>
        ) : (
          <>
            <ul className="lines">
              <AnimatePresence initial={false}>
                {bag.map((x) => (
                  <motion.li key={x.key} layout initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} transition={{ duration: 0.28 }}>
                    <span className="line-img" style={{ background: x.bg }}><img src={x.image} alt="" /></span>
                    <div><h3>{x.name}</h3><p>{x.note}</p>
                      <div className="qty"><button aria-label={`One less ${x.name}`} onClick={() => setQty(x.key, x.qty - 1)}><Minus size={16} /></button><span>{x.qty}</span><button aria-label={`One more ${x.name}`} onClick={() => setQty(x.key, x.qty + 1)}><Plus size={16} /></button></div>
                    </div>
                    <span className="price">{price(x.prices)}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <footer>
              {oneMoreIsFree(count, store) && <p className="offer-hint">Add one more item and the cheapest one is free.</p>}
              {sums.discount > 0 && <><div className="total sub"><span>Subtotal</span><span className="price">{cents(sums.subtotal)}</span></div><div className="total sub"><span>{sums.label}</span><span className="price">−{cents(sums.discount)}</span></div></>}
              <div className="total"><span>{sums.discount > 0 ? (store.shipping?.[currency]?.rate === 0 ? 'Total' : 'Total before delivery') : 'Subtotal'}</span><span className="price big">{cents(sums.subtotal - sums.discount)}</span></div>
              <button className="btn wide" disabled={store.checkout === 'off'} onClick={() => setPanel('checkout')}>{store.checkout === 'off' ? 'Orders are closed right now' : 'Check out'}</button>
            </footer>
          </>
        )}
      </motion.aside>
    </div>
  );
}

function SearchPanel() {
  const { setPanel, setSheet, price } = useShop();
  const [q, setQ] = useState('');
  const close = () => setPanel(null);
  const ref = useDialog(true, close);
  const input = useRef(null);
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);
  const hits = useMemo(() => {
    const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean).map((w) => (w.length > 3 ? w.replace(/(ies|es|y|s)$/, '') : w)); // daisy finds daisies
    return words.length ? products.filter((p) => words.every((w) => `${p.name} ${p.set} ${p.kind} ${p.blurb}`.toLowerCase().includes(w))) : products.filter((p) => ['ctq-midnight-herbarium', 'ctq-ocean-glaze', 'ctq-cherry-postcard', 'ctq-copper-dunes', 'ctq-crimson-poppy', 'ctq-atelier-grid'].includes(p.id));
  }, [q]);
  return (
    <div className="over">
      <Scrim onClick={close} />
      <motion.div className="search" role="dialog" aria-modal="true" aria-label="Search" tabIndex={-1} ref={ref} initial={{ y: '-100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.42, ease }}>
        <div className="search-bar"><Search /><input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try botanical, ocean or geometric" aria-label="Search products" /><button className="icon" aria-label="Close search" onClick={close}><Close /></button></div>
        {hits.length ? (
          <ul className="hits">{hits.slice(0, 12).map((p) => <li key={p.id}><button onClick={() => { close(); setSheet(p.id); }}><span style={{ background: p.well ?? p.bg }}><img src={shot(p.id)} alt="" /></span><strong>{p.name}</strong><span className="price">{price(p.prices)}</span></button></li>)}</ul>
        ) : <p className="nohits">No match for “{q}”. Try a colour, a flower or a season.</p>}
      </motion.div>
    </div>
  );
}

function ProductSheet({ p }) {
  const { setSheet, setPanel, add, saved, toggleSaved, device, currency } = useShop();
  const close = () => setSheet(null);
  const ref = useDialog(true, close);
  const pics = gallery(p.id);
  const spin = !!p.art && !p.a && pics.length < 2; // real photos (uploaded, or the product's own 4) replace the 3D view
  const [view, setView] = useState(0); // a picture's index, 'style' for the chosen case style, or 'live' for the 3D view
  const [style, setStyle] = useState('classic');
  const styleable = p.kind === 'case' && !!styleShot(p.id, 'classic');
  const [dir, setDir] = useState(1);
  const loved = saved.includes(p.id);
  const pair = (x) => x.id === `w-${p.id}` || `w-${x.id}` === p.id;
  const also = products.filter((x) => x.id !== p.id && (x.set === p.set || x.id === `w-${p.id}` || `w-${x.id}` === p.id)).sort((x, y) => pair(y) - pair(x)).slice(0, 4);
  // the case drawn for the chosen phone leads when that phone looks different from the one in the photos
  const mockable = false; // computer-made per-phone pictures are off until real mockup photos for each phone arrive (see CaseMock.jsx)
  const otherPhone = p.kind === 'case' && !PHOTO_LIKE.includes(cameraOf(device));
  const mockFirst = mockable && !PHOTO_LIKE.includes(cameraOf(device));
  const seq = mockable ? ['mock', ...pics.map((_, i) => i)] : pics.map((_, i) => i);
  useEffect(() => { setView(mockFirst ? 'mock' : 0); setStyle('classic'); ref.current?.scrollTo(0, 0); }, [p.id, ref]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useRef(device);
  useEffect(() => { if (shown.current !== device && mockable) { setDir(1); setView('mock'); } shown.current = device; }, [device, mockable]);
  const go = (by) => { setDir(by); setView((v) => seq[(Math.max(0, seq.indexOf(v)) + by + seq.length) % seq.length]); };
  const pickStyle = (id) => { setStyle(id); setDir(1); if (view !== 'live') setView('style'); };
  const phone = phones[device];
  const forPhone = p.kind === 'case' || p.kind === 'glass';
  const names = p.a ? ['Back', 'Angle', 'Side', 'Front'] : p.views ?? SHOT_NAMES;
  return (
    <div className="over">
      <Scrim onClick={close} />
      <motion.div className="sheet" role="dialog" aria-modal="true" aria-label={p.name} tabIndex={-1} ref={ref} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.5, ease }}>
        <button className="icon sheet-close" aria-label="Close" onClick={close}><Close /></button>
        <div className="sheet-media" style={{ background: view === 'live' ? p.bg : p.well ?? p.bg }}>
          {view === 'mock' ? (
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div key={`${p.id}-${device}`} className="sheet-img sheet-mock" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease }}
                drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.4} onDragEnd={(e, i) => { if (Math.abs(i.offset.x) > 60) go(i.offset.x < 0 ? 1 : -1); }}>
                <CaseMock device={device} print={art(p.art)} frame={p.frame} body={p.body} label={`${p.name} case on ${device}`} />
                <span className="mock-tag">Shown on {device}</span>
              </motion.div>
            </AnimatePresence>
          ) : view === 'live' ? <CaseStage key={p.id} caseStyle={style} look={{ src: art(p.art), frame: p.frame, body: p.body, screen: p.hue ?? p.bg }} still={shot(p.id)} options={{ fit: 20.5 }} label={`${p.name} in 3D. Drag to turn it.`} /> : view === 'style' ? (
            <AnimatePresence initial={false} mode="popLayout">
              <motion.img key={`${p.id}-${style}`} className="sheet-img" src={styleShot(p.id, style)} alt={`${p.name}, ${styleOf(style).name} case`} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3, ease }} />
            </AnimatePresence>
          ) : (
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.img key={`${p.id}-${view}`} className="sheet-img" src={pics[view]} alt={`${p.name}, ${(names[view] ?? `picture ${view + 1}`).toLowerCase()} view`} custom={dir}
                initial={{ opacity: 0, x: dir * 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -60 }} transition={{ duration: 0.3, ease }}
                drag={pics.length > 1 ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.4} onDragEnd={(e, i) => { if (Math.abs(i.offset.x) > 60) go(i.offset.x < 0 ? 1 : -1); }} />
            </AnimatePresence>
          )}
          {seq.length > 1 && (typeof view === 'number' || view === 'mock') && <><button className="icon arrow prev" aria-label="Previous picture" onClick={() => go(-1)}>‹</button><button className="icon arrow next" aria-label="Next picture" onClick={() => go(1)}>›</button></>}
          <div className="views" role="group" aria-label="Pictures">
            {mockable && <button className="pic pic-mock" aria-pressed={view === 'mock'} aria-label={`On your ${device}`} onClick={() => { setDir(-1); setView('mock'); }}><CaseMock device={device} print={art(p.art)} frame={p.frame} body={p.body} size={240} /></button>}
            {pics.map((src, i) => <button key={src} className="pic" aria-pressed={view === i} aria-label={`${names[i] ?? 'Picture'} view`} onClick={() => { setDir(typeof view === 'number' && i < view ? -1 : 1); setView(i); }}><img src={src} alt="" /></button>)}
            {spin && <button aria-pressed={view === 'live'} onClick={() => setView('live')}><Spin size={18} />3D</button>}
          </div>
        </div>
        <div className="sheet-info">
          <h2>{p.name}</h2>
          <Price p={p} className="big" />
          <p className="lede">{p.blurb}</p>
          {p.kind === 'wallet' ? <p className="fits">Fits any case with a magnet ring.</p> : p.kind === 'other' ? null : <label className="field" htmlFor="sheet-device"><span>Your phone</span><DeviceSelect id="sheet-device" />{otherPhone && <small className="photo-note">Photos show this design on an iPhone. Your case is made for the {device}, with the cut-outs for its own camera and buttons.</small>}</label>}
          {styleable && (
            <label className="field" htmlFor="sheet-style"><span>Case style</span>
              <select id="sheet-style" value={style} onChange={(e) => pickStyle(e.target.value)}>{styles.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
              <small>{styleOf(style).note}</small>
            </label>
          )}
          <div className="row">
            <button className="btn grow" disabled={p.soldOut} onClick={() => add(styleable ? { ...p, note: `${device} · ${styleOf(style).name}` } : p)}>{p.soldOut ? 'Sold out' : 'Add to bag'}</button>
            <button className="icon ring-btn" aria-pressed={loved} aria-label={loved ? 'Remove from saved' : 'Save for later'} onClick={() => toggleSaved(p.id)}><Heart on={loved} /></button>
          </div>
          <ul className="perks-mini">{offerLines(currency).map((l) => <li key={l}>{l}</li>)}</ul>
          <div className="facts-acc">
            <details open>
              <summary>Specifications</summary>
              <dl className="spec">{specsFor(p).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
            </details>
            {forPhone && (
              <details>
                <summary>Phone details and size</summary>
                <dl className="spec">
                  <div><dt>Made for</dt><dd>{device}</dd></div>
                  {phone && <div><dt>Screen</dt><dd>{phone.screen} inches</dd></div>}
                  {phone?.dims && <div><dt>Phone size</dt><dd>{mm(phone.dims)}{phone.grams ? `, ${phone.grams} g` : ''}</dd></div>}
                  {phone?.dims && p.kind === 'case' && <div><dt>With the case on</dt><dd>{mm(withCase(phone.dims))}</dd></div>}
                </dl>
                <button className="link" onClick={() => setPanel('size')}>See the full size guide</button>
              </details>
            )}
            <details>
              <summary>Shipping</summary>
              <p>{DELIVERY} Orders are dispatched promptly, with reliable tracking. Delivery times vary depending on the destination.</p>
              <button className="link" onClick={() => setPanel('delivery')}>Shipping and delivery times</button>
            </details>
            <details>
              <summary>Returns</summary>
              <p>Easy returns within {store.returnDays ?? 7} days of delivery. Damaged on arrival? We replace it free.</p>
              <button className="link" onClick={() => setPanel('returns')}>Returns and refunds</button>
            </details>
          </div>
          {also.length > 0 && <h3>Goes with it</h3>}
          <div className="also">{also.map((x) => <button key={x.id} onClick={() => setSheet(x.id)} aria-label={x.name} style={{ background: x.well ?? x.bg }}><img src={shot(x.id)} alt="" /></button>)}</div>
        </div>
      </motion.div>
    </div>
  );
}
