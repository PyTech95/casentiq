import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { HeroTitle } from './Title.jsx';
import CaseStage from '../three/CaseStage.jsx';
import { useShop } from '../lib/shop.jsx';
import { art, byId, shot, thumb } from '../data/products.js';
import { reduced } from '../lib/hooks.js';

const line = ['strawberry', 'koi', 'daisy', 'pines', 'retro', 'indigo', 'desert'].map((id) => byId[id]);
const words = ['side', 'look', 'mood', 'season', 'decade', 'story', 'view'];
const look = (p) => ({ src: art(p.art), frame: p.frame, body: p.body, screen: p.bg });

export default function Hero() {
  const { price, add, setSheet, goShop } = useShop();
  const [i, setI] = useState(0);
  const [turn, setTurn] = useState(0);
  const [base, setBase] = useState(line[0].bg);
  const [flood, setFlood] = useState(null);
  const [auto, setAuto] = useState(() => !reduced());
  const root = useRef(null);
  const view = useRef(null);
  const p = line[i];
  const { scrollYProgress } = useScroll({ target: root, offset: ['start start', 'end start'] });
  const stageY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);

  const pick = useCallback((n, e) => {
    if (n === i) return;
    const next = line[n];
    const box = root.current.getBoundingClientRect();
    const from = e?.currentTarget.getBoundingClientRect();
    setFlood({ key: Date.now(), color: next.bg, x: from ? from.left + from.width / 2 - box.left : box.width * 0.68, y: from ? from.top + from.height / 2 - box.top : box.height * 0.5 });
    setI(n);
    setTurn((t) => t + 1);
    view.current?.stage?.change(look(next));
  }, [i]);

  useEffect(() => {
    if (!auto) return;
    const t = setTimeout(() => { if (!document.hidden && scrollY < innerHeight * 0.6) pick((i + 1) % line.length); else setAuto((a) => a); }, 5200);
    return () => clearTimeout(t);
  }, [auto, i, pick]);

  const first = useMemo(() => look(line[0]), []);
  return (
    <section className="hero" id="top" ref={root} style={{ background: base }}>
      {flood && (
        <motion.div key={flood.key} className="flood" style={{ background: flood.color }} aria-hidden="true"
          initial={{ clipPath: `circle(0px at ${flood.x}px ${flood.y}px)` }}
          animate={{ clipPath: `circle(${Math.hypot(innerWidth, innerHeight) * 1.15}px at ${flood.x}px ${flood.y}px)` }}
          transition={{ duration: reduced() ? 0 : 1.05, ease: [0.65, 0, 0.2, 1] }}
          onAnimationComplete={() => setBase(flood.color)} />
      )}
      <HeroTitle word={words[i]} turn={turn} />
      <motion.div className="hero-stage" style={{ y: stageY }}>
        <CaseStage ref={view} look={first} still={shot(p.id)} options={{ pose: [0.12, -0.5, 0.13], fit: 21.5 }} onTouch={() => setAuto(false)} label={`${p.name} case in 3D. Drag to turn it.`} />
        <div className="hero-shadow" aria-hidden="true" />
      </motion.div>
      <div className="hero-copy">
        <p>Original prints on magnetic cases for iPhone, Galaxy and Pixel. From {price(15)}.</p>
        <div className="row">
          <button className="btn" onClick={() => goShop('All')}>Shop all cases</button>
          <a className="btn ghost" href="#studio">Design your own</a>
        </div>
      </div>
      <div className="hero-pick">
        <div className="hero-now">
          <AnimatePresence mode="wait" initial={false}>
            <motion.button key={p.id} className="hero-name" onClick={() => setSheet(p.id)} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.22 }}>
              <strong>{p.name}</strong><span className="price">{price(p.usd)}</span>
            </motion.button>
          </AnimatePresence>
          <button className="btn small" onClick={() => add({ ...p, image: shot(p.id) })}>Add to bag</button>
        </div>
        <div className="rail" role="group" aria-label="Choose a print">
          {line.map((x, n) => (
            <button key={x.id} className="chip-case" aria-pressed={n === i} aria-label={x.name} onClick={(e) => { setAuto(false); pick(n, e); }}>
              <img src={thumb(x.art)} alt="" width="44" height="92" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
