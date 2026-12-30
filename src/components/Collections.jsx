import { useRef } from 'react';
import { Title } from './Title.jsx';
import ProductCard from './ProductCard.jsx';
import { useShop } from '../lib/shop.jsx';
import { filters, products, shot } from '../data/products.js';
import { Arrow } from './Icons.jsx';

/** Newest prints in a sideways strip: the last products added in the admin come first */
export function NewIn() {
  const row = useRef(null);
  const fresh = products.filter((p) => !p.soldOut).slice(-12).reverse();
  if (fresh.length < 4) return null;
  const nudge = (d) => row.current?.scrollBy({ left: d * row.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className="newin wrap" aria-label="New in">
      <div className="band-head">
        <div><p className="kicker">Just landed</p><Title className="band-title">New prints, fresh off the press</Title></div>
        <div className="band-nav"><button aria-label="Scroll back" onClick={() => nudge(-1)}><span className="flip"><Arrow /></span></button><button aria-label="Scroll on" onClick={() => nudge(1)}><Arrow /></button></div>
      </div>
      <div className="newin-row" ref={row}>{fresh.map((p, i) => <ProductCard key={p.id} p={p} index={i} />)}</div>
    </section>
  );
}

/** One tile per collection, pictured with its first print */
export default function Collections() {
  const { goShop } = useShop();
  const sets = filters.slice(1).map((name) => ({ name, list: products.filter((p) => p.set === name) })).filter((s) => s.list.length);
  if (sets.length < 2) return null;
  return (
    <section className="sets wrap" aria-label="Shop by collection">
      <div className="band-head"><div><p className="kicker">{sets.length} collections</p><Title className="band-title">Find your kind of print</Title></div></div>
      <div className="sets-grid">
        {sets.map(({ name, list }) => {
          const lead = list[0];
          return (
            <button key={name} className="set-tile" onClick={() => goShop(name)}>
              <span className="set-media" style={{ background: lead.well ?? lead.bg }}><img src={shot(lead.id, 'a')} alt="" loading="lazy" width="400" height="400" /></span>
              <span className="set-name"><b>{name}</b><small>{list.length} {list.length === 1 ? 'print' : 'prints'}</small></span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
