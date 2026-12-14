import { expect, test, type Page } from "@playwright/test";
import { onBoard } from "./helpers";

/**
 * Framing pictures inside any block (autoFrames): in the public demo, start a page from the
 * "Home, product-led" template, double-click a photo card in the hero and drag it; then do the
 * same with a block's top-level picture and check its inspector row shows the framing.
 */
const editable = (page: Page) => page.frameLocator("#preview-frame");
const pos = (page: Page, sel: string) => editable(page).locator(sel).first().evaluate((el) => getComputedStyle(el).objectPosition);

async function adjust(page: Page, sel: string, tag: RegExp, dx: number) {
  const img = editable(page).locator(sel).first();
  await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth), { timeout: 20_000 }).toBeGreaterThan(0);
  const b = await onBoard(page, img);
  await page.mouse.dblclick(b.x + b.width / 2, b.y + Math.min(b.height, 160) / 2);
  await expect(page.locator(".ed-adjust-hit")).toBeVisible();
  await expect(page.locator(".ed-adjust-tag")).toContainText(tag);
  // (Pan to it with onBoard, never scrollIntoView: that scrolls the board's own box out from under the overlay.)
  const h = (await page.locator(".ed-adjust-frame").boundingBox())!;
  const cx = h.x + h.width / 2, cy = h.y + h.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + dx, cy, { steps: 8 });
  await page.mouse.up();
  await page.waitForTimeout(300);
  await page.keyboard.press("Escape");
  await expect(page.locator(".ed-adjust-hit")).toHaveCount(0);
}

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

test.describe("framing pictures in any block", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(120_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("a photo card in a list and a block's own picture move inside their frames", async ({ page }) => {
    await page.goto("/demo/");
    await page.getByRole("button", { name: "Templates", exact: true }).click();
    const card = page.locator(".ed-tpl-card", { hasText: "Home, product-led" });
    await expect(card).toBeVisible({ timeout: 20_000 });
    await card.getByRole("button", { name: "New page" }).click();
    await expect(editable(page).getByText("Fruit size and quality data")).toBeVisible({ timeout: 20_000 });

    // A picture in a list (the hero's first photo card).
    const CARD = '[data-pic="paths.0.image"]';
    expect(await pos(page, CARD)).toBe("50% 50%");
    await adjust(page, CARD, /Image, item 1/, -60);
    await expect.poll(() => pos(page, CARD)).not.toBe("50% 50%");
    expect(await pos(page, '[data-pic="paths.1.image"]')).toBe("50% 50%");
    await page.screenshot({ path: "test-results/auto-frames-card.png" });

    // A block's own picture (the photo in the middle of the integrations ring), and its inspector row.
    const RING = '.abj [data-pic="image"]';
    await adjust(page, RING, /· Image ·/, 50);
    await expect.poll(() => pos(page, RING)).not.toBe("50% 50%");
    await expect(page.locator(".ed-inspector .ed-mediarow-fit").first()).toBeVisible();
    await page.screenshot({ path: "test-results/auto-frames-ring.png" });
  });
});
