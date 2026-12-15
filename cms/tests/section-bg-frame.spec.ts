import { expect, test } from "@playwright/test";
import { clearArea, onBoard } from "./helpers";

/** A section's background picture moves inside the section on double-click and drag (public demo, no password needed). */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

test.describe("framing a section's background picture", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(120_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("double-click the background where there's no block, drag it, and only this size changes", async ({ page }) => {
    await page.goto("/demo/");
    const doc = page.frameLocator("#preview-frame");
    const sec = doc.locator("[data-section-id]:has(> .s-bg img)").first();
    await expect(sec).toBeVisible({ timeout: 20_000 });
    const img = sec.locator(":scope > .s-bg img");
    await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth), { timeout: 20_000 }).toBeGreaterThan(0);
    const before = await img.evaluate((el) => getComputedStyle(el).objectPosition);

    // Spots on the background with no block over it, as shares of the section's box.
    const spots = await sec.evaluate((s) => {
      const r = s.getBoundingClientRect();
      const out: { fx: number; fy: number }[] = [];
      for (let fy = 0.04; fy < 0.6; fy += 0.04)
        for (let fx = 0.04; fx < 0.96; fx += 0.04) {
          const el = s.ownerDocument.elementFromPoint(r.left + fx * r.width, r.top + fy * r.height);
          if (el && !el.closest("[data-node-id]") && el.closest("[data-section-id]") === s) out.push({ fx, fy });
        }
      return out;
    });
    expect(spots.length).toBeGreaterThan(0);
    const b = await onBoard(page, sec);
    // The first spot that's on screen, clear of the panels.
    const area = await clearArea(page);
    const spot = spots.map((p) => ({ x: b.x + p.fx * b.width, y: b.y + p.fy * b.height })).find((p) => p.x > area.left && p.x < area.right && p.y > area.top && p.y < area.bottom);
    expect(spot).toBeTruthy();
    const px = spot!.x, py = spot!.y;
    await page.mouse.dblclick(px, py);
    await expect(page.locator(".ed-adjust-hit")).toBeVisible();

    const h = (await page.locator(".ed-adjust-frame").boundingBox())!;
    const cx = h.x + h.width / 2, cy = h.y + Math.min(h.height, 300) / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 40, cy + 40, { steps: 8 });
    await page.mouse.up();
    await page.keyboard.press("Escape");
    await expect(page.locator(".ed-adjust-hit")).toHaveCount(0);
    await expect.poll(() => img.evaluate((el) => getComputedStyle(el).objectPosition)).not.toBe(before);

    // The phone frame (a live copy) keeps its picture where it was.
    const phone = page.frameLocator('iframe.bd-live[data-bp="mobile"]').locator("[data-section-id]:has(> .s-bg img), section.s:has(> .s-bg img)").first().locator(":scope > .s-bg img");
    if (await phone.count()) expect(await phone.evaluate((el) => getComputedStyle(el).objectPosition)).toBe(before);
    await page.screenshot({ path: "test-results/section-bg-frame.png" });
  });
});
