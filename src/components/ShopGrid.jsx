import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useShop } from '../lib/shop.jsx';
import { byId, filters, products, shot } from '../data/products.js';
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

const FIRST = Infinity; // show every product at once (was 14 plus a "Show all products" button)
export default function ShopGrid() {
  const { filter, setFilter, device } = useShop();
  const [all, setAll] = useState(false);
  useEffect(() => { if (filter !== 'All') setAll(false); }, [filter]);
  const list = useMemo(() => (filter === 'All' ? products : products.filter((p) => p.set === filter)), [filter]);
  const shown = filter === 'All' && !all ? list.slice(0, FIRST) : list;
  const tile = filter === 'All' && shown.length > 6; // the design-your-own tile takes two places
  const end = filter === 'All' && shown.length === products.length && list.length > 10;

  return (
    <section className="shop wrap" id="shop">
      <Trio device={device} />
      <div className="shop-head">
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
            return tile && i === 6 ? [<StudioTile key="studio-tile" />, card] : [card];
          })}
          {end && <PickTile key="pick-tile" n={list.length + 2} />}
        </AnimatePresence>
      </div>
      {shown.length < list.length && <div className="more"><button className="btn" onClick={() => setAll(true)}>Show all products</button></div>}
    </section>
  );
}

// three cases fanned out on a dark band, with the phone picker beside them
const TRIO = ['ctq-midnight-herbarium', 'ctq-cherry-postcard', 'ctq-ocean-glaze'];
function Trio({ device }) {
  const { setSheet } = useShop();
  const list = TRIO.filter((id) => shot(id));
  return (
    <div className="trio">
      <div className="trio-copy">
        <h2>Cases as considered as the phone inside</h2>
        <p>Slim, drop-tested protection in botanicals, landscapes, geometric prints and more. Made for iPhone, Samsung Galaxy and Google Pixel.</p>
        <label className="trio-pick" htmlFor="device"><span>Shopping for</span><span className="device-pick"><span aria-hidden="true">{device}</span><DeviceSelect id="device" /></span></label>
      </div>
      <div className="trio-stage" aria-hidden="true">
        {list.map((id, i) => <motion.button key={id} tabIndex={-1} className={`trio-case t${i}`} onClick={() => setSheet(id)} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.7, delay: i * 0.12, ease: [0.2, 0.8, 0.2, 1] }}><img src={shot(id)} alt="" loading="lazy" /></motion.button>)}
        {byId[list[1]] && <span className="trio-tag">{byId[list[1]].name}</span>}
      </div>
    </div>
  );
}

function PickTile({ n }) {
  const { setSheet } = useShop();
  // stretch over whatever is left of the last row, on wide (4) and medium (3) grids
  const left = (cols) => { const r = cols - (n % cols); return r === cols || r === 1 ? 0 : r; };
  const fit = [left(4) ? '' : 'no-wide', left(3) ? '' : 'no-mid', n % 2 ? '' : 'no-slim'].join(' ');
  const any = () => setSheet(products[Math.floor(Math.random() * products.length)].id);
  return (
    <motion.button className={`tile pick ${fit}`} style={{ '--wide': left(4), '--mid': left(3) }} onClick={any} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <span className="tile-text"><strong>Can’t choose?</strong><span>Let chance pick one of the {products.length}.</span><em className="btn">Pick for me</em></span>
      <span className="pick-fan" aria-hidden="true">{['ctq-copper-dunes', 'ctq-cobalt-porcelain', 'ctq-rosewood-grain'].map((id) => <img key={id} src={shot(id)} alt="" loading="lazy" />)}</span>
    </motion.button>
  );
}

function StudioTile() {
  return (
    <motion.a href="#studio" className="tile" layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <span className="tile-text"><strong>Put your name or photo on it</strong><span>Pick a print and add a name, or upload your own photo or design. See it on the case in 3D.</span><em className="btn light">Start designing</em></span>
      <img src={shot('ctq-wildflower-field', 'b')} alt="" loading="lazy" />
    </motion.a>
  );
}
