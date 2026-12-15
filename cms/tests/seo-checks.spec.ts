import { expect, test, type Page } from "@playwright/test";

/** The Publish sheet lists search and sharing checks for each changed page (public demo, no password). */
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");

for (const width of [1440, 390]) {
  test(`search and sharing in the Publish sheet at ${width}px`, async ({ page, request }) => {
    test.setTimeout(90_000);
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    // One change to publish on the open page.
    await page.locator('.ed-tool[data-tool="frame"]').click();
    await expect(page.locator(".ed-publish-n")).toBeVisible({ timeout: 20_000 });
    await page.setViewportSize({ width, height: width > 600 ? 900 : 844 });

    await page.locator(".ed-publish-btn").click();
    const sheet = page.getByRole("dialog", { name: "Publish details" });
    const list = sheet.getByRole("region", { name: "Search and sharing" });
    await expect(list).toBeVisible();
    await expect(list.locator('[data-check="seo-title"]')).toBeVisible();
    // The demo has no site address yet: the check says so and Fix opens Site → Theme.
    const address = list.locator('[data-check="seo-address"]');
    await expect(address).toHaveClass(/is-warn/);
    await page.screenshot({ path: test.info().outputPath(`seo-checks-${width}.png`) });
    await address.getByRole("button", { name: "Fix" }).click();
    await expect(page.getByRole("textbox", { name: "Site address" })).toBeVisible();
  });
}
