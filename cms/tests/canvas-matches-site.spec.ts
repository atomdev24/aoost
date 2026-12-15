import { expect, test } from "@playwright/test";
import { bearer, draftSite, editorPassword, resetDraft, signIn } from "./helpers";

/**
 * The editing frame shows the page as it will be published: no strips of page colour between
 * blocks on the same cutting mat, and no strip under the footer (Alex, 15 Dec 2026).
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const password = editorPassword();
const frame = (page: import("@playwright/test").Page) => page.frameLocator("#preview-frame");

/** The page's own bottom in the frame, and how tall the frame's document is. */
const heights = (page: import("@playwright/test").Page) =>
  frame(page)
    .locator("body")
    .evaluate((b) => ({ main: Math.round(b.ownerDocument.getElementById("main")!.getBoundingClientRect().bottom), doc: b.ownerDocument.documentElement.scrollHeight }));

test.describe("the canvas matches the published page", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(90_000);

  test("Aerobotics pages: the frame ends with the footer, also after a taller page", async ({ page, request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
    await page.goto("/demo/");
    await expect(frame(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => { const h = await heights(page); return h.doc - h.main; }, { timeout: 20_000 }).toBeLessThanOrEqual(1);
    // A shorter page next: the frame shrinks to it instead of keeping the home page's height.
    await page.goto("/demo/?page=contact-us");
    await expect(frame(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await expect.poll(async () => { const h = await heights(page); return h.doc - h.main; }, { timeout: 20_000 }).toBeLessThanOrEqual(1);
  });

  test("aoost home: blocks on one mat touch, and the mat paints behind each of them", async ({ page, request }) => {
    test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
    await resetDraft(request, password!);
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    await expect(frame(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await expect(frame(page).locator('.ao-b[data-band="last"]').first()).toBeAttached({ timeout: 20_000 });
    const gaps = await frame(page)
      .locator("body")
      .evaluate((b) =>
        [...b.ownerDocument.querySelectorAll<HTMLElement>(".ao-b[data-band]")]
          .filter((el) => el.getBoundingClientRect().height > 0)
          .map((el) => ({ id: el.closest("section")!.id, gap: Math.round(el.getBoundingClientRect().top - el.closest("section")!.getBoundingClientRect().top) }))
          .filter((g) => g.gap > 0 && !g.id.endsWith("-hero")),
      );
    // Each block's own mat starts at the top of its section (the footer's top margin stayed outside it before).
    expect(gaps).toEqual([]);
    // The journals' dark band runs to the end of the light mat, as on the site (it stopped short, leaving a light strip).
    const journals = await frame(page)
      .locator(".journals")
      .first()
      .evaluate((j) => {
        const band = j.closest<HTMLElement>(".ao-b")!;
        const before = getComputedStyle(j, "::before");
        return { last: band.dataset.band === "last", bottom: parseFloat(before.bottom), pad: parseFloat(getComputedStyle(band).paddingBottom) };
      });
    if (journals.last) expect(Math.round(-journals.bottom)).toBe(Math.round(journals.pad));
    const h = await heights(page);
    expect(h.doc - h.main).toBeLessThanOrEqual(1);
    // Blocks that take no room on the site take none here: the switched-off wall and the artwork viewer.
    await expect(frame(page).locator("#home-drawingwall")).toBeHidden();
    await expect(frame(page).locator("#home-viewer")).toBeHidden();
    await expect(page.locator(".ed-layer-section.is-hidden", { hasText: "Artwork viewer" })).toHaveCount(1);
  });

  test("the other frames are laid out like the site and end with the page, pictures too", async ({ page, request }) => {
    test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
    await resetDraft(request, password!);
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    await expect(frame(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".bd-frame.is-still canvas").first()).toBeAttached({ timeout: 30_000 });
    // Every frame is a standards-mode page (a bare iframe is in quirks mode: its body filled the frame, so it never got shorter).
    const frames = () =>
      page.evaluate(() =>
        [...document.querySelectorAll<HTMLIFrameElement>(".bd-frame iframe")].map((f) => {
          const d = f.contentDocument!;
          const main = d.getElementById("main");
          const still = f.closest(".bd-frame")!.querySelector("canvas");
          return { mode: d.compatMode, gap: main ? Math.round(f.offsetHeight - main.getBoundingClientRect().bottom) : 0, picture: still ? still.height - f.offsetHeight : 0 };
        }),
      );
    await expect.poll(async () => (await frames()).every((f) => f.mode === "CSS1Compat" && Math.abs(f.gap) <= 1 && Math.abs(f.picture) <= 1), { timeout: 30_000 }).toBe(true);
    // A frame's picture ends with the page too: its last rows are the footer's dark mat, not page colour.
    const bottoms = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLCanvasElement>(".bd-frame.is-still canvas")].map((c) => [...c.getContext("2d")!.getImageData(Math.floor(c.width / 2), c.height - 3, 1, 1).data].slice(0, 3)),
    );
    for (const [r, g] of bottoms) expect(r! < 120 && g! < 120).toBe(true);
  });

  test("a fixture at the bottom edge of the projects board shows in full, on the site and in the editor", async ({ page, request }) => {
    test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
    await resetDraft(request, password!);
    const site = await draftSite(request, password!);
    const home = site.pages.find((p: { id: string }) => p.id === "home");
    const block = home.sections.flatMap((s: { children: { type: string; content: Record<string, unknown> }[] }) => s.children).find((n: { type: string }) => n.type === "AoostProjects");
    block.content.fixtures = [{ image: "/art/clover-metal.png", x: 10, y: 100, width: 240 }];
    expect((await request.post("/api/editor/ops", { headers: bearer(password!), data: { ops: [{ op: "putPage", page: home }] } })).ok()).toBe(true);
    // Nothing paints over the fixture's lower half (the Journals' dark band covered it).
    const shows = (doc: import("@playwright/test").Locator) =>
      doc.evaluate(async (fx) => {
        const img = fx as HTMLImageElement;
        for (let i = 0; i < 50 && !(img.complete && img.naturalWidth); i++) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 400));
        const r = img.getBoundingClientRect();
        const journals = img.ownerDocument.querySelector(".journals")!.getBoundingClientRect();
        return Math.round(journals.top - 104 - r.bottom); // the dark band reaches 104px (--s9) above the Journals
      });
    await signIn(page, password!);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/preview/");
    expect(await shows(page.locator(".fixture").first())).toBeGreaterThanOrEqual(0);
    await page.goto("/admin/?page=home");
    await expect(frame(page).locator(".fixture").first()).toBeAttached({ timeout: 20_000 });
    expect(await shows(frame(page).locator(".fixture").first())).toBeGreaterThanOrEqual(0);
  });
});
