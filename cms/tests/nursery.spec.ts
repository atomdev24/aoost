import { expect, test, type Page } from "@playwright/test";
import { clearArea, draftSite, editorPassword, onBoard, resetDraft, signIn } from "./helpers";

/** The nursery (/nursery) is a CMS page with the Nursery block, so its words are edited in the editor. */
const password = editorPassword();
const canvas = (page: Page) => page.frameLocator("#preview-frame");

test.describe("nursery on the site", () => {
  for (const size of [
    { name: "1440", width: 1440, height: 900 },
    { name: "390", width: 390, height: 844 },
  ]) {
    test(`shows the shelf, the labels from the page and its text (${size.name})`, async ({ page }) => {
      await page.setViewportSize({ width: size.width, height: size.height });
      await page.goto("/nursery");
      await expect(page.locator(".nursery-text h1")).toHaveText("nursery");
      await expect(page.locator(".nursery-text p")).toContainText("I love plants.");
      // the scene's script builds the labels from the page's words
      await expect(page.locator("#labels .label .nm")).toHaveText(["Spekboom", "Spekboom"], { timeout: 15_000 });
      await expect(page.locator("#labels .label .lt").first()).toHaveText("Portulacaria afra");
      await expect(page.locator("#stage")).toHaveCSS("background-image", /\/nursery\/plate_black_/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width);
    });
  }

  test("the old address with a slash still lands on it", async ({ page }) => {
    await page.goto("/nursery/");
    await expect(page).toHaveURL(/\/nursery\/?$/);
    await expect(page.locator(".nursery-text h1")).toHaveText("nursery");
  });
});

test.describe("nursery in the editor", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(90_000);

  test.beforeEach(async ({ page, request }) => {
    await resetDraft(request, password!);
    await signIn(page, password!);
  });
  test.afterAll(async ({ request }) => {
    await resetDraft(request, password!);
  });

  test("the title, text and plant names are fields in the inspector", async ({ page, request }) => {
    await page.goto("/admin/?page=nursery");
    const title = canvas(page).locator(".nursery-text h1");
    await expect(title).toHaveText("nursery");
    // the editor shows the resting render with the labels, no 3D
    await expect(canvas(page).locator("#stage.still .label .nm").first()).toHaveText("Spekboom");
    await page.keyboard.press("Escape");
    const b = await onBoard(page, title);
    const area = await clearArea(page);
    await page.mouse.click((Math.max(b.x, area.left) + Math.min(b.x + b.width, area.right)) / 2, (Math.max(b.y, area.top) + Math.min(b.y + b.height, area.bottom)) / 2);
    await expect(page.locator(".ed-inspector-title strong")).toContainText(/nursery/i);
    await page.locator('input[name="heading"]:visible').fill("plants");
    await page.locator('[class*="ArrayFieldItem-summary"]:visible', { hasText: "01 Spekboom" }).first().click();
    await page.locator('input[name="plants[0].status"]:visible').fill("gone");
    const block = async () => (await draftSite(request, password!)).pages.find((p: { id: string }) => p.id === "nursery").sections[0].children[0].content;
    await expect.poll(async () => (await block()).heading).toBe("plants");
    await expect.poll(async () => (await block()).plants[0].status).toBe("gone");
    await expect(title).toHaveText("plants");
    await expect(canvas(page).locator("#stage.still .st").first()).toHaveClass(/gone/);
    // the preview runs the real scene with the new words
    await page.goto("/preview/nursery");
    await expect(page.locator(".nursery-text h1")).toHaveText("plants");
    await expect(page.locator("#labels .label .st").first()).toHaveText("gone", { timeout: 15_000 });
  });
});
