/**
 * The platform's screens as markup, ported from the Aeroview platform kit artifact (15 Dec 2026).
 * Every farm, block, person and number is made up: no customer data. Strings from the editor (the
 * account name, the screen title) are escaped; everything else is fixed here. Seeded, so the same
 * content always draws the same picture (site build and editor agree).
 */
export type PartId = "farms" | "map" | "sizeTable" | "charts" | "fruit" | "yield";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const chev = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 3.5l3 3 3-3"/></svg>';
function rng(seed: number) {
  let s = seed * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}
const delay = (i: number, step = 40) => `style="animation-delay:${i * step}ms"`;

const FARMS = [
  { name: "Rivierplaas", owner: "Rivierplaas Boerdery", ha: 96.4, blocks: 28, people: ["JD", "NM", "TK", "LS", "PB"], more: 11, seed: 3, viewOnly: false },
  { name: "Kloofsig", owner: "Rivierplaas Boerdery", ha: 61.2, blocks: 14, people: ["JD", "NM", "AV", "CK"], more: 6, seed: 7, viewOnly: false },
  { name: "Bergvliet", owner: "Bergvliet Estates", ha: 22.5, blocks: 4, people: ["EB"], more: 0, seed: 11, viewOnly: true },
];
const WEEKS = ["W44", "W45", "W46", "W47", "W48", "W49", "W50"];
type Cells = Record<string, [number, "hi" | "mid"]>;
const SIZE_ROWS: [string, string, string, string, string, Cells][] = [
  ["Clementine", "Esbal", "Rivierplaas", "04 Esbal clem", "94%", { W47: [15.1, "mid"], W50: [21.8, "hi"] }],
  ["Clementine", "Esbal", "Rivierplaas", "09 Esbal clem", "95%", { W47: [18.2, "hi"], W50: [27.4, "hi"] }],
  ["Clementine", "Esbal", "Kloofsig", "22 KS Esbal", "93%", { W46: [14.6, "hi"] }],
  ["Clementine", "Nules", "Rivierplaas", "01 Nules", "91%", { W47: [13.9, "hi"], W50: [22.7, "hi"] }],
  ["Clementine", "Nules", "Rivierplaas", "12 Nules clementine", "90%", { W47: [13.1, "mid"] }],
  ["Mandarin", "Afourer", "Rivierplaas", "03 Nadorcott", "97%", { W47: [12.4, "hi"], W50: [18.1, "hi"] }],
  ["Mandarin", "Afourer", "Rivierplaas", "17 Afourer mandarin", "96%", { W45: [10.6, "hi"], W47: [15.2, "hi"] }],
];
const SIZE_DIST = { labels: ["0-10", "10-15", "15-20", "20-25", "25-30", "30-35", "35-40", "40-45", "45-50", "50-55", "55-60", "60-65", "65-70", "70-75", "75-80", "80-85", "85-90", "90-95", "95-100", ">100"], values: [3, 40, 47, 9, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], avg: 15.4 };
const BLEMISH: [string, number][] = [["Unblemished", 81], ["Slight", 15], ["Moderate", 4], ["Significant", 0], ["Severe", 0]];
const COLOUR = [31, 64, 4, 1, 0, 0, 0, 0];
const CANOPY = { avg: "6.4 m²", variation: "0.21", min: 1.1, max: 20.8 };

const ICON = {
  farms: '<svg class="av-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="2" width="5" height="5"/><rect x="9" y="2" width="5" height="5"/><rect x="2" y="9" width="5" height="5"/><rect x="9" y="9" width="5" height="5"/></svg>',
  fruit: '<svg class="av-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="9" r="5"/><path d="M8 4c0-1.5 1-2.5 2.5-2.5"/></svg>',
  bug: '<svg class="av-ico" viewBox="0 0 16 16" aria-hidden="true"><ellipse cx="8" cy="9" rx="3.5" ry="4.5"/><path d="M4.5 7H2M14 7h-2.5M4.5 11H2M14 11h-2.5M6 4.5L4.5 3M10 4.5L11.5 3"/></svg>',
  gear: '<svg class="av-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="2.5"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/></svg>',
  user: '<svg class="av-ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5"/><circle cx="8" cy="6.5" r="2.2"/><path d="M3.8 12.6c1-1.8 2.5-2.6 4.2-2.6s3.2.8 4.2 2.6"/></svg>',
};
const LOGO = '<svg class="av-logo" viewBox="0 0 20 20" fill="#fff" aria-hidden="true"><path d="M3 17L10 3l2.2 4.4L8 17H3z"/><path d="M11.4 13.2l1.7-3.4L17 17h-3.6z" opacity=".85"/></svg>';

