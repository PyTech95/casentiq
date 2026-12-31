import * as THREE from 'three';
import { L, brandOf, outline } from '../data/cameras.js';
import { cameraOf } from '../data/devices.js';
import { phones } from '../data/specs.js';
import { loadImage } from './stage.js';

// A product shot of the case on any phone, rendered once with studio light and kept as a picture.
let R, env;
const cache = new Map();

function studio(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.44, 0.5), side: THREE.BackSide })));
  const box = (x, y, z, w, h, p) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(p, p, p), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  box(-10, 12, 14, 14, 10, 7); box(14, 4, 10, 5, 20, 4); box(-15, -8, 6, 3, 18, 2); box(0, -16, 6, 18, 3, 1.4); box(6, 15, -10, 14, 5, 3);
  const pm = new THREE.PMREMGenerator(renderer); const t = pm.fromScene(s, 0.035).texture; pm.dispose(); return t;
}

const rrect = (x, y, w, h, r, path = new THREE.Shape()) => {
  r = Math.min(r, w / 2, h / 2);
  path.moveTo(x + r, y); path.lineTo(x + w - r, y); path.quadraticCurveTo(x + w, y, x + w, y + r); path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h); path.lineTo(x + r, y + h); path.quadraticCurveTo(x, y + h, x, y + h - r); path.lineTo(x, y + r); path.quadraticCurveTo(x, y, x + r, y);
  return path;
};
const circle = (x, y, r, path = new THREE.Shape()) => { path.absarc(x, y, r, 0, Math.PI * 2, true); return path; };
const asHole = (s) => { const p = new THREE.Path(); p.curves = s.curves; p.currentPoint = s.currentPoint; return p; };

