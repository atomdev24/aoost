import { expect, test, type Locator, type Page } from "@playwright/test";
import { onBoard } from "./helpers";

/**
 * Group follow-ups (public demo, no password): a picked group shows one box and resizes as one;
 * Layers has a row for the group; text parked on the empty board can be typed into there.
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");

async function tap(page: Page, el: Locator, shift = false) {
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

test.describe("group polish", () => {
  test.setTimeout(120_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("a picked group resizes as one, and Layers has a row for it", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await page.locator('.ed-tool[data-tool="frame"]').click();
    const canvas = doc(page).locator('section[data-kind="canvas"]').last();
    await expect(canvas).toBeVisible();
    const box = await onBoard(page, canvas);

    // Two rectangles, grouped.
    // The second sits below the first, clear of the first one's floating toolbar (above it).
    for (const [dx, dy] of [[20, 20], [60, 110]] as const) {
      await page.keyboard.press("Escape");
      await page.keyboard.press("r");
      await expect(page.locator(".ed-draw")).toBeVisible();
      await drag(page, { x: box.x + dx, y: box.y + dy }, { x: box.x + dx + 50, y: box.y + dy + 30 });
      await expect(page.locator(".ed-draw")).toHaveCount(0);
    }
    const shapes = canvas.locator(".shape-rectangle");
    await expect(shapes).toHaveCount(2);
    await page.keyboard.press("Escape");
    // Click one, Shift-click the other. Under load a press is sometimes lost (on main too), so the
    // whole pick starts again from nothing when the arrange bar doesn't come.
    const bar = page.getByRole("toolbar", { name: "Arrange layers" });
    await expect(async () => {
      await page.keyboard.press("Escape");
      await tap(page, shapes.nth(0));
      await page.waitForTimeout(500);
      await tap(page, shapes.nth(1), true);
      await expect(bar).toBeVisible({ timeout: 4_000 });
    }).toPass({ timeout: 30_000 });
    await bar.getByRole("button", { name: "Group" }).click();
    await expect(bar.getByRole("button", { name: "Ungroup" })).toBeVisible();

    // One box around the group, with its own handles; the members' handles are hidden.
    const groupBox = canvas.locator(".ed-group-box");
    await expect(groupBox).toBeVisible();
    await expect(groupBox).toHaveCSS("opacity", "1");
    await expect(canvas.locator(".n.ed-selected > .ed-h").first()).toBeHidden();
    const rect = (s: Locator) => s.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
    const a0 = await rect(shapes.nth(0));
    const b0 = await rect(shapes.nth(1));
    const g0 = await rect(groupBox);

    // Drag the group's bottom-right corner: both layers grow, and the gap between them grows too.
    const se = (await groupBox.locator('[data-ed-group-handle="se"]').boundingBox())!;
    await drag(page, { x: se.x + se.width / 2, y: se.y + se.height / 2 }, { x: se.x + se.width / 2 + 80, y: se.y + se.height / 2 + 50 });
    await expect.poll(async () => (await rect(shapes.nth(0))).w).toBeGreaterThan(a0.w * 1.2);
    const a1 = await rect(shapes.nth(0));
    const b1 = await rect(shapes.nth(1));
    const g1 = await rect(groupBox);
    expect(b1.w).toBeGreaterThan(b0.w * 1.2);
    expect(b1.x - a1.x).toBeGreaterThan((b0.x - a0.x) * 1.15);
    expect(b1.y - a1.y).toBeGreaterThan((b0.y - a0.y) * 1.2);
    // Each layer keeps its share of the group box.
    expect(Math.abs((b1.x - g1.x) / g1.w - (b0.x - g0.x) / g0.w)).toBeLessThan(0.03);
    expect(Math.abs((b1.y - g1.y) / g1.h - (b0.y - g0.y) / g0.h)).toBeLessThan(0.03);
    await page.waitForTimeout(500);
    await page.screenshot({ path: test.info().outputPath("group-resize.png") });

    // Layers: a row for the group; clicking it picks the whole group again.
    await page.keyboard.press("Escape");
    await expect(groupBox).toHaveCount(0);
    await page.keyboard.press("ControlOrMeta+Shift+L").catch(() => undefined);
    const layersBtn = page.getByRole("button", { name: /^Layers/ }).first();
    if (!(await page.locator(".ed-layers-panel").isVisible())) await layersBtn.click();
    const row = page.locator(".ed-layer-group").first();
    await expect(row).toBeVisible();
    await expect(row).toContainText("Group of 2");
    await row.locator(".ed-layer-name").click();
    await expect(bar).toBeVisible();
    await expect(bar).toContainText("2 layers");
    await expect(groupBox).toBeVisible();
  });

  test("text parked on the empty board can be typed into there", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    const refsBefore = await page.locator(".bd-ref").count();
    await page.keyboard.press("t");
    const bd = (await page.locator(".bd").boundingBox())!;
    let frame = (await page.locator("#preview-frame").boundingBox())!;
    if (frame.x - bd.x < 260) {
      await page.mouse.move(bd.x + bd.width / 2, bd.y + bd.height / 2);
      await page.mouse.wheel(-(300 - (frame.x - bd.x)), 0);
      await page.waitForTimeout(300);
      frame = (await page.locator("#preview-frame").boundingBox())!;
    }
    const bx = Math.max(bd.x + 20, frame.x - 240);
    await drag(page, { x: bx, y: 300 }, { x: bx + 160, y: 340 });
    await expect(page.locator(".bd-ref")).toHaveCount(refsBefore + 1);
    const parked = page.locator(".bd-ref").last();
    await expect(parked.locator(".bd-parked iframe")).toHaveCSS("visibility", "visible");

    await parked.dblclick();
    const box = page.getByRole("textbox", { name: "Words of the parked text" });
    await expect(box).toBeFocused();
    await page.keyboard.type("Board words");
    await page.keyboard.press("Enter");
    await expect(box).toHaveCount(0);
    await expect(parked.frameLocator("iframe").getByText("Board words")).toBeVisible();

    // Esc leaves the words as they were.
    await parked.dblclick();
    await page.keyboard.type("Not kept");
    await page.keyboard.press("Escape");
    await expect(parked.frameLocator("iframe").getByText("Board words")).toBeVisible();
    await expect(parked.frameLocator("iframe").getByText("Not kept")).toHaveCount(0);
  });
});
