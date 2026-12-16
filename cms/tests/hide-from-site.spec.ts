import { expect, test } from "@playwright/test";
import { editorPassword, resetDraft, signIn } from "./helpers";

/**
 * A section can come off the site on every size and go back later (Alex, 15 Dec 2026: hide the
 * Rodeo for now). Right-click it in Layers → Hide from the site; Layers marks it "Off the site";
 * the same menu shows it again. Hidden on one size only, Layers names the sizes it still shows on. Also: the board's frames show motion where it ends, so a fade-in
 * (the playlists record) isn't held invisible.
 */
const password = editorPassword();

test.describe("hide a section from the site", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.use({ viewport: { width: 1512, height: 900 } });
  test.setTimeout(90_000);

  test("Rodeo: off the site, shown again, hidden on Desktop only, then off the site again", async ({ page, request }) => {
    await resetDraft(request, password!);
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    await page.waitForSelector(".bd-frame-active iframe");
    const rodeo = page.locator(".ed-layer-section", { hasText: "Rodeo" });
    if (!(await rodeo.isVisible())) await page.getByRole("button", { name: "Layers", exact: true }).first().click();
    const onPreview = async (n: number) => {
      const preview = await page.context().newPage();
      await expect.poll(async () => {
        await preview.goto("/preview/");
        return preview.locator("#home-rodeo").count();
      }, { timeout: 20_000 }).toBe(n);
      // The rest of the page is still there.
      await expect(preview.locator("#home-playlistband")).toHaveCount(1);
      await preview.close();
    };

    // Published off the site (Alex, 16 Dec 2026: it still showed on phones when hidden on Desktop only).
    await expect(rodeo).toContainText("Off the site");
    await expect(rodeo).toHaveClass(/is-hidden/);
    await onPreview(0);

    await rodeo.click({ button: "right" });
    await page.getByRole("menuitem", { name: "Show on the site" }).click();
    await expect(rodeo).not.toContainText("Off the site");
    await onPreview(1);

    // Hiding on one size says where it still shows, so it isn't mistaken for off the site.
    await rodeo.click({ button: "right" });
    await page.getByRole("menuitem", { name: "Hide on Desktop only" }).click();
    await expect(rodeo).toContainText("Mobile, Tablet only");
    await onPreview(1);

    await rodeo.click({ button: "right" });
    await page.getByRole("menuitem", { name: "Hide from the site" }).click();
    await expect(rodeo).toContainText("Off the site");
    await onPreview(0);
    await resetDraft(request, password!);
  });

  test("the playlists record shows in the board's frames (motion paused where it ends)", async ({ page }) => {
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    await page.waitForSelector(".bd-frame-active iframe");
    const sleeve = page.frameLocator("#preview-frame").locator(".pl-sleeve").first();
    await expect.poll(() => sleeve.evaluate((e) => getComputedStyle(e).opacity), { timeout: 20_000 }).toBe("1");
  });
});
