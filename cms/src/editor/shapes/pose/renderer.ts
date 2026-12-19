import {
  Box3,
  DirectionalLight,
  DoubleSide,
  Euler,
  Group,
  HalfFloatType,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Raycaster,
  PMREMGenerator,
  Scene,
  ShaderMaterial,
  Sphere,
  Vector2,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
  type Object3D,
  type Texture,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { backdropRect, lookOf, objectsOf, shadowOf, STYLES, type ModelId, type PoseView } from "../../../model/poses";
import { COMPOSITE_FRAG, FULLSCREEN_VERT, ND_FRAG, ND_VERT } from "./shaders";

/** How each model is stood up before posing (degrees about x, y, z): front = facing you. */
const BASE_TURN: Partial<Record<ModelId, [number, number, number]>> = { clover: [90, 0, 0] };

/** A model ready to pose: centred, its bounding sphere radius 1. Cached; each renderer clones it. */
const loaded = new Map<string, Promise<Object3D>>();
export function loadModel(source: ModelId | { url: string; key: string }): Promise<Object3D> {
  const key = typeof source === "string" ? source : source.key;
  let p = loaded.get(key);
  if (!p) {
    const url = typeof source === "string" ? `${import.meta.env.BASE_URL}pose/${source}.glb` : source.url;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    p = loader.loadAsync(url).then((gltf) => {
      const inner = gltf.scene;
      const base = typeof source === "string" ? BASE_TURN[source] : undefined;
      if (base) inner.rotation.set(...(base.map((d) => (d * Math.PI) / 180) as [number, number, number]));
      inner.updateMatrixWorld(true);
      const box = new Box3().setFromObject(inner);
      const centre = box.getCenter(new Vector3());
      // The bounding box's sphere is a loose fit: the model fills most of the frame at zoom 1.
      const radius = box.getBoundingSphere(new Sphere()).radius || 1;
      const holder = new Group();
      inner.position.sub(centre);
      holder.add(inner);
      holder.scale.setScalar(1 / radius);
      return holder;
    });
    p.catch(() => loaded.delete(key));
    loaded.set(key, p);
  }
  return p;
}

/** Where a model's mesh comes from: one of ours, or your own file (for the first model, this visit). */
export type ModelSource = ModelId | { url: string; key: string };
/** The meshes a view needs, in model order: your own file stands in for the first model. */
export function sourcesOf(v: PoseView, own?: { url: string; key: string } | null): { key: string; source: ModelSource }[] {
  return objectsOf(v).map((o, i) => (i === 0 && own ? { key: own.key, source: own } : { key: o.model, source: o.model }));
}
/** Load every mesh a view needs into a renderer. */
export async function loadInto(r: PoseRenderer, list: { key: string; source: ModelSource }[]) {
  await Promise.all(list.map(async ({ key, source }) => r.setModel(key, await loadModel(source))));
}

/** A backdrop picture, loaded once per address. */
const pictures = new Map<string, Promise<HTMLImageElement>>();
export function loadPicture(url: string): Promise<HTMLImageElement> {
  let p = pictures.get(url);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("The background picture couldn't be loaded."));
      img.src = url;
    });
    p.catch(() => pictures.delete(url));
    pictures.set(url, p);
  }
  return p;
}

/**
 * Up to 600 points spread over a model's surface, to find where it sits on screen. In the space the
 * loaded model sits in (its own centring and scale included), as its copy under each pivot does.
 */
function samplePoints(model: Object3D): Vector3[] {
  model.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  model.traverse((o) => (o as Mesh).isMesh && meshes.push(o as Mesh));
  const total = meshes.reduce((n, m) => n + (m.geometry.getAttribute("position")?.count ?? 0), 0) || 1;
  const out: Vector3[] = [];
  for (const m of meshes) {
    const pos = m.geometry.getAttribute("position");
    if (!pos) continue;
    const take = Math.max(8, Math.round((600 * pos.count) / total));
    const step = Math.max(1, Math.floor(pos.count / take));
    const to = m.matrixWorld;
    for (let i = 0; i < pos.count; i += step) out.push(new Vector3().fromBufferAttribute(pos, i).applyMatrix4(to));
  }
  return out;
}

const hex = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Draws a pose (model + view + style) with three.js: a shaded pass (metal, clay) and a normals-and-
 * depth pass into two off-screen pictures, then one full-screen shader that makes the final
 * picture: ink lines found from jumps in depth and in surface direction, pencil hatching from the
 * light, flat fills, the sticker border, and the background (or none). Line widths are per 1000 px
 * of picture height, so a 3600 px export looks like the preview, only sharper.
 */
