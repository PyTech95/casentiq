import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { Title } from './Title.jsx';
import { useShop } from '../lib/shop.jsx';
import { amount, format } from '../lib/money.js';
import { art, base, byId, shot } from '../data/products.js';
import { reduced, today, useNear } from '../lib/hooks.js';

const pairs = [['w-cobalt', 'strawberry'], ['w-strawberry', 'stripe'], ['w-stripe', 'dot'], ['w-indigo', 'lemon'], ['w-dot', 'ribbon'], ['w-confetti', 'carrara']];
const spring = { type: 'spring', stiffness: 520, damping: 24 };

function Snap() {
  const { add } = useShop();
  const [n, setN] = useState(0);
  const [on, setOn] = useState(false);
  const [pulse, setPulse] = useState(0);
  const bench = useRef(null), dock = useRef(null), wallet = useRef(null);
  const x = useMotionValue(0), y = useMotionValue(0);
  const [w, c] = pairs[n].map((id) => ({ ...base[id], ...byId[id] }));
  const buyable = pairs[n].map((id) => byId[id]).filter((p) => p && !p.soldOut);

  const gap = () => {
    const a = dock.current.getBoundingClientRect(), b = wallet.current.getBoundingClientRect();
    return [a.left + a.width / 2 - (b.left + b.width / 2), a.top + a.height / 2 - (b.top + b.height / 2)];
  };
  const attach = () => { const [dx, dy] = gap(); animate(x, x.get() + dx, spring); animate(y, y.get() + dy, spring); setOn(true); setPulse((v) => v + 1); };
  const detach = () => { animate(x, 0, spring); animate(y, 0, spring); setOn(false); };
  const drop = () => { const [dx, dy] = gap(); Math.hypot(dx, dy) < bench.current.clientWidth * 0.17 ? attach() : on ? detach() : (animate(x, 0, spring), animate(y, 0, spring)); };
  const tilt = useTransform(x, [-300, 0, 300], [-9, 7, 9]);

  return (
    <div className="snap" style={{ background: c.bg }}>
      <div className="acc-copy">
        <Title>Drag the wallet onto the case</Title>
        <p>The magnets do the last bit. Wallets hold your everyday cards and pull off when you need to charge.</p>
      </div>
      <div className="bench" ref={bench}>
        <motion.div className="bench-case" key={c.id} initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4 }}>
          <motion.img src={shot(c.id)} alt={`${c.name} case`} loading="lazy" draggable="false" key={pulse} animate={pulse ? { rotate: [0, -2.2, 1.4, 0], scale: [1, 0.985, 1] } : {}} transition={{ duration: 0.4 }} />
          <span className="dock" ref={dock} />
          {pulse > 0 && on && <motion.span key={`r${pulse}`} className="ring" initial={{ scale: 0.7, opacity: 0.9 }} animate={{ scale: 1.9, opacity: 0 }} transition={{ duration: 0.7, ease: 'easeOut' }} />}
        </motion.div>
        <motion.div className="bench-wallet" ref={wallet} drag dragConstraints={bench} dragElastic={0.2} dragMomentum={false} style={{ x, y, rotate: on ? 0 : tilt }} onDragEnd={drop} whileDrag={{ scale: 1.06, cursor: 'grabbing' }}>
          <img src={shot(w.id)} alt={`${w.name}`} loading="lazy" draggable="false" />
        </motion.div>
      </div>
      <div className="acc-foot">
        <button className="btn ghost" aria-pressed={on} onClick={() => (on ? detach() : attach())}>{on ? 'Pull it off' : 'Snap it on'}</button>
        <div className="mini" role="group" aria-label="Choose a wallet">
          {pairs.map(([id], i) => <button key={id} aria-pressed={i === n} aria-label={base[id].name} onClick={() => setN(i)} style={{ background: base[id].bg }}><img src={shot(id)} alt="" loading="lazy" /></button>)}
        </div>
        {buyable.length > 0 && <button className="btn" onClick={() => buyable.forEach((p) => add(p, p.kind === 'wallet' ? wallet.current : undefined))}>{buyable.length > 1 ? 'Add both' : `Add ${buyable[0].name}`} <Sum list={buyable} /></button>}
      </div>
    </div>
  );
}
function Sum({ list }) {
  const { currency } = useShop();
  return <span className="price">{format(list.reduce((n, p) => n + amount(p.prices, currency), 0), currency)}</span>;
}

const sheets = [
  { id: 'g-clear', label: 'Clear', text: 'Looks like no protector at all.' },
  { id: 'g-matte', label: 'Matte', text: 'Breaks up reflections from lamps and windows.' },
  { id: 'g-privacy', label: 'Privacy', text: 'Goes dark for the person sitting next to you.' },
];
function Glass() {
  const { add, price } = useShop();
  const [k, setK] = useState(2);
  const [a, setA] = useState(0);
  const [bench, seen] = useNear('-25% 0px', true);
  const touched = useRef(false);
  useEffect(() => {
    if (!seen) return;
    const run = animate(0, reduced() ? 24 : [0, 44, -18, 24], { duration: reduced() ? 0 : 3.2, ease: 'easeInOut', onUpdate: (v) => !touched.current && setA(Math.round(v)) });
    return () => run.stop();
  }, [seen]);
  const g = sheets[k], p = byId[g.id];
  const open = p && !p.soldOut;
  const turn = Math.abs(a) / 60;
  return (
    <div className="glass">
      <div className="acc-copy">
        <Title>Tilt the phone, pick your glass</Title>
        <p>{g.text}</p>
      </div>
      <div className="glass-bench" ref={bench}>
        <div className="handset" style={{ transform: `rotateY(${a}deg)` }}>
          <div className="handset-screen" style={{ backgroundImage: `url(${art('celestial')})` }}>
            <span className="island" /><b>9:41</b><small>{today()}</small>
            <p className="note"><strong>Surprise party</strong>Cake at 7. Don’t let Sam see this.</p>
            <i className="dark" style={{ opacity: g.id === 'g-privacy' ? Math.min(0.97, Math.max(0, turn - 0.16) * 1.9) : 0 }} />
            <i className="glare" style={{ opacity: g.id === 'g-matte' ? 0.16 : 0.75, filter: g.id === 'g-matte' ? 'blur(34px)' : 'none', transform: `translateX(${a * 3.2}px) rotate(18deg)` }} />
            {g.id === 'g-matte' && <i className="haze" />}
          </div>
        </div>
      </div>
      <div className="acc-foot">
        <div className="seg" role="group" aria-label="Type of glass">
          {sheets.map((s, i) => <button key={s.id} aria-pressed={i === k} onClick={() => setK(i)}>{s.label}</button>)}
        </div>
        <label className="tilt"><span>Tilt</span><input type="range" min="-60" max="60" value={a} onChange={(e) => { touched.current = true; setA(+e.target.value); }} /></label>
        {open && <button className="btn" onClick={() => add(p)}>Add {p.name} <span className="price">{price(p.prices)}</span></button>}
      </div>
    </div>
  );
}

export default function Accessories() {
  return <section className="acc" id="accessories" aria-label="Wallets and screen protectors"><Snap /><Glass /></section>;
}
