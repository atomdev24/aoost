import { expect, test, type Page } from "@playwright/test";

/**
 * Names and controls (public demo, no password needed): short block names in Layers and the
 * inspector header, sections named after their first heading, theme colour pickers in Cards, and
 * parallax as a switch with a strength slider.
 */

// PW_CHROME: run with an installed Chrome where Playwright's own browser isn't available.
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

const doc = (page: Page) => page.frameLocator("#preview-frame");
const layers = (page: Page) => page.locator(".ed-layer-name");

test.describe("names and controls", () => {
  test.use({ viewport: { width: 1440, height: 900 } });
  test.setTimeout(90_000);
  test.beforeEach(async ({ request }) => {
    expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  });

  test("short names, heading-named sections, colour pickers and the parallax switch", async ({ page }) => {
    await page.goto("/demo/");
    await expect(doc(page).locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
    // Layers opens by default on a wide screen; open it if it isn't.
    await page.waitForTimeout(1500);
    if (!(await layers(page).count())) await page.locator(".ed-rail").getByRole("button", { name: "Layers", exact: true }).click();

    // No layer repeats a description after its name.
    await expect(layers(page).first()).toBeVisible();
    const names = await layers(page).locator("> span").allTextContents();
    expect(names.some((n) => /:\s/.test(n))).toBe(false);
    // Unnamed sections take their first heading instead of "Section N" where they have one.
    expect(names.filter((n) => /^Section \d+$/.test(n)).length).toBeLessThan(names.filter((n) => n).length);

    const cards = layers(page).filter({ has: page.locator("> span", { hasText: /^Cards$/ }) }).first();
    await expect(cards).toHaveAttribute("title", /A row of matching cards/);
    await cards.click();
    const head = page.locator(".ed-inspector-title");
    await expect(head.locator("strong")).toHaveText("Cards");
    await expect(head.locator("span")).toContainText("A row of matching cards");

    // Colour fields use the theme colour picker, not a bare text box.
    await expect(page.getByRole("button", { name: "Button colour: open colour picker" })).toBeVisible();

    // Parallax: a switch, then the strength appears.
    await page.getByRole("tab", { name: "Style" }).click();
    const sw = page.getByRole("switch", { name: "Parallax" });
    await sw.scrollIntoViewIfNeeded();
    await expect(sw).toHaveAttribute("aria-checked", "false");
    await expect(page.getByLabel("Parallax strength")).toHaveCount(0);
    await sw.click();
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await expect(page.getByLabel("Parallax strength")).toBeVisible();
  });
});
