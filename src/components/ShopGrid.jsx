import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useShop } from '../lib/shop.jsx';
import { filters, products, shot } from '../data/products.js';
import { devices } from '../data/devices.js';
import ProductCard from './ProductCard.jsx';

export function DeviceSelect({ id }) {
  const { device, setDevice } = useShop();
  return (
    <select id={id} value={device} onChange={(e) => setDevice(e.target.value)}>
      {Object.entries(devices).map(([brand, list]) => <optgroup key={brand} label={brand}>{list.map((d) => <option key={d}>{d}</option>)}</optgroup>)}
    </select>
  );
}

const FIRST = 14;
export default function ShopGrid() {
  const { filter, setFilter, device } = useShop();
  const [all, setAll] = useState(false);
  useEffect(() => { if (filter !== 'All') setAll(false); }, [filter]);
  const list = useMemo(() => {
    if (filter !== 'All') return products.filter((p) => p.set === filter);
    // deal the sets out in turn so the first rows show the whole range
    const sets = filters.slice(1).map((f) => products.filter((p) => p.set === f));
    const out = [];
    for (let n = 0; out.length < products.length; n++) for (const s of sets) if (s[n]) out.push(s[n]);
    return out;
  }, [filter]);
  const shown = filter === 'All' && !all ? list.slice(0, FIRST) : list;

  return (
    <section className="shop wrap" id="shop">
      <div className="shop-head">
        <h2>
          <label htmlFor="device">Cases and extras for your</label><br />
          <span className="device-pick"><span aria-hidden="true">{device}</span><DeviceSelect id="device" /></span>
        </h2>
        <div className="filters" role="group" aria-label="Filter products">
          {filters.map((f) => (
            <button key={f} aria-pressed={f === filter} onClick={() => setFilter(f)}>
              {f === filter && <motion.span layoutId="filter" className="filter-on" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span>{f}</span><small>{f === 'All' ? products.length : products.filter((p) => p.set === f).length}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="grid">
        <AnimatePresence mode="popLayout" initial={false}>
          {shown.flatMap((p, i) => {
            const card = <ProductCard key={p.id} p={p} index={i} />;
            return filter === 'All' && i === 6 ? [<StudioTile key="studio-tile" />, card] : [card];
          })}
          {filter === 'All' && all && <PickTile key="pick-tile" />}
        </AnimatePresence>
      </div>
      {filter === 'All' && !all && <div className="more"><button className="btn" onClick={() => setAll(true)}>Show all {products.length} products</button></div>}
    </section>
  );
}

function PickTile() {
  const { setSheet } = useShop();
  const any = () => setSheet(products[Math.floor(Math.random() * products.length)].id);
  return (
    <motion.button className="tile pick" onClick={any} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <span className="tile-text"><strong>Can’t choose?</strong><span>Let chance pick one of the {products.length}.</span><em className="btn">Pick for me</em></span>
      <span className="pick-fan" aria-hidden="true">{['cat', 'lemon', 'moth'].map((id) => <img key={id} src={shot(id)} alt="" loading="lazy" />)}</span>
    </motion.button>
  );
}

function StudioTile() {
  return (
    <motion.a href="#studio" className="tile" layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <span className="tile-text"><strong>Put your name on it</strong><span>Pick a print, a frame colour and a word. Watch it wrap around the case in 3D.</span><em className="btn light">Start designing</em></span>
      <img src={shot('quilt', 'b')} alt="" loading="lazy" />
    </motion.a>
  );
}
