import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const PLANTS = [
  { file: '/_blob/1c134f20400d85f723b2232fe8ca0d95', local: 'spekboom-01.glb', labelDeg: 137, no: '01', name: 'Spekboom', latin: 'Portulacaria afra', status: 'alive', scanned: '16.12.2026' },
  { file: '/_blob/1b24dfded8ea71ef66a843d4eaac8b6e', local: 'spekboom-02.glb', labelDeg: 135, no: '02', name: 'Spekboom', latin: 'Portulacaria afra', status: 'alive', scanned: '16.12.2026' }
];
// The page is a CMS page (the Nursery block, cms/src/components/aoost/AoostNursery): its words are
// edited in the editor and arrive as JSON beside the stage. They replace the defaults above, plant by
// plant in shelf order; the models and turns stay here.
const BASE = '/nursery/';
try {
  const data = JSON.parse(document.getElementById('nursery-data')?.textContent || '{}');
  (data.plants || []).forEach((t, i) => { if (PLANTS[i]) for (const k of ['no', 'name', 'latin', 'status', 'scanned']) if (typeof t[k] === 'string') PLANTS[i][k] = t[k]; });
} catch { /* keep the defaults */ }
const alive = (p) => /^\s*alive\s*$/i.test(p.status);
const SPACING = 0.36, SHELF_DEPTH = 0.24, SHELF_T = 0.036;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

const stage = document.getElementById('stage');
const labelsEl = document.getElementById('labels');
const panel = document.getElementById('panel');
const loading = document.getElementById('loading');

const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
// Phones: the still render covers the resting view, so the live 3D only needs to be sharp enough to hold.
const SMALL = matchMedia('(max-width: 700px)').matches;
renderer.setPixelRatio(Math.min(Math.max(devicePixelRatio, 1.5), SMALL ? 1.75 : 2.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.prepend(renderer.domElement);

const scene = new THREE.Scene();
scene.background = null;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.3;

const camera = new THREE.PerspectiveCamera(28, 1, 0.05, 50);
const tex = new THREE.TextureLoader();
const maxAniso = renderer.capabilities.getMaxAnisotropy();

// The wall and shelf are a Blender render (a "plate") drawn behind the canvas.
// Invisible stand-ins at the same place only catch the plants' shadows.
const PLATES = { desk: { aspect: 2.4, d: 1.604 }, phone: { aspect: 0.75, d: 2.46 } };
let shelfKind = 'black', plateKey = 'desk';
const shelfT = () => (shelfKind === 'oak' ? SHELF_T : 0.028);
const catcher = new THREE.ShadowMaterial({ color: '#1c2236', opacity: 0.42 });
// the wall stand-in stops at the shelf: below it the real shelf already blocks the sun
const wall = new THREE.Mesh(new THREE.PlaneGeometry(8, 3), catcher);
wall.position.set(0, 1.5, -SHELF_DEPTH); wall.receiveShadow = true; scene.add(wall);
const shelf = new THREE.Mesh(new THREE.PlaneGeometry(1.32, SHELF_DEPTH), catcher);
shelf.rotation.x = -Math.PI / 2; shelf.position.set(0, 0, -SHELF_DEPTH / 2); shelf.receiveShadow = true; scene.add(shelf);
const brackets = new THREE.Group();
// At rest the page shows a Cycles render with the plants in it (real contact shadows and bounce
// light). It sits on top of the live 3D, which stays fully opaque underneath, so a fade between the
// two never lets the wall show through the plants. Only the plant someone touches leaves the render:
// a soft hole opens in it around that plant, and closes again once the plant is back in place.
const rest = document.createElement('div'); rest.id = 'rest'; renderer.domElement.after(rest);
let restG = 1, restReady = false, restMask = '';
let restDone; const whenRest = new Promise((r) => (restDone = r)); setTimeout(() => restDone(), 4000);   // until someone touches a plant, the rest render shows at once
function setPlate() {
  stage.style.backgroundImage = `url(${BASE}plate_${shelfKind}_${plateKey}.jpg)`;
  const src = `${BASE}plate_${shelfKind}_${plateKey}_rest.jpg`; restReady = false;
  const im = new Image(); im.onload = () => { if (src !== `${BASE}plate_${shelfKind}_${plateKey}_rest.jpg`) return;   // a later size won
    rest.style.backgroundImage = `url(${src})`; restReady = true; loading.hidden = true; restDone(); }; im.src = src;
}
for (const b of document.querySelectorAll('[data-shelf]')) b.addEventListener('click', () => {
  shelfKind = b.dataset.shelf; setPlate();
  for (const o of document.querySelectorAll('[data-shelf]')) o.setAttribute('aria-pressed', String(o === b));
});

// light: the sun comes through a tree; the plants get the same leaf pattern
const SUN = new THREE.Vector3(-0.55, 0.52, 0.65).normalize();
const AIM = new THREE.Vector3(0, 0.15, -0.12);
const sun = new THREE.DirectionalLight('#ffffff', 0.01);   // only casts the plants' shadows
sun.position.copy(AIM).addScaledVector(SUN, 3); sun.target.position.copy(AIM);
sun.castShadow = true; sun.shadow.mapSize.set(SMALL ? 1024 : 2048, SMALL ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -1.2, right: 1.2, top: 1, bottom: -0.6, near: 0.5, far: 6 });
sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.01;
scene.add(sun, sun.target);
const gobo = tex.load(BASE + 'gobo.jpg'); gobo.colorSpace = THREE.SRGBColorSpace;
const leafSun = new THREE.SpotLight('#ffc78c', 10, 0, THREE.MathUtils.degToRad(7), 0, 0);
leafSun.position.copy(AIM).addScaledVector(SUN, 6); leafSun.target.position.copy(AIM);
leafSun.map = gobo; leafSun.castShadow = true;           // three needs castShadow for a light map...
leafSun.shadow.camera.layers.set(30);                      // ...but nothing is on layer 30, so it casts none
scene.add(leafSun, leafSun.target);
scene.add(new THREE.HemisphereLight('#c9d6f2', '#cfc3b2', 1.2));   // sky fill, set to match the render's pots

// veil for inspect mode
const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2),
  new THREE.MeshBasicMaterial({ color: '#f3f1ec', transparent: true, opacity: 0, depthWrite: false, depthTest: false }));
