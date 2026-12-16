import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { bearer, draftSite, editorPassword, onBoard, resetDraft, signIn } from "./helpers";

/**
 * A journal page's picture (16 Dec 2026): choosing a picture shows the page as the journal will,
 * and it can be moved, zoomed and cropped there. The sketchbook on the site shows the same crop.
 */
const password = editorPassword();
const canvas = (page: Page) => page.frameLocator("#preview-frame");
const shots = resolve(dirname(fileURLToPath(import.meta.url)), "../../docs/screenshots/journal-picture");

type Journal = { title: string; pages: Record<string, unknown>[] };

/** A wide 600×300 test picture (left half blue, right half orange), uploaded to the library. */
async function upload(page: Page) {
  return page.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 600;
    c.height = 300;
    const g = c.getContext("2d")!;
    g.fillStyle = "#2236F2";
    g.fillRect(0, 0, 300, 300);
    g.fillStyle = "#F28C22";
    g.fillRect(300, 0, 300, 300);
    g.fillStyle = "#fff";
    g.beginPath();
    g.arc(300, 150, 60, 0, Math.PI * 2);
    g.fill();
    const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
    const form = new FormData();
    form.set("file", new File([blob], "journal-test.png", { type: "image/png" }));
    form.set("width", "600");
    form.set("height", "300");
    return ((await (await fetch("/api/editor/media", { method: "POST", body: form })).json()) as { item: { url: string } }).item.url;
  });
}

/** The draft homepage's journals, and a way to change them. */
async function journals(request: APIRequestContext) {
  const home = (await draftSite(request, password!)).pages.find((p: { id: string }) => p.id === "home");
  for (const s of home.sections) for (const n of s.children) if (n.type === "AoostJournals") return { home, node: n, list: n.content.journals as Journal[] };
  throw new Error("no journals block");
}
async function setSecondJournalPages(request: APIRequestContext, pages: Record<string, unknown>[]) {
  const { home, node, list } = await journals(request);
  node.content.journals = list.map((j, i) => (i === 1 ? { ...j, pages } : j));
  const res = await request.post("/api/editor/ops", { headers: bearer(password!), data: { ops: [{ op: "putPage", page: home }] } });
  expect(res.ok()).toBe(true);
}

