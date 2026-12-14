import { expect, test } from "@playwright/test";
import { editorPassword, resetDraft, signIn } from "./helpers";
test.use({ viewport: { width: 1440, height: 900 } });
test("variant frames get pictures", async ({ page, request }) => {
  test.setTimeout(90000);
  await resetDraft(request, editorPassword()!);
  await signIn(page, editorPassword()!);
  await page.goto(`/admin/?page=sample`);
  await expect(page.frameLocator("#preview-frame").locator("main h1").first()).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator(".ed-switcher-btn").click();
  await page.getByRole("menuitem", { name: /New variant of/ }).click();
  await expect(page.locator(".ed-shell.is-variant")).toBeVisible();
  await page.getByRole("button", { name: "Fit all frames" }).click();
  await expect.poll(() => page.locator(".vr-frame.is-still .bd-still canvas").count(), { timeout: 20000 }).toBeGreaterThan(0);

  await page.screenshot({ path: test.info().outputPath("v.png") });
  // One click on another version's picture doesn't switch to it; its "Edit …" pill does.
  const still = page.locator(".vr-frame .bd-still").first();
  const box = (await still.boundingBox())!;
  await page.mouse.click(box.x + 20, box.y + 20);
  await page.waitForTimeout(800);
  await expect(page.locator(".ed-shell.is-variant")).toHaveCount(1);
  const pill = page.locator(".vr-frame .bd-edit-pill").first();
  await expect(pill).toContainText("Edit Sample");
  await pill.hover();
  await expect(pill).toHaveCSS("opacity", "1");
  await pill.click();
  await expect(page.locator(".ed-shell.is-variant")).toHaveCount(0);
});