/** Which part of the navigation each screen lights up, its title and its filters. */
export const SCREENS: Record<PartId, { label: string; nav: string; title: string; filters?: string[]; chips?: boolean }> = {
  farms: { label: "Farm cards", nav: "farms", title: "Farms" },
  map: { label: "Block map (canopy area)", nav: "farms", title: "Rivierplaas" },
  sizeTable: { label: "Size & Grade table", nav: "size", title: "Size & Grade", chips: true, filters: ["Crop: Citrus", "Farm: All", "Cultivar: All", "Week 50"] },
  charts: { label: "Size, blemish and colour charts", nav: "size", title: "Size & Grade", chips: true, filters: ["Block: 09 Esbal clem", "Week 50"] },
  fruit: { label: "Fruit images", nav: "size", title: "Size & Grade", chips: true, filters: ["Block: 09 Esbal clem", "Week 50"] },
  yield: { label: "Yield table", nav: "yield", title: "Yield estimates", filters: ["Crop: Citrus", "Season 2026"] },
};

function nav(active: string, account: string) {
  const item = (key: string, label: string, icon = "", sub = false) => `<li class="${sub ? "sub" : ""}"><span class="${active === key ? "is-on" : ""}">${icon}${label}</span></li>`;
  return `<nav class="av-nav" aria-label="Platform navigation (illustration)">
    <div class="av-nav-top">${LOGO}<span style="opacity:.7;font-size:12px">«</span></div>
    <div class="av-account">${esc(account)}</div>
    <ul>${item("farms", "Farms", ICON.farms)}${item("truefruit", "TrueFruit", ICON.fruit)}${item("ops", "Operations", "", true)}${item("size", "Size &amp; Grade", "", true)}${item("volume", 'Volume <span class="av-beta">Beta</span>', "", true)}${item("planner", "Harvest planner", "", true)}${item("yield", "Yield estimates", "", true)}${item("bins", "Bin Scan", "", true)}<li class="sep"></li>${item("pest", "Pest and Disease", ICON.bug)}${item("settings", "Settings", ICON.gear)}</ul>
    <div class="av-nav-foot">${ICON.user}${esc(account)}</div>
  </nav>`;
}

function topBar(title: string, chips?: boolean) {
  return `<div class="av-top"><h3>${esc(title)}</h3>${chips ? '<span class="av-chip is-on">Citrus</span><span class="av-chip is-quiet">Stone Fruit</span>' : ""}<span class="grow"></span><span class="av-action">Export</span><span class="av-action">Share</span><span class="av-badge">3</span></div>`;
}

const filters = (list: string[]) => `<div class="av-filters">${list.map((f, i) => `<span class="av-select${i === 0 ? " is-on" : ""}">${esc(f)} ${chev}</span>`).join("")}</div>`;

