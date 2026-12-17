import { expect, test, type Page } from "@playwright/test";
import { bearer, editorPassword, signIn } from "./helpers";

/**
 * Shapes (EDITOR-SHAPES.md): the studio at /admin/shapes and as the rail's Shapes sheet. A starting
 * point draws a picture, Save keeps it in the library (saved on the server), an opened shape saves
 * its changes as it goes, and it works on a phone.
 */
const password = editorPassword();
test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");

async function startFresh(page: Page) {
  const req = page.context().request;
  const cur = await (await req.get("/api/editor/shapes", { headers: bearer(password!) })).json();
  const res = await req.put("/api/editor/shapes", { headers: bearer(password!), data: { doc: { shapes: [] }, version: cur.version } });
  expect(res.ok()).toBe(true);
}
const saved = async (page: Page) => (await (await page.context().request.get("/api/editor/shapes", { headers: bearer(password!) })).json()).doc.shapes as { name: string; form: string; effects: { warp: number } }[];

/** The preview has drawn something (not one flat colour). */
async function drawn(page: Page) {
  return page.locator(".shp-preview canvas").evaluate((c: HTMLCanvasElement) => {
    const s = document.createElement("canvas");
    s.width = 40;
    s.height = 50;
    const ctx = s.getContext("2d")!;
    ctx.drawImage(c, 0, 0, 40, 50);
    const d = ctx.getImageData(0, 0, 40, 50).data;
    const colours = new Set<number>();
    for (let i = 0; i < d.length; i += 4) colours.add((d[i]! >> 4) * 256 + (d[i + 1]! >> 4) * 16 + (d[i + 2]! >> 4));
    return colours.size;
  });
}

test("make a shape, save it, change its effects", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/shapes");
  await expect(page.getByRole("heading", { name: "Shapes" })).toBeVisible();
  await page.locator(".shp-preset", { hasText: "Molecule" }).click();
  await expect.poll(() => drawn(page)).toBeGreaterThan(8);
  await page.locator(".shp-bar").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/Saved as "Branches 1"/)).toBeVisible();
  await expect(page.locator(".shp-library li")).toHaveCount(1);
  await expect.poll(async () => (await saved(page)).map((s) => s.form)).toEqual(["branches"]);
  // An opened shape saves as you go.
  await page.getByRole("tab", { name: "Effects" }).click();
  await page.getByLabel("Warp", { exact: true }).fill("0.5");
  await expect.poll(async () => (await saved(page))[0]?.effects.warp).toBe(0.5);
  await expect(page.getByRole("button", { name: "Make a copy" })).toBeVisible();
});

test("the Shapes sheet opens from the rail, and the studio fits a phone", async ({ page }) => {
  await signIn(page, password!);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/");
  await page.getByRole("button", { name: "Shapes" }).click();
  await expect(page.getByRole("dialog", { name: "Shapes" })).toBeVisible();
  await expect.poll(() => drawn(page)).toBeGreaterThan(8);
  await page.getByRole("button", { name: "Close shapes" }).click();
  await expect(page.getByRole("dialog", { name: "Shapes" })).toBeHidden();

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/shapes");
  await expect.poll(() => drawn(page)).toBeGreaterThan(8);
  const box = await page.locator(".shp-preview canvas").boundingBox();
  expect(box!.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
