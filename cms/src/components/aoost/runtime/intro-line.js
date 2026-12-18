/* The hero's opening, falling-line style: a blank screen in the screen's dark tone (faint dot grid);
   a thin line falls from the top, speeding up like a drop, with a fading tail; it lands at the
   middle with a soft flash and drains into the point; from there one bright line snaps out to both
   edges, holds, and opens up and down onto the artwork, a little overexposed, then settles (faint
   scan lines). Tuned with Alex in the "Falling-line intro lab" (18 Dec 2026, its default "Drop").
   Drawn on a canvas inside .hr-intro, under the matte screen. Resolves when the artwork shows. */

/** Seconds: when each part starts (from the lab: delay .4, fall .9, pause .12, spread .7, hold .25, open .8). */
export const L = { fall: 0.4, land: 1.3, spread: 1.42, full: 2.12, open: 2.37, settle: 3.17, end: 3.97 };
/** Where it falls and lands, as a share of the hero's width and height. */
const AT = { x: 0.5, y: 0.5 };
const COLOR = [231, 226, 255];
const TAIL = 0.35, THICK = 3, GLOW = 0.6, FLASH = 0.5, GLARE = 0.45;

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ph = (t, a, b) => clamp((t - a) / (b - a));
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eout = (x) => 1 - Math.pow(1 - x, 3);
const snap = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -9 * x));
const rgba = (a) => `rgba(${COLOR[0]},${COLOR[1]},${COLOR[2]},${a})`;

/** Where the falling line's head is (0 = top, 1 = landed): it speeds up like a drop. */
export const fallAt = (t) => ph(t, L.fall, L.land) ** 2;
/** How far the bright line has spread (0 = a point, 1 = both edges): fast, then slows. */
export const spreadAt = (t) => snap(ph(t, L.spread, L.full));

export function playLine(header, cover, tone, onShown) {
  const cv = document.createElement('canvas');
  cover.appendChild(cv);
  const ctx = cv.getContext('2d');
  const grid = document.createElement('canvas'), gctx = grid.getContext('2d');
  let W = 1, H = 1, dpr = 1;

  function measure() {
    const r = header.getBoundingClientRect();
    W = Math.max(1, r.width); H = Math.max(1, r.height); dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = grid.width = Math.round(W * dpr); cv.height = grid.height = Math.round(H * dpr);
    gctx.setTransform(dpr, 0, 0, dpr, 0, 0); gctx.clearRect(0, 0, W, H);
    gctx.fillStyle = 'rgba(242,241,234,.055)';
    const P = Math.max(5, Math.round(Math.min(W, H) / 60));
    for (let y = P / 2; y < H; y += P) for (let x = P / 2; x < W; x += P) gctx.fillRect(x - 1, y - 1, 2, 2);
  }
  const glowOn = (a) => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.shadowColor = rgba(1); ctx.shadowBlur = 4 + 34 * GLOW; ctx.fillStyle = rgba(1); };
  const glowOff = () => { ctx.shadowBlur = 0; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };

  function draw(t) {
    const X = W * AT.x, Y = H * AT.y, th = THICK;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); glowOff();
    if (t < L.open) {
      ctx.fillStyle = tone; ctx.fillRect(0, 0, W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(grid, 0, 0); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    // the fall: a streak with a fading tail; once it lands the tail drains into the point
    if (t >= L.fall && t < L.spread + 0.3) {
      const head = -4 + (Y + 4) * fallAt(t);
      let top = head - TAIL * H;
      if (t > L.land) top += (head - top) * eio(ph(t, L.land, L.land + 0.22));
      if (head - top > 0.5) {
        const g = ctx.createLinearGradient(0, top, 0, head);
        g.addColorStop(0, rgba(0)); g.addColorStop(0.6, rgba(0.5)); g.addColorStop(1, rgba(1));
        glowOn(1); ctx.fillStyle = g; ctx.fillRect(X - th / 2, top, th, head - top);
        ctx.fillStyle = '#fff'; ctx.fillRect(X - th / 2, head - th * 2, th, th * 2); glowOff();
      }
    }
    // the landing: a soft flash
    const q = ph(t, L.land, L.land + 0.45);
    if (t >= L.land && q < 1) {
      const r = (12 + 90 * FLASH) * eout(q) + 1, g = ctx.createRadialGradient(X, Y, 0, X, Y, r);
      g.addColorStop(0, `rgba(255,255,255,${(1 - q) * (0.35 + 0.65 * FLASH)})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(X - r, Y - r, r * 2, r * 2); glowOff();
    }
    // the spread to both edges
    if (t >= L.spread && t < L.open + 0.02) {
      const reach = Math.max(X, W - X) + 30, half = th + (reach - th) * spreadAt(t);
      const a = Math.max(0, X - half), b = Math.min(W, X + half);
      glowOn(1); ctx.fillRect(a, Y - th / 2, b - a, th); glowOff();
    }
    // it opens up and down from the line onto the artwork, overexposed, then settles
    if (t >= L.open) {
      const o = eio(ph(t, L.open, L.settle)), top = Y - Y * o, bot = Math.max(top + th, Y + (H - Y) * o);
      ctx.clearRect(0, 0, W, H);
      if (o < 1) { ctx.fillStyle = tone; ctx.fillRect(0, 0, W, top); ctx.fillRect(0, bot, W, H - bot); }
      const over = (1 - eout(ph(t, L.open, L.settle + 0.6))) * GLARE;
      if (over > 0) { ctx.globalAlpha = over; ctx.fillStyle = '#d6d0ff'; ctx.fillRect(0, top, W, bot - top); ctx.globalAlpha = 1; }
      if (o < 1) { glowOn(1 - o); ctx.fillRect(0, top - 1, W, 2); ctx.fillRect(0, bot - 1, W, 2); glowOff(); }
      const sl = 1 - ph(t, L.settle, L.end);
      if (sl > 0) { ctx.globalAlpha = 0.2 * sl; ctx.fillStyle = '#000'; for (let y = top; y < bot; y += 3) ctx.fillRect(0, y, W, 1); ctx.globalAlpha = 1; }
    }
  }

  return new Promise((resolve) => {
    let t0 = -1, raf = 0, shown = false, ended = false;
    const end = () => {
      if (ended) return; ended = true;
      cancelAnimationFrame(raf); window.removeEventListener('resize', measure); resolve();
    };
    const step = (now) => {
      if (t0 < 0) t0 = now;
      if (document.hidden) return end();
      const t = (now - t0) / 1000;
      draw(t);
      if (!shown && t >= L.settle - 0.3) { shown = true; onShown(); }
      if (t >= L.end) return end();
      raf = requestAnimationFrame(step);
    };
    window.addEventListener('resize', measure);
    measure();
    raf = requestAnimationFrame(step);
  });
}
