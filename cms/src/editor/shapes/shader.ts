import { MAX_HOLES, MAX_POINTS, MAX_SEGS } from "../../model/shapes";

/**
 * The shape studio's drawing (EDITOR-SHAPES.md). One full-screen pass: a signed distance field
 * melted from the recipe's parts (tapered capsules, smooth union), bent by the effects, then lit
 * and finished. Shape space: the middle is 0,0, y points down, 1 = half the shorter side, so a
 * shape looks the same at every size (the preview, thumbnails and a 4000px export).
 */
export const VERT = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

export const FRAG = `#version 300 es
precision highp float;
out vec4 outColor;

#define MAX_SEGS ${MAX_SEGS}
#define MAX_HOLES ${MAX_HOLES}
#define MAX_POINTS ${MAX_POINTS}

uniform vec2 uRes;
uniform vec4 uSegA[MAX_SEGS];
uniform vec2 uSegR[MAX_SEGS];
uniform int uSegN;
uniform vec3 uHole[MAX_HOLES];
uniform int uHoleN;
uniform vec2 uPt[MAX_POINTS];
uniform int uPtN;
uniform bool uCells;

uniform float uSeed;
uniform float uMelt;
uniform float uThick;
uniform float uSym;
uniform float uRot;
uniform float uSize;
uniform int uFinish;
uniform vec3 uBg;
uniform vec3 uA;
uniform vec3 uB;
uniform vec3 uC;
uniform vec3 uAccent;
uniform float uLight;
uniform float uDepth;
uniform float uDot;
uniform float uWarp;
uniform float uWarpSize;
uniform float uTwirl;
uniform float uRipple;
uniform float uVeins;
uniform float uVeinSize;
uniform float uGrain;
uniform float uShadow;
uniform float uSplit;
uniform float uSoften;
uniform float uPaper;
uniform bool uClear;

const float PI = 3.14159265;

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i), b = hash12(i + vec2(1, 0)), c = hash12(i + vec2(0, 1)), d = hash12(i + vec2(1, 1));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
}
float fbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return s;
}
// Two soft octaves: enough to bend a shape without crinkling its edge.
float fbm2(vec2 p) { return 0.65 * noise(p) + 0.35 * noise(mat2(1.6, 1.2, -1.2, 1.6) * p + 5.2); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * k * 0.25;
}
float smax(float a, float b, float k) { return -smin(-a, -b, k); }

// A capsule whose radius runs from ra (at a) to rb (at b).
float capsule(vec2 p, vec2 a, vec2 b, float ra, float rb) {
  vec2 pa = p - a, ba = b - a;
  float l = dot(ba, ba);
  float h = l > 0.0 ? clamp(dot(pa, ba) / l, 0.0, 1.0) : 0.0;
  return length(pa - ba * h) - mix(ra, rb, h);
}

// The effects that bend space, then the mirror copies.
vec2 deform(vec2 p) {
  p /= uSize;
  p = rot(uRot) * p;
  if (uTwirl > 0.0) p = rot(uTwirl * 4.0 * exp(-length(p) * 1.6)) * p;
  if (uWarp > 0.0) {
    float f = mix(0.6, 4.0, uWarpSize);
    vec2 o = vec2(uSeed * 0.013, uSeed * 0.029);
    vec2 q = vec2(fbm2(p * f + o), fbm2(p * f + o + 17.3));
    p += uWarp * 0.3 * vec2(fbm2(p * f + q * 1.2 + o + 3.1), fbm2(p * f + q * 1.2 + o + 9.7));
  }
  if (uRipple > 0.0) p += uRipple * 0.035 * sin(p.yx * 22.0 + uSeed);
  if (uSym >= 2.0) {
    float sector = 2.0 * PI / uSym;
    float a = mod(atan(p.y, p.x) + PI * 0.5, sector) - sector * 0.5;
    p = length(p) * vec2(sin(abs(a)), -cos(a));
  }
  return p;
}

float scene(vec2 q) {
  vec2 p = deform(q);
  float k = mix(0.004, 0.14, uMelt);
  float d = 1e3;
  for (int i = 0; i < MAX_SEGS; i++) {
    if (i >= uSegN) break;
    vec4 s = uSegA[i];
    vec2 r = uSegR[i];
    d = smin(d, capsule(p, s.xy, s.zw, r.x, r.y), k);
  }
  if (uCells && uPtN > 1) {
    // Distance to the crack around the nearest stone, corners rounded by the melt.
    vec2 c1 = uPt[0];
    float best = 1e3;
    for (int i = 0; i < MAX_POINTS; i++) {
      if (i >= uPtN) break;
      float dd = length(p - uPt[i]);
      if (dd < best) { best = dd; c1 = uPt[i]; }
    }
    float e = 1e3;
    for (int i = 0; i < MAX_POINTS; i++) {
      if (i >= uPtN) break;
      vec2 c2 = uPt[i];
      vec2 ab = c2 - c1;
      if (dot(ab, ab) < 1e-6) continue;
      float plane = dot((c1 + c2) * 0.5 - p, normalize(ab));
      e = smin(e, plane, mix(0.005, 0.12, uMelt));
    }
    float gap = mix(0.035, 0.004, uThick);
    d = max(d, gap - e);
  }
  for (int i = 0; i < MAX_HOLES; i++) {
    if (i >= uHoleN) break;
    vec3 h = uHole[i];
    d = smax(d, -(length(p - h.xy) - h.z), k * 0.5);
  }
  return d * uSize;
}

// Height 0 at the edge, 1 deep inside: a rounded (pillowy) profile.
float heightAt(float d, float T) {
  float h = clamp(-d / T, 0.0, 1.0);
  return sqrt(1.0 - (1.0 - h) * (1.0 - h));
}

vec3 ramp(vec3 c0, vec3 c1, vec3 c2, float t) {
  t = clamp(t, 0.0, 1.0);
  return t < 0.5 ? mix(c0, c1, t * 2.0) : mix(c1, c2, t * 2.0 - 1.0);
}

// Veins: a cell network (Voronoi edges) in the shape's own space.
float veins(vec2 p, float width) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 o = vec2(x, y);
    vec2 r = o + hash22(g + o + uSeed) * 0.9 - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  float e = sqrt(d2) - sqrt(d1);
  return 1.0 - smoothstep(width, width + 0.06, e);
}

void main() {
  float unit = min(uRes.x, uRes.y) * 0.5;
  vec2 frag = gl_FragCoord.xy;
  vec2 q = (frag - uRes * 0.5) / unit;
  q.y = -q.y;
  float px = 1.0 / unit;

  float d = scene(q);
  float T = mix(0.03, 0.26, uDepth);
  float eps = max(px * 1.5, 0.0015);
  float h = heightAt(d, T);
  float hx = heightAt(scene(q + vec2(eps, 0.0)), T);
  float hy = heightAt(scene(q + vec2(0.0, eps)), T);
  vec3 n = normalize(vec3(-(hx - h) / eps * T, -(hy - h) / eps * T, 1.0));
  vec2 ld = vec2(cos(radians(uLight)), -sin(radians(uLight)));
  vec3 L = normalize(vec3(ld, 0.9));
  float diff = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(max(dot(reflect(-L, n), vec3(0, 0, 1)), 0.0), 28.0);

  float aa = px * 1.2 + uSoften * 0.06 + (uFinish == 1 ? 0.004 : 0.0);
  float mask = 1.0 - smoothstep(-aa, aa, d);

  // Hard shadow on the side away from the light (stamped, like a print), scaled by the effect.
  float off = uShadow * 0.09;
  float crescent = uShadow > 0.0 ? smoothstep(-px, px, scene(q - ld * off * 0.6)) : 0.0;
  float castSh = uShadow > 0.0 ? (1.0 - smoothstep(-0.02 - uSoften * 0.05, 0.03 + uSoften * 0.05, scene(q + ld * off))) : 0.0;

  // How light this point of the shape is (0 dark, 1 light), before the finish.
  float shade = 0.18 + 0.82 * diff;
  shade = mix(shade, shade * 0.25, crescent * 0.9);

  vec3 col;
  vec2 sp = q; // shape space for patterns
  float grainCell = mix(0.0018, 0.01, uDot);
  if (uFinish == 0) { // soft 3D
    col = ramp(uC, uA, uB, shade);
    col += spec * 0.35 * uB;
  } else if (uFinish == 1) { // glow: deep at the top, glowing towards the bottom and the rims
    float ty = clamp(q.y * 0.55 + 0.5, 0.0, 1.0);
    float t = 0.12 + 0.62 * ty + 0.55 * (1.0 - h) - 0.3 * (1.0 - diff);
    col = ramp(uC, uA, uB, t - crescent * 0.3);
  } else if (uFinish == 2) { // stipple
    float g = max(grainCell, px);
    float r = hash12(floor(sp / g) + floor(uSeed));
    float ink = step(shade * 1.05, r);
    col = mix(uB, uA, ink);
  } else if (uFinish == 3) { // halftone
    float cell = mix(0.012, 0.05, uDot);
    vec2 hp = rot(PI * 0.25) * sp / cell;
    vec2 c = fract(hp) - 0.5;
    float rad = sqrt(clamp(1.0 - shade, 0.0, 1.0)) * 0.62;
    float dotm = 1.0 - smoothstep(rad - px / cell, rad + px / cell, length(c));
    col = mix(uB, uA, dotm);
  } else if (uFinish == 4) { // flat
    col = mix(uA, uC, crescent * 0.85);
  } else { // contour lines inside, tracing the shape
    float spacing = mix(0.012, 0.05, uDot);
    float line = abs(fract(-d / spacing + 0.5) - 0.5) * spacing;
    float lw = px * 0.9 + spacing * 0.06;
    float lm = 1.0 - smoothstep(lw, lw + px, line);
    col = mix(uB, uA, lm * (0.4 + 0.6 * (1.0 - shade * 0.6)));
    col = mix(col, uA, 1.0 - smoothstep(0.0, px * 2.0, abs(d)));
  }

  // Veins grow thick in the deep parts and thin out towards the rims.
  if (uVeins > 0.0) {
    float f = mix(3.0, 18.0, 1.0 - uVeinSize);
    vec2 vp = deform(q) * f;
    float width = mix(0.02, 0.5, uVeins * pow(h, 1.6));
    float v = veins(vp, width) * smoothstep(0.0, 0.25, h) * min(1.0, uVeins * 1.6);
    if (uFinish == 2) v *= step(0.25, hash12(floor(sp / max(grainCell, px)) + 7.0)) * 0.6 + 0.4;
    col = mix(col, uAccent, v);
  }

  // Behind: the background, a paper feel, and the castSh shadow.
  vec3 bg = uBg;
  if (uPaper > 0.0) {
    float tex = fbm(q * 3.0 + 11.0) * 0.5 + fbm(q * 40.0) * 0.25;
    bg *= 1.0 + tex * 0.08 * uPaper;
    float speck = step(1.0 - 0.0025 * uPaper, hash12(floor(q / max(px * 1.5, 0.003)) + 3.0));
    vec3 inkish = dot(uBg, vec3(0.333)) > 0.5 ? uA : uB;
    bg = mix(bg, inkish, speck * 0.8);
  }
  vec3 shadowCol = mix(uBg, uC, 0.55);
  bg = mix(bg, shadowCol, castSh * uShadow * (1.0 - mask));

  vec3 outc = mix(bg, col, mask);

  // Colour split: the red and blue parts of the shape shifted apart.
  if (uSplit > 0.0) {
    vec2 so = vec2(uSplit * 0.025, 0.0);
    float mr = 1.0 - smoothstep(-aa, aa, scene(q - so));
    float mb = 1.0 - smoothstep(-aa, aa, scene(q + so));
    outc.r = mix(bg.r, col.r, mr);
    outc.b = mix(bg.b, col.b, mb);
    mask = max(mask, max(mr, mb));
  }

  if (uPaper > 0.0) outc *= 1.0 - (fbm(q * 60.0) * 0.5 + 0.5) * 0.05 * uPaper * mask;
  if (uGrain > 0.0) outc += (hash12(frag + fract(uSeed * 0.001) * 100.0) - 0.5) * uGrain * 0.22;

  float alpha = 1.0;
  if (uClear) {
    alpha = max(mask, castSh * uShadow * 0.8);
    outc = mask > 0.0 ? mix(shadowCol, outc, mask / max(alpha, 1e-4)) : shadowCol;
  }
  outColor = vec4(clamp(outc, 0.0, 1.0), alpha);
}
`;