veil.visible = false;
const veilScene = new THREE.Scene(); veilScene.add(veil);
const veilCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
renderer.autoClear = false;

// plants
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const items = [];
const total = PLANTS.length;
const n0 = (total - 1) / 2;
const blobTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, '#fff'); r.addColorStop(0.42, '#cfcfcf'); r.addColorStop(0.7, '#454545'); r.addColorStop(1, '#000');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c);
})();

PLANTS.forEach((p, i) => {
  const holder = new THREE.Group();          // moves (lift, inspect)
  const spinner = new THREE.Group();         // turns
  holder.add(spinner); scene.add(holder);
  const hx = (i - n0) * SPACING;
  // the steel shelf sags a few millimetres in the middle; the Blender render sits the pots on it, so here too
  const home = new THREE.Vector3(hx, -0.004 * (1 - (2 * hx / 1.32) ** 2), -SHELF_DEPTH / 2 + 0.01);
  holder.position.copy(home);
  const it = { p, i, holder, spinner, home, lift: 0, liftT: 0, ready: false, height: 0.3, pitch: 0, hole: 0 };
  it.rest = THREE.MathUtils.degToRad(-p.labelDeg + (i % 2 ? -14 : 14)); it.yaw = it.rest;
  spinner.rotation.y = it.yaw;
  // soft contact shadow where the pot meets the shelf
  it.blob = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.17), new THREE.MeshBasicMaterial({ color: '#0d0e12', alphaMap: blobTex, transparent: true, opacity: 0.75, depthWrite: false }));
  it.blob.rotation.x = -Math.PI / 2; it.blob.position.set(home.x, home.y + 0.0015, home.z); scene.add(it.blob);
  items.push(it);
  // A light preview model (512px textures, fewer triangles, under 0.5 MB) loads at once, so the
  // plants can be lifted and turned within a second or two. Once both previews are in, the full
  // model (2K textures on phones) loads behind it and takes its place.
  const local = typeof SITE !== 'undefined' || location.hostname === 'localhost';
  const full = local ? BASE + (SMALL ? p.local.replace('.glb', '-m.glb') : p.local) : p.file;
  const preview = local ? BASE + p.local.replace('.glb', '-s.glb') : p.file;
  const place = (g) => {
    const m = g.scene;
    const box = new THREE.Box3().setFromObject(m);
    const c = box.getCenter(new THREE.Vector3());
    m.position.set(-c.x, -box.min.y, -c.z);
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.userData.item = it;
      for (const k of ['map', 'normalMap']) { const t = o.material[k]; if (t) { t.anisotropy = maxAniso; t.needsUpdate = true; } } } });
    it.height = box.max.y - box.min.y;
    return m;
  };
  it.loadFull = () => { if (full !== preview) loader.load(full, (g) => {
    const m = place(g), old = it.model;
    spinner.add(m); it.model = m;
    if (old) { spinner.remove(old); old.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const t of Object.values(o.material)) if (t && t.isTexture) t.dispose(); o.material.dispose(); } }); }
  }); };
  loader.load(preview, (g) => {
    const m = place(g);
    spinner.add(m); it.model = m; it.ready = true;
    if (pending === it) { loading.hidden = true; open(it); }
    if (items.length === PLANTS.length && items.every((x) => x.ready)) whenRest.then(() => items.forEach((x) => x.loadFull()));
  });
  const lab = document.createElement('button');
  lab.className = 'label';
  lab.type = 'button';
  const span = (cls, text) => { const e = document.createElement('span'); e.className = cls; e.textContent = text; return e; };
  const st = span('st' + (alive(p) ? '' : ' gone'), p.status); st.prepend(document.createElement('i'));
  lab.append(span('no', p.no), span('nm', p.name), span('lt', p.latin), st);
  lab.setAttribute('aria-label', `${p.name}, ${p.latin}, ${p.status}. Open to turn it around`);
  lab.addEventListener('click', () => open(it));
  lab.addEventListener('pointerenter', () => (hoverLabel = it));
  lab.addEventListener('pointerleave', () => (hoverLabel = null));
  labelsEl.appendChild(lab);
  it.label = lab;
});

