import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import CaseStage from '../three/CaseStage.jsx';
import { useShop } from '../lib/shop.jsx';
import { useDialog } from '../lib/hooks.js';
import { art, byId, products, shot, store } from '../data/products.js';
import { DeviceSelect } from './ShopGrid.jsx';
import { Price } from './ProductCard.jsx';
import Checkout from './Checkout.jsx';
import { Contact, Policy, Track } from './Help.jsx';
import { Close, Heart, Minus, Plus, Search, Spin } from './Icons.jsx';

const ease = [0.2, 0.8, 0.2, 1];
const Scrim = ({ onClick }) => <motion.div className="scrim" onClick={onClick} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />;

export default function Overlays() {
  const { panel, sheet, toast, flight } = useShop();
  return (
    <>
      <AnimatePresence>{panel === 'bag' && <BagPanel key="bag" />}</AnimatePresence>
      <AnimatePresence>{panel === 'search' && <SearchPanel key="search" />}</AnimatePresence>
      <AnimatePresence>{panel === 'checkout' && <Checkout key="checkout" />}</AnimatePresence>
      <AnimatePresence>{panel === 'contact' && <Contact key="contact" />}</AnimatePresence>
      <AnimatePresence>{panel === 'track' && <Track key="track" />}</AnimatePresence>
      <AnimatePresence>{(panel === 'delivery' || panel === 'returns') && <Policy key="policy" which={panel} />}</AnimatePresence>
      <AnimatePresence>{sheet && byId[sheet] && <ProductSheet key="sheet" p={byId[sheet]} />}</AnimatePresence>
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
  const { bag, setQty, subtotal, price, setPanel, goShop, count } = useShop();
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
            <footer><div className="total"><span>Subtotal</span><span className="price big">{subtotal}</span></div><button className="btn wide" disabled={store.checkout === 'off'} onClick={() => setPanel('checkout')}>{store.checkout === 'off' ? 'Orders are closed right now' : 'Check out'}</button></footer>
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
    return words.length ? products.filter((p) => words.every((w) => `${p.name} ${p.set} ${p.kind} ${p.blurb}`.toLowerCase().includes(w))) : products.filter((p) => ['lemon', 'fairisle', 'w-stripe', 'cat', 'cleardaisy', 'moth'].includes(p.id));
  }, [q]);
  return (
    <div className="over">
      <Scrim onClick={close} />
      <motion.div className="search" role="dialog" aria-modal="true" aria-label="Search" tabIndex={-1} ref={ref} initial={{ y: '-100%' }} animate={{ y: 0 }} exit={{ y: '-100%' }} transition={{ duration: 0.42, ease }}>
        <div className="search-bar"><Search /><input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try daisy, holiday or wallet" aria-label="Search products" /><button className="icon" aria-label="Close search" onClick={close}><Close /></button></div>
        {hits.length ? (
          <ul className="hits">{hits.slice(0, 12).map((p) => <li key={p.id}><button onClick={() => { close(); setSheet(p.id); }}><span style={{ background: p.bg }}><img src={shot(p.id)} alt="" /></span><strong>{p.name}</strong><span className="price">{price(p.prices)}</span></button></li>)}</ul>
        ) : <p className="nohits">No match for “{q}”. Try a colour, a flower or a season.</p>}
      </motion.div>
    </div>
  );
}

function ProductSheet({ p }) {
  const { setSheet, add, saved, toggleSaved, device } = useShop();
  const close = () => setSheet(null);
  const ref = useDialog(true, close);
  const live = !!p.art && !p.a; // a picture uploaded in the admin panel replaces the 3D view
  const views = shot(p.id, 'b') !== shot(p.id, 'a') ? ['a', 'b'] : ['a'];
  const [view, setView] = useState(live ? 'live' : 'a');
  const loved = saved.includes(p.id);
  const pair = (x) => x.id === `w-${p.id}` || `w-${x.id}` === p.id;
  const also = products.filter((x) => x.id !== p.id && (x.set === p.set || x.id === `w-${p.id}` || `w-${x.id}` === p.id)).sort((x, y) => pair(y) - pair(x)).slice(0, 4);
  useEffect(() => { setView(live ? 'live' : 'a'); ref.current?.scrollTo(0, 0); }, [p.id, live, ref]);
  return (
    <div className="over">
      <Scrim onClick={close} />
      <motion.div className="sheet" role="dialog" aria-modal="true" aria-label={p.name} tabIndex={-1} ref={ref} initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }} transition={{ duration: 0.5, ease }}>
        <button className="icon sheet-close" aria-label="Close" onClick={close}><Close /></button>
        <motion.div className="sheet-media" animate={{ background: p.bg }}>
          {view === 'live' ? <CaseStage key={p.id} look={{ src: art(p.art), frame: p.frame, body: p.body, screen: p.bg }} still={shot(p.id)} options={{ fit: 20.5 }} label={`${p.name} in 3D. Drag to turn it.`} /> : <img className="sheet-img" src={shot(p.id, view)} alt={`${p.name}, ${view === 'a' ? 'front' : 'angled'} view`} />}
          <div className="views" role="group" aria-label="Views">
            {live && <button aria-pressed={view === 'live'} onClick={() => setView('live')}><Spin size={18} />Spin it</button>}
            {(live || views.length > 1) && views.map((v) => <button key={v} className="pic" aria-pressed={view === v} aria-label={v === 'a' ? 'Front view' : 'Angled view'} onClick={() => setView(v)}><img src={shot(p.id, v)} alt="" /></button>)}
          </div>
        </motion.div>
        <div className="sheet-info">
          <h2>{p.name}</h2>
          <Price p={p} className="big" />
          <p className="lede">{p.blurb}</p>
          {p.kind === 'wallet' ? <p className="fits">Fits any case with a magnet ring.</p> : p.kind === 'other' ? null : <label className="field" htmlFor="sheet-device"><span>Your phone</span><DeviceSelect id="sheet-device" /></label>}
          <div className="row">
            <button className="btn grow" disabled={p.soldOut} onClick={() => add(p)}>{p.soldOut ? 'Sold out' : 'Add to bag'}</button>
            <button className="icon ring-btn" aria-pressed={loved} aria-label={loved ? 'Remove from saved' : 'Save for later'} onClick={() => toggleSaved(p.id)}><Heart on={loved} /></button>
          </div>
          {also.length > 0 && <h3>Goes with it</h3>}
          <div className="also">{also.map((x) => <button key={x.id} onClick={() => setSheet(x.id)} aria-label={x.name} style={{ background: x.bg }}><img src={shot(x.id)} alt="" /></button>)}</div>
        </div>
      </motion.div>
    </div>
  );
}