export async function renderCase({ device, print, frame = '#22305e', body = '#c9ccd3', size = 900 }) {
  const key = [device, print, frame, body, size].join('|');
  if (cache.has(key)) return cache.get(key);
  const job = (async () => {
    const img = await loadImage(print);
    if (!R) {
      R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
      R.setPixelRatio(1); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0; R.outputColorSpace = THREE.SRGBColorSpace;
      env = studio(R);
    }
    const [ph, pw] = outline(device, phones[device]?.dims);
    const W = pw + 2.4, H = ph + 2.6, brand = brandOf(device), u = W / 100;
    const ultraSquare = brand === 'galaxy' && /Ultra/.test(device) && !/S2[56]/.test(device);
    const Rc = ultraSquare ? 4.5 : brand === 'galaxy' ? 9.5 : brand === 'pixel' ? 11 : 12;
    const X = (x) => x * u - W / 2, Y = (y) => H / 2 - y * u; // layout units (case 100 wide, from top left) to mm
    const parts = L[cameraOf(device)];

    const scene = new THREE.Scene(); scene.environment = env; scene.environmentIntensity = 0.55;
    const key1 = new THREE.DirectionalLight(0xffffff, 1.6); key1.position.set(-60, 90, 120); scene.add(key1);
    const rim = new THREE.DirectionalLight(0xffffff, 0.6); rim.position.set(80, -20, 40); scene.add(rim);
    const g = new THREE.Group(); scene.add(g);

    const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.needsUpdate = true;
    const mat = {
      frame: new THREE.MeshPhysicalMaterial({ color: frame, roughness: 0.62, sheen: 0.3, sheenRoughness: 0.8 }),
      print: new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
      body: new THREE.MeshPhysicalMaterial({ color: body, roughness: 0.32, metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
      metal: new THREE.MeshStandardMaterial({ color: '#d4d7dd', metalness: 1, roughness: 0.18, envMapIntensity: 2.6 }),
      glass: new THREE.MeshPhysicalMaterial({ color: '#0a0c12', roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, transparent: true, opacity: 0.42, iridescence: 0.7, iridescenceIOR: 1.7, depthWrite: false, envMapIntensity: 2.4 }),
      black: new THREE.MeshStandardMaterial({ color: '#030305', roughness: 0.6 }),
      inner: new THREE.MeshStandardMaterial({ color: '#1d2440', roughness: 0.25, metalness: 0.8 }),
      flash: new THREE.MeshPhysicalMaterial({ color: '#f3ecd2', roughness: 0.35, transmission: 0.2, emissive: '#3a3420', clearcoat: 1 }),
      dark: new THREE.MeshStandardMaterial({ color: '#15171c', roughness: 0.3 }),
    };

    // case outline with the camera openings cut out of the back
    const holes = [], lips = [];
    for (const [k, x, y, w, h, r] of parts) {
      if (k === 'isl') { holes.push(rrect(X(x) - 0.9, Y(y + h) - 0.9, w * u + 1.8, h * u + 1.8, r * u + 0.9)); lips.push(['r', X(x) - 0.9, Y(y + h) - 0.9, w * u + 1.8, h * u + 1.8, r * u + 0.9]); }
      if (k === 'bar') { holes.push(rrect(X(3), Y(y + h) - 0.6, 94 * u, h * u + 1.2, 2)); lips.push(['r', X(3), Y(y + h) - 0.6, 94 * u, h * u + 1.2, 2]); }
      if (k === 'ring' || k === 'hole') { holes.push(circle(X(x), Y(y), w * u + 0.9)); lips.push(['c', X(x), Y(y), w * u + 0.9]); }
    }
    const T = 10.5; // case depth in mm
    const shell = rrect(-W / 2, -H / 2, W, H, Rc);
    const shellGeo = new THREE.ExtrudeGeometry(shell, { depth: T - 3, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.4, bevelSegments: 10, curveSegments: 40 });
    g.add(new THREE.Mesh(shellGeo, mat.frame));
    // printed back, a little inside the bumper, with real openings
    const B = 1.9;
    const back = rrect(-W / 2 + B, -H / 2 + B, W - 2 * B, H - 2 * B, Rc - B);
    back.holes = holes.map(asHole);
    const backGeo = new THREE.ExtrudeGeometry(back, { depth: 0.6, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 3, curveSegments: 40 });
    { // print fills the back like the photo: cover the area, keep the picture's shape
      const pos = backGeo.attributes.position, uv = backGeo.attributes.uv, a = img.width / img.height, bw = W - 2 * B, bh = H - 2 * B;
      const sw = bh * a > bw ? bh * a : bw, sh = sw / a;
      for (let i = 0; i < pos.count; i++) uv.setXY(i, 0.5 + pos.getX(i) / sw, 0.5 + pos.getY(i) / sh);
      tex.flipY = true;
    }
    const backMesh = new THREE.Mesh(backGeo, mat.print); backMesh.position.z = T - 1.2; g.add(backMesh);
    // raised lip around each opening
    for (const l of lips) {
      const outer = l[0] === 'r' ? rrect(l[1] - 1.1, l[2] - 1.1, l[3] + 2.2, l[4] + 2.2, l[5] + 1.1) : circle(l[1], l[2], l[3] + 1.1);
      outer.holes = [asHole(l[0] === 'r' ? rrect(l[1], l[2], l[3], l[4], l[5]) : circle(l[1], l[2], l[3]))];
      const lip = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 1.2, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.35, bevelSegments: 5, curveSegments: 40 }), mat.frame);
      lip.position.z = T - 1.0; g.add(lip);
    }
    // the phone behind: its back glass, its camera island and lenses
    const phoneBack = new THREE.Mesh(new THREE.ExtrudeGeometry(rrect(-W / 2 + 2, -H / 2 + 2, W - 4, H - 4, Rc - 2), { depth: 0.5, bevelEnabled: false, curveSegments: 30 }), mat.body);
    phoneBack.position.z = T - 2.2; g.add(phoneBack);
    let top = T - 1.7;
    for (const [k, x, y, w, h, r] of parts) {
      if (k === 'isl' || k === 'bar') {
        const isl = new THREE.Mesh(new THREE.ExtrudeGeometry(rrect(X(x), Y(y + h), w * u, h * u, k === 'bar' ? 1.5 : r * u), { depth: 1.6, bevelEnabled: true, bevelThickness: 0.6, bevelSize: 0.6, bevelSegments: 6, curveSegments: 40 }), mat.body);
        isl.position.z = T - 1.7; g.add(isl); top = T + 0.5;
      }
      if (k === 'win') { const m = new THREE.Mesh(new THREE.ExtrudeGeometry(rrect(X(x), Y(y + h), w * u, h * u, r * u), { depth: 0.3, bevelEnabled: false, curveSegments: 30 }), mat.glass); m.position.z = T + 0.55; g.add(m); }
    }
    const lens = (x, y, r, z) => {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, 1.7, 72), mat.metal); ring.rotation.x = Math.PI / 2; ring.position.set(x, y, z + 0.85); g.add(ring);
      const pit = new THREE.Mesh(new THREE.CircleGeometry(r * 0.84, 72), mat.black); pit.position.set(x, y, z + 1.72); g.add(pit);
      for (const [k, t] of [[0.66, 0.05], [0.44, 0.06]]) { const e = new THREE.Mesh(new THREE.TorusGeometry(r * k, r * t, 16, 72), mat.inner); e.position.set(x, y, z + 1.76); e.scale.z = 0.4; g.add(e); }
      const pupil = new THREE.Mesh(new THREE.CircleGeometry(r * 0.22, 48), mat.inner); pupil.position.set(x, y, z + 1.74); g.add(pupil);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2), mat.glass); dome.rotation.x = Math.PI / 2; dome.scale.y = 0.22; dome.position.set(x, y, z + 1.72); g.add(dome);
    };
    for (const [k, x, y, w] of parts) {
      const zBase = parts.some((p) => p[0] === 'isl' || p[0] === 'bar') && k !== 'ring' && k !== 'hole' ? top : T - 1.7;
      if (k === 'lens' || k === 'ring') lens(X(x), Y(y), w * u, zBase);
      if (k === 'flash') { const f = new THREE.Mesh(new THREE.CylinderGeometry(w * u, w * u, 0.4, 40), mat.flash); f.rotation.x = Math.PI / 2; f.position.set(X(x), Y(y), zBase + 0.2); g.add(f); }
      if (k === 'dot') { const f = new THREE.Mesh(new THREE.CylinderGeometry(w * u, w * u, 0.3, 40), mat.dark); f.rotation.x = Math.PI / 2; f.position.set(X(x), Y(y), zBase + 0.15); g.add(f); }
    }

    g.rotation.set(0.05, -0.32, 0.03);
    const cam = new THREE.PerspectiveCamera(20, 0.52, 10, 2000);
    const dist = (H * 1.22) / 2 / Math.tan(THREE.MathUtils.degToRad(10));
    cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0);
    R.setSize(Math.round(size * 0.52), size, false);
    R.render(scene, cam);
    const url = R.domElement.toDataURL('image/webp', 0.9);
    scene.traverse((o) => { o.geometry?.dispose(); });
    Object.values(mat).forEach((m) => m.dispose()); tex.dispose();
    return url;
  })();
  cache.set(key, job);
  job.catch(() => cache.delete(key));
  return job;
}
