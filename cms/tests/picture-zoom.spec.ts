import { expect, test, type Page } from "@playwright/test";
import { draftSite, editorPassword, mcpCall, onBoard, resetDraft, signIn } from "./helpers";

/**
 * The picture popover in the side panel: its Zoom slider zooms the picture into its focal point
 * (Free at 200%, on the size being edited), and the popover stays inside a short window, scrolling
 * inside instead of running off the bottom.
 */
const password = editorPassword();
const editable = (page: Page) => page.frameLocator("#preview-frame");
const inspector = (page: Page) => page.locator(".ed-inspector");

async function heroFrame(request: Parameters<typeof draftSite>[0]) {
  const home = (await draftSite(request, password!)).pages.find((p: { id: string }) => p.id === "home");
  for (const s of home.sections) for (const n of s.children) if (n.type === "AoostHero") return n.content.reel[0].frame;
  return undefined;
}

test.describe("picture zoom", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.setTimeout(90_000);
  test.afterAll(async ({ request }) => {
    await resetDraft(request, password!);
  });

  for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 420 }]) {
    test(`zooms the hero picture from the side panel (${viewport.width}×${viewport.height})`, async ({ page, request }) => {
      await page.setViewportSize(viewport);
      await resetDraft(request, password!);
      const r = await mcpCall(request, password!, "update_node", { page: "home", node_id: "home-hero-block", content: { reel: [{ src: "/art/hero.jpg", alt: "" }] } });
      expect(r.isError).toBeFalsy();
      await signIn(page, password!);
      // Never write to the live Supabase project.
      await page.context().route(/supabase\.co/, (route) => route.abort());
      await page.goto("/admin/");
      await page.evaluate(() => localStorage.clear());
      await page.goto("/admin/");
      await expect(editable(page).locator("[data-puck-component]").first()).toBeVisible();
      await page.keyboard.press("Escape");
      const b = await onBoard(page, editable(page).locator("#reel .hr-slide img").first());
      await page.mouse.click(b.x + b.width / 2, b.y + Math.min(b.height, 200) / 2);
      await inspector(page).locator('[class*="ArrayFieldItem-summary"]:visible', { hasText: "Hero" }).first().click();
      await inspector(page).getByRole("button", { name: /Open media options/ }).first().click();
      const pop = page.locator(".ed-mediapop");
      await expect(pop).toBeVisible();
      // Placed again once its picture has loaded: wholly inside the window.
      await expect.poll(async () => { const box = (await pop.boundingBox())!; return box.y >= 0 && box.y + box.height <= viewport.height; }).toBe(true);
      const slider = pop.getByRole("slider", { name: "Zoom" });
      await slider.scrollIntoViewIfNeeded();
      await slider.fill("2");
      await expect.poll(async () => (await heroFrame(request))?.desktop).toMatchObject({ fit: "free", zoom: 2 });
      await expect(pop.locator(".ed-range-value")).toHaveText("200%");
    });
  }
});
