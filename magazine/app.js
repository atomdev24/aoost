// The magazine in 3D, lit by the same window light as the journals wall (the second window's sun,
// projected through a spotlight, so the window bars fall across the cover and the pages).
//
// Two views, both built from the journal's own data:
//   shelf(host, mag)  a closed magazine drawn into its slot on the journals shelf, beside the sketchbooks
//   open(mag, from)   tap it: a dark room over the page where it opens and turns. Drag to turn it,
//                     tap a page (or the arrows, or ← →) to flip, Esc or × to close.
// mag = { title, cover, light, pages: [{ img, half, dark, texts: [{ text, x, y, size, color }] }] }
// Each leaf is one sheet that bends as it turns and curves into the gutter like a stapled magazine.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const W = 0.21, H = 0.275, SEG = 64;            // a page, in metres; segments across its width
const LEAF_T = 0.0006;                           // how much each sheet adds to the stack
const PAPER = '#F4F3EF', WALL = '#141516';
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = () => matchMedia('(max-width: 700px)').matches;
const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

const images = {};
const loadImg = (src) => images[src] || (images[src] = new Promise((ok, no) => { const im = new Image(); im.decoding = 'async'; im.onload = () => ok(im); im.onerror = no; im.src = src; }));

/* the window light: the sun picture's panes (its alpha) as a light map, black where the wall is in shade */
const goboCache = {};
function windowGobo(src) {
  return goboCache[src] || (goboCache[src] = loadImg(src).then((im) => {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
    // the four panes and the top of the next window sit in the left two thirds of the picture
    const sx = im.width * 0.12, sw = im.width * 0.62, sh = im.height, sy = 0;
    g.clearRect(0, 0, S, S);                                  // read the panes from the picture's own alpha
    g.drawImage(im, sx, sy, sw, sh, 0, 0, S, S);
    const d = g.getImageData(0, 0, S, S), a = d.data;
    let max = 1; for (let i = 3; i < a.length; i += 4) max = Math.max(max, a[i]);
    for (let i = 0; i < a.length; i += 4) { const v = Math.min(255, (a[i + 3] / max) * 255); a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
    g.putImageData(d, 0, 0);
    // soft edge, so the patch has no hard square border where the cone ends
    const r = g.createRadialGradient(S / 2, S / 2, S * 0.36, S / 2, S / 2, S * 0.5);
    r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(0,0,0,1)');
    g.fillStyle = r; g.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }).catch(() => null));
}

function grain(size, amp, rep) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  const d = g.createImageData(size, size), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = 128 + (Math.random() - 0.5) * amp; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); return t;
}
let paperBump = null, coverWave = null, fibres = null;

/* uncoated paper, as on a printed zine: warm off-white with soft tooth and a few long fibres.
   Laid over every printed page (multiply), so the ink sits in the paper rather than on glass. */
