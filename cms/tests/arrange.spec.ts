import { expect, test, type Page } from "@playwright/test";
import { onBoard } from "./helpers";

/**
 * Arranging free-layout layers (public demo, no password needed): with several shapes picked, the
 * arrange bar aligns them; Group makes one click pick them all; ⌘] changes the stacking order;
 * on a phone the Add sheet's Draw tiles put a shape on the page.
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");

/** Click the middle of a shape by position (the shape's own element isn't a control). */
async function tap(page: Page, el: import("@playwright/test").Locator, shift = false) {
  const r = (await el.boundingBox())!;
  if (shift) await page.keyboard.down("Shift");
  await page.mouse.click(r.x + r.width / 2, r.y + r.height / 2);
  if (shift) await page.keyboard.up("Shift");
}

async function drag(page: Page, a: { x: number; y: number }, b: { x: number; y: number }) {
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 8 });
  await page.mouse.up();
}

test.describe("arrange", () => {
  test.setTimeout(120_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("align, group and order three shapes", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await page.locator('.ed-tool[data-tool="frame"]').click();
    const canvas = doc(page).locator('section[data-kind="canvas"]').last();
    await expect(canvas).toBeVisible();
    const box = await onBoard(page, canvas);

    // Three rectangles at different heights.
    for (const [dx, dy] of [[20, 20], [100, 50], [180, 30]] as const) {
      await page.keyboard.press("Escape");
      await page.keyboard.press("r");
      await expect(page.locator(".ed-draw")).toBeVisible();
      await drag(page, { x: box.x + dx, y: box.y + dy }, { x: box.x + dx + 50, y: box.y + dy + 30 });
      await expect(page.locator(".ed-draw")).toHaveCount(0);
    }
    const shapes = canvas.locator(".shape-rectangle");
    await expect(shapes).toHaveCount(3);
    const ids = await canvas.locator("[data-node-id]:has(.shape-rectangle)").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.nodeId!));

    // Pick all three: click, then shift-click.
    await page.keyboard.press("Escape");
    await tap(page, shapes.nth(0));
    await page.waitForTimeout(500);
    await tap(page, shapes.nth(1), true);
    await page.waitForTimeout(500);
    await tap(page, shapes.nth(2), true);
    const bar = page.getByRole("toolbar", { name: "Arrange layers" });
    await expect(bar).toBeVisible({ timeout: 10_000 });
    await expect(bar).toContainText("3 layers");

    // Align top: all three share a top edge.
    await bar.getByRole("button", { name: "Align top" }).click();
    await expect.poll(async () => new Set((await shapes.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top))))).size).toBe(1);

    // Group, then a click on one shape picks the group.
    await bar.getByRole("button", { name: "Group" }).click();
    await expect(bar.getByRole("button", { name: "Ungroup" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(bar).toHaveCount(0);
    await tap(page, shapes.nth(1));
    await expect(bar).toBeVisible();
    await expect(bar).toContainText("3 layers");

    // A second click on a member picks just that one; ⌘[ sends it backward.
    await page.waitForTimeout(400);
    await tap(page, shapes.nth(1));
    // (The bar also hides for a moment during any press, so wait past that.)
    await page.waitForTimeout(600);
    await expect(bar).toHaveCount(0);
    const order = () => canvas.locator("[data-node-id]:has(.shape-rectangle)").evaluateAll((els) => els.map((e) => (e as HTMLElement).dataset.nodeId!));
    const before = await order();
    // ⌘[ (Ctrl+[ elsewhere) sends it backward.
    await page.keyboard.press("ControlOrMeta+BracketLeft");
    await expect.poll(order).not.toEqual(before);
    // And the right-click menu has the same Order rows.
    const mid = await order();
    const r1 = (await shapes.nth(2).boundingBox())!;
    await page.mouse.click(r1.x + r1.width / 2, r1.y + r1.height / 2, { button: "right" });
    await page.getByRole("menuitem", { name: /^Order/ }).hover();
    await page.getByRole("menuitem", { name: /Send to back/ }).click();
    await expect.poll(order).not.toEqual(mid);
    expect((await order()).sort()).toEqual([...ids].sort());
  });

  test("Draw tiles in the phone Add sheet", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    const before = await doc(page).locator(".shape-rectangle").count();
    await page.locator(".ed-phone-tabs").getByRole("button", { name: "Add" }).click();
    const tile = page.locator(".ed-draw-tile", { hasText: "Rectangle" });
    await expect(tile).toBeVisible();
    await tile.click();
    await expect(tile).toBeHidden();
    await expect(doc(page).locator(".shape-rectangle")).toHaveCount(before + 1, { timeout: 10_000 });
  });
});
