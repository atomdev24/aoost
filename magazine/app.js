// The magazine in 3D: issue 01 lying on the journals mat in low, leafy sun. Drag to turn it, tap a page
// (or the arrows, or ← →) to flip. Each leaf is one sheet that bends as it turns and curves into the gutter.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const ART = (typeof ART_BASE !== 'undefined' ? ART_BASE : '/art/mag/');
const W = 0.21, H = 0.275, SEG = 64;            // a page, in metres; segments across its width
const LEAF_T = 0.0006;                           // how much each sheet adds to the stack
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SMALL = matchMedia('(max-width: 700px)').matches;

// pages: images (cover-fitted), the folio line on 2–3, the window photo across 4–5
const PAGES = {
  cover: { img: 'cover.webp', gloss: true },
  insideFront: { color: '#F4F3EF' }, p1: { color: '#F4F3EF' },
  p2: { color: '#141516', folio: [['04', 0.07], ['AOOST', 0.6]] },
  p3: { img: 'chrome.webp', folio: [['ISSUE 01 — GLASS', 0.06], ['05', 0.88]] },
  p4: { img: 'window-spread.webp', half: 0 }, p5: { img: 'window-spread.webp', half: 1 },
  p6: { img: 'skulls-page.webp' }, p7: { img: 'grill.webp' }, p8: { color: '#F4F3EF' },
  insideBack: { color: '#F4F3EF' }, back: { color: '#101112', gloss: true },
};
// a leaf is one sheet: [front (right-hand page), back (left-hand page)]
const LEAVES = [['cover', 'insideFront'], ['p1', 'p2'], ['p3', 'p4'], ['p5', 'p6'], ['p7', 'p8'], ['insideBack', 'back']];
const N = LEAVES.length;

const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, SMALL ? 2 : 2.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);
const maxAniso = renderer.capabilities.getMaxAnisotropy();

const scene = new THREE.Scene();
scene.background = new THREE.Color('#141516');
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.35;
const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 20);

// ---- the mat: the site's dark cutting mat, catching the sun and the magazine's shadow ----
function matTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#1b1c1d'; g.fillRect(0, 0, 1024, 1024);
  const d = g.getImageData(0, 0, 1024, 1024), a = d.data;      // fine grain, so the light has something to fall on
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 7; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  g.putImageData(d, 0, 0);
  g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2;
  for (let k = 0; k <= 1024; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 1024); g.moveTo(0, k); g.lineTo(1024, k); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 4); t.anisotropy = maxAniso; return t;
}
const mat = new THREE.Mesh(new THREE.PlaneGeometry(3, 3), new THREE.MeshStandardMaterial({ map: matTexture(), roughness: 0.92 }));
mat.rotation.x = -Math.PI / 2; mat.receiveShadow = true; scene.add(mat);

// ---- light: low warm sun through a tree, a cool sky fill ----
const SUN = new THREE.Vector3(-0.62, 0.55, -0.42).normalize();
const sun = new THREE.DirectionalLight('#ffe2c0', 1.6);
sun.position.copy(SUN).multiplyScalar(2); sun.castShadow = true;
sun.shadow.mapSize.set(SMALL ? 1024 : 2048, SMALL ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -0.45, right: 0.45, top: 0.45, bottom: -0.45, near: 0.5, far: 4 });
sun.shadow.radius = 4; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.012;
scene.add(sun);
const gobo = new THREE.TextureLoader().load(ART + 'gobo.png'); gobo.colorSpace = THREE.SRGBColorSpace;
const leafSun = new THREE.SpotLight("#ffc78c", 5, 0, THREE.MathUtils.degToRad(14), 0.4, 0);
leafSun.position.copy(SUN).multiplyScalar(3); leafSun.map = gobo; leafSun.castShadow = true;
leafSun.shadow.camera.layers.set(30); leafSun.shadow.bias = -0.01; leafSun.shadow.normalBias = 0.02; leafSun.shadow.mapSize.set(256, 256);                      // the light map needs castShadow; nothing casts in it
scene.add(leafSun, leafSun.target);
scene.add(new THREE.HemisphereLight('#c9d6f2', '#3a342c', 0.5));

// ---- paper: a fine fibre bump and a soft roughness, shared by every page ----
function grain(size, amp) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const d = g.createImageData(size, size), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = 128 + (Math.random() - 0.5) * amp; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 8); return t;
}
const paperBump = grain(256, 90);

