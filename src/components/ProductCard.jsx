import { useRef } from 'react';
import { motion } from 'motion/react';
import { useShop } from '../lib/shop.jsx';
import { shot } from '../data/products.js';
import { amount } from '../lib/money.js';
import { Heart, Plus } from './Icons.jsx';

export const Price = ({ p, className = '' }) => {
  const { price, currency } = useShop();
  const was = p.compare?.[currency] > amount(p.prices, currency);
  return <span className={`price ${className}`}>{was && <s>{price(p.compare)}</s>}{price(p.prices)}</span>;
};
const kind = { case: 'Magnetic case', wallet: 'Magnetic wallet', glass: 'Screen protector', other: 'Accessory' };

export default function ProductCard({ p, index = 0 }) {
  const { add, setSheet, saved, toggleSaved } = useShop();
  const img = useRef(null);
  const loved = saved.includes(p.id);
  return (
    <motion.article className="card" layout="position"
      initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.35, delay: Math.min(index % 8, 7) * 0.03, ease: [0.2, 0.8, 0.2, 1], layout: { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] } }}>
      <div className="card-media" style={{ background: p.well ?? p.bg }}>
        <button className="card-open" onClick={() => setSheet(p.id)} aria-label={`View ${p.name}`}>
          <img ref={img} className="view-a" src={shot(p.id, 'a')} alt={`${p.name}, front view`} loading="lazy" width="640" height="960" />
          <img className="view-b" src={shot(p.id, 'b')} alt="" loading="lazy" width="640" height="960" />
        </button>
        <button className="card-heart" data-on={loved || undefined} aria-pressed={loved} aria-label={loved ? `Remove ${p.name} from saved` : `Save ${p.name}`} onClick={() => toggleSaved(p.id)}><Heart on={loved} size={20} /></button>
        {p.soldOut ? <span className="card-sold">Sold out</span> : <button className="card-add" aria-label={`Add ${p.name} to bag`} onClick={() => add(p, img.current)}><Plus size={20} /><span>Add to bag</span></button>}
      </div>
      <div className="card-info">
        <h3>{p.name}</h3>
        <Price p={p} />
        <p>{p.clear ? 'Clear magnetic case' : kind[p.kind]}</p>
      </div>
    </motion.article>
  );
}
