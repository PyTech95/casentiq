// Dev tool: renders extra angles of the printed cases with the same 3D model the site uses.
// Open /tools/render.html?id=daisy&pose=side&style=slim in the dev server; window.result holds a PNG data URL.
import '@fontsource-variable/urbanist';
import '@fontsource-variable/manrope';
import { Stage } from '../src/three/stage.js';
import { art, base } from '../src/data/products.js';

const POSES = {
  back: { rest: [0.1, -0.3, 0.05], fit: 19.4, explode: 0 },
  flat: { rest: [0.03, -0.16, 0.15], fit: 20.2, explode: 0 },
  turn: { rest: [0.14, -0.62, -0.06], fit: 19.8, explode: 0 },
  angle: { rest: [0.08, -0.78, 0.12], fit: 19.6, explode: 0 },
  side: { rest: [0.04, -1.28, 0.02], fit: 19.2, explode: 0 },
  front: { rest: [0.06, Math.PI + 0.3, -0.03], fit: 19.6, explode: 0 },
  detail: { rest: [0.22, -0.55, 0.08], fit: 10.5, shift: [-1.7, -5.2], explode: 0 },
  layers: { rest: [0.1, -0.9, 0.05], fit: 21, explode: 0.55 },
  inside: { rest: [0.12, Math.PI + 0.32, -0.04], fit: 19.6, explode: 0 },
  slide: { rest: [0.1, -0.62, 0.05], fit: 25.5, shift: [0, -1.6], explode: 0, slide: 4.2 },
};
const q = new URLSearchParams(location.search), p = base[q.get('id')], pose = POSES[q.get('pose')];
const canvas = document.getElementById('c');
const s = new Stage(canvas, { pose: pose.rest, fit: pose.fit, drag: false, sway: 0, shift: pose.shift ?? [0, 0] });
s.renderer.setPixelRatio(1);
s.resize();
await s.load();
await s.dress({ src: art(p.art), frame: p.frame, body: q.get('body') ? `#${q.get('body')}` : p.body, screen: p.hue });
s.setStyle(q.get('style') ?? 'classic');
s.setExplode(pose.explode);
for (const n of (q.get('hide') ?? '').split(',').filter(Boolean)) s.parts[n].visible = false;
if (q.get('lining')) { const m = s.mats.plate; m.map = null; m.color.set('#262628'); m.roughness = 0.95; m.needsUpdate = true; } // the soft lining inside the case
if (pose.slide) s.parts.phone.position.y = pose.slide; // the phone half out of its case
s.pose(0, 1);
s.tilt.rotation.set(pose.rest[0], 0, pose.rest[2]); s.pivot.rotation.y = pose.rest[1]; s.tilt.position.y = 0;
s.render();
window.result = canvas.toDataURL('image/png');
