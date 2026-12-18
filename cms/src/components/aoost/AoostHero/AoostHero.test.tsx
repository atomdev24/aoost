import { describe, expect, it } from "vitest";
import { renderNode } from "../../test-utils";
import { AoostHero, heightClasses, overlayTexts, tickerLines } from "./AoostHero";

const d = AoostHero.defaults.content;

describe("AoostHero", () => {
  it("keeps the original markup: reel, strip labels, progress bar, ticker", () => {
    const html = renderNode("AoostHero", d);
    expect(html).toContain('<header class="hero-rect focus-sec" aria-label="Artwork" data-parallax-inner="">');
    expect(html).toContain('<div class="hr-track" id="reel">');
    expect(html).toContain('<span class="label">aoost / portfolio</span>');
    expect(html).toContain('id="clock">CPT --:--</span>');
    expect(html).toContain('<i id="hrBar"></i>');
    expect(html).toContain('<div class="ticker" id="ticker"');
    expect(html.match(/class="tk-half"/g)).toHaveLength(2);
  });
  it("defaults to the live site's content", () => {
    expect(d.reel).toEqual([{ src: "/art/hero.jpg", alt: "" }]);
    expect(tickerLines(d)).toEqual(["welcome", "pick a playlist", "beat the game, be the first on the board"]);
    expect(d.timeZone).toBe("Africa/Johannesburg");
  });
  it("renders content from fields, and hands the fields to the script as JSON", () => {
    const html = renderNode("AoostHero", { ...d, label: "aoost / diary", ticker: [{ text: "howdy <b>", mode: "both" }], tickerTopScore: false });
    expect(html).toContain('<span class="label">aoost / diary</span>');
    expect(html).toContain('<span class="tk-w">howdy &lt;b&gt;</span>');
    expect(html).not.toContain("beat the game");
    const json = /<script type="application\/json" data-ao-data="">(.*?)<\/script>/.exec(html)![1]!;
    expect(json).not.toContain("<b>"); // can't close the script early
    expect(JSON.parse(json).ticker[0].text).toBe("howdy <b>");
  });
  it("adds no fallback lines when no line applies", () => {
    expect(tickerLines({ ...d, ticker: [{ text: "night", mode: "late" }] })).toEqual(["beat the game, be the first on the board"]);
    expect(tickerLines({ ...d, ticker: [], tickerTopScore: false })).toEqual([]);
  });
  it("renders an empty strip, without crashing, when the ticker has no lines", () => {
    const html = renderNode("AoostHero", { ...d, ticker: [], tickerTopScore: false });
    expect(html).toContain('<div class="ticker" id="ticker"><div class="tk-track" aria-hidden="true"><div class="tk-half"></div><div class="tk-half"></div></div></div>');
    expect(html).not.toContain("welcome");
    expect(html).not.toContain("pick a disc");
  });
  it("shows the ticker by default, including for content saved before showTicker existed", () => {
    const { showTicker: _, ...older } = d;
    expect(AoostHero.schema.safeParse(older).success).toBe(true);
    expect(renderNode("AoostHero", older)).toContain('id="ticker"');
    expect(d.showTicker).toBe(true);
  });
  it("renders no ticker strip at all when showTicker is off", () => {
    const html = renderNode("AoostHero", { ...d, showTicker: false });
    expect(html).not.toContain('id="ticker"');
    expect(html).not.toContain("tk-");
    expect(html).toContain('id="reel"');
    expect(tickerLines({ ...d, showTicker: false })).toEqual([]);
  });

  it("draws a dot board instead of the scrolling ticker when the strip style is dots", () => {
    const html = renderNode("AoostHero", { ...d, tickerStyle: "dots", dotSeconds: 5, dotGrid: false });
    expect(html).toContain('class="ticker dots"');
    expect(html).toContain('data-seconds="5"');
    expect(html).toContain('data-after="loop"');
    expect(html).toContain('data-text-size="70"');
    expect(html).toContain('data-grid="off"');
    expect(html).toContain('<canvas class="dm" aria-hidden="true"></canvas>');
    expect(html).not.toContain("tk-track");
    // The lines are still there for screen readers.
    expect(html).toContain('aria-label="welcome. pick a playlist. beat the game, be the first on the board."');
  });

  it("keeps the scrolling ticker for content saved before the strip had a style", () => {
    const html = renderNode("AoostHero", d);
    expect(html).toContain("tk-track");
    expect(html).not.toContain("ticker dots");
  });
  it("can hide the progress line and stop the artwork opening full screen", () => {
    const html = renderNode("AoostHero", { ...d, reelBar: false, reelViewer: false });
    expect(html).toContain('class="hero-rect focus-sec no-bar no-viewer"');
  });
  it("pans the artwork across on its own when asked", () => {
    const html = renderNode("AoostHero", { ...d, artPan: "rtl", artPanSeconds: 10, artPanDistance: 10 });
    expect(html).toContain('class="hero-rect focus-sec pan" style="--pan-a:5%;--pan-b:-5%;--pan-s:1.11;--pan-t:10s"');
    expect(html).toContain('data-motion="keep"');
    expect(renderNode("AoostHero", d)).not.toContain(" pan\"");
  });
  it("passes the dot board's idle animation, its speed and the text size to the page", () => {
    const html = renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", dotAfter: "twinkle", dotIdleSpeed: 0.3, dotTextSize: 55 });
    expect(html).toContain('data-after="twinkle"');
    expect(html).toContain('data-idle-speed="0.3"');
    expect(html).toContain('data-text-size="55"');
    expect(renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", dotEffect: "resolve" })).toContain('data-effect="resolve"');
    const glass = renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", dotLook: "glass" });
    expect(glass).toContain('class="ticker dots glass"');
    expect(glass).toContain('data-look="glass"');
  });
  it("passes the glass block / liquid glass settings to the page, with the studies' defaults", () => {
    const html = renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", dotLook: "liquid", dotGlass: { cell: 24 } });
    expect(html).toContain('data-look="liquid"');
    expect(html).toContain('class="ticker dots glass"');
    expect(html).toContain("data-lens=\"{&quot;clarity&quot;:0.65,&quot;cell&quot;:24,&quot;refract&quot;:0.3,&quot;shimmer&quot;:0.7,&quot;wobble&quot;:1.5}\"");
    expect(renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", dotLook: "flat" })).not.toContain("data-lens");
  });
  it("draws no overlay unless one is chosen", () => {
    expect(renderNode("AoostHero", d)).not.toContain("hr-over");
    expect(renderNode("AoostHero", { ...d, overlay: "off" })).not.toContain("hr-over");
  });
  it("renders each text-over-the-artwork look from the artwork's own title and date", () => {
    const reel = [{ src: "/art/a.jpg", alt: "Mask", tone: "#ff00aa", title: "Halftone mask", date: "Nov 2026" }, { src: "/art/b.jpg", alt: "" }];
    const diff = renderNode("AoostHero", { ...d, reel, overlay: "difference" });
    expect(diff).toContain('data-over="difference"');
    expect(diff).toContain(">Halftone mask</span>");
    expect(diff).toContain("01 · Nov 2026");
    const tone = renderNode("AoostHero", { ...d, reel, overlay: "tone" });
    expect(tone).toContain("--tone:#ff00aa");
    expect(tone).toContain('data-ov="title">Halftone mask</p>');
    const hw = renderNode("AoostHero", { ...d, reel, overlay: "handwritten", overlayLines: [{ text: "hi there" }] });
    expect(hw.match(/class="ov-hw/g)).toHaveLength(2); // one per artwork
    expect(hw).toContain("fonts.googleapis.com/css2?family=Caveat");
    expect(hw).toContain('<span class="sr">Halftone mask. hi there</span>');
    const cut = renderNode("AoostHero", { ...d, reel, overlay: "cutout", overlayText: "alex" });
    expect(cut).toContain('--art:url(&quot;/art/a.jpg&quot;)');
    expect(cut).toContain(">Halftone mask</span>");
    expect(cut).toContain("01 / 02");
    const min = renderNode("AoostHero", { ...d, reel, overlay: "minimal" });
    expect(min).toContain('class="ov-t" data-ov="title">Halftone mask</span>');
    expect(min).toContain('class="ov-d" data-ov="date">Nov 2026</span>');
  });
  it("hands the script each artwork's words, with the fallback for untitled ones", () => {
    const reel = [{ src: "/art/a.jpg", title: "One", date: "2025" }, { src: "/art/b.jpg" }, { src: "" }];
    expect(overlayTexts({ ...d, reel, overlay: "difference", overlayText: "aoost" })).toEqual([{ t: "One", d: "2025" }, { t: "aoost", d: "" }]);
    expect(overlayTexts({ ...d, reel, overlay: "minimal" })).toEqual([{ t: "One", d: "2025" }, { t: "", d: "" }]);
    expect(overlayTexts({ ...d, reel, overlay: "handwritten" })[1]).toEqual({ t: "take a look around", d: "" });
  });
  it("draws the matte screen only when switched on, with its three layers", () => {
    expect(renderNode("AoostHero", d)).not.toContain("hr-screen");
    expect(renderNode("AoostHero", { ...d, screen: { show: false } })).not.toContain("hr-screen");
    const html = renderNode("AoostHero", { ...d, screen: { show: true, glare: 0.3 } });
    expect(html).toContain("--sc-glare:0.3");
    expect(html).toContain("--sc-shade:0.7");
    // three layers on the hero, and (carried over by default) three on the ticker
    expect(html.match(/class="sc-/g)).toHaveLength(6);
    expect(AoostHero.css).toContain("/art/aoost_hero_screen_glare_2400x1000.webp");
    expect(AoostHero.css).toContain("prefers-reduced-transparency:reduce");
  });

  it("darkens the artwork a touch (setting), and keeps black with the piece's glow behind the hero", () => {
    const html = renderNode("AoostHero", d);
    expect(html).toContain('class="hr-ambient"');
    expect(html).toContain("--dim:0.15");
    expect(renderNode("AoostHero", { ...d, artDim: 0.4 })).toContain("--dim:0.4");
    // the dim sits on the artwork, under the text over it
    expect(html.indexOf("hr-track")).toBeLessThan(html.indexOf("hr-dim"));
    expect(AoostHero.css).toContain(".ao .hr-ambient{position:absolute;z-index:-1;");
  });

  it("the opening plays only when set, never in the editor, over the artwork and under the glass", () => {
    expect(renderNode("AoostHero", d)).not.toContain("hr-intro");
    const html = renderNode("AoostHero", { ...d, intro: "session", screen: { show: true } });
    expect(html).toContain('data-intro="session"');
    // the falling line unless the clover is chosen
    expect(html).not.toContain("data-intro-style");
    expect(renderNode("AoostHero", { ...d, intro: "session", introStyle: "clover", screen: { show: true } })).toContain('data-intro-style="clover"');
    expect(html).toMatch(/class="hero-rect focus-sec[^"]*is-intro/);
    // the cover sits after the artwork and before the matte screen and the labels
    const i = html.indexOf("hr-intro"), track = html.indexOf("hr-track"), screen = html.indexOf("hr-screen"), top = html.indexOf("hr-top");
    expect(track).toBeLessThan(i);
    expect(i).toBeLessThan(screen);
    expect(screen).toBeLessThan(top);
    expect(renderNode("AoostHero", { ...d, intro: "always" }, { editing: true })).not.toContain("hr-intro");
    // without the script it clears itself; reduced motion never sees it
    expect(AoostHero.css).toContain("animation:hr-safe .4s 9s forwards");
    expect(AoostHero.css).toContain("@media (prefers-reduced-motion:reduce){.ao .hr-intro{display:none}");
  });

  it("carries the matte screen over the ticker in the hero's dark tone, unless switched off", () => {
    const on = renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", dotLook: "glassblock", screen: { show: true } });
    expect(on).toContain('class="hero-rect focus-sec sc-joined');
    expect(on).toMatch(/class="ticker dots glass sc-joined"/);
    // black by default, like the artwork's own black; the screen's tone setting changes it
    expect(on).toContain('data-base="#000000"');
    expect(on).toContain("--sc-tone:#000000");
    expect(renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", dotLook: "glassblock", screen: { show: true, tone: "#0A0A0B" } })).toContain('data-base="#0A0A0B"');
    expect(on).toContain('class="hr-screen tk-screen"');
    const off = renderNode("AoostHero", { ...d, showTicker: true, tickerStyle: "dots", screen: { show: true, ticker: false } });
    expect(off).not.toContain("sc-joined");
    expect(off).not.toContain("tk-screen");
    expect(AoostHero.css).toContain(".ao .tk-screen i:not(.sc-grain){background-size:100% calc(100% + var(--hero-h,72svh));background-position:0 100%}");
  });
  it("shows an artwork's phone picture on phones only, placed like the artwork", () => {
    const reel = [{ src: "/media/2026/wide.png", alt: "", phoneSrc: "/media/2026/tall.png" }, { src: "/media/2026/other.png", alt: "" }];
    const html = renderNode("AoostHero", { ...d, reel });
    expect(html).toContain('<picture><source media="(max-width:599.98px)" srcSet="/media/2026/tall.png?w=480 480w');
    expect(html).toContain('<img src="/media/2026/wide.png?w=960"');
    // Only the first artwork has one: the second is a plain picture.
    expect(html.match(/<picture>/g)).toHaveLength(1);
    // The <picture> takes no box, so the artwork and its framing apply to the img as before.
    expect(AoostHero.css).toContain(".ao .hr-slide picture{display:contents}");
    expect(AoostHero.frames!({ ...d, reel })[0]!.selector).toBe(".hr-track>.hr-slide:nth-child(1) img");
  });
  it("sets the hero's height apart for phones and bigger screens (tall as before when unset)", () => {
    expect(heightClasses({})).toBe("");
    expect(heightClasses({ heightPhone: "tall", heightWide: "tall" })).toBe("");
    expect(heightClasses({ heightPhone: "medium" })).toBe(" hp-medium");
    expect(heightClasses({ heightPhone: "short", heightWide: "medium" })).toBe(" hp-short hw-medium");
    expect(renderNode("AoostHero", { ...d, heightPhone: "medium" })).toContain('class="hero-rect focus-sec hp-medium"');
    expect(AoostHero.css).toContain("@media (max-width:599.98px){.ao .hero-rect.hp-medium{height:clamp(300px,56svh,600px)}");
    expect(AoostHero.css).toContain("@media (min-width:600px){.ao .hero-rect.hw-medium{height:clamp(320px,58svh,640px)}");
  });
});