export class PoseRenderer {
  /** The finished picture (2D): background, backdrop picture, shadows, then the model drawing. */
  readonly canvas: HTMLCanvasElement;
  private out: CanvasRenderingContext2D;
  private glCanvas = document.createElement("canvas");
  private gl: WebGLRenderer;
  private points = new Map<string, Vector3[]>();
  private scene = new Scene();
  /** Loaded meshes by key, and one turning pivot per model in the picture. */
  private sources = new Map<string, Object3D>();
  private pivots: { group: Group; key: string }[] = [];
  private ray = new Raycaster();
  private persp = new PerspectiveCamera(30, 1, 0.1, 100);
  private metal = new MeshStandardMaterial({ metalness: 1, roughness: 0.3, side: DoubleSide });
  private clay = new MeshStandardMaterial({ metalness: 0, roughness: 0.85, side: DoubleSide });
  private nd = new ShaderMaterial({ vertexShader: ND_VERT, fragmentShader: ND_FRAG, side: DoubleSide });
  private key = new DirectionalLight(0xffffff, 2.6);
  private fill = new HemisphereLight(0xffffff, 0x404048, 0.7);
  private rim = new DirectionalLight(0xffffff, 0);
  private env: Texture;
  private rtBeauty: WebGLRenderTarget;
  private rtNd: WebGLRenderTarget;
  private quadScene = new Scene();
  private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private comp: ShaderMaterial;

