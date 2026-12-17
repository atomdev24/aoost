import { expect, test, type Browser, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { draftSite, editorPassword, mcpCall, onBoard, resetDraft, signIn } from "./helpers";

/**
 * The try-outs (EDITOR-TRYOUTS.md): the radial menu (hold Q) and marks on blocks someone else
 * changed. Both can be turned off in the "…" menu.
 */
const password = editorPassword();
const shots = resolve(dirname(fileURLToPath(import.meta.url)), "../../docs/screenshots/editor-tryouts");
const canvas = (page: Page) => page.frameLocator("#preview-frame");
const sampleChildren = async (request: Parameters<typeof draftSite>[0]) => (await draftSite(request, password!)).pages.find((p: { id: string }) => p.id === "sample").sections[0].children.length as number;

async function open(browser: Browser, name: string, color: string) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  await signIn(page, password!);
  await page.goto("/admin/?page=sample");
  await page.evaluate(([n, c]) => localStorage.setItem("ed-comment-author", JSON.stringify({ name: n, color: c })), [name, color]);
  await page.reload();
  await expect(canvas(page).locator(".n-sample-title")).toBeVisible();
  await page.keyboard.press("Escape");
  return { ctx, page };
}

test.describe("try-outs", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.use({ viewport: { width: 1440, height: 900 } });
  test.beforeAll(() => mkdirSync(shots, { recursive: true }));
  test.beforeEach(async ({ request }) => {
    await resetDraft(request, password!);
  });
  test.afterAll(async ({ request }) => {
    await resetDraft(request, password!);
  });

  test("radial menu: hold Q, move to Duplicate, let go; a tap stays open until Esc; off in the … menu", async ({ page, request }) => {
    await signIn(page, password!);
    await page.goto("/admin/?page=sample");
    const title = canvas(page).locator(".n-sample-title");
    await expect(title).toBeVisible();
    const before = await sampleChildren(request);

    // With a block selected: the block ring, Duplicate at the top.
    const box = await onBoard(page, title);
    await page.mouse.click(box.x + 20, box.y + 10);
    await expect(page.locator(".ed-inspector")).toBeVisible();
    const at = { x: 720, y: 450 };
    await page.mouse.move(at.x, at.y);
    await page.keyboard.down("q");
    const ring = page.getByRole("menu", { name: "Quick actions for the selected block" });
    await expect(ring.getByRole("menuitem")).toHaveCount(8);
    await expect(ring.getByRole("menuitem", { name: "Duplicate" })).toBeVisible();
    await page.mouse.move(at.x, at.y - 60, { steps: 4 });
    await expect(ring.getByRole("menuitem", { name: "Duplicate" })).toHaveAttribute("data-active", "true");
    await page.waitForTimeout(200);
    await page.screenshot({ path: `${shots}/radial-block.png`, clip: { x: at.x - 260, y: at.y - 170, width: 520, height: 340 } });
    await page.keyboard.up("q");
    await expect(ring).toHaveCount(0);
    await expect.poll(() => sampleChildren(request)).toBe(before + 1);

    // A tap leaves it open; Esc closes it.
    await page.mouse.move(at.x, at.y);
    await page.keyboard.press("q");
    const tapped = page.getByRole("menu", { name: /^Quick actions/ });
    await expect(tapped.getByRole("menuitem")).toHaveCount(8);
    await page.waitForTimeout(400);
    await expect(tapped.getByRole("menuitem")).toHaveCount(8);
    await page.screenshot({ path: `${shots}/radial-tap.png`, clip: { x: at.x - 260, y: at.y - 170, width: 520, height: 340 } });
    await page.keyboard.press("Escape");
    await expect(tapped).toHaveCount(0);

    // Off in the … menu: Q does nothing.
    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("menuitemcheckbox", { name: "Radial menu (hold Q)" }).click();
    await page.keyboard.press("Escape");
    await page.mouse.move(at.x, at.y);
    await page.keyboard.press("q");
    await expect(page.locator(".ed-radial")).toHaveCount(0);
    await page.evaluate(() => localStorage.removeItem("aoost.tryouts"));
  });

  test("others' edits: Claude's and a teammate's changes keep a named mark until selected", async ({ browser, request }) => {
    const a = await open(browser, "Alex Oost", "#3B82F6");
    const b = await open(browser, "Sam Lee", "#E14B8A");
    await expect(a.page.locator(".ed-pres-face", { hasText: "SL" })).toBeVisible({ timeout: 10_000 });

    // Sam edits the title: Alex sees a mark with Sam's name on it.
    const bBox = await onBoard(b.page, canvas(b.page).locator(".n-sample-title"));
    await b.page.mouse.click(bBox.x + 20, bBox.y + 10);
    await b.page.locator("textarea:visible").first().fill("Changed by Sam.");
    await expect(canvas(a.page).locator(".n-sample-title")).toHaveText("Changed by Sam.", { timeout: 10_000 });
    await expect(canvas(a.page).locator(".n-sample-title[data-ed-edited='Sam Lee']")).toHaveCount(1);
    await expect(canvas(a.page).locator(".ed-edited-tag")).toContainText("Sam Lee · just now");
    // Sam's own editor doesn't mark Sam's edits.
    await expect(canvas(b.page).locator("[data-ed-edited]")).toHaveCount(0);

    // Claude changes another block through the connector: marked as Claude's.
    const page = (await draftSite(request, password!)).pages.find((p: { id: string }) => p.id === "sample");
    const other = page.sections[0].children.find((n: { id: string; type: string }) => n.type === "Text" && n.id !== "sample-title");
    if (other) {
      await mcpCall(request, password!, "update_node", { page: "sample", node_id: other.id, content: { text: "Changed by Claude." } });
      await expect(canvas(a.page).locator(`[data-node-id="${other.id}"][data-ed-edited='Claude']`)).toHaveCount(1, { timeout: 10_000 });
    }

    await a.page.screenshot({ path: `${shots}/others-edits.png` });

    // Alex selects the title: that mark goes, the other stays.
    const aBox = await onBoard(a.page, canvas(a.page).locator(".n-sample-title"));
    await a.page.mouse.click(aBox.x + 20, aBox.y + 10);
    await expect(canvas(a.page).locator(".n-sample-title[data-ed-edited]")).toHaveCount(0);
    if (other) await expect(canvas(a.page).locator("[data-ed-edited='Claude']")).toHaveCount(1);

    await a.ctx.close();
    await b.ctx.close();
  });
});