// layout: fit the plants (plus margin) to the stage width, keep shelf low-ish
let W = 1, H = 1;
const look = new THREE.Vector3(0, 0.12, -SHELF_DEPTH / 2);
function resize() {
  W = stage.clientWidth; H = stage.clientHeight;
  renderer.setSize(W, H); camera.aspect = W / H;
  const key = camera.aspect >= 1 ? 'desk' : 'phone';
  if (key !== plateKey) { plateKey = key; setPlate(); }
  const pl = PLATES[plateKey];
  // the plate is shown "cover": keep its camera, and narrow the view when the stage is wider than the plate
  const base = Math.tan(THREE.MathUtils.degToRad(14));
  camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(camera.aspect > pl.aspect ? base * pl.aspect / camera.aspect : base));
  camera.position.set(0, look.y + pl.d * 0.16, look.z + pl.d);
  camera.lookAt(look);
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage); plateKey = ''; resize();   // resize picks the plate for this screen (no wasted desk download on phones)

// interaction
const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2();
let hover = null, hoverLabel = null, active = null, drag = null;
function pick(e) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const targets = active ? [active.holder] : items.map((x) => x.holder);
  const hit = ray.intersectObjects(targets, true)[0];
  return hit ? hit.object.userData.item : null;
}
const cv = renderer.domElement;
cv.addEventListener('pointermove', (e) => {
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    active.vyaw = dx * 0.012; active.yaw += active.vyaw;
    active.pitch = THREE.MathUtils.clamp(active.pitch + dy * 0.006, -0.5, 0.6);
    drag.x = e.clientX; drag.y = e.clientY; return;
  }
  if (e.pointerType === 'mouse') { hover = pick(e); cv.style.cursor = hover ? (active ? 'grab' : 'pointer') : (active ? 'default' : 'default'); }
});
cv.addEventListener('pointerleave', () => { hover = null; });
cv.addEventListener('pointerdown', (e) => {
  const it = pick(e);
  if (active && it === active) { drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; return; }
  drag = null; downAt = { x: e.clientX, y: e.clientY, it };
});
let downAt = null;
cv.addEventListener('pointerup', (e) => {
  if (drag) { drag = null; cv.style.cursor = 'grab'; return; }
  if (!downAt) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
  const it = downAt.it; downAt = null;
  if (moved > 8) return;
  if (active) { if (!it) close(); return; }
  if (it) open(it);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && active) close(); });
