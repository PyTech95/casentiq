import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import modelData from '../assets/model/case.glb?inline';
import { today } from '../lib/hooks.js';

// The model travels inside this lazy-loaded script, so no host has to know about .glb files
let model;
const loadModel = () => (model ??= new GLTFLoader().parseAsync(Uint8Array.from(atob(modelData.slice(modelData.indexOf(',') + 1)), (c) => c.charCodeAt(0)).buffer, '').then((g) => g.scene));
const images = new Map();
export const loadImage = (src) => {
  if (!images.has(src)) {
    images.set(src, new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }));
  }
  return images.get(src);
};

/** A small photo studio: softboxes on a pale cyclorama, baked to an environment map */
function studio(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(40, 40, 40), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.53, 0.6), side: THREE.BackSide })));
  const box = (x, y, z, w, h, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  box(-11, 12, 12, 12, 12, 6);
  box(15, 3, 8, 5, 18, 4.5);
  box(-16, -6, 4, 3, 16, 2.2);
  box(0, -15, 8, 16, 3, 1.2);
  box(4, 14, -12, 14, 5, 3);
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return env;
}

/** The lock screen on the front of the phone, drawn mirrored because it faces away from us */
function lockScreen(color) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 1070;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 512, 1070);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, color); g.addColorStop(1, '#2b2b33');
  x.fillStyle = g; x.fillRect(0, 0, 512, 1070);
  x.globalAlpha = 0.35;
  for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#fff' : color; x.beginPath(); x.ellipse(120 + i * 60, 1000 - i * 110, 330 - i * 34, 150, -0.6, 0, 7); x.fill(); }
  x.globalAlpha = 1;
  x.translate(512, 0); x.scale(-1, 1);
  x.fillStyle = '#fff'; x.textAlign = 'center';
  x.font = '500 140px "Urbanist Variable", sans-serif'; x.fillText('9:41', 256, 250);
  x.font = '600 30px "Manrope Variable", sans-serif'; x.fillText(today(), 256, 128);
  x.fillStyle = '#0b0b12'; x.beginPath(); x.roundRect(190, 40, 132, 36, 18); x.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;
  return t;
}

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export class Stage {
  constructor(canvas, { pose = [0.1, -0.42, 0.06], fit = 19.5, drag = true, sway = 1, shift = [0, 0] } = {}) {
    this.canvas = canvas;
    this.rest = pose; this.sway = sway; this.fit = fit; this.shift = shift;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.scene = new THREE.Scene();
    this.scene.environment = studio(this.renderer);
    this.scene.environmentIntensity = 0.72;
    const key = new THREE.DirectionalLight(0xffffff, 1.25); key.position.set(-8, 12, 16); this.scene.add(key);
    this.camera = new THREE.PerspectiveCamera(22, 1, 1, 200);
    this.tilt = new THREE.Group(); this.pivot = new THREE.Group(); this.tilt.add(this.pivot); this.scene.add(this.tilt);
    this.yaw = this.ty = 0; this.pitch = this.tp = 0; this.spin = 0; this.explode = 0; this.parts = {};
    this.t = 0; this.last = 0; this.running = false; this.onFrame = null; this.zoom = 1;
    this.loop = this.loop.bind(this);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(canvas.parentElement);
    this.resize();
    if (drag) this.enableDrag();
  }

  async load() {
    const src = await loadModel();
    if (this.dead) return;
    const root = src.clone(true);
    const mats = {};
    root.traverse((o) => {
      if (!o.isMesh) return;
      const n = o.material.name;
      mats[n] ??= Object.assign(o.material.clone(), { envMapIntensity: 1 });
      o.material = mats[n];
    });
    if (mats.phone_screen) Object.assign(mats.phone_screen, { roughness: 0.12 });
    this.mats = mats;
    // each part gets its own group, so it can slide without touching the mesh's own transform
    const body = new THREE.Group();
    body.position.z = -0.55;
    for (const n of ['phone', 'plate', 'camring', 'frame', 'magnets']) {
      const group = (this.parts[n] = new THREE.Group());
      group.add(root.getObjectByName(n));
      body.add(group);
    }
    this.pivot.add(body);
    this.setExplode(this.explode);
    this.ready = true;
  }

  /** Case style: classic, slim, tough or luxe (see src/data/styles.js) */
  setStyle(id = 'classic') {
    this.style = id;
    if (!this.ready) return;
    const { plate, frame: f, ring } = this.mats, base = this.frameColour ?? '#333333';
    const fr = this.parts.frame, cam = this.parts.camring;
    fr.scale.set(1, 1, 1); cam.scale.set(1, 1, 1);
    for (const m of [f, ring]) Object.assign(m, { metalness: 0, roughness: 0.55 });
    f.color.set(base); ring.color.set(base);
    plate.roughness = 0.62; plate.metalness = 0;
    if (id === 'slim') {
      plate.roughness = 0.22;
      const c = new THREE.Color(base).lerp(new THREE.Color(this.screenColour ?? '#ffffff'), 0.55);
      f.color.copy(c); ring.color.copy(c); f.roughness = ring.roughness = 0.25;
      fr.scale.set(0.996, 0.998, 0.82); cam.scale.set(1, 1, 0.7);
    } else if (id === 'tough') {
      f.color.set('#1b1b1d'); ring.color.set('#1b1b1d'); f.roughness = ring.roughness = 0.85;
      fr.scale.set(1.035, 1.018, 1.22); cam.scale.set(1.04, 1.04, 1.2);
    } else if (id === 'luxe') {
      for (const m of [f, ring]) { m.color.set('#c9a25c'); m.metalness = 1; m.roughness = 0.26; }
      plate.roughness = 0.3;
    }
    for (const m of [plate, f, ring]) m.needsUpdate = true;
    if (!this.running) this.render();
  }

  async dress({ src, canvas, frame, body, screen }) {
    const image = canvas ?? (await loadImage(src));
    if (this.dead || !this.ready) return;
    const t = canvas ? new THREE.CanvasTexture(canvas) : new THREE.Texture(image);
    t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8;
    const { plate, frame: f, ring, phone_body, lens_ring, phone_screen } = this.mats;
    plate.map?.dispose(); plate.map = t; plate.color.set('#ffffff'); plate.roughness = 0.62; plate.needsUpdate = true;
    if (frame) { this.frameColour = frame; f.color.set(frame); ring.color.set(frame); }
    if (screen) this.screenColour = screen;
    if (body) { phone_body.color.set(body); lens_ring.color.set(body); }
    if (screen && this.lastScreen !== screen) {
      this.lastScreen = screen;
      const s = lockScreen(screen);
      phone_screen.emissiveMap?.dispose(); phone_screen.emissiveMap = s; phone_screen.emissive = new THREE.Color('#ffffff'); phone_screen.emissiveIntensity = 0.85; phone_screen.needsUpdate = true;
    }
    if (this.style && this.style !== 'classic') this.setStyle(this.style);
    if (!this.running) this.render();
  }

  /** Turn the case all the way round and change its print while the back is hidden */
  async change(look, quick) {
    if (look.src) await loadImage(look.src);
    if (this.dead) return;
    if (quick || !this.running) return this.dress(look);
    const ticket = (this.ticket = (this.ticket || 0) + 1);
    const from = this.spin, to = (Math.floor(from / (2 * Math.PI) + 0.001) + 1) * 2 * Math.PI, t0 = performance.now(), ms = 1150;
    let swapped = false;
    this.spinStep = (now) => {
      if (ticket !== this.ticket) return;
      const k = Math.min(1, (now - t0) / ms);
      this.spin = from + (to - from) * ease(k);
      if (!swapped && this.spin - from > (to - from) * 0.5) { swapped = true; this.dress(look); }
      if (k === 1) { this.spin = 0; this.spinStep = null; }
    };
  }

  setExplode(p) {
    this.explode = p;
    const z = { plate: 5.6, camring: 8.6, magnets: 2.7, frame: -0.2, phone: -5.4 };
    for (const n in z) if (this.parts[n]) this.parts[n].position.z = z[n] * p + (n === 'magnets' ? 0.92 : 0);
    if (this.parts.magnets) this.parts.magnets.visible = p > 0.02;
  }

  enableDrag() {
    const c = this.canvas;
    let px, py, on = false;
    const down = (e) => { on = true; px = e.clientX; py = e.clientY; c.setPointerCapture?.(e.pointerId); c.style.cursor = 'grabbing'; this.held = true; this.onTouch?.(); };
    const move = (e) => { if (!on) return; this.ty += (e.clientX - px) * 0.011; this.tp = Math.max(-0.7, Math.min(0.7, this.tp + (e.clientY - py) * 0.006)); px = e.clientX; py = e.clientY; };
    const up = () => { on = false; this.held = false; c.style.cursor = 'grab'; this.released = performance.now(); };
    c.style.cursor = 'grab'; c.style.touchAction = 'pan-y';
    c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }

  turn(by) { this.ty += by; this.released = performance.now(); this.onTouch?.(); }

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas.parentElement;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const byH = this.fit / 2 / half, byW = (this.fitW ?? this.fit * 0.62) / 2 / half / this.camera.aspect;
    this.camera.position.set(-this.shift[0], -this.shift[1], Math.max(byH, byW));
    this.camera.updateProjectionMatrix();
    if (this.ready && !this.running) this.render();
  }

  pose(t, dt) {
    const k = 1 - Math.exp(-dt * 7);
    if (!this.held && this.released && performance.now() - this.released > 2600) {
      const home = Math.round(this.ty / (2 * Math.PI)) * 2 * Math.PI;
      this.ty += (home - this.ty) * (1 - Math.exp(-dt * 1.6)); this.tp += (0 - this.tp) * (1 - Math.exp(-dt * 1.6));
    }
    this.yaw += (this.ty - this.yaw) * k; this.pitch += (this.tp - this.pitch) * k;
    const s = this.sway;
    this.tilt.rotation.set(this.rest[0] + this.pitch + Math.sin(t * 0.7) * 0.035 * s, 0, this.rest[2] + Math.sin(t * 0.5) * 0.02 * s);
    this.pivot.rotation.y = this.rest[1] + this.yaw + this.spin + Math.sin(t * 0.6) * 0.09 * s;
    this.tilt.position.y = Math.sin(t * 0.9) * 0.16 * s;
    this.tilt.scale.setScalar(this.zoom);
  }

  render() { this.renderer.render(this.scene, this.camera); }

  project(part, x, y, z) {
    const o = this.parts[part];
    if (!o) return null;
    const v = new THREE.Vector3(x, y, z); o.localToWorld(v); v.project(this.camera);
    return [(v.x * 0.5 + 0.5) * this.canvas.clientWidth, (-v.y * 0.5 + 0.5) * this.canvas.clientHeight];
  }

  loop() {
    if (!this.running) return;
    const now = performance.now(), dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now; this.t += dt;
    this.spinStep?.(now);
    this.pose(this.t, dt);
    this.render();
    this.onFrame?.(this);
    this.raf = requestAnimationFrame(this.loop);
  }
  start() { if (this.running || this.dead) return; this.running = true; this.last = performance.now(); this.loop(); }
  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  dispose() {
    this.dead = true; this.stop(); this.ro.disconnect();
    for (const m of Object.values(this.mats ?? {})) { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); }
    this.scene.environment?.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss?.();
  }
}
