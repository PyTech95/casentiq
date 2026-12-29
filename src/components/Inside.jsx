import { useCallback, useRef, useState } from 'react';
import { useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { Title } from './Title.jsx';
import CaseStage from '../three/CaseStage.jsx';
import { art, base, shot } from '../data/products.js';

const parts = [
  { name: 'Camera ring', text: 'Stands taller than the lenses, so a phone laid on its back rests on the ring.', at: ['camring', 3.4, 4.0, 1.4] },
  { name: 'Printed shell', text: 'The print carries on over the edges. No white border where the picture stops.', at: ['plate', 3.8, -5.6, 1.3] },
  { name: 'Magnet ring', text: 'Lines itself up with magnetic chargers and car mounts.', at: ['magnets', 2.0, -3.6, 0.1] },
  { name: 'Grip frame', text: 'A softer outer frame with ridges where your fingers sit.', at: ['frame', -4.1, 1.5, 0.5] },
];
const p = base['ctq-orchid-veil'];
const look = { src: art(p.art), frame: '#1c1c1e', body: p.body, screen: '#e6e9f0' };
const lerp = (a, b, t) => a + (b - a) * t;

export default function Inside() {
  const root = useRef(null);
  const view = useRef(null);
  const tags = useRef([]);
  const [active, setActive] = useState(-1);
  const { scrollYProgress } = useScroll({ target: root, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.6 });

  useMotionValueEvent(scrollYProgress, 'change', (v) => setActive(v < 0.16 ? -1 : Math.min(3, Math.floor((v - 0.16) / 0.21))));

  const onFrame = useCallback((s) => {
    const v = Math.max(0, Math.min(1, smooth.get() / 0.3));
    const e = v * v * (3 - 2 * v);
    s.setExplode(e);
    s.rest = [lerp(0.1, 0.24, e), lerp(-0.4, -0.96, e), lerp(0.08, 0.1, e)];
    s.zoom = lerp(1, s.camera.aspect < 0.9 ? 0.58 : 0.86, e);
    parts.forEach((q, i) => {
      const el = tags.current[i], at = s.project(...q.at);
      if (!el || !at) return;
      el.style.transform = `translate(${at[0].toFixed(1)}px, ${at[1].toFixed(1)}px)`;
      el.style.opacity = Math.max(0, (e - 0.55) / 0.45);
    });
  }, [smooth]);

  return (
    <section className="inside" ref={root}>
      <div className="inside-pin">
        <div className="inside-copy">
          <Title>Pull a case apart</Title>
          <ol className="parts">
            {parts.map((q, i) => (
              <li key={q.name} data-on={i === active || undefined}><h3>{q.name}</h3><p>{q.text}</p></li>
            ))}
          </ol>
        </div>
        <CaseStage ref={view} className="inside-stage" look={look} still={shot('ctq-orchid-veil')} onFrame={onFrame} options={{ fit: 20, sway: 0.5 }} label="A case separating into its layers as you scroll: camera ring, printed shell, magnet ring, grip frame and phone.">
          {parts.map((q, i) => (
            <span key={q.name} className="tag" data-on={i === active || undefined} ref={(el) => (tags.current[i] = el)} aria-hidden="true"><i /><b>{q.name}</b></span>
          ))}
        </CaseStage>
      </div>
    </section>
  );
}