  constructor(canvas?: HTMLCanvasElement) {
    this.canvas = canvas ?? document.createElement("canvas");
    const out = this.canvas.getContext("2d");
    if (!out) throw new Error("This browser can't draw pictures.");
    this.out = out;
    this.gl = new WebGLRenderer({ canvas: this.glCanvas, alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
    if (!this.gl.capabilities.isWebGL2) throw new Error("3D pose needs WebGL 2, which this browser doesn't offer.");
    this.gl.setPixelRatio(1);
    const pm = new PMREMGenerator(this.gl);
    this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.add(this.key, this.key.target, this.fill, this.rim, this.rim.target);
    this.rtBeauty = new WebGLRenderTarget(4, 4, { samples: 4, type: HalfFloatType });
    this.rtNd = new WebGLRenderTarget(4, 4, { samples: 4, type: HalfFloatType });
    this.comp = new ShaderMaterial({
      vertexShader: FULLSCREEN_VERT,
      fragmentShader: COMPOSITE_FRAG,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        tNd: { value: this.rtNd.texture },
        tBeauty: { value: this.rtBeauty.texture },
        res: { value: new Vector2(4, 4) },
        unit: { value: 1 },
        styleId: { value: 0 },
        ink: { value: new Vector3() },
        fillColor: { value: new Vector3() },
        bg: { value: new Vector3() },
        clear: { value: 0 },
        line: { value: 2 },
        detail: { value: 0.5 },
        outline: { value: 0 },
        border: { value: 0 },
        borderColor: { value: new Vector3(1, 1, 1) },
        lightDir: { value: new Vector3(0, 1, 1) },
        shade: { value: 0.6 },
        pxSize: { value: 0.001 },
      },
    });
    this.quadScene.add(new Mesh(new PlaneGeometry(2, 2), this.comp));
  }

  /** Make a loaded model (from loadModel) available under its key. */
  setModel(key: string, model: Object3D) {
    if (this.sources.get(key) === model) return;
    this.sources.set(key, model);
    this.points.set(key, samplePoints(model));
  }
  has(key: string) {
    return this.sources.has(key);
  }

  /** One pivot per model, each holding its own copy of the mesh it shows. */
  private place(keys: string[]) {
    keys.forEach((key, i) => {
      let p = this.pivots[i];
      if (!p) {
        p = { group: new Group(), key: "" };
        this.pivots.push(p);
        this.scene.add(p.group);
      }
      if (p.key !== key) {
        p.group.clear();
        const src = this.sources.get(key);
        if (src) p.group.add(src.clone());
        p.key = src ? key : "";
      }
      p.group.visible = !!p.key;
    });
    for (let i = keys.length; i < this.pivots.length; i++) this.pivots[i]!.group.visible = false;
  }

  /** Which model is under a point of the last drawn picture (0..1 across, 0..1 down), or -1. */
  pick(u: number, v: number): number {
    this.ray.setFromCamera(new Vector2(u * 2 - 1, 1 - v * 2), this.persp);
    let best = -1;
    let near = Infinity;
    this.pivots.forEach((p, i) => {
      if (!p.group.visible) return;
      const hit = this.ray.intersectObject(p.group, true)[0];
      if (hit && hit.distance < near) [best, near] = [i, hit.distance];
    });
    return best;
  }

  /**
   * Draw the view at w × h pixels into this renderer's canvas. keys name the mesh for each model
   * (sourcesOf); a model whose mesh isn't loaded yet is left out.
   */
  draw(v: PoseView, w: number, h: number, keys: string[] = sourcesOf(v).map((s) => s.key), backdrop: HTMLImageElement | null = null, only?: number) {
    const gl = this.gl;
    if (this.glCanvas.width !== w || this.glCanvas.height !== h) gl.setSize(w, h, false);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    if (this.rtNd.width !== w || this.rtNd.height !== h) {
      this.rtNd.setSize(w, h);
      this.rtBeauty.setSize(w, h);
    }
    // Camera: lens 0 is nearly flat (long lens far away), 1 is wide. Fit the unit sphere to the
    // narrower side of the frame, then zoom.
    const aspect = w / h;
    const fov = 4 + v.lens * 46;
    const half = rad(fov / 2);
    const halfNarrow = aspect >= 1 ? half : Math.atan(Math.tan(half) * aspect);
    const dist = (0.92 / Math.sin(halfNarrow)) / v.zoom;
    const cam = this.persp;
    cam.fov = fov;
    cam.aspect = aspect;
    const objects = objectsOf(v);
    const reach = 1 + 2 * Math.max(...objects.map((o) => o.size));
    cam.near = Math.max(0.01, dist - reach);
    cam.far = dist + reach;
    cam.position.set(0, 0, dist);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    // Each model: turn about up, then tip towards you, then roll in the picture; then move in the
    // frame and size.
    const hh = Math.tan(half) * dist;
    this.place(keys);
    objects.forEach((o, i) => {
      const g = this.pivots[i]!.group;
      g.rotation.copy(new Euler(rad(o.tip), rad(o.turn), rad(o.roll), "ZXY"));
      g.position.set(o.x * hh * aspect, o.y * hh, 0);
      g.scale.setScalar(o.size);
    });
    this.scene.updateMatrixWorld();

    // Light: round the picture (0 = from above), height = how far round towards you.
    const el = rad(8 + v.height * 72);
    const az = rad(v.light);
    const dir = new Vector3(Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)).normalize();
    this.key.position.copy(dir).multiplyScalar(10);
    this.scene.environmentRotation.set(0, az, 0);

    // A rim light from behind, opposite the key, and the soft fill.
    this.rim.position.set(-dir.x * 6, -dir.y * 6 + 2, -8);
    const rimAmount = v.rim ?? 0;
    const fillAmount = v.fill;

    // Under everything: the background colour or picture, then the ground shadows.
    const ctx = this.out;
    ctx.save();
    ctx.clearRect(0, 0, w, h);
    this.background(v, w, h, backdrop);
    const sh = shadowOf(v);
    const away = { x: -Math.sin(az), y: Math.cos(az) };
    if (sh.kind === "ground") this.groundShadows(keys, w, h, sh, away, only);

    // Each model is drawn on its own with its own look, back to front (later ones in front).
    const u = this.comp.uniforms as Record<string, { value: unknown }>;
    (u.res!.value as Vector2).set(w, h);
    u.unit!.value = h / 1000;
    u.bg!.value = hex(v.bg);
    // The models are drawn on nothing; the background, picture and shadows go under them in 2D.
    u.clear!.value = 1;
    u.line!.value = v.line;
    u.detail!.value = v.detail;
    u.border!.value = v.border;
    u.borderColor!.value = hex(v.borderColor);
    u.lightDir!.value = dir;
    u.shade!.value = v.gloss;
    u.pxSize!.value = (2 * Math.tan(half)) / h;
    const visible = this.pivots.map((p) => p.group.visible);
    objects.forEach((o, i) => {
      if (!visible[i] || (only !== undefined && only !== i)) return;
      this.pivots.forEach((p, j) => (p.group.visible = j === i));
      const look = lookOf(v, o);
      if (look.style === "metal" || look.style === "clay") {
        const m = look.style === "metal" ? this.metal : this.clay;
        m.color.set(look.color);
        if (look.style === "metal") {
          this.metal.roughness = 0.6 - v.gloss * 0.5;
          this.metal.envMapIntensity = 0.75 * (0.6 + (fillAmount ?? 0.5) * 0.8);
          this.scene.environment = this.env;
          this.key.intensity = 1.6;
          this.fill.intensity = 0.3 * (fillAmount ?? 0.5);
        } else {
          this.scene.environment = null;
          this.key.intensity = 2.4;
          this.fill.intensity = 1.8 * (fillAmount ?? 0.5);
        }
        this.rim.intensity = rimAmount * 4;
        this.scene.overrideMaterial = m;
        gl.setRenderTarget(this.rtBeauty);
        gl.setClearColor(0x000000, 0);
        gl.clear();
        gl.render(this.scene, cam);
      }
      this.scene.overrideMaterial = this.nd;
      gl.setRenderTarget(this.rtNd);
      gl.setClearColor(0x000000, 0);
      gl.clear();
      gl.render(this.scene, cam);
      this.scene.overrideMaterial = null;

      u.styleId!.value = STYLES.indexOf(look.style);
      u.ink!.value = hex(look.ink);
      u.fillColor!.value = hex(look.color);
      u.outline!.value = look.outline ? 1 : 0;
      gl.setRenderTarget(null);
      gl.setClearColor(0x000000, 0);
      gl.clear();
      gl.render(this.quadScene, this.quadCam);

      ctx.save();
      if (sh.kind === "drop") {
        const d = (4 + sh.distance * 90) * (h / 1000);
        ctx.shadowColor = `rgba(0,0,0,${sh.strength})`;
        ctx.shadowBlur = (2 + sh.soft * 70) * (h / 1000);
        ctx.shadowOffsetX = away.x * d;
        ctx.shadowOffsetY = away.y * d;
      }
      ctx.drawImage(this.glCanvas, 0, 0, w, h);
      ctx.restore();
    });
    this.pivots.forEach((p, j) => (p.group.visible = visible[j]!));
    ctx.restore();
  }

