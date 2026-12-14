import { expect, test, type Page } from "@playwright/test";
import { onBoard } from "./helpers";

/**
 * Drawing on the board (public demo, no password needed): a rectangle dragged out in a free-layout
 * section lands there at the drawn size; a text box starts typing; an ellipse on empty board is
 * parked there, off the site.
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");
const zoom = (page: Page) => page.evaluate(() => Number(getComputedStyle(document.querySelector(".bd-world")!).getPropertyValue("--bd-zoom")) || 1);

async function drag(page: Page, a: { x: number; y: number }, b: { x: number; y: number }) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 10 });
  await page.mouse.up();
}

test.describe("drawing shapes and text", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(120_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("rectangle and text in a free-layout section, ellipse on the board", async ({ page }) => {
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });

    // A free-layout section to draw in (the Frame tool adds one after the selection).
    await page.locator('.ed-tool[data-tool="frame"]').click();
    const canvas = doc(page).locator('section[data-kind="canvas"]').last();
    await expect(canvas).toBeVisible();
    const box = await onBoard(page, canvas);

    // Rectangle: R, then drag 120 × 60 on-screen pixels.
    await page.keyboard.press("Escape");
    await page.keyboard.press("r");
    await expect(page.locator(".ed-draw")).toBeVisible();
    await expect(page.locator('.ed-tool[data-tool="rect"]')).toHaveAttribute("aria-pressed", "true");
    const a = { x: box.x + 30, y: box.y + 20 };
    await drag(page, a, { x: a.x + 120, y: a.y + 60 });
    await expect(page.locator(".ed-draw")).toHaveCount(0);
    const rect = canvas.locator(".shape-rectangle");
    await expect(rect).toBeVisible();
    const z = await zoom(page);
    const r = (await rect.boundingBox())!;
    expect(Math.abs(r.width - 120)).toBeLessThan(6 + 2 / z);
    expect(Math.abs(r.height - 60)).toBeLessThan(6 + 2 / z);
    expect(Math.abs(r.x - a.x)).toBeLessThan(6);
    await page.screenshot({ path: "test-results/draw-rect.png" });

    // Text: T, drag a box; it's typed into straight away.
    await page.keyboard.press("Escape");
    await page.keyboard.press("t");
    await drag(page, { x: a.x, y: a.y + 80 }, { x: a.x + 160, y: a.y + 100 });
    await expect(doc(page).locator("[data-rich-editing]").first()).toBeVisible({ timeout: 5_000 });
    await page.keyboard.type("Drawn words");
    await page.keyboard.press("Escape");
    await expect(canvas.getByText("Drawn words", { exact: true })).toBeVisible();
    await expect(canvas.getByText("Say something")).toHaveCount(0);

    // Ellipse on empty board (left of the frames): parked there, not on the page.
    await page.keyboard.press("Escape");
    const refsBefore = await page.locator(".bd-ref").count();
    await page.keyboard.press("o");
    // Make room left of the frames (a docked panel may sit at the window's left edge).
    const bd = (await page.locator(".bd").boundingBox())!;
    let frame = (await page.locator("#preview-frame").boundingBox())!;
    if (frame.x - bd.x < 260) {
      await page.mouse.move(bd.x + bd.width / 2, bd.y + bd.height / 2);
      await page.mouse.wheel(-(300 - (frame.x - bd.x)), 0);
      await page.waitForTimeout(300);
      frame = (await page.locator("#preview-frame").boundingBox())!;
    }
    const bx = Math.max(bd.x + 20, frame.x - 220);
    await drag(page, { x: bx, y: 300 }, { x: bx + 90, y: 390 });
    await expect(page.locator(".bd-ref")).toHaveCount(refsBefore + 1);
    await expect(doc(page).locator(".shape-ellipse")).toHaveCount(0);
    await expect(page.locator(".bd-parked iframe").last()).toHaveCSS("visibility", "visible");
    await page.waitForTimeout(500);
    await page.screenshot({ path: "test-results/draw-board.png" });
  });

  test("over a stacked section, the shape goes in like a dropped block, at the drawn width", async ({ page }) => {
    await page.goto("/demo/");
    const flow = doc(page).locator('section[data-kind="flow"]:has([data-node-id])').nth(1);
    await expect(flow).toBeVisible({ timeout: 20_000 });
    const before = await flow.locator(".shape-rectangle").count();
    const b = await onBoard(page, flow);
    await page.keyboard.press("r");
    await expect(page.locator(".ed-draw")).toBeVisible();
    const a = { x: b.x + b.width * 0.3, y: b.y + Math.min(b.height, 160) * 0.5 };
    await drag(page, a, { x: a.x + 80, y: a.y + 20 });
    await expect(flow.locator(".shape-rectangle")).toHaveCount(before + 1);
    const z = await zoom(page);
    const w = (await flow.locator(".shape-rectangle").last().boundingBox())!.width;
    expect(Math.abs(w - 80)).toBeLessThan(4 + 2 / z);
  });

  test("Esc puts a drawing tool down without drawing", async ({ page }) => {
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await page.locator('.ed-tool[data-tool="ellipse"]').click();
    await expect(page.locator(".ed-draw")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(".ed-draw")).toHaveCount(0);
    await expect(page.locator('.ed-tool[data-tool="select"]')).toHaveAttribute("aria-pressed", "true");
  });
});
