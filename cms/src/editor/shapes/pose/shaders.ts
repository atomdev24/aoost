/**
 * The 3D pose studio's shaders (renderer.ts). ND: each pixel's surface direction (view space) and
 * its distance from the camera; empty pixels stay 0. COMPOSITE: everything else, in one pass.
 */
export const ND_VERT = /* glsl */ `
varying vec3 vN;
varying float vZ;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vZ = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

export const ND_FRAG = /* glsl */ `
varying vec3 vN;
varying float vZ;
void main() {
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  // xy of the surface direction (z is rebuilt, facing the camera), distance, and coverage: the
  // off-screen picture is multisampled, so a = how much of the pixel the model covers (smooth rims).
  gl_FragColor = vec4(n.xy, vZ, 1.0);
}`;

export const FULLSCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

/*
 * Styles, by index in STYLES: 0 metal, 1 clay, 2 line art, 3 sketch, 4 silhouette.
 * Sizes: "unit" is picture height / 1000, so line and border widths hold at any export size.
 */
export const COMPOSITE_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D tNd;
uniform sampler2D tBeauty;
uniform vec2 res;
uniform float unit;
uniform int styleId;
uniform vec3 ink;
uniform vec3 fillColor;
uniform vec3 bg;
uniform float clear;
uniform float line;
uniform float detail;
uniform float outline;
uniform float border;
uniform vec3 borderColor;
uniform vec3 lightDir;
uniform float shade;
/* The size of one pixel at distance 1 from the camera (world units). */
uniform float pxSize;
varying vec2 vUv;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

/* Surface direction (xyz) and distance (w) at a pixel, and how much the model covers it. */
vec4 nd(vec2 px) {
  vec4 t = texture2D(tNd, px / res);
  if (t.a < 1e-4) return vec4(0.0, 0.0, 1.0, 0.0);
  vec2 xy = t.xy / t.a;
  return vec4(xy, sqrt(max(0.0, 1.0 - dot(xy, xy))), t.z / t.a);
}
float maskAt(vec2 px) { return texture2D(tNd, px / res).a; }

/*
 * Ink. Silhouette: the model's cover changes across the line. Creases and folds: the surface
 * direction differs on either side, or the depth bends (second difference, so flat slopes stay
 * clean while folds and overlaps show). Measured across opposite samples r px apart; depth in units
 * of one pixel's size at that distance, so the result holds at any zoom and export size.
 */
float edges(vec2 px, float r) {
  vec4 c = nd(px);
  float m0 = maskAt(px);
  float e = 0.0;
  float normT = mix(0.95, 0.06, detail);
  float bendT = mix(16.0, 1.6, detail);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.785398;
    vec2 o = vec2(cos(a), sin(a)) * r;
    e = max(e, abs(maskAt(px + o) - m0));
    if (i < 4) {
      float ma = maskAt(px + o), mb = maskAt(px - o);
      if (m0 > 0.5 && ma > 0.5 && mb > 0.5) {
        vec4 sa = nd(px + o), sb = nd(px - o);
        e = max(e, smoothstep(normT, normT * 1.6 + 0.05, 1.0 - dot(sa.xyz, sb.xyz)));
        float bend = abs(sa.w + sb.w - 2.0 * c.w) / max(c.w * pxSize * r, 1e-5);
        e = max(e, smoothstep(bendT, bendT * 1.8, bend));
      }
    }
  }
  return e;
}

/* Pencil hatching: up to three directions as the surface turns away from the light. */
float hatch(vec2 px, float tone) {
  float sp = 7.0 * unit;
  float w = max(0.6, 0.9 * unit);
  float wob = (noise(px / (40.0 * unit)) - 0.5) * 2.0 * unit;
  float h = 0.0;
  float d1 = abs(fract((px.x + px.y + wob) / sp) - 0.5) * sp;
  if (tone < 0.78) h = max(h, (1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, d1)) * smoothstep(0.78, 0.62, tone));
  float d2 = abs(fract((px.x - px.y - wob) / sp) - 0.5) * sp;
  if (tone < 0.48) h = max(h, (1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, d2)) * smoothstep(0.48, 0.34, tone));
  float d3 = abs(fract((px.y + wob * 0.5) / (sp * 0.7)) - 0.5) * sp * 0.7;
  if (tone < 0.22) h = max(h, (1.0 - smoothstep(w * 0.5, w * 0.5 + 1.0, d3)) * smoothstep(0.22, 0.1, tone));
  float grain = 0.75 + 0.25 * noise(px * 0.7);
  return h * grain;
}

/* Sticker border: is any of the model within the border's reach? Soft at the rim. */
float reach(vec2 px, float r) {
  float best = 0.0;
  for (int i = 0; i < 32; i++) {
    float a = float(i) * 0.19635;
    vec2 o = vec2(cos(a), sin(a));
    for (int k = 1; k <= 4; k++) {
      float f = float(k) * 0.25;
      best = max(best, maskAt(px + o * r * f));
    }
  }
  return best;
}

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 toSrgb(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }

/* Premultiplied "over". */
vec4 over(vec4 dst, vec3 rgb, float a) { return vec4(rgb * a + dst.rgb * (1.0 - a), a + dst.a * (1.0 - a)); }

void main() {
  vec2 px = vUv * res;
  vec4 c = nd(px);
  float m = maskAt(px);
  float r = max(1.0, line * unit * 0.5);
  bool sketch = styleId == 3;
  // Hand-drawn wobble for the sketch's lines.
  vec2 jp = sketch ? px + (vec2(noise(px / (30.0 * unit)), noise(px / (30.0 * unit) + 7.3)) - 0.5) * 3.0 * unit : px;

  vec4 o = vec4(0.0);
  if (clear < 0.5) o = vec4(bg, 1.0);

  if (border > 0.0) {
    float b = reach(px, border * unit + r);
    o = over(o, borderColor, b);
  }

  if (styleId == 0 || styleId == 1) {
    vec4 s = texture2D(tBeauty, vUv);
    vec3 col = s.a > 0.0 ? s.rgb / s.a : vec3(0.0);
    o = over(o, toSrgb(aces(col)), s.a);
  } else if (styleId == 4) {
    o = over(o, fillColor, m);
  } else if (sketch) {
    // Paper under the drawing, so a clear background still reads as a drawing.
    o = over(o, bg, m * (clear > 0.5 ? 1.0 : 0.0));
    vec3 n = c.xyz;
    float lit = clamp(dot(n, normalize(lightDir)), 0.0, 1.0);
    float tone = mix(1.0, 0.12 + 0.88 * lit, shade);
    o = over(o, ink, hatch(px, tone) * m * 0.85);
  }

  bool inked = styleId == 2 || sketch || outline > 0.5;
  if (inked) {
    float e = edges(jp, r);
    if (sketch) e *= 0.7 + 0.3 * noise(px * 0.35);
    o = over(o, ink, e);
  }

  gl_FragColor = o.a > 0.0 ? vec4(o.rgb / o.a, o.a) : vec4(0.0);
}`;
