import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Title } from './Title.jsx';
import '@fontsource/caprasimo/400.css';
import '@fontsource/caveat-brush/400.css';
import CaseStage from '../three/CaseStage.jsx';
import { useShop } from '../lib/shop.jsx';
import { art, base as byId, shot, store, thumb } from '../data/products.js';
import { Dice } from './Icons.jsx';
import { useNear } from '../lib/hooks.js';

const prints = ['ctq-wildflower-field', 'ctq-cherry-postcard', 'ctq-night-constellation', 'ctq-citrus-market', 'ctq-linen-bows', 'ctq-paper-cranes', 'ctq-monarch-trail', 'ctq-glacier-current', 'ctq-midnight-herbarium', 'ctq-peony-letter'];
const frames = [['Ink', '#1c1c21'], ['Chalk', '#f3f3f6'], ['Stone', '#c9c2b6'], ['Sage', '#8fa08a'], ['Blush', '#d9a7a7'], ['Navy', '#2b3550'], ['Gold', '#b08d57']];
const inks = [['White', '#ffffff'], ['Ink', '#1c1c21'], ['Gold', '#b08d57'], ['Blush', '#e9b8b8'], ['Navy', '#2b3550']];
const grounds = [['White', '#ffffff'], ['Stone', '#ece6dc'], ['Blush', '#f3dcdc'], ['Sage', '#dbe5d6'], ['Sky', '#d9e4f2'], ['Black', '#1c1c21']];
const faces = [
  { id: 'clean', label: 'Modern', font: '800 100px "Urbanist Variable"', css: '"Urbanist Variable"' },
  { id: 'round', label: 'Groovy', font: '400 100px Caprasimo', css: 'Caprasimo' },
  { id: 'brush', label: 'Brush', font: '400 100px "Caveat Brush"', css: '"Caveat Brush"' },
];
const modes = [['name', 'Name on a print'], ['photo', 'Your photo'], ['design', 'Your design']];
const W = 1024, H = 2140;

/** Turns a chosen file into an image, after checking it is a picture of a sensible size */
const readPicture = (file) => new Promise((ok, no) => {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return no(new Error('Please choose a JPG, PNG or WebP picture.'));
  if (file.size > 15e6) return no(new Error('That picture is over 15 MB. Please choose a smaller one.'));
  const url = URL.createObjectURL(file), i = new Image();
  i.onload = () => (i.naturalWidth < 400 || i.naturalHeight < 400 ? no(new Error('That picture is too small to print sharply. Use one at least 1000 pixels tall.')) : ok(i));
  i.onerror = () => no(new Error('That picture could not be opened.'));
  i.src = url;
});

async function paint(canvas, d) {
  const { loadImage } = await import('../three/stage.js');
  await document.fonts.load(d.face.font, d.name || 'A').catch(() => {});
  canvas.width = W; canvas.height = H;
  const x = canvas.getContext('2d');
  if (d.mode === 'name' || !d.pic) {
    x.drawImage(await loadImage(art(d.print)), 0, 0, W, H);
  } else {
    x.fillStyle = d.ground; x.fillRect(0, 0, W, H);
    const i = d.pic, iw = i.naturalWidth, ih = i.naturalHeight;
    if (d.mode === 'photo') {
      // cover the whole back, then zoom and move
      const k = Math.max(W / iw, H / ih) * d.zoom, w = iw * k, h = ih * k;
      x.drawImage(i, (W - w) / 2 + (d.dx * (w - W)) / 2, (H - h) / 2 + (d.dy * (h - H)) / 2, w, h);
    } else if (d.layout === 'repeat') {
      const tile = (W / 3) * d.zoom, h = (tile * ih) / iw;
      for (let r = -1, row = 0; r * h < H + h; r++, row++) for (let c = -1; c * tile < W + tile; c++) x.drawImage(i, c * tile + (row % 2 ? tile / 2 : 0), r * h * 1.05 + H * 0.02, tile * 0.86, h * 0.86);
    } else {
      const k = Math.min((W * 0.7) / iw, (H * 0.42) / ih) * d.zoom, w = iw * k, h = ih * k;
      x.drawImage(i, (W - w) / 2 + d.dx * W * 0.3, H * 0.44 - h / 2 + d.dy * H * 0.25, w, h);
    }
  }
  if (!d.name) return canvas;
  x.save();
  if (d.way === 'side') { x.translate(W * 0.5, H * 0.63); x.rotate(-Math.PI / 2); } else x.translate(W * 0.5, H * (d.mode === 'name' ? 0.68 : 0.84));
  const room = d.way === 'side' ? H * 0.58 : W * 0.8;
  x.font = d.face.font;
  const size = Math.min(d.way === 'side' ? 430 : d.mode === 'name' ? 400 : 260, (100 * room) / x.measureText(d.name).width);
  x.font = d.face.font.replace('100px', `${size}px`);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  const light = ['#ffffff', '#e9b8b8'].includes(d.ink);
  x.lineWidth = Math.max(18, size * 0.17); x.strokeStyle = light ? '#1c1c21' : '#ffffff'; x.strokeText(d.name, 0, 0);
  x.fillStyle = d.ink; x.fillText(d.name, 0, 0);
  x.restore();
  return canvas;
}