function paperFibres() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, S, S);
  const d = g.getImageData(0, 0, S, S), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 14; a[i] += n; a[i + 1] += n; a[i + 2] += n * 0.9; }
  g.putImageData(d, 0, 0);
  g.filter = 'blur(0.6px)'; g.drawImage(c, 0, 0); g.filter = 'none';     // soften the tooth so it reads as paper, not digital noise
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {                                         // fibres: short, faint, a little curved
    const x = Math.random() * S, y = Math.random() * S, l = 6 + Math.random() * 22, t = Math.random() * Math.PI;
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '120,105,85' : '255,255,250'},${0.05 + Math.random() * 0.08})`; g.lineWidth = 0.6 + Math.random() * 0.6;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(t + 0.4) * l * 0.5, y + Math.sin(t + 0.4) * l * 0.5, x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke();
  }
  return c;
}
/* ink on uncoated stock: blacks come up a little and go warm, colours lose a touch of punch,
   and the paper's grain shows through everything */
function printOnPaper(g, w, h) {
  if (!fibres) fibres = paperFibres();
  g.save();
  g.globalCompositeOperation = 'screen'; g.fillStyle = 'rgb(26,26,25)'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.14)'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(fibres, 'repeat'); g.fillRect(0, 0, w, h);
  g.restore();
}

/* the cover's gentle waviness: a print on thin card is never perfectly flat, so its gloss bends a little */
function wave(size) {
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d');
  g.fillStyle = '#808080'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    const x = Math.random() * size, y = Math.random() * size, r = size * (0.12 + Math.random() * 0.25), v = Math.random() < 0.5 ? 0 : 255;
    const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},.08)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; return t;
}

/* a studio for the shelf: a dark room with one big soft window up to the left and a faint fill
   strip opposite, so the glossy cover reflects a soft highlight instead of a grey wash */
function studio() {
  const sc = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: '#0b0b0c', side: THREE.BackSide }));
  sc.add(room);
  const box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  // a big soft panel overhead whose edge falls across the cover, so the gloss shows as a broad sheen
  const top = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fbf8f4').multiplyScalar(2.4), side: THREE.DoubleSide }));
  top.rotation.x = Math.PI / 2; top.rotation.z = 0.5; top.position.set(-1.55, 4.6, -0.9); sc.add(top);
  box(3.2, 2.2, -2.6, 3.2, -2.2, '#fbf8f4', 3);     // the window
  box(4, 0.6, 2.8, 2.4, 2.4, '#dfe8ff', 0.6);       // a faint cool bounce
  return sc;
}

/* the journals wall: the site's dark cutting mat (grid every 100 css px ≈ 4 cm here) */
function wallTexture(aniso) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#18191a'; g.fillRect(0, 0, 512, 512);
  const d = g.getImageData(0, 0, 512, 512), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (Math.random() - 0.5) * 6; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  g.putImageData(d, 0, 0);
  g.strokeStyle = 'rgba(255,255,255,.06)'; g.lineWidth = 1.5;
  for (let k = 0; k <= 512; k += 128) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 512); g.moveTo(0, k); g.lineTo(512, k); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(12, 12); t.anisotropy = aniso; return t;
}

/* leaves from the pages: [cover | inside front], [1 | 2], [3 | 4] … [inside back | back] */
function leavesOf(mag) {
  const P = mag.pages.slice(); if (P.length % 2) P.push({});
  const L = [[{ img: mag.cover, gloss: true }, {}]];
  for (let i = 0; i < P.length; i += 2) L.push([P[i], P[i + 1]]);
  L.push([{}, { color: '#101112', gloss: true }]);
  return L;
}

/* ---------- a scene: the wall, the window light, the magazine ---------- */
function makeScene(renderer, mag, { transparent }) {
  const SMALL = small(), aniso = renderer.capabilities.getMaxAnisotropy();
  if (!paperBump) paperBump = grain(256, 90, [6, 8]);
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(transparent ? studio() : new RoomEnvironment(), 0.04).texture; pmrem.dispose();
  scene.environmentIntensity = transparent ? 0.55 : 0.18;
  if (!coverWave) coverWave = wave(256);
  let dirty = true;
  const touch = () => { dirty = true; };

  // the wall: a real one in the room, a shadow catcher on the shelf (the page's own mat shows through)
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), transparent
    ? new THREE.ShadowMaterial({ opacity: 0.55 })
    : new THREE.MeshStandardMaterial({ map: wallTexture(aniso), roughness: 0.94 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // light: the window sun from the upper left (as on the wall), a cool room fill
  const SUN = new THREE.Vector3(-0.58, 0.62, -0.52).normalize();
  if (transparent) {
    const key = new THREE.DirectionalLight('#fffaf5', 1.55);
    key.position.set(-0.5, 1.6, -0.6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 8; key.shadow.blurSamples = 16;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.004;
    Object.assign(key.shadow.camera, { left: -0.3, right: 0.3, top: 0.3, bottom: -0.3, near: 0.5, far: 3 });
    scene.add(key);
  }
  const win = new THREE.SpotLight(transparent ? '#fff3e8' : '#ffe3c8', transparent ? 3.2 : 8, 0, THREE.MathUtils.degToRad(transparent ? 4.2 : 6), 0.05, 0);
  win.position.copy(SUN).multiplyScalar(3); win.castShadow = true;
  win.shadow.mapSize.set(SMALL ? 1024 : 2048, SMALL ? 1024 : 2048);
  win.shadow.bias = -0.0006; win.shadow.normalBias = 0.01; win.shadow.radius = 3;
  win.shadow.camera.near = 2; win.shadow.camera.far = 4.5;
  scene.add(win, win.target);
  const gobo = windowGobo(mag.light).then((t) => { if (t) { win.map = t; touch(); } });
  scene.add(new THREE.HemisphereLight('#e9eef8', '#2a2622', transparent ? 0.5 : 0.4));

  // page faces: drawn once to a canvas (picture cover-fitted, folio text in the site's mono)
  const PX = SMALL ? 768 : 1200, PY = Math.round(PX * H / W);
  async function face(p, mirror) {
    const c = document.createElement('canvas'); c.width = PX; c.height = PY; const g = c.getContext('2d');
    g.fillStyle = p.color || (p.dark ? WALL : PAPER); g.fillRect(0, 0, PX, PY);
    if (p.img) {
      try {
        const im = await loadImg(p.img), two = p.half === 0 || p.half === 1, fw = two ? PX * 2 : PX;   // a spread picture fits two pages
        const s = Math.max(fw / im.width, PY / im.height), dw = im.width * s, dh = im.height * s;
        g.drawImage(im, (fw - dw) / 2 - (p.half === 1 ? PX : 0), (PY - dh) / 2, dw, dh);
      } catch (e) { /* a missing picture leaves plain paper */ }
    }
    for (const t of p.texts || []) {
      g.fillStyle = t.color || '#8E8F91'; g.font = `${Math.round(PX * (t.size || 0.024) * 0.72)}px "JetBrains Mono", ui-monospace, monospace`;
      g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(t.text, t.x * PX, t.y * PY);
    }
    printOnPaper(g, PX, PY);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = aniso;
    if (mirror) { tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1; }   // a left-hand page reads from the spine out
    return tex;
  }
  const material = (p, map, side) => new THREE.MeshPhysicalMaterial(Object.assign(p.gloss
    ? { map, roughness: 0.9, specularIntensity: 0.3, sheen: 0.2, sheenRoughness: 0.9, sheenColor: new THREE.Color('#ffffff'), bumpMap: paperBump, bumpScale: 0.18 }
    : { map, roughness: 0.82, sheen: 0.25, sheenRoughness: 0.8, sheenColor: new THREE.Color('#ffffff'), bumpMap: paperBump, bumpScale: 0.35 }, { side }));

  function leafGeometry() {
    const g = new THREE.BufferGeometry(), n = (SEG + 1) * 2;
    const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [];
    for (let i = 0; i <= SEG; i++) for (let j = 0; j < 2; j++) { const k = i * 2 + j; uv[k * 2] = i / SEG; uv[k * 2 + 1] = 1 - j; }
    for (let i = 0; i < SEG; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
    g.setIndex(idx); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  }
  const LEAVES = leavesOf(mag), N = LEAVES.length;
  const book = new THREE.Group(); scene.add(book);
  const ready = [gobo];
  const leaves = LEAVES.map(([f, b], i) => {
    const geo = leafGeometry();
    const front = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: PAPER, roughness: 0.85, side: THREE.FrontSide }));
    const back = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: PAPER, roughness: 0.85, side: THREE.BackSide }));
    front.castShadow = back.castShadow = true; front.receiveShadow = back.receiveShadow = true;
    // on the shelf only the cover shows: the inside pages are drawn when the magazine opens
    const want = (k) => !transparent || (i === 0 && k === 'f');
    if (want('f')) ready.push(face(f, false).then((t) => { front.material.dispose(); front.material = material(f, t, THREE.FrontSide); touch(); }));
    if (want('b')) ready.push(face(b, true).then((t) => { back.material.dispose(); back.material = material(b, t, THREE.BackSide); touch(); }));
    book.add(front, back);
    return { front, back, geo, stiff: i === 0 || i === N - 1 ? 0.35 : 1 };
  });
  const state = leaves.map(() => 0);
  if (transparent) {
    const t = (N - 1) * LEAF_T, edge = new THREE.MeshStandardMaterial({ color: '#efebe2', roughness: 0.9 });
    const block = new THREE.Mesh(new THREE.BoxGeometry(W - 0.0008, t, H - 0.0012), edge);
    block.position.set(W / 2 - 0.0002, t / 2, 0); block.castShadow = block.receiveShadow = true; book.add(block);
    // two staples through the spine, as on a saddle-stitched zine
    const steel = new THREE.MeshStandardMaterial({ color: '#b9bcc0', metalness: 1, roughness: 0.35 });
    for (const z of [-H * 0.3, H * 0.3]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.0012, 0.0005, 0.013), steel);
      st.position.set(0.0035, t + 0.0007, z); st.castShadow = true; book.add(st);
    }
  }

  /* a = 0 lies on the right, 1 on the left. In between it lifts and its free edge lags, so the sheet
     bends; at rest it curves up into the gutter. */
  function shape(l, i, a, open) {
    const p = l.geo.attributes.position.array, th = Math.PI * a, curl = 0.95 * l.stiff * Math.sin(th);
    const hR = (N - 1 - i) * LEAF_T, hL = i * LEAF_T, h = hR + (hL - hR) * a + 0.0004;
    const gutter = open ? 0.32 : 0;
    let x = 0, y = h; const ds = W / SEG;
    for (let s = 0; s <= SEG; s++) {
      const u = s / SEG, rest = gutter * Math.exp(-u * 9);
      let ph = th - curl * Math.pow(u, 1.3);
      ph += (1 - 2 * a) * rest * (a <= 0.02 || a >= 0.98 ? 1 : 1 - Math.sin(th));
      for (let j = 0; j < 2; j++) { const k = (s * 2 + j) * 3; p[k] = x; p[k + 1] = Math.max(y, 0.0002); p[k + 2] = j ? H / 2 : -H / 2; }
      x += Math.cos(ph) * ds; y += Math.sin(ph) * ds;
    }
    l.geo.attributes.position.needsUpdate = true; l.geo.computeVertexNormals(); l.geo.computeBoundingSphere();
  }
  const pose = (open) => leaves.forEach((l, i) => shape(l, i, state[i], open));
  // aim the window at the magazine; the patch slides with it so the bars stay on the pages
  const aim = (x) => { win.target.position.set(x, 0, 0); win.position.copy(SUN).multiplyScalar(3).add(win.target.position); win.target.updateMatrixWorld(); };
  aim(0);
  return {
    scene, book, leaves, state, N, pose, aim, ready: Promise.all(ready),
    get dirty() { return dirty; }, set dirty(v) { dirty = v; },
    dispose() {
      scene.traverse((o) => { if (o.geometry) o.geometry.dispose(); const m = o.material; if (m) { if (m.map && m.map !== win.map) m.map.dispose(); m.dispose(); } });
      scene.environment?.dispose();
    },
  };
}

function webgl(opts) {
  try { return new THREE.WebGLRenderer(opts); } catch (e) { return null; }
}
function setupRenderer(r, transparent) {
  r.setPixelRatio(Math.min(devicePixelRatio, small() ? 2 : 2.5));
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  if (transparent) r.setClearColor(0x000000, 0);
}

/* ---------- on the shelf: the closed magazine in its slot ---------- */
export function shelf(host, mag) {
  style();
  const r = webgl({ antialias: true, alpha: true }); if (!r) return null;
  setupRenderer(r, true);
  const cv = r.domElement; cv.className = 'mag3d-shelf'; cv.setAttribute('aria-hidden', 'true');
  host.appendChild(cv);
  const s = makeScene(r, mag, { transparent: true });
  s.pose(false); s.book.position.x = -W / 2; s.aim(0.09);       // a window bar across the cover
  const camera = new THREE.PerspectiveCamera(22, 1, 0.05, 10);
  // the canvas is bigger than the slot (CSS), so the shadow has room; frame the cover to the slot
  const PAD = 1.5;
  function size() {
    const w = cv.clientWidth || 1, h = cv.clientHeight || 1; r.setSize(w, h, false); camera.aspect = w / h;
    // fit the cover inside its slot, whichever way the slot is narrower
    const dist = Math.max(H * PAD, (W * PAD) / camera.aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    camera.position.set(0, dist * 0.985, dist * 0.17); camera.up.set(0, 0, -1);   // a touch from the front, so the page edges show
    camera.lookAt(0, 0, 0); camera.updateProjectionMatrix();
    s.dirty = true;
  }
  let tilt = { x: 0, y: 0 }, want = { x: 0, y: 0 }, raf = 0;
  function draw() {
    raf = 0;
    tilt.x += (want.x - tilt.x) * 0.15; tilt.y += (want.y - tilt.y) * 0.15;
    s.book.rotation.set(tilt.y, 0, -tilt.x); s.book.position.y = Math.abs(tilt.x) + Math.abs(tilt.y) > 0.001 ? 0.004 : 0;
    r.render(s.scene, camera); s.dirty = false;
    if (Math.abs(want.x - tilt.x) + Math.abs(want.y - tilt.y) > 1e-4) raf = requestAnimationFrame(draw);
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const ro = new ResizeObserver(() => { size(); kick(); }); ro.observe(cv);
  size();
  // draw the first frame, fade the 3D cover in over the flat one, and only then take the flat one away,
  // so loading never flashes an empty slot or a different-looking cover
  s.ready.then(() => { draw(); requestAnimationFrame(() => { cv.classList.add('is-on'); let done = false; const swap = () => { if (!done) { done = true; host.classList.add('mag3d-ready'); } };
    cv.addEventListener('transitionend', swap, { once: true }); setTimeout(swap, reduce() ? 0 : 900); }); });
  const btn = host.closest('button') || host;
  // a small lift towards the pointer, like picking it up off the mat
  const move = (e) => { if (reduce()) return; const b = cv.getBoundingClientRect(); want = { x: ((e.clientX - b.left) / b.width - 0.5) * 0.12, y: ((e.clientY - b.top) / b.height - 0.5) * 0.12 }; kick(); };
  const leave = () => { want = { x: 0, y: 0 }; kick(); };
  btn.addEventListener('pointermove', move); btn.addEventListener('pointerleave', leave);
  const redraw = () => { s.dirty = true; kick(); };
  document.fonts?.ready.then(redraw);
  return {
    destroy() { ro.disconnect(); btn.removeEventListener('pointermove', move); btn.removeEventListener('pointerleave', leave); s.dispose(); r.dispose(); cv.remove(); },
  };
}

/* ---------- open: the room over the page ---------- */
const ICON = (d) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const css = `
.mag3d{position:fixed;inset:0;z-index:2147483000;background:${WALL};color:#EDEBE6;font:12px/1 'JetBrains Mono',ui-monospace,monospace;letter-spacing:.06em;opacity:0;transition:opacity .35s ease}
.mag3d.is-in{opacity:1}
.mag3d canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab}
.mag3d canvas:active{cursor:grabbing}
.mag3d-bar{position:absolute;left:max(16px,env(safe-area-inset-left));right:max(16px,env(safe-area-inset-right));display:flex;align-items:center;gap:12px;pointer-events:none}
.mag3d-bar>*{pointer-events:auto}
.mag3d-top{top:calc(14px + env(safe-area-inset-top));justify-content:space-between}
.mag3d-bot{bottom:calc(18px + env(safe-area-inset-bottom));justify-content:center}
.mag3d-t{color:rgba(237,235,230,.8);text-transform:lowercase}
.mag3d-ct{color:rgba(237,235,230,.7);font-variant-numeric:tabular-nums;min-width:96px;text-align:center}
.mag3d button{display:grid;place-items:center;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.28);background:rgba(20,21,22,.5);color:#fff;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.mag3d button:disabled{opacity:.25;cursor:default}
.mag3d button:focus-visible{outline:2px solid #fff;outline-offset:3px}
@media (prefers-reduced-motion:reduce){.mag3d{transition:none}}
.mag3d-shelf{position:absolute;left:-25%;top:-25%;width:150%;height:150%;pointer-events:none;opacity:0;transition:opacity .4s ease;filter:drop-shadow(2px 3px 2px rgba(0,0,0,.45)) drop-shadow(8px 18px 20px rgba(0,0,0,.5))}
.mag3d-shelf.is-on{opacity:1}
.mag3d-ready>img{opacity:0}
.ao .jr-cv.mag3d-ready{background:none!important;box-shadow:none!important;overflow:visible!important;filter:none!important}
.ao .jr-cv.mag3d-ready::before,.ao .jr-cv.mag3d-ready::after{display:none!important}
`;
let styled = false;
function style() { if (styled) return; styled = true; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }

export function open(mag, trigger) {
  style();
  const r = webgl({ antialias: true }); if (!r) return false;
  setupRenderer(r, false);
  const el = document.createElement('div'); el.className = 'mag3d';
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `Magazine: ${mag.title}`);
  el.innerHTML = `<div class="mag3d-bar mag3d-top"><span class="mag3d-t"></span><button class="mag3d-x" type="button" aria-label="Close magazine">${ICON('M6 6l12 12M18 6L6 18')}</button></div>
    <div class="mag3d-bar mag3d-bot"><button class="mag3d-pv" type="button" aria-label="Previous pages">${ICON('M15 5l-7 7 7 7')}</button><span class="mag3d-ct" aria-live="polite"></span><button class="mag3d-nx" type="button" aria-label="Next pages">${ICON('M9 5l7 7-7 7')}</button></div>`;
  el.querySelector('.mag3d-t').textContent = mag.title;
  el.prepend(r.domElement); r.domElement.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  const prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
  requestAnimationFrame(() => el.classList.add('is-in'));

  const s = makeScene(r, mag, { transparent: false }), N = s.N, P = mag.pages.length + (mag.pages.length % 2);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.02, 20);
  const $ = (c) => el.querySelector(c), ct = $('.mag3d-ct'), pv = $('.mag3d-pv'), nx = $('.mag3d-nx');
  let cur = 0, yaw = -0.12, pitch = 1.0, vy = 0, vp = 0, zoom = 1, shift = -W / 2, raf = 0, alive = true;
  const anims = [];
  function go(d) {
    const n = Math.max(0, Math.min(N, cur + d)); if (n === cur) return;
    const i = d > 0 ? cur : cur - 1; cur = n;
    anims.push({ i, a0: d > 0 ? 0 : 1, a1: d > 0 ? 1 : 0, t0: performance.now(), dur: reduce() ? 1 : 900 });
    ui(); kick();
  }
  function ui() {
    ct.textContent = cur === 0 ? 'cover' : cur === N ? 'back cover' : cur === 1 ? 'p. 1' : cur === N - 1 ? `p. ${P}` : `p. ${cur * 2 - 2}–${cur * 2 - 1}`;
    pv.disabled = cur === 0; nx.disabled = cur === N;
  }
  function frame() { const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); s.dirty = true; }
  function place() {
    const target = cur === 0 ? -W / 2 : cur === N ? W / 2 : 0; shift += (target - shift) * 0.12;
    s.book.position.x = shift; s.book.rotation.y = yaw; s.aim(shift * 0.6);
    const openW = cur === 0 || cur === N ? W : 2 * W, aspect = camera.aspect;
    const fit = Math.max(openW / aspect, H) * (aspect < 1 ? 1.12 : 1.6);
    const dist = fit / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) * zoom;
    camera.position.set(0, Math.sin(pitch) * dist, Math.cos(pitch) * dist); camera.lookAt(0, 0, 0);
  }
  function tick(now) {
    raf = 0; if (!alive) return;
    let moving = anims.length > 0 || Math.abs(vy) + Math.abs(vp) > 1e-4;
    for (let k = anims.length - 1; k >= 0; k--) {
      const an = anims[k], x = Math.min(1, (now - an.t0) / an.dur);
      s.state[an.i] = an.a0 + (an.a1 - an.a0) * ease(x); if (x >= 1) anims.splice(k, 1);
    }
    if (!drag) { vy *= 0.92; vp *= 0.92; yaw += vy; pitch = Math.max(0.35, Math.min(1.45, pitch + vp)); }
    const target = cur === 0 ? -W / 2 : cur === N ? W / 2 : 0; if (Math.abs(target - shift) > 1e-4) moving = true;
    if (moving || s.dirty) { s.pose(cur > 0 && cur < N); place(); r.render(s.scene, camera); s.dirty = false; }
    if (moving) kick();
  }
  const kick = () => { if (!raf && alive) raf = requestAnimationFrame(tick); };
  s.ready.then(kick); document.fonts?.ready.then(() => { s.dirty = true; kick(); });

  let drag = null;
  const cv = r.domElement;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moved: false }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) drag.moved = true;
    if (drag.moved) { vy = dx * 0.006; vp = -dy * 0.004; yaw += vy; pitch = Math.max(0.35, Math.min(1.45, pitch + vp)); s.dirty = true; kick(); }
  });
  cv.addEventListener('pointerup', (e) => { if (drag && !drag.moved) { const b = cv.getBoundingClientRect(); go(e.clientX - b.left > b.width / 2 ? 1 : -1); } drag = null; kick(); });
  cv.addEventListener('pointercancel', () => { drag = null; });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.55, Math.min(1.6, zoom * (1 + e.deltaY * 0.001))); s.dirty = true; kick(); }, { passive: false });
  const key = (e) => {
    if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') close();
    else if (e.key === 'Tab') { const f = [...el.querySelectorAll('button:not(:disabled)')]; const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } }
  };
  addEventListener('keydown', key);
  nx.onclick = () => go(1); pv.onclick = () => go(-1); $('.mag3d-x').onclick = () => close();
  const onResize = () => { frame(); kick(); }; addEventListener('resize', onResize);
  frame(); ui(); $('.mag3d-x').focus({ preventScroll: true });

  function close() {
    if (!alive) return; alive = false;
    removeEventListener('keydown', key); removeEventListener('resize', onResize);
    el.classList.remove('is-in');
    setTimeout(() => { s.dispose(); r.dispose(); el.remove(); document.documentElement.style.overflow = prevOverflow; trigger?.focus?.({ preventScroll: true }); }, reduce() ? 0 : 350);
  }
  return { go, close, get cur() { return cur; }, pose(i, a) { anims.length = 0; s.state[i] = a; s.dirty = true; kick(); } };
}

/* the site loads this file only when the journals shelf has a magazine with a cover */
if (typeof window !== 'undefined') window.aoostMag3d = { shelf, open };