test.describe("journal page picture", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.afterAll(async ({ request }) => {
    await resetDraft(request, password!);
  });

  for (const vp of [
    { name: "desktop", width: 1440, height: 900 },
    { name: "390", width: 390, height: 844 },
  ]) {
    test(`preview, move, zoom and crop a taped photo (${vp.name})`, async ({ page, request }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await resetDraft(request, password!);
      await signIn(page, password!);
      await page.goto("/admin/?page=home");
      await expect(canvas(page).locator('.ao-b[data-ao="journals"]')).toBeAttached();
      const url = await upload(page);
      await setSecondJournalPages(request, [{ photo: url, note: "first light", date: "16 dec" }, {}]);
      await page.reload();
      await expect(canvas(page).locator('.ao-b[data-ao="journals"]')).toBeAttached();
      await page.keyboard.press("Escape");

      // select the shelf, open the second journal and its first page
      const b = await onBoard(page, canvas(page).locator('.ao-b[data-ao="journals"] .jr').nth(1));
      await page.mouse.click(b.x + b.width / 2, b.y + 20);
      const inspector = page.locator(".ed-inspector, .ed-sheet").first();
      await inspector.locator('[class*="ArrayFieldItem-summary"]:visible').nth(1).click();
      await inspector.locator('[class*="ArrayFieldItem-summary"]:visible', { hasText: "Page 1 · taped photo" }).click();

      // the page shows the photo taped above the note, in its own shape
      const preview = inspector.locator(".ed-jp");
      await expect(preview).toBeVisible();
      await expect(preview.locator(".ed-jp-own")).toBeVisible();
      await expect(preview.locator(".ed-jp-note")).toHaveText("first light");
      await expect(inspector.getByRole("button", { name: "Taped photo", exact: true })).toHaveAttribute("aria-pressed", "true");

      // crop it square, then zoom in and drag it: one value each, kept on the page
      await inspector.getByRole("button", { name: "Square", exact: true }).click();
      const fr = preview.locator(".ed-jp-fr");
      await expect(fr).toBeVisible();
      const box = (await fr.boundingBox())!;
      expect(Math.abs(box.width - box.height)).toBeLessThan(6); // rotated 2°, so the box is a little bigger
      await inspector.getByRole("slider", { name: "Zoom", exact: true }).fill("2");
      await fr.scrollIntoViewIfNeeded();
      const at = (await fr.boundingBox())!;
      await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
      await page.mouse.down();
      await page.mouse.move(at.x + at.width / 2 + 20, at.y + at.height / 2, { steps: 4 });
      await page.mouse.up();
      await expect
        .poll(async () => (await journals(request)).list[1]!.pages[0]!.crop as { shape?: string; zoom?: number; x?: number })
        .toMatchObject({ shape: "square", zoom: 2 });
      const crop = (await journals(request)).list[1]!.pages[0]!.crop as { x: number; y: number };
      expect(crop.x).toBeLessThan(50); // dragged right: more of the left (blue) half shows
      expect(crop.y).toBe(50);

      mkdirSync(shots, { recursive: true });
      await inspector.locator(".ed-jp").scrollIntoViewIfNeeded();
      if (vp.width >= 600) await page.screenshot({ path: resolve(shots, "editor-photo-1440.png") });

      // fill the page instead: the same picture, now covering the page
      await inspector.getByRole("button", { name: "Fill the page", exact: true }).click();
      await expect(preview.locator(".ed-jp-full img")).toBeVisible();
      await expect.poll(async () => (await journals(request)).list[1]!.pages[0]).toMatchObject({ image: url });
      expect((await journals(request)).list[1]!.pages[0]!.photo).toBeUndefined();

      // Reset clears the framing
      await inspector.getByRole("button", { name: "Reset", exact: true }).click();
      await expect.poll(async () => (await journals(request)).list[1]!.pages[0]!.crop).toBeUndefined();
    });
  }

  test("the sketchbook on the site shows the same crop", async ({ page, request }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await resetDraft(request, password!);
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    const url = await upload(page);
    await setSecondJournalPages(request, [
      { photo: url, note: "first light", crop: { shape: "square", zoom: 2, x: 30, y: 50 } },
      { image: url, crop: { zoom: 1.5, x: 80, y: 40 } },
      { photo: url, note: "as it is" },
      {},
    ]);
    await page.context().route(/supabase\.co|cdn\.jsdelivr\.net/, (route) => route.abort());
    await page.goto("/preview/");
    const book = page.locator("#jrShelf .jr:nth-child(2)");
    await book.scrollIntoViewIfNeeded();
    await book.click();
    const room = page.locator(".jv.jvr");
    await expect(room).toHaveClass(/on/);

    // page 1 (beside the inside cover): a square crop, zoomed 2× around 30% across
    const fr = room.locator(".pic.crop .pic-fr");
    await expect(fr).toHaveCount(1);
    await expect(fr).toHaveAttribute("style", "--ar:1");
    await expect(fr.locator("img")).toHaveAttribute("style", "object-position:30% 50%;transform:scale(2);transform-origin:30% 50%");
    await page.waitForTimeout(400);
    mkdirSync(shots, { recursive: true });
    await page.screenshot({ path: resolve(shots, "site-photo-1440.png") });
    // page 2: the picture fills the page, zoomed 1.5× around 80% 40%
    await page.keyboard.press("ArrowRight");
    await expect(room.locator(".jvr-leaf")).toHaveCount(0, { timeout: 3000 });
    await expect(room.locator("img.full")).toHaveAttribute("style", "object-position:80% 40%;transform:scale(1.5);transform-origin:80% 40%");
    await page.waitForTimeout(400);
    await page.screenshot({ path: resolve(shots, "site-full-1440.png") });
    // page 3 (beside it): no crop, the photo as before
    await expect(room.locator(".pic:not(.crop) img")).toHaveCount(1);
    await expect(room.locator(".pic:not(.crop) img")).not.toHaveAttribute("style", /.+/);
  });
});
