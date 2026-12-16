import { useEffect, useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';
import { Title } from './Title.jsx';
import { useShop } from '../lib/shop.jsx';
import { base, byId, shot } from '../data/products.js';
import { reduced, useNear } from '../lib/hooks.js';
import sky from '../assets/scene/sky.webp';
import mid from '../assets/scene/mid.webp';
import front from '../assets/scene/front.webp';

function Snow() {
  const [ref, near] = useNear('100px');
  const canvas = useRef(null);
  useEffect(() => {
    if (!near || reduced()) return;
    const c = canvas.current, x = c.getContext('2d');
    let raf, w, h, flakes = [];
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const size = () => {
      w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr;
      flakes = Array.from({ length: Math.min(150, Math.round(w / 8)) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1.2 + Math.random() * 3.6, s: 0.3 + Math.random() * 0.9, a: Math.random() * 6 }));
    };
    const ro = new ResizeObserver(size); ro.observe(c); size();
    const draw = (t) => {
      x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.s * (0.5 + f.r * 0.22); f.x += Math.sin(t / 1600 + f.a) * 0.35;
        if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
        x.globalAlpha = 0.45 + f.r * 0.13; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 7); x.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [near]);
  return <div ref={ref} className="snow" aria-hidden="true"><canvas ref={canvas} /></div>;
}

const fan = [['bauble', -1.5], ['fairisle', -0.5], ['pines', 0.5], ['tartan', 1.5]];

export default function Holiday() {
  const { goShop, setSheet } = useShop();
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const s = useSpring(scrollYProgress, { stiffness: 120, damping: 28 });
  const ySky = useTransform(s, [0, 1], ['-6%', '6%']);
  const yMid = useTransform(s, [0, 1], ['5%', '-3%']);
  const yFront = useTransform(s, [0, 1], ['14%', '-8%']);
  const open = useTransform(s, [0.12, 0.5], [0, 1]);
  return (
    <section className="holiday" ref={ref}>
      <motion.img className="layer" src={sky} style={{ y: ySky }} alt="" loading="lazy" />
      <motion.img className="layer" src={mid} style={{ y: yMid }} alt="" loading="lazy" />
      <div className="holiday-copy">
        <Title>Holiday prints</Title>
        <p>Baubles, knitwear, tartan and one very small cabin.</p>
        <button className="btn light" onClick={() => goShop('Holiday')}>See the holiday set</button>
      </div>
      <div className="fan">
        {fan.map(([id, n]) => <FanCase key={id} id={id} n={n} open={open} onOpen={() => (byId[id] ? setSheet(id) : goShop('Holiday'))} />)}
      </div>
      <motion.img className="layer front" src={front} style={{ y: yFront }} alt="" loading="lazy" />
      <Snow />
    </section>
  );
}

function FanCase({ id, n, open, onOpen }) {
  const x = useTransform(open, [0, 1], ['0%', `${n * 52}%`]);
  const rotate = useTransform(open, [0, 1], [0, n * 8]);
  const y = useTransform(open, [0, 1], ['46%', `${Math.abs(n) * Math.abs(n) * 4}%`]);
  return (
    <motion.button className="fan-case" style={{ x, y, rotate }} whileHover={{ scale: 1.05 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }} onClick={onOpen} aria-label={`View ${base[id].name}`}>
      <img src={shot(id)} alt="" loading="lazy" />
    </motion.button>
  );
}