// ---- page faces: each drawn once to a canvas (cover-fitted image, folio in JetBrains Mono) ----
const PX = SMALL ? 768 : 1200, PY = Math.round(PX * H / W);
const images = {};
const loadImg = (src) => images[src] || (images[src] = new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = ART + src; }));
async function face(key, mirror) {
  const p = PAGES[key], c = document.createElement('canvas'); c.width = PX; c.height = PY; const g = c.getContext('2d');
  g.fillStyle = p.color || '#F4F3EF'; g.fillRect(0, 0, PX, PY);
  if (p.img) {
    const im = await loadImg(p.img), fw = p.half === undefined ? PX : PX * 2;     // a spread picture is fitted to two pages
    const s = Math.max(fw / im.width, PY / im.height), dw = im.width * s, dh = im.height * s;
    g.drawImage(im, (fw - dw) / 2 - (p.half === 1 ? PX : 0), (PY - dh) / 2, dw, dh);
  }
  if (p.folio) { g.fillStyle = '#8E8F91'; g.font = `${Math.round(PX * 0.018)}px "JetBrains Mono", monospace`; g.textBaseline = 'middle';
    for (const [t, x] of p.folio) g.fillText(t, x * PX, PY * 0.965); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
  if (mirror) { t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; t.offset.x = 1; }   // a left-hand page reads from the spine outwards
  return t;
}
function pageMaterial(key, map) {
  const p = PAGES[key];
  return new THREE.MeshPhysicalMaterial(p.gloss
    ? { map, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.22, bumpMap: paperBump, bumpScale: 0.15 }
    : { map, roughness: 0.82, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color('#ffffff'), bumpMap: paperBump, bumpScale: 0.35 });
}

// ---- leaves: a strip bent across its width; the same geometry carries both faces ----
function leafGeometry() {
  const g = new THREE.BufferGeometry(), n = (SEG + 1) * 2;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i <= SEG; i++) for (let j = 0; j < 2; j++) { const k = i * 2 + j; uv[k * 2] = i / SEG; uv[k * 2 + 1] = 1 - j; }
  for (let i = 0; i < SEG; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
  g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
const book = new THREE.Group(); scene.add(book);
const leaves = LEAVES.map(([f, b], i) => {
  const geo = leafGeometry(), front = new THREE.Mesh(geo), back = new THREE.Mesh(geo);
  back.material = front.material = new THREE.MeshPhysicalMaterial({ color: '#F4F3EF', roughness: 0.85 });
  front.castShadow = back.castShadow = true; front.receiveShadow = back.receiveShadow = true;
  face(f, false).then((t) => { front.material = pageMaterial(f, t); front.material.side = THREE.FrontSide; front.material.needsUpdate = true; dirty = true; });
  face(b, true).then((t) => { back.material = pageMaterial(b, t); back.material.side = THREE.BackSide; back.material.needsUpdate = true; dirty = true; });
  const leaf = { front, back, geo, t: 0, from: 0, to: 0, stiff: i === 0 || i === N - 1 ? 0.35 : 1 };
  book.add(front, back); return leaf;
});
const backSide = (m) => { m.side = THREE.BackSide; };
leaves.forEach((l) => { l.front.material.side = THREE.FrontSide; backSide(l.back.material); });

/* shape a leaf: a = 0 lies on the right, 1 on the left. In between it lifts and its free edge lags,
   so the sheet bends; at rest it curves up into the gutter like a stapled magazine does. */
function shape(l, i, a, open) {
  const p = l.geo.attributes.position.array, th = Math.PI * a, curl = 0.95 * l.stiff * Math.sin(th);
  const hR = (N - 1 - i) * LEAF_T, hL = i * LEAF_T, h = hR + (hL - hR) * a + 0.0004;
  const gutter = open ? 0.32 : 0.04;                      // the curve into the spine, stronger when open
  let x = 0, y = h, ds = W / SEG;
  for (let s = 0; s <= SEG; s++) {
    const u = s / SEG;
    const rest = gutter * Math.exp(-u * 9);               // lift near the spine at rest
    let ph = th - curl * Math.pow(u, 1.3);
    ph += (1 - 2 * a) * rest * (a < 0.5 ? 1 : 1) * (a <= 0.02 || a >= 0.98 ? 1 : 1 - Math.sin(th));
    for (let j = 0; j < 2; j++) { const k = (s * 2 + j) * 3; p[k] = x; p[k + 1] = Math.max(y, 0.0002); p[k + 2] = j ? H / 2 : -H / 2; }
    x += Math.cos(ph) * ds; y += Math.sin(ph) * ds;
  }
  l.geo.attributes.position.needsUpdate = true; l.geo.computeVertexNormals(); l.geo.computeBoundingSphere();
}

// ---- state: how many leaves lie on the left ----
let cur = 0, dirty = true;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const anims = [];
function go(d) {
  const n = Math.max(0, Math.min(N, cur + d)); if (n === cur) return;
  const i = d > 0 ? cur : cur - 1; cur = n;
  anims.push({ i, a0: d > 0 ? 0 : 1, a1: d > 0 ? 1 : 0, t0: performance.now(), dur: reduce ? 1 : 900 });
  updateUi(); dirty = true;
}
const state = leaves.map((_, i) => (i < cur ? 1 : 0));

// ---- camera and turning ----
let yaw = -0.18, pitch = 0.95, vy = 0, vp = 0, zoom = 1;
let shift = 0;                                          // the book slides so what's open stays centred
function frame() {
  const w = stage.clientWidth, h = stage.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
}
function place(now) {
  const target = cur === 0 ? -W / 2 : cur === N ? W / 2 : 0; shift += (target - shift) * 0.12;
  book.position.x = shift; book.rotation.y = yaw;
  const openW = cur === 0 || cur === N ? W : 2 * W, aspect = camera.aspect;
  const fit = Math.max(openW / aspect, H) * (aspect < 1 ? 1.12 : 1.6);          // distance so it fits the screen with room round it
  const dist = fit / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * zoom;
  camera.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist);
  camera.lookAt(0, 0, 0);
  leafSun.target.position.set(shift * 0.5, 0, 0);
}
let drag = null;
renderer.domElement.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; renderer.domElement.setPointerCapture(e.pointerId); });
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
  if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
  if (drag.moved) { vy = dx * 0.006; vp = -dy * 0.004; yaw += vy; pitch = Math.max(0.35, Math.min(1.45, pitch + vp)); dirty = true; }
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (drag && !drag.moved) {                            // a tap: right half turns forward, left half back
    const r = renderer.domElement.getBoundingClientRect(); go(e.clientX - r.left > r.width / 2 ? 1 : -1);
  }
  drag = null;
});
renderer.domElement.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.55, Math.min(1.6, zoom * (1 + e.deltaY * 0.001))); dirty = true; }, { passive: false });
addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); });
document.getElementById('next').onclick = () => go(1);
document.getElementById('prev').onclick = () => go(-1);
const ct = document.getElementById('ct');
function updateUi() {
  ct.textContent = cur === 0 ? 'cover' : cur === N ? 'back cover' : cur === 1 ? 'p. 1' : cur === N - 1 ? 'p. 8' : `p. ${cur * 2 - 2}–${cur * 2 - 1}`;
  document.getElementById('prev').disabled = cur === 0; document.getElementById('next').disabled = cur === N;
}
updateUi();
addEventListener('resize', () => { frame(); dirty = true; }); frame();

function tick(now) {
  requestAnimationFrame(tick);
  let moving = anims.length > 0 || Math.abs(vy) + Math.abs(vp) > 1e-4;
  for (let k = anims.length - 1; k >= 0; k--) {
    const an = anims[k], x = Math.min(1, (now - an.t0) / an.dur);
    state[an.i] = an.a0 + (an.a1 - an.a0) * ease(x); if (x >= 1) anims.splice(k, 1);
  }
  if (!drag) { vy *= 0.92; vp *= 0.92; yaw += vy; pitch = Math.max(0.35, Math.min(1.45, pitch + vp)); }
  const target = cur === 0 ? -W / 2 : cur === N ? W / 2 : 0; if (Math.abs(target - shift) > 1e-4) moving = true;
  if (!moving && !dirty) return;
  const open = cur > 0 && cur < N;
  leaves.forEach((l, i) => shape(l, i, state[i], open));
  place(now); renderer.render(scene, camera); dirty = false;
}
document.fonts.ready.then(() => (dirty = true));
requestAnimationFrame(tick);
window.__mag = { go, get cur() { return cur; }, pose(i, a) { anims.length = 0; state[i] = a; dirty = true; } };
