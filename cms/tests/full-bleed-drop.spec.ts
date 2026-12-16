import { expect, test } from "@playwright/test";

/**
 * A full-width band dragged from Insert onto a section (public demo, no password): it gets a
 * section of its own there and stretches edge to edge, like a click in Insert, instead of sitting
 * to the left inside the section it was dropped on with a gap on the right.
 */
if (process.env.PW_CHROME) test.use({ launchOptions: { executablePath: process.env.PW_CHROME } });

test("a band dragged onto a section stretches edge to edge", async ({ page, request }) => {
  test.setTimeout(120_000);
  expect((await request.post("/demo/api/editor/demo/reset")).ok()).toBe(true);
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/demo/");
  const doc = page.frameLocator("#preview-frame");
  await expect(doc.locator("[data-section-id]").first()).toBeVisible({ timeout: 20_000 });
  const before = await doc.locator(`[data-type="AeroCta"] .ab-full`).count();

  await page.locator(".ed-rail").getByRole("button", { name: "Insert", exact: true }).click();
  await page.getByRole("tab", { name: "Brand" }).click();
  const card = page.locator('[data-insert-type="AeroCta"]').first();
  await card.scrollIntoViewIfNeeded();
  const c = (await card.boundingBox())!;
  // A section with ordinary blocks in it (padded, not a band of its own).
  const target = doc.locator('section[data-kind="flow"]:has(> .si > .n .ed-text, > .si > .n p)').nth(1);
  const t = (await target.boundingBox())!;
  await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
  await page.mouse.down();
  await page.mouse.move(c.x + c.width / 2 + 40, c.y + c.height / 2, { steps: 6 });
  await page.mouse.move(t.x + t.width / 2, t.y + Math.min(t.height / 2, 120), { steps: 25 });
  await page.waitForTimeout(500);
  await page.mouse.up();

  const band = doc.locator(`[data-type="AeroCta"] .ab-full`);
  await expect(band).toHaveCount(before + 1, { timeout: 10_000 });
  // The new band spans the whole page width, and its section is its own (one block, no padding).
  await expect
    .poll(async () =>
      band.evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return Math.abs(r.left) < 2 && Math.abs(r.width - document.documentElement.clientWidth) < 2;
        }),
      ),
    )
    .toEqual(Array(before + 1).fill(true));
  const own = await band.evaluateAll((els) => els.map((el) => el.closest("[data-section-id]")!.querySelectorAll(":scope > .si > .n").length));
  expect(own.every((n) => n === 1)).toBe(true);
});
