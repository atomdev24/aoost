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
import { STYLES, type ModelId, type PoseView } from "../../../model/poses";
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
  readonly canvas: HTMLCanvasElement;
  private gl: WebGLRenderer;
  private scene = new Scene();
  private pivot = new Group();
  private model: Object3D | null = null;
  private modelKey = "";
  private persp = new PerspectiveCamera(30, 1, 0.1, 100);
  private metal = new MeshStandardMaterial({ metalness: 1, roughness: 0.3, side: DoubleSide });
  private clay = new MeshStandardMaterial({ metalness: 0, roughness: 0.85, side: DoubleSide });
  private nd = new ShaderMaterial({ vertexShader: ND_VERT, fragmentShader: ND_FRAG, side: DoubleSide });
  private key = new DirectionalLight(0xffffff, 2.6);
  private fill = new HemisphereLight(0xffffff, 0x404048, 0.7);
  private env: Texture;
  private rtBeauty: WebGLRenderTarget;
  private rtNd: WebGLRenderTarget;
  private quadScene = new Scene();
  private quadCam = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private comp: ShaderMaterial;

  constructor(canvas?: HTMLCanvasElement) {
    this.canvas = canvas ?? document.createElement("canvas");
    this.gl = new WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
    if (!this.gl.capabilities.isWebGL2) throw new Error("3D pose needs WebGL 2, which this browser doesn't offer.");
    this.gl.setPixelRatio(1);
    const pm = new PMREMGenerator(this.gl);
    this.env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
    this.scene.add(this.pivot, this.key, this.key.target, this.fill);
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

  /** Put a loaded model (from loadModel) in the scene, once per key. */
  setModel(key: string, model: Object3D) {
    if (key === this.modelKey) return;
    if (this.model) this.pivot.remove(this.model);
    this.model = model.clone();
    this.modelKey = key;
    this.pivot.add(this.model);
  }
  get hasModel() {
    return !!this.model;
  }

  /** Draw the view at w × h pixels into this renderer's canvas. */
  draw(v: PoseView, w: number, h: number) {
    const gl = this.gl;
    if (this.canvas.width !== w || this.canvas.height !== h) gl.setSize(w, h, false);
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
    cam.near = Math.max(0.01, dist - 3);
    cam.far = dist + 3;
    cam.position.set(0, 0, dist);
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
    // Pose: turn about up, then tip towards you, then roll in the picture; then move in the frame.
    const hh = Math.tan(half) * dist;
    this.pivot.rotation.copy(new Euler(rad(v.tip), rad(v.turn), rad(v.roll), "ZXY"));
    this.pivot.position.set(v.x * hh * aspect, v.y * hh, 0);

    // Light: round the picture (0 = from above), height = how far round towards you.
    const el = rad(8 + v.height * 72);
    const az = rad(v.light);
    const dir = new Vector3(Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el), Math.sin(el)).normalize();
    this.key.position.copy(dir).multiplyScalar(10);
    this.scene.environmentRotation.set(0, az, 0);

    const shaded = v.style === "metal" || v.style === "clay";
    if (shaded) {
      const m = v.style === "metal" ? this.metal : this.clay;
      m.color.set(v.color);
      if (v.style === "metal") {
        this.metal.roughness = 0.6 - v.gloss * 0.5;
        this.metal.envMapIntensity = 0.75;
        this.scene.environment = this.env;
        this.key.intensity = 1.6;
        this.fill.intensity = 0.15;
      } else {
        this.scene.environment = null;
        this.key.intensity = 2.4;
        this.fill.intensity = 0.9;
      }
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

    const u = this.comp.uniforms as Record<string, { value: unknown }>;
    (u.res!.value as Vector2).set(w, h);
    u.unit!.value = h / 1000;
    u.styleId!.value = STYLES.indexOf(v.style);
    u.ink!.value = hex(v.ink);
    u.fillColor!.value = hex(v.color);
    u.bg!.value = hex(v.bg);
    u.clear!.value = v.clear ? 1 : 0;
    u.line!.value = v.line;
    u.detail!.value = v.detail;
    u.outline!.value = v.outline ? 1 : 0;
    u.border!.value = v.border;
    u.borderColor!.value = hex(v.borderColor);
    u.lightDir!.value = dir;
    u.shade!.value = v.gloss;
    u.pxSize!.value = (2 * Math.tan(half)) / h;
    gl.setRenderTarget(null);
    gl.setClearColor(0x000000, 0);
    gl.clear();
    gl.render(this.quadScene, this.quadCam);
  }

  async png(v: PoseView, w: number, h: number): Promise<Blob> {
    this.draw(v, w, h);
    const blob = await new Promise<Blob | null>((res) => this.canvas.toBlob(res, "image/png"));
    if (!blob) throw new Error("The picture couldn't be made. Try a smaller size.");
    return blob;
  }

  thumb(v: PoseView, w: number, h: number): string {
    this.draw(v, w, h);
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
