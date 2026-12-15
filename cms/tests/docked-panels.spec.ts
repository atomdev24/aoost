import { expect, test, type Page } from "@playwright/test";

/**
 * Docked panels and quieter marks (public demo, no password needed): panels are docked by default
 * (Floating stays a choice); orange screen-size edit outlines in the Mobile frame show only while
 * the pointer is over that frame.
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");
const mobile = (page: Page) => page.frameLocator('iframe.bd-live[data-bp="mobile"]');
const outline = (page: Page) =>
  mobile(page)
    .locator("[data-ed-over]:not(section)")
    .first()
    .evaluate((el) => getComputedStyle(el).outlineStyle);

test.describe("docked panels and edit outlines", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(90_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("docked by default; edit outlines on hover", async ({ page }) => {
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("html")).toHaveClass(/ed-docked/);

    // The demo has phone-only edits: outlined only while the pointer is over the Mobile frame.
    await expect(mobile(page).locator("[data-ed-over]:not(section)").first()).toBeAttached({ timeout: 20_000 });
    await page.mouse.move(5, 450);
    await expect.poll(() => outline(page)).toBe("none");
    const f = (await page.locator('iframe.bd-live[data-bp="mobile"]').boundingBox())!;
    await page.mouse.move(f.x + f.width / 2, f.y + Math.min(f.height / 2, 300));
    await expect.poll(() => outline(page)).toBe("solid");
  });

  test("Floating is still a choice", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("aoost.panels", "floating"));
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator("html")).not.toHaveClass(/ed-docked/);
  });
});