/** A made-up aerial tile: fields in earth tones, seeded so each farm looks different. */
function aerialTile(seed: number, w = 288, hgt = 200) {
  const r = rng(seed);
  const tones = ["#8A7A5C", "#A08D66", "#6E6448", "#5C5A3E", "#B7A27A", "#4E5536", "#7D7552"];
  let s = `<svg viewBox="0 0 ${w} ${hgt}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="${w}" height="${hgt}" fill="#7B6F52"/>`;
  for (let i = 0; i < 26; i++) {
    const x = r() * w, y = r() * hgt, a = (r() - 0.5) * 0.9, fw = 30 + r() * 70, fh = 16 + r() * 40;
    s += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${fw.toFixed(1)}" height="${fh.toFixed(1)}" fill="${tones[Math.floor(r() * tones.length)]}" opacity="${(0.55 + r() * 0.4).toFixed(2)}" transform="rotate(${(a * 57).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  const y1 = r() * hgt, y2 = r() * hgt;
  s += `<path d="M0 ${y1.toFixed(0)} C${(w * 0.35).toFixed(0)} ${(y1 + 30).toFixed(0)} ${(w * 0.65).toFixed(0)} ${(y2 - 30).toFixed(0)} ${w} ${y2.toFixed(0)}" stroke="#D8CBA8" stroke-width="1.5" fill="none" opacity=".55"/>`;
  return s + "</svg>";
}

function farms() {
  const cards = FARMS.map(
    (f, i) => `<article class="av-farm fade" ${delay(i, 90)}>${aerialTile(f.seed)}<div class="av-farm-body"><h4>${f.name}</h4><div class="owner">${f.owner}</div>
      <div class="av-people">${f.people.map((p) => `<span class="av-avatar">${p}</span>`).join("")}${f.more ? `<span class="av-avatar more">+${f.more}</span>` : ""}${f.viewOnly ? '<span class="view">View access only</span>' : '<span class="link">Manage users</span>'}</div>
      <div class="av-stats"><div class="av-stat"><span>Hectares</span><b>${f.ha}</b></div><div class="av-stat"><span>Blocks</span><b>${f.blocks}</b></div></div></div></article>`,
  ).join("");
  return `<div class="av-toolbar"><span style="color:#848484;font-size:14px">⌕ Search</span><span style="flex:1"></span><span class="av-seg"><span class="is-on">Card</span><span>List</span></span><span class="av-btn">Manage farms and blocks</span><span class="av-btn is-primary">Add farm</span></div><div class="av-farms">${cards}</div>`;
}

/** Block outlines filled on a teal ramp (canopy area), with tree-row contours: a stylised map, not imagery. */
function map() {
  const r = rng(42);
  const W = 1000, H = 560;
  let ground = `<rect width="${W}" height="${H}" fill="#5B5440"/>`;
  const tones = ["#6F6650", "#7E7357", "#4F4C38", "#8D8061", "#545C3D", "#3F4630"];
  for (let i = 0; i < 70; i++) {
    const x = r() * W, y = r() * H;
    ground += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(40 + r() * 110).toFixed(0)}" height="${(25 + r() * 70).toFixed(0)}" fill="${tones[Math.floor(r() * tones.length)]}" opacity=".7" transform="rotate(${(-35 + r() * 20).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  ground += `<path d="M640 60 q60 -20 110 20 q30 40 -20 70 q-70 20 -100 -20 z" fill="#2C3A40" opacity=".9"/><path d="M0 420 Q200 330 420 470 T1000 430" stroke="#3A3428" stroke-width="40" fill="none" opacity=".35"/>`;
  const ramp = ["#0E6B6E", "#1C8F90", "#2FB5B5", "#53CFCF", "#6FE3E3", "#9AEEEE"];
  let blocks = "";
  let n = 0;
  for (let row = 0; row < 7; row++) {
    for (let col = 0; col < 4; col++) {
      if (r() < 0.2) continue;
      const x0 = 300 + row * 52 + col * 46, y0 = 70 + row * 62 + col * 6;
      const w = 40 + r() * 10, hh = 52 + r() * 10;
      const pts = [[x0, y0], [x0 + w, y0 + 8], [x0 + w - 6, y0 + hh], [x0 - 4, y0 + hh - 6]].map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
      blocks += `<g class="fade" ${delay(n++, 35)}><polygon points="${pts}" fill="${ramp[Math.floor(r() * ramp.length)]}" stroke="#E8FFFF" stroke-width="1.2" opacity=".92"/>`;
      for (let k = 5; k < w - 4; k += 5) blocks += `<line x1="${(x0 + k).toFixed(1)}" y1="${(y0 + 3 + k * 0.17).toFixed(1)}" x2="${(x0 + k - 4).toFixed(1)}" y2="${(y0 + hh - 4).toFixed(1)}" stroke="#0B3B3C" stroke-width=".7" opacity=".35"/>`;
      blocks += "</g>";
    }
  }
  return `<div class="av-map"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Map of a farm's blocks coloured by canopy area (illustration)">${ground}${blocks}</svg>
    <div class="av-map-filter"><span class="av-select is-on">Crops (8) ${chev}</span><span class="av-select is-on">Service: November 2026 ‹ ›</span></div>
    <div class="av-metric"><span class="av-toggle"></span><b>Canopy area ⌄</b><div><small>Average</small><strong>${CANOPY.avg}</strong></div><div><small>Variation</small><strong>${CANOPY.variation}</strong></div></div>
    <div class="av-legend"><div class="ends"><span>${CANOPY.min}</span><span>Canopy area (m²)</span><span>${CANOPY.max}</span></div><div class="ramp"></div></div>
    <div class="av-zoom"><span>+</span><span>−</span></div></div>`;
}

function sizeTable() {
  const head = `<tr><th>Crop type</th><th>Cultivar</th><th>Farm name</th><th>Block name</th><th>% Unblemished / slight</th>${WEEKS.map((w) => `<th class="wk">${w}</th>`).join("")}</tr>`;
  let i = 0;
  const rows = SIZE_ROWS.map(
    ([crop, cult, farm, block, unb, cells]) =>
      `<tr><td>${crop}</td><td><span class="lk">${cult}</span></td><td><span class="lk">${farm}</span></td><td>${block}</td><td>${unb}</td>${WEEKS.map((w) => (cells[w] ? `<td class="heat"><span class="fade" style="background:${cells[w]![1] === "hi" ? "var(--av-heat-hi)" : "var(--av-heat-mid)"};animation-delay:${i++ * 50}ms">${cells[w]![0].toFixed(1)}</span></td>` : "<td></td>")).join("")}</tr>`,
  ).join("");
  return `<div class="av-card"><div class="av-card-head"><h4>Average fruit size</h4><span class="av-seg"><span class="is-on">Table</span><span>Graph</span></span><span style="font-size:13px;color:#666">◯ Forecast</span></div>
    <div class="av-table-wrap"><table class="av-table"><thead>${head}</thead><tbody>${rows}</tbody></table></div><div class="av-more">Show full table ⌄</div></div>`;
}

/** A bar chart in the platform's recharts style: light grid, small grey ticks, % labels on bars. */
function barChart(o: { labels: string[]; values: number[]; colors: string | string[]; max: number; ticks: number[]; w?: number; h?: number; rotate?: boolean; markers?: { at: number; label: string; y: number }[]; label: string }) {
  const { labels, values, colors, max, ticks, w = 520, h = 220, rotate = true, markers = [] } = o;
  const L = 38, B = rotate ? 54 : 26, T = 14, R = 8;
  const pw = w - L - R, ph = h - T - B, bw = pw / labels.length;
  let s = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.label)}"><rect x="${L}" y="${T}" width="${pw}" height="${ph}" fill="none" stroke="#E5E5E5"/>`;
  for (const t of ticks) {
    const y = T + ph - (t / max) * ph;
    s += `<line x1="${L}" x2="${L + pw}" y1="${y}" y2="${y}" stroke="#ECECEC"/><text x="${L - 6}" y="${y + 3}" font-size="9" fill="#666" text-anchor="end">${t}%</text>`;
  }
  values.forEach((v, i) => {
    const x = L + i * bw + bw * 0.2, bh = (v / max) * ph, y = T + ph - bh;
    const c = Array.isArray(colors) ? colors[i] : colors;
    if (v > 0) s += `<rect class="grow-y" ${delay(i, 60)} x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.6).toFixed(1)}" height="${bh.toFixed(1)}" fill="${c}"/><text class="fade" ${delay(i + 6, 60)} x="${(x + bw * 0.3).toFixed(1)}" y="${(y - 4).toFixed(1)}" font-size="9" font-weight="700" fill="#333" text-anchor="middle">${v}%</text>`;
    const lx = L + i * bw + bw / 2, ly = T + ph + 12;
    s += rotate ? `<text x="${lx}" y="${ly}" font-size="9" fill="#666" text-anchor="end" transform="rotate(-50 ${lx} ${ly})">${labels[i]}</text>` : `<text x="${lx}" y="${ly + 2}" font-size="9" fill="#666" text-anchor="middle">${labels[i]}</text>`;
  });
  for (const m of markers) {
    const x = L + m.at * bw;
    s += `<line x1="${x}" x2="${x}" y1="${T}" y2="${T + ph}" stroke="#222" stroke-dasharray="3 3"/><rect x="${x - 34}" y="${T + m.y}" width="68" height="14" rx="7" fill="#333"/><text x="${x}" y="${T + m.y + 10}" font-size="8" font-weight="700" fill="#fff" text-anchor="middle">${m.label}</text>`;
  }
  return s + "</svg>";
}

function charts() {
  return `<div class="av-charts">
    <div class="av-chart"><h4>Size structure <small>Average fruit size: <b>${SIZE_DIST.avg} mm</b></small></h4>${barChart({ label: "Size structure: share of fruit per 5 mm size range", labels: SIZE_DIST.labels, values: SIZE_DIST.values, colors: "var(--av-size)", max: 56, ticks: [0, 15, 30, 56] })}<div class="axis">Size ranges (5 mm)</div></div>
    <div class="av-chart"><h4>Blemishes</h4>${barChart({ label: "Blemishes: share of fruit per severity", labels: BLEMISH.map((b) => b[0]), values: BLEMISH.map((b) => b[1]), colors: ["var(--av-blem-0)", "var(--av-blem-1)", "var(--av-blem-2)", "var(--av-blem-3)", "var(--av-blem-3)"], max: 100, ticks: [0, 25, 50, 75, 100], w: 340 })}<div class="axis">Blemish severity</div></div>
    <div class="av-chart"><h4>Colour</h4>${barChart({ label: "Colour: share of fruit per colour intensity", labels: ["1", "2", "3", "4", "5", "6", "7", "8"], values: COLOUR, colors: ["var(--av-col-1)", "var(--av-col-2)", "var(--av-col-3)", "var(--av-col-4)", "var(--av-col-5)", "var(--av-col-6)", "#E05A12", "#D2400F"], max: 100, ticks: [0, 25, 50, 75, 100], w: 460, rotate: false, markers: [{ at: 3, label: "Colour break", y: 22 }, { at: 6, label: "Full colour", y: 4 }] })}<div class="axis">Colour intensity</div></div>
  </div>`;
}

/** Leafy placeholders for the fruit image grid (no customer photos). */
function fruit() {
  const r = rng(5);
  let cells = "";
  for (let i = 0; i < 24; i++) {
    if (i < 13) {
      let leaves = '<rect width="30" height="40" fill="#2F4A22"/>';
      for (let k = 0; k < 14; k++) leaves += `<ellipse cx="${(r() * 30).toFixed(1)}" cy="${(r() * 40).toFixed(1)}" rx="${(3 + r() * 5).toFixed(1)}" ry="${(1.5 + r() * 2).toFixed(1)}" fill="${["#4E7A2E", "#6C9A3A", "#3D6427", "#86B04A"][k % 4]}" transform="rotate(${(r() * 180).toFixed(0)})" transform-origin="center"/>`;
      for (let k = 0; k < 2; k++) leaves += `<circle cx="${(5 + r() * 20).toFixed(1)}" cy="${(5 + r() * 30).toFixed(1)}" r="${(2 + r() * 1.5).toFixed(1)}" fill="#9CC24F"/>`;
      cells += `<div class="fade" ${delay(i, 30)}><svg viewBox="0 0 30 40" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${leaves}</svg></div>`;
    } else cells += "<div></div>";
  }
  return `<div class="av-card"><div class="av-card-head"><h4>Fruit images</h4><span class="av-tabs"><span class="is-on">Captured</span><span>Blemishes</span><span>Colour</span></span></div><div class="av-thumbs">${cells}</div></div>`;
}

function yieldTable() {
  const rows = [
    ["Clementine", "Esbal", "Rivierplaas", "04 Esbal clem", "3.2", "58.4", "Count 3", "Count 4", "Count 2", "71%", "18%", "7%", "4%", "142 t", "135 t"],
    ["Clementine", "Nules", "Rivierplaas", "01 Nules", "4.1", "61.0", "Count 2", "Count 3", "Count 1", "68%", "20%", "8%", "4%", "188 t", "190 t"],
    ["Mandarin", "Afourer", "Kloofsig", "17 Afourer mandarin", "2.6", "55.9", "Count 4", "Count 5", "Count 3", "74%", "15%", "7%", "4%", "97 t", "—"],
  ];
  return `<div class="av-card"><div class="av-table-wrap"><table class="av-table">
    <thead><tr class="groups"><th colspan="5"></th><th class="g-size" colspan="4">TrueFruit Size (weight)</th><th class="g-grade" colspan="4">TrueFruit Grade</th><th colspan="2">Volume</th></tr>
    <tr><th>Crop type</th><th>Cultivar</th><th>Farm name</th><th>Block name</th><th>Hectares</th><th>Avg size (mm)</th><th>Peak 1</th><th>Peak 2</th><th>Peak 3</th><th>Class 1</th><th>Class 2</th><th>Class 3</th><th>Juice</th><th>Volume calculation</th><th>Grower estimate</th></tr></thead>
    <tbody>${rows.map((r, i) => `<tr class="fade" ${delay(i, 120)}>${r.map((c, j) => `<td>${j === 1 || j === 2 ? `<span class="lk">${c}</span>` : c}</td>`).join("")}</tr>`).join("")}</tbody></table></div></div>`;
}

const PARTS: Record<PartId, () => string> = { farms, map, sizeTable, charts, fruit, yield: yieldTable };

/** One part on its own, or inside the app window (navigation, top bar, filters). */
export function platformMarkup(part: PartId, opts: { shell: boolean; account: string; title: string }): string {
  const screen = SCREENS[part] ?? SCREENS.sizeTable;
  const body = (PARTS[part] ?? sizeTable)();
  if (!opts.shell) return body;
  return `<div class="av-app">${nav(screen.nav, opts.account)}<div class="av-main">${topBar(opts.title || screen.title, screen.chips)}${screen.filters ? filters(screen.filters) : ""}<div class="av-body">${body}</div></div></div>`;
}