/** Sends a picture to the store and returns where it was saved */
async function upload(blob) {
  const r = await fetch('/api/custom-upload', { method: 'POST', body: blob }).catch(() => null);
  const out = r && (await r.json().catch(() => ({})));
  if (!r?.ok) throw new Error(out?.error || 'Your picture could not be uploaded. Check your connection and try again.');
  return out.url;
}
const toBlob = (canvas, type = 'image/jpeg', q = 0.9) => new Promise((ok) => canvas.toBlob(ok, type, q));
async function shrink(img, max = 3000) {
  const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return toBlob(c, img.src.includes('png') ? 'image/png' : 'image/jpeg', 0.92);
}

const any = (list, not) => { const l = list.filter((x) => x !== not); return l[Math.floor(Math.random() * l.length)]; };

export default function Studio() {
  const { add, price, say } = useShop();
  const [d, setD] = useState({ mode: 'name', print: 'ctq-wildflower-field', frame: '#1c1c21', name: 'Mia', face: faces[0], ink: '#ffffff', way: 'across', pic: null, file: null, zoom: 1, dx: 0, dy: 0, ground: '#ffffff', layout: 'centre' });
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const view = useRef(null);
  const job = useRef(0);
  const latest = useRef(null);
  const [near, isNear] = useNear('500px', true);
  const [still, setStill] = useState(null);
  const set = (patch) => setD((v) => ({ ...v, ...patch }));
  const p = byId[d.print];
  const own = d.mode !== 'name';

  const apply = useCallback(async (v) => {
    const id = ++job.current;
    const c = await paint(document.createElement('canvas'), v);
    if (id !== job.current) return;
    latest.current = c;
    const look = { canvas: c, frame: v.frame, body: byId[v.print].body, screen: byId[v.print].hue };
    setStill(look);
    view.current?.stage?.dress(look);
  }, []);
  useEffect(() => { if (isNear) apply(d); }, [d, isNear, apply]);

  const choose = async (e) => {
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setError('');
    try { set({ pic: await readPicture(file), file, zoom: 1, dx: 0, dy: 0 }); view.current?.stage?.turn(Math.PI * 2); } catch (x) { setError(x.message); }
  };
  const surprise = () => {
    set({ print: any(prints, d.print), frame: any(frames.map((f) => f[1]), d.frame), face: any(faces, d.face), ink: any(inks.map((f) => f[1]), d.ink), way: any(['side', 'across']) });
    view.current?.stage?.turn(Math.PI * 2);
  };
  const toBag = async () => {
    const word = d.name.trim();
    setError('');
    if (!own) {
      add({ id: `custom-${d.print}-${d.face.id}-${d.way}-${d.ink}-${d.frame}-${word}`, name: word ? `${p.name} for ${word}` : `${p.name}, custom frame`, bg: p.bg, custom: { print: d.print, word, lettering: d.face.label, way: d.way === 'side' ? 'Up the case' : 'Across', ink: d.ink, frame: d.frame } });
      return;
    }
    if (!d.pic) return setError(d.mode === 'photo' ? 'Upload a photo first.' : 'Upload your design first.');
    if (!agree) return setError('Please tick the box to confirm you may use this picture.');
    setBusy(true);
    try {
      const preview = document.createElement('canvas'); preview.width = 512; preview.height = 1070;
      preview.getContext('2d').drawImage(latest.current, 0, 0, 512, 1070);
      const [photo, look] = await Promise.all([shrink(d.pic).then(upload), toBlob(preview, 'image/jpeg', 0.85).then(upload)]);
      const kind = d.mode === 'photo' ? 'Photo case' : 'Own design case';
      add({ id: `custom-${d.mode}-${Date.now().toString(36)}`, name: word ? `${kind} for ${word}` : kind, bg: '#eeeae4', custom: { mode: d.mode, photo, preview: look, word, lettering: d.face.label, way: d.way === 'side' ? 'Up the case' : 'Across', ink: d.ink, frame: d.frame, bg: d.ground } });
    } catch (x) { setError(x.message); }
    setBusy(false);
  };

  return (
    <section className="studio" id="studio" ref={near} style={{ '--field': own ? '#efebe4' : p.bg }}>
      <div className="studio-in wrap">
        <div className="studio-view">
          {still && <CaseStage ref={view} look={still} still={shot(d.print)} options={{ fit: 19.4, pose: [0.06, -0.34, 0.05], sway: 0.7 }} label={`Your design${d.name ? ` with the word ${d.name}` : ''}. Drag to turn it.`} />}
          {!own && <button className="btn small surprise" onClick={surprise}><Dice size={20} />Surprise me</button>}
        </div>
        <div className="studio-panel">
          <Title>Design your own</Title>
          <div className="seg modes" role="group" aria-label="What to put on it">{modes.map(([k, t]) => <button key={k} aria-pressed={d.mode === k} onClick={() => { set({ mode: k, zoom: 1, dx: 0, dy: 0, ...(k === d.mode ? {} : { pic: null, file: null }) }); setError(''); }}>{t}</button>)}</div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={d.mode} className="studio-mode" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
              {own && (
                <>
                  <label className="drop-zone">
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} />
                    {d.pic ? <><img src={d.pic.src} alt="" /><span><strong>{d.file?.name}</strong>Change picture</span></> : <span><strong>{d.mode === 'photo' ? 'Upload a photo' : 'Upload your design or artwork'}</strong>{d.mode === 'photo' ? 'JPG or PNG, at least 1000 pixels tall' : 'PNG with a clear background works best'}</span>}
                  </label>
                  {d.pic && (
                    <div className="sliders">
                      <label><span>Size</span><input type="range" min="0.5" max="3" step="0.01" value={d.zoom} onChange={(e) => set({ zoom: +e.target.value })} /></label>
                      <label><span>Left / right</span><input type="range" min="-1" max="1" step="0.01" value={d.dx} onChange={(e) => set({ dx: +e.target.value })} /></label>
                      <label><span>Up / down</span><input type="range" min="-1" max="1" step="0.01" value={d.dy} onChange={(e) => set({ dy: +e.target.value })} /></label>
                    </div>
                  )}
                  {d.mode === 'design' && (
                    <div className="pair">
                      <Group label="Layout"><button className="opt" aria-pressed={d.layout === 'centre'} onClick={() => set({ layout: 'centre' })}>One in the middle</button><button className="opt" aria-pressed={d.layout === 'repeat'} onClick={() => set({ layout: 'repeat' })}>Repeat pattern</button></Group>
                      <Group label="Background">{grounds.map(([n, c]) => <Dot key={c} name={n} color={c} on={d.ground === c} go={() => set({ ground: c })} />)}</Group>
                    </div>
                  )}
                </>
              )}
              <label className="field" htmlFor="word">
                <span>{own ? 'Add a name (optional)' : 'Name or word'}</span>
                <input id="word" value={d.name} maxLength={12} autoComplete="off" placeholder="Up to 12 letters" onChange={(e) => set({ name: e.target.value })} />
              </label>
              <div className="pair">
                <Group label="Lettering">{faces.map((f) => <button key={f.id} className="opt" style={{ fontFamily: f.css, fontWeight: f.id === 'clean' ? 700 : 400 }} aria-pressed={d.face.id === f.id} onClick={() => set({ face: f })}>{f.label}</button>)}</Group>
                <Group label="Direction"><button className="opt" aria-pressed={d.way === 'across'} onClick={() => set({ way: 'across' })}>Across</button><button className="opt" aria-pressed={d.way === 'side'} onClick={() => set({ way: 'side' })}>Up the case</button></Group>
              </div>
              {!own && <Group label="Print" wide>{prints.map((id) => <button key={id} className="chip-case" aria-pressed={d.print === id} aria-label={byId[id].name} onClick={() => set({ print: id })}><img src={thumb(id)} alt="" width="44" height="92" loading="lazy" /></button>)}</Group>}
              <div className="pair">
                <Group label="Letter colour">{inks.map(([n, c]) => <Dot key={c} name={n} color={c} on={d.ink === c} go={() => set({ ink: c })} />)}</Group>
                <Group label="Frame">{frames.map(([n, c]) => <Dot key={c} name={n} color={c} on={d.frame === c} go={() => set({ frame: c })} />)}</Group>
              </div>
              {own && <label className="agree"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} /><span>This picture is mine or I have permission to use it, and it has no brand logos or trademarks.</span></label>}
            </motion.div>
          </AnimatePresence>

          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="studio-buy">
            <span className="price big">{price(store.customPrice)}</span>
            <motion.button className="btn" whileTap={{ scale: 0.96 }} disabled={busy} onClick={toBag}>{busy ? 'Uploading your picture…' : 'Add this one to bag'}</motion.button>
          </div>
          <p className="small-print">Printed to order and dispatched promptly. We check every picture before printing and contact you if it is not sharp enough.</p>
        </div>
      </div>
    </section>
  );
}

const Group = ({ label, children }) => <fieldset className="group"><legend>{label}</legend><div>{children}</div></fieldset>;
const Dot = ({ name, color, on, go }) => <button className="dot" style={{ '--c': color }} aria-pressed={on} aria-label={name} title={name} onClick={go} />;
