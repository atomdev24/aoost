import { buildGeometry, fitGeometry, FINISHES, MAX_HOLES, MAX_POINTS, MAX_SEGS, type ShapeRecipe } from "../../model/shapes";
import { FRAG, VERT } from "./shader";

const hex = (h: string): [number, number, number] => {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

/**
 * Draws shape recipes with WebGL 2 (EDITOR-SHAPES.md). One renderer, one canvas: it draws the big
 * preview, and is borrowed for thumbnails and exports (copied out right after drawing).
 */
export class ShapeRenderer {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private loc = new Map<string, WebGLUniformLocation | null>();

  constructor(canvas = document.createElement("canvas")) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: false, alpha: true });
    if (!gl) throw new Error("This browser can't draw shapes (it has no WebGL 2).");
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(`Shape shader: ${gl.getShaderInfoLog(s) ?? "did not compile"}`);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`Shape shader: ${gl.getProgramInfoLog(prog) ?? "did not link"}`);
    this.prog = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }

  private u(name: string) {
    if (!this.loc.has(name)) this.loc.set(name, this.gl.getUniformLocation(this.prog, name));
    return this.loc.get(name) ?? null;
  }

  /** Draw a recipe at width × height pixels onto this renderer's canvas. */
  draw(r: ShapeRecipe, width: number, height: number) {
    const { gl } = this;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.prog);
    const m = Math.min(width, height);
    const g = fitGeometry(buildGeometry(r), r.form, width / m, height / m);
    const segA = new Float32Array(MAX_SEGS * 4);
    const segR = new Float32Array(MAX_SEGS * 2);
    g.segs.forEach((s, i) => {
      segA.set([s.ax, s.ay, s.bx, s.by], i * 4);
      segR.set([s.ra, s.rb], i * 2);
    });
    const holes = new Float32Array(MAX_HOLES * 3);
    g.holes.forEach((h, i) => holes.set([h.x, h.y, h.r], i * 3));
    const pts = new Float32Array(MAX_POINTS * 2);
    g.points.forEach((p, i) => pts.set([p.x, p.y], i * 2));
    gl.uniform2f(this.u("uRes"), width, height);
    gl.uniform4fv(this.u("uSegA"), segA);
    gl.uniform2fv(this.u("uSegR"), segR);
    gl.uniform1i(this.u("uSegN"), g.segs.length);
    gl.uniform3fv(this.u("uHole"), holes);
    gl.uniform1i(this.u("uHoleN"), g.holes.length);
    gl.uniform2fv(this.u("uPt"), pts);
    gl.uniform1i(this.u("uPtN"), g.points.length);
    gl.uniform1i(this.u("uCells"), g.cells ? 1 : 0);

    const f = (n: string, v: number) => gl.uniform1f(this.u(n), v);
    f("uSeed", r.seed % 10007);
    f("uMelt", r.melt);
    f("uThick", r.thickness);
    f("uSym", r.symmetry);
    f("uRot", (r.rotate * Math.PI) / 180);
    f("uSize", r.size);
    gl.uniform1i(this.u("uFinish"), FINISHES.indexOf(r.finish));
    for (const [n, c] of [
      ["uBg", r.colors.bg],
      ["uA", r.colors.a],
      ["uB", r.colors.b],
      ["uC", r.colors.c],
      ["uAccent", r.colors.accent],
    ] as const)
      gl.uniform3fv(this.u(n), hex(c));
    f("uLight", r.light);
    f("uDepth", r.depth);
    f("uDot", r.dot);
    const e = r.effects;
    f("uWarp", e.warp);
    f("uWarpSize", e.warpSize);
    f("uTwirl", e.twirl);
    f("uRipple", e.ripple);
    f("uVeins", e.veins);
    f("uVeinSize", e.veinSize);
    f("uGrain", e.grain);
    f("uShadow", e.shadow);
    f("uSplit", e.split);
    f("uSoften", e.soften);
    f("uPaper", e.paper);
    gl.uniform1i(this.u("uClear"), r.clear ? 1 : 0);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Draw and hand back a PNG. */
  async png(r: ShapeRecipe, width: number, height: number): Promise<Blob> {
    this.draw(r, width, height);
    const blob = await new Promise<Blob | null>((res) => this.canvas.toBlob(res, "image/png"));
    if (!blob) throw new Error("Could not make the picture.");
    return blob;
  }

  /** Draw small and give back a data URL (thumbnails). */
  thumb(r: ShapeRecipe, width: number, height: number): string {
    this.draw(r, width, height);
    return this.canvas.toDataURL("image/jpeg", 0.85);
  }

  dispose() {
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
