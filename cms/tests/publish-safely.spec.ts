import { expect, test, type Page } from "@playwright/test";

/**
 * Publishing asks first (public demo, no password needed): the top-bar button opens the publish
 * sheet and nothing goes live until "Publish … now"; afterwards a toast offers Undo publish, which
 * puts the previous version back live and keeps the edits as unpublished changes.
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");

for (const width of [1440, 390]) {
  test.describe(`publish safely at ${width}px`, () => {
    test.use({ viewport: { width, height: width > 600 ? 900 : 844 } });
    test.setTimeout(90_000);
    test.beforeEach(async ({ request }) => {
      expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
    });

    test("the button opens the sheet; Publish now goes live; Undo publish keeps the edits", async ({ page }) => {
      const posts: string[] = [];
      page.on("request", (r) => r.method() === "POST" && r.url().endsWith("/api/editor/publish") && posts.push(r.postData() ?? ""));
      await page.goto("/demo/");
      await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });

      // One change to publish: a new free-layout section (the Frame tool is in the desktop toolbar).
      const size = page.viewportSize()!;
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.locator('.ed-tool[data-tool="frame"]').click();
      await expect(page.locator(".ed-publish-n")).toBeVisible({ timeout: 20_000 });
      await page.setViewportSize(size);

      const btn = page.locator(".ed-publish-btn");
      await expect(btn).toContainText("Publish…");
      await btn.click();
      const sheet = page.getByRole("dialog", { name: "Publish details" });
      await expect(sheet).toBeVisible();
      await page.waitForTimeout(500);
      expect(posts).toHaveLength(0);

      const now = sheet.getByRole("button", { name: /^Publish \d+ changes? now$/ });
      await expect(now).toBeEnabled({ timeout: 10_000 });
      await now.click();
      await expect(sheet).toBeHidden();
      const toast = page.locator(".ed-publish-toast");
      await expect(toast).toContainText("Published to the live site");
      expect(posts).toHaveLength(1);

      await toast.getByRole("button", { name: "Undo publish" }).click();
      await expect(toast).toBeHidden();
      await expect.poll(() => posts.length).toBe(2);
      expect(posts[1]).toContain("Undo publish");
      // The edits are back as unpublished changes.
      await expect(page.locator(".ed-publish-n")).toBeVisible({ timeout: 20_000 });
      // When the rebuild is done, a toast says so (the sheet with the details is closed by then).
      await expect(page.locator(".ed-publish-toast")).toContainText("Published.", { timeout: 45_000 });
    });
  });
}
