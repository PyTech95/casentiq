import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Title } from './Title.jsx';
import '@fontsource/caprasimo/400.css';
import '@fontsource/caveat-brush/400.css';
import CaseStage from '../three/CaseStage.jsx';
import { useShop } from '../lib/shop.jsx';
import { art, base as byId, shot, store, thumb } from '../data/products.js';
import { Dice } from './Icons.jsx';
import { useNear } from '../lib/hooks.js';

const prints = ['checker', 'daisy', 'celestial', 'lemon', 'ribbon', 'cat', 'stripe', 'quilt', 'moth', 'mushroom'];
const frames = [['Tomato', '#f2553a'], ['Cobalt', '#2746d8'], ['Butter', '#ffc83d'], ['Pine', '#12503c'], ['Rose', '#f08aa8'], ['Ink', '#15173d'], ['Chalk', '#f3f3f6']];
const inks = [['White', '#ffffff'], ['Ink', '#15173d'], ['Tomato', '#f2553a'], ['Butter', '#ffd84f'], ['Cobalt', '#2746d8']];
const faces = [
  { id: 'clean', label: 'Modern', font: '800 100px "Urbanist Variable"', css: '"Urbanist Variable"' },
  { id: 'round', label: 'Groovy', font: '400 100px Caprasimo', css: 'Caprasimo' },
  { id: 'brush', label: 'Brush', font: '400 100px "Caveat Brush"', css: '"Caveat Brush"' },
];
const W = 1024, H = 2140;

async function paint(canvas, { print, name, face, ink, way }) {
  const { loadImage } = await import('../three/stage.js');
  const img = await loadImage(art(print));
  await document.fonts.load(face.font, name || 'A').catch(() => {});
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d');
  x.drawImage(img, 0, 0, W, H);
  if (!name) return canvas;
  x.save();
  if (way === 'side') { x.translate(W * 0.5, H * 0.63); x.rotate(-Math.PI / 2); } else x.translate(W * 0.5, H * 0.68);
  const room = way === 'side' ? H * 0.58 : W * 0.8;
  x.font = face.font;
  const size = Math.min(way === 'side' ? 430 : 400, (100 * room) / x.measureText(name).width);
  x.font = face.font.replace('100px', `${size}px`);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const dark = ['#ffffff', '#ffd84f'].includes(ink);
  x.lineWidth = Math.max(18, size * 0.17); x.strokeStyle = dark ? '#15173d' : '#ffffff'; x.strokeText(name, 0, 0);
  x.fillStyle = ink; x.fillText(name, 0, 0);
  x.restore();
  return canvas;
}

const any = (list, not) => { const l = list.filter((x) => x !== not); return l[Math.floor(Math.random() * l.length)]; };

export default function Studio() {
  const { add, price, say } = useShop();
  const [d, setD] = useState({ print: 'checker', frame: '#2746d8', name: 'Mia', face: faces[0], ink: '#ffffff', way: 'across' });
  const view = useRef(null);
  const job = useRef(0);
  const [near, isNear] = useNear('500px', true);
  const [still, setStill] = useState(null);
  const set = (patch) => setD((v) => ({ ...v, ...patch }));
  const p = byId[d.print];

  const apply = useCallback(async (v) => {
    const id = ++job.current;
    const c = await paint(document.createElement('canvas'), v);
    if (id !== job.current) return;
    const look = { canvas: c, frame: v.frame, body: byId[v.print].body, screen: byId[v.print].bg };
    setStill(look);
    view.current?.stage?.dress(look);
  }, []);
  useEffect(() => { if (isNear) apply(d); }, [d, isNear, apply]);

  const surprise = () => {
    set({ print: any(prints, d.print), frame: any(frames.map((f) => f[1]), d.frame), face: any(faces, d.face), ink: any(inks.map((f) => f[1]), d.ink), way: any(['side', 'across']) });
    view.current?.stage?.turn(Math.PI * 2);
  };
  const toBag = () => {
    const word = d.name.trim();
    add({ id: `custom-${d.print}-${d.face.id}-${d.way}-${d.ink}-${d.frame}-${word}`, name: word ? `${p.name} for ${word}` : `${p.name}, custom frame`, bg: p.bg, custom: { print: d.print, word, lettering: d.face.label, way: d.way === 'side' ? 'Up the case' : 'Across', ink: d.ink, frame: d.frame } });
  };

  return (
    <section className="studio" id="studio" ref={near} style={{ '--field': p.bg }}>
      <div className="studio-in wrap">
        <div className="studio-view">
          {still && <CaseStage ref={view} look={still} still={shot(d.print)} options={{ fit: 19.4, pose: [0.06, -0.34, 0.05], sway: 0.7 }} label={`Your design: ${p.name}${d.name ? ` with the word ${d.name}` : ''}. Drag to turn it.`} />}
          <button className="btn small surprise" onClick={surprise}><Dice size={20} />Surprise me</button>
        </div>
        <div className="studio-panel">
          <Title>Make one that’s yours</Title>
          <label className="field" htmlFor="word">
            <span>Name or word</span>
            <input id="word" value={d.name} maxLength={10} autoComplete="off" placeholder="Up to 10 letters" onChange={(e) => set({ name: e.target.value })} />
          </label>
          <div className="pair">
            <Group label="Lettering">
              {faces.map((f) => <button key={f.id} className="opt" style={{ fontFamily: f.css, fontWeight: f.id === 'clean' ? 700 : 400 }} aria-pressed={d.face.id === f.id} onClick={() => set({ face: f })}>{f.label}</button>)}
            </Group>
            <Group label="Direction">
              <button className="opt" aria-pressed={d.way === 'across'} onClick={() => set({ way: 'across' })}>Across</button>
              <button className="opt" aria-pressed={d.way === 'side'} onClick={() => set({ way: 'side' })}>Up the case</button>
            </Group>
          </div>
          <Group label="Print" wide>
            {prints.map((id) => <button key={id} className="chip-case" aria-pressed={d.print === id} aria-label={byId[id].name} onClick={() => set({ print: id })}><img src={thumb(id)} alt="" width="44" height="92" loading="lazy" /></button>)}
          </Group>
          <div className="pair">
            <Group label="Letter colour">{inks.map(([n, c]) => <Dot key={c} name={n} color={c} on={d.ink === c} go={() => set({ ink: c })} />)}</Group>
            <Group label="Frame">{frames.map(([n, c]) => <Dot key={c} name={n} color={c} on={d.frame === c} go={() => set({ frame: c })} />)}</Group>
          </div>
          <div className="studio-buy">
            <span className="price big">{price(store.customPrice)}</span>
            <motion.button className="btn" whileTap={{ scale: 0.96 }} onClick={toBag}>Add this one to bag</motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}

const Group = ({ label, children }) => <fieldset className="group"><legend>{label}</legend><div>{children}</div></fieldset>;
const Dot = ({ name, color, on, go }) => <button className="dot" style={{ '--c': color }} aria-pressed={on} aria-label={name} title={name} onClick={go} />;
