import { expect, test } from "@playwright/test";
import { editorPassword, mcpCall, resetDraft, signIn } from "./helpers";

/**
 * The hero on phones (Alex, 16 Dec 2026: phones are the main audience, and the wide skull render was
 * cut down to its jaw). Each artwork can carry a phone picture, shown under 600 px only, and the
 * hero's height is set apart for phones and bigger screens.
 */
const password = editorPassword();

test.describe("hero on phones", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.setTimeout(60_000);

  test("the phone picture shows on a phone only, and the phone height applies there only", async ({ browser, request }) => {
    await resetDraft(request, password!);
    const ok = await mcpCall(request, password!, "update_node", {
      node_id: "home-hero-block",
      content: { reel: [{ src: "/art/hero.jpg", alt: "", phoneSrc: "/art/flower-skull.png" }], heightPhone: "medium", artPan: "off", intro: "off" },
    });
    expect(ok.isError).toBeFalsy();

    const shown = async (width: number, height: number) => {
      const ctx = await browser.newContext({ viewport: { width, height } });
      const page = await ctx.newPage();
      await signIn(page, password!);
      await page.goto("/preview/");
      const img = page.locator(".hr-slide img").first();
      await expect.poll(() => img.evaluate((i: HTMLImageElement) => i.currentSrc), { timeout: 15_000 }).toMatch(/\.webp|\.png|\.jpg/);
      const out = {
        src: await img.evaluate((i: HTMLImageElement) => i.currentSrc),
        heroH: await page.locator("header.hero-rect").evaluate((e) => e.getBoundingClientRect().height),
        // The artwork still fills its slide: the <picture> takes no box.
        imgW: await img.evaluate((i) => i.getBoundingClientRect().width),
      };
      if (width < 600) await page.screenshot({ path: "test-results/hero-phone-390.png" });
      await ctx.close();
      return out;
    };
    const phone = await shown(390, 844);
    expect(phone.src).toContain("flower-skull");
    expect(phone.heroH).toBeCloseTo(Math.min(600, 844 * 0.56), -1);
    expect(phone.imgW).toBeGreaterThanOrEqual(390);
    const desk = await shown(1440, 900);
    expect(desk.src).toContain("hero");
    expect(desk.src).not.toContain("flower-skull");
    expect(desk.heroH).toBeCloseTo(Math.min(760, 900 * 0.72), -1);
    await resetDraft(request, password!);
  });
});