  /** The background colour, and the picture over it (none when the PNG is see-through). */
  private background(v: PoseView, w: number, h: number, backdrop: HTMLImageElement | null) {
    if (v.clear) return;
    const ctx = this.out;
    ctx.fillStyle = v.bg;
    ctx.fillRect(0, 0, w, h);
    if (v.backdrop && backdrop?.naturalWidth) {
      const r = backdropRect(v.backdrop, backdrop.naturalWidth, backdrop.naturalHeight, w, h);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(backdrop, r.x, r.y, r.w, r.h);
    }
  }

  /** A pool of shade on the ground under each model, nudged away from the light. */
  private groundShadows(keys: string[], w: number, h: number, sh: ReturnType<typeof shadowOf>, away: { x: number; y: number }, only?: number) {
    const ctx = this.out;
    this.screenBounds(keys, w, h).forEach((b, i) => {
      if (!b || (only !== undefined && only !== i)) return;
      const width = b.maxX - b.minX;
      const rx = width * 0.55;
      const ry = Math.max(2, rx * 0.2);
      const cx = (b.minX + b.maxX) / 2 + away.x * width * 0.15;
      const cy = b.maxY + ry * 0.35;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, `rgba(0,0,0,${sh.strength})`);
      g.addColorStop(Math.min(0.9, (1 - sh.soft) * 0.7), `rgba(0,0,0,${sh.strength * 0.8})`);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  /** Where each drawn model sits in the picture, in pixels (from its sample points). */
  private screenBounds(keys: string[], w: number, h: number) {
    const out: ({ minX: number; maxX: number; minY: number; maxY: number } | undefined)[] = [];
    const p = new Vector3();
    keys.forEach((key, i) => {
      const g = this.pivots[i]?.group;
      const pts = this.points.get(key);
      if (!g?.visible || !pts?.length) return void (out[i] = undefined);
      const b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
      for (const q of pts) {
        p.copy(q).applyMatrix4(g.matrixWorld).project(this.persp);
        const x = (p.x * 0.5 + 0.5) * w;
        const y = (0.5 - p.y * 0.5) * h;
        b.minX = Math.min(b.minX, x);
        b.maxX = Math.max(b.maxX, x);
        b.minY = Math.min(b.minY, y);
        b.maxY = Math.max(b.maxY, y);
      }
      out[i] = b;
    });
    return out;
  }

  async png(v: PoseView, w: number, h: number, keys?: string[], backdrop?: HTMLImageElement | null): Promise<Blob> {
    this.draw(v, w, h, keys, backdrop);
    const blob = await new Promise<Blob | null>((res) => this.canvas.toBlob(res, "image/png"));
    if (!blob) throw new Error("The picture couldn't be made. Try a smaller size.");
    return blob;
  }

  thumb(v: PoseView, w: number, h: number, keys?: string[], backdrop?: HTMLImageElement | null): string {
    this.draw(v, w, h, keys, backdrop);
    return this.canvas.toDataURL("image/png");
  }

  dispose() {
    this.rtBeauty.dispose();
    this.rtNd.dispose();
    this.env.dispose();
    this.metal.dispose();
    this.clay.dispose();
    this.nd.dispose();
    this.comp.dispose();
    this.gl.dispose();
  }
}