document.getElementById('close').addEventListener('click', () => close());

let pending = null;
function open(it) {
  if (!it.ready) { pending = it; loading.textContent = 'loading plant'; loading.hidden = false; return; }   // opens as soon as its model is in
  pending = null;
  active = it; it.vyaw = 0;
  veil.visible = true;
  panel.querySelector('.no').textContent = it.p.no;
  panel.querySelector('.nm').textContent = it.p.name;
  panel.querySelector('.lt').textContent = it.p.latin;
  const st = panel.querySelector('.st');
  st.textContent = it.p.status; st.prepend(document.createElement('i'));
  st.className = 'st' + (alive(it.p) ? '' : ' gone');
  panel.querySelector('.sc').textContent = it.p.scanned ? 'scanned ' + it.p.scanned : '';
  stage.classList.add('inspecting'); panel.hidden = false;
  document.getElementById('close').focus({ preventScroll: true });
}
function close() {
  if (!active) return;
  const it = active; active = null; drag = null;
  stage.classList.remove('inspecting'); panel.hidden = true;
  it.label.focus({ preventScroll: true });
}

// animate
const clock = new THREE.Clock();
const tmp = new THREE.Vector3(); const front = new THREE.Vector3();
let onScreen = true;
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(stage);
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const k = reduce.matches ? 1 : 1 - Math.exp(-dt * 9);
  const t = clock.elapsedTime;
  // where an inspected plant goes: in front of the shelf, centred, bigger
  const narrowNow = camera.aspect < 0.9;
  front.set(0, look.y - (active ? active.height * (narrowNow ? 0.2 : 0.85) : 0), 0.0);
  for (const it of items) {
    const isActive = active === it;
    const hovered = !active && (hover === it || hoverLabel === it);
    const lift = isActive ? 0 : hovered ? 0.045 : 0;
    it.lift += (lift - it.lift) * k;
    it.blob.material.opacity = 0.75 * Math.max(0, 1 - it.holder.position.distanceTo(it.home) * 9);
    const target = isActive ? front : it.home;
    tmp.copy(target); tmp.y += it.lift + (hovered && !reduce.matches ? Math.sin(t * 2.2) * 0.004 : 0);
    it.holder.position.lerp(tmp, k);
    const s = isActive ? (narrowNow ? 1.6 : 1.7) : 1;
    it.holder.scale.setScalar(it.holder.scale.x + (s - it.holder.scale.x) * k);
    if (isActive) {
      if (!drag) { it.vyaw *= 0.94; it.yaw += it.vyaw; if (Math.abs(it.vyaw) < 0.0005 && !reduce.matches) it.yaw += dt * 0.25; }
    } else {
      it.pitch += (0 - it.pitch) * k;
      if (hovered && !reduce.matches) it.yaw += dt * 0.6;
      else { const d = Math.atan2(Math.sin(it.rest - it.yaw), Math.cos(it.rest - it.yaw)); it.yaw += d * (reduce.matches ? 1 : 1 - Math.exp(-dt * 3)); }
    }
    it.spinner.rotation.set(it.pitch, it.yaw, 0);
    // label under the shelf front
    tmp.set(it.home.x, -shelfT(), 0).project(camera);
    it.label.style.transform = `translate(${(tmp.x * 0.5 + 0.5) * W}px, ${(-tmp.y * 0.5 + 0.5) * H + 14}px) translateX(-50%)`;
    it.label.classList.toggle('on', hovered);
  }
  const allReady = items.every((x) => x.ready);
  // Until both models are in, the still render stays up (and taps wait).
  const settle = reduce.matches ? 0 : 0.7, opening = reduce.matches ? 0 : 0.22;   // seconds
  const ease = (u) => u * u * (3 - 2 * u);
  const holes = [];
  for (const it of items) {
    const home = it.lift < 0.002 && it.holder.position.distanceTo(it.home) < 0.002 && it.holder.scale.x < 1.002 &&
      Math.abs(Math.atan2(Math.sin(it.rest - it.yaw), Math.cos(it.rest - it.yaw))) < 0.015;
    const out = allReady && restReady && (active === it || (!active && (hover === it || hoverLabel === it)) || !home);
    it.hole = out ? (opening ? Math.min(1, it.hole + dt / opening) : 1) : (settle ? Math.max(0, it.hole - dt / settle) : 0);
    if (it.hole > 0.001) {
      // a soft oval over the pot, the plant and its shadow on the wall (the sun is low on the left)
      tmp.set(it.home.x, it.home.y, it.home.z).project(camera); const bx = (tmp.x * 0.5 + 0.5) * W, by = (-tmp.y * 0.5 + 0.5) * H;
      tmp.set(it.home.x, it.home.y + it.height, it.home.z).project(camera); const h = by - (-tmp.y * 0.5 + 0.5) * H;
      const a = (1 - ease(it.hole)).toFixed(3);
      holes.push(`radial-gradient(${(h * 0.95).toFixed(0)}px ${(h * 0.95).toFixed(0)}px at ${(bx + h * 0.1).toFixed(0)}px ${(by - h * 0.45).toFixed(0)}px, rgba(0,0,0,${a}) 62%, #000 100%)`);
    }
  }
  // Inspecting fades the whole render away (the veil covers the rest); it only comes back once the veil has gone.
  const gWant = active ? 0 : veil.visible ? Math.min(restG, 1) : 1;
  restG = gWant < restG ? (opening ? Math.max(0, restG - dt / opening) : 0) : gWant > restG ? (settle ? Math.min(1, restG + dt / settle) : 1) : restG;
  if (!restReady) restG = 1;
  rest.style.opacity = restReady ? ease(restG).toFixed(3) : '0';
  const mask = holes.join(',');
  if (mask !== restMask) {
    restMask = mask;
    rest.style.webkitMaskImage = rest.style.maskImage = mask || 'none';
    rest.style.webkitMaskComposite = 'source-in'; rest.style.maskComposite = 'intersect';   // two holes at once both stay open
  }
  const covered = restReady && restG > 0.999 && !holes.length;
  const vo = active ? 0.9 : 0;
  veil.material.opacity += (vo - veil.material.opacity) * k;
  if (!active && veil.material.opacity < 0.01) veil.visible = false;
  // Nothing to draw while the still render covers everything, or when the shelf is off screen.
  // Before the still render is up the plain plate shows behind an empty canvas: no drawing yet either.
  if (covered || (!restReady && !active) || !onScreen || document.hidden) { requestAnimationFrame(frame); return; }
  renderer.clear();
  renderer.render(scene, camera);
  const top = active || (veil.visible ? items.find((x) => x.holder.scale.x > 1.01) : null);
  if (veil.visible) {
    renderer.render(veilScene, veilCam);
    if (top) {
      renderer.clearDepth();
      const bg = scene.background; scene.background = null;
      wall.visible = shelf.visible = false;
      for (const x of items) if (x !== top) x.holder.visible = false;
      renderer.render(scene, camera);
      wall.visible = shelf.visible = true; scene.background = bg;
      for (const x of items) x.holder.visible = true;
    }
  }
  requestAnimationFrame(frame);
}
frame();
