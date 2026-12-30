import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { Title } from './Title.jsx';
import { useShop } from '../lib/shop.jsx';
import { base, byId, products, thumb } from '../data/products.js';

// the calmer, grown-up prints lead; the rest fill in behind them
const lead = ['ctq-midnight-herbarium', 'ctq-alpine-etch', 'ctq-ocean-glaze', 'ctq-crimson-poppy', 'ctq-copper-dunes', 'ctq-cobalt-porcelain', 'ctq-lagoon-leaves', 'ctq-orchid-veil', 'ctq-cherry-postcard', 'ctq-night-constellation', 'ctq-rosewood-grain', 'ctq-citrus-market', 'ctq-paper-cranes', 'ctq-wildflower-field', 'ctq-violet-static', 'ctq-monarch-trail'];
const printed = lead.map((id) => base[id]).filter((p) => p?.art);

const cols = 8;
const columns = Array.from({ length: cols }, (_, c) => Array.from({ length: 5 }, (_, r) => printed[(c * 5 + r * 3 + c) % printed.length]));

export default function PrintWall() {
  const { setSheet, goShop } = useShop();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const s = useSpring(scrollYProgress, { stiffness: 100, damping: 26 });
  const up = useTransform(s, [0, 1], ['4%', '-26%']);
  const down = useTransform(s, [0, 1], ['-26%', '4%']);
  return (
    <section className="wall" ref={ref}>
      <div className="wall-grid">
        {columns.map((list, c) => (
          <motion.div key={c} className="wall-col" style={{ y: c % 2 ? down : up }}>
            {list.map((p, r) => <button key={`${p.id}${r}`} onClick={() => byId[p.id] && setSheet(p.id)} tabIndex={-1} aria-hidden="true"><img src={thumb(p.art)} alt="" loading="lazy" width="260" height="543" /></button>)}
          </motion.div>
        ))}
      </div>
      <div className="wall-copy">
        <Title>{`${products.length} prints. Pick a favourite, we dare you.`}</Title>
        <button className="btn" onClick={() => goShop('All')}>Shop all cases</button>
      </div>
    </section>
  );
}
