import { expect, test, type Page } from "@playwright/test";

/**
 * Board chrome (public demo, no password needed): frame names stay below the top bar and the demo
 * pill when the board is panned; ⇧2 zooms to the selection; the draft pill shows just the count.
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");
const zoom = (page: Page) => page.evaluate(() => Number(getComputedStyle(document.querySelector(".bd-world")!).getPropertyValue("--bd-zoom")) || 1);
const chromeBottom = (page: Page) =>
  page.evaluate(() => Math.max(...[document.querySelector(".ed-top"), document.getElementById("ed-dock-top")].map((el) => el?.getBoundingClientRect().bottom ?? 0)));

test.describe("board chrome", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(90_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("labels stay clear of the chrome, ⇧2 zooms to the selection, the pill shows the count", async ({ page }) => {
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".ed-demo-strip")).toContainText(/^Demo · /);
    await expect(page.locator(".ed-demo-strip")).not.toContainText("are off");

    // Scroll the board down a long way: the frame names hold below the chrome.
    const board = page.locator(".bd");
    const b = (await board.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    for (let i = 0; i < 2; i++) await page.mouse.wheel(0, 200);
    await page.waitForTimeout(400);
    const safe = await chromeBottom(page);
    for (const label of await page.locator(".bd-label").all()) {
      const r = (await label.boundingBox())!;
      expect(r.y).toBeGreaterThanOrEqual(safe - 1);
    }

    // ⇧2 zooms in on the selected block.
    const before = await zoom(page);
    // Select from Layers (the block may be off screen after the scroll).
    await page.locator(".ed-layer-child .ed-layer-name").nth(1).click();
    await expect(page.getByRole("button", { name: "Zoom to the selection" })).toBeVisible();
    await page.keyboard.press("Shift+Digit2");
    await expect.poll(() => zoom(page)).toBeGreaterThan(before);

    // An edit: the pill reads "1 change", not "Draft · 1 change".
    await page.locator('.ed-tool[data-tool="frame"]').click();
    await expect(page.locator(".ed-statechip-text")).toHaveText(/^\d+ changes?$/, { timeout: 20_000 });
  });
});
