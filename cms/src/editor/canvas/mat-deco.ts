/**
 * The cutting mat's ruler (along the top of a band) and angle guide (its bottom-right corner).
 * The live page's script adds them to each band (components/aoost/runtime/page.js, initMats);
 * the editing frame has no band wrappers and runs no page script, so it draws the same marks
 * as pictures on the first and last block of each band (editor/canvas/MatBands.tsx marks them).
 */

const COLORS = {
  light: { ruler: "#A9AAA3", angle: "#C5C7BF" },
  dark: { ruler: "#55595C", angle: "#34373A" },
} as const;

/** Wide enough for the widest frame: a tick every 20px, a long one with its number every 100px. */
const RULER_WIDTH = 4000;

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

export function rulerSvg(color: string): string {
  let marks = "";
  for (let x = 0, n = 0; x < RULER_WIDTH; x += 20, n++) {
    const long = n % 5 === 0;
    marks += `<rect x="${x}" y="0" width="1" height="${long ? 12 : 7}"/>`;
    if (long && n) marks += `<text x="${x + 4}" y="15">${n / 5}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${RULER_WIDTH}" height="22" fill="${color}" font-family="JetBrains Mono,ui-monospace,monospace" font-size="9" font-weight="500" letter-spacing=".36">${marks}</svg>`;
}

export function angleSvg(color: string): string {
  const t = (x: number, y: number, s: string) => `<text x="${x}" y="${y}" fill="${color}" stroke="none" font-family="JetBrains Mono,ui-monospace,monospace" font-size="11">${s}</text>`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 300" fill="none" stroke="${color}" stroke-width="1.2">` +
    `<path d="M520 300L220 0M520 300L347 0M520 300L0 127M520 300L0 300"/><path d="M520 120A180 180 0 0 0 340 300"/><path d="M520 30A270 270 0 0 0 250 300" stroke-dasharray="4 6"/>` +
    t(356, 140, "45°") +
    t(404, 64, "60°") +
    t(250, 206, "30°") +
    `</svg>`
  );
}

const band = (mat: "light" | "dark", pos: string) => `.ao .ao-b[data-mat="${mat}"][data-band="${pos}"]`;

/** Editor-only CSS: the marks sit behind the block's content (z-index -1 in the block's own layer), as on the live mat. */
export const matDecoCss =
  `.ao .ao-b[data-mat][data-band]{isolation:isolate}` +
  (["light", "dark"] as const)
    .map(
      (m) =>
        `${band(m, "first")}::before,${band(m, "only")}::before{content:"";position:absolute;z-index:-1;left:0;right:0;top:0;height:22px;pointer-events:none;background:${svgUrl(rulerSvg(COLORS[m].ruler))} 0 0/${RULER_WIDTH}px 22px no-repeat}` +
        `${band(m, "last")}::after,${band(m, "only")}::after{content:"";position:absolute;z-index:-1;right:0;bottom:0;width:min(520px,70vw);aspect-ratio:520/300;pointer-events:none;background:${svgUrl(angleSvg(COLORS[m].angle))} 0 0/100% 100% no-repeat}`,
    )
    .join("");
