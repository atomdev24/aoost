import { expect, test, type Page } from "@playwright/test";
import { bearer, editorPassword, signIn } from "./helpers";

/**
 * The link-in-bio editor (EDITOR-LINK-IN-BIO.md): at /admin/links on its own and as the Links sheet
 * in the CMS; changes save as you go and show in the phone preview; publishing is refused on a
 * test server (it would commit to GitHub).
 */
const password = editorPassword();
test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");

const START = {
  profile: { name: "aoost", bio: "Things I make, when I get to them." },
  look: { mat: "light", accent: "blue" },
  socials: [{ network: "instagram", url: "https://www.instagram.com/" }],
  highlightFirst: true,
  items: [
    { id: "shop", kind: "link", title: "Prints", url: "https://example.com/prints", note: "New, 12 pieces" },
    { id: "work", kind: "heading", title: "Work" },
    { id: "site", kind: "link", title: "Website", url: "/" },
  ],
};

async function startFresh(page: Page) {
  const req = page.context().request;
  const cur = await (await req.get("/api/editor/links", { headers: bearer(password!) })).json();
  const res = await req.put("/api/editor/links", { headers: bearer(password!), data: { doc: START, version: cur.version } });
  expect(res.ok()).toBe(true);
}

const preview = (page: Page) => page.frameLocator(".lk-phone-frame");

test("edit on its own page: add a link, see it in the preview, and it stays after a reload", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/links");
  await expect(page.getByRole("heading", { name: "Link in bio" })).toBeVisible();
  await expect(preview(page).getByRole("link", { name: /Prints/ })).toBeVisible();

  await page.getByRole("button", { name: "+ Link" }).click();
  await page.locator(".lk-item.is-open").getByLabel("Title", { exact: true }).fill("Skull planter");
  await page.locator(".lk-item.is-open").getByLabel("Address", { exact: true }).fill("alexoostendurp.com/work");
  await page.locator(".lk-item.is-open").getByLabel("Address", { exact: true }).blur();
  await expect(preview(page).getByRole("link", { name: /Skull planter/ })).toBeVisible();
  // The new link went to the top, so it's the one that stands out now.
  await expect(preview(page).locator(".is-strong")).toContainText("Skull planter");
  await expect(page.locator(".lk-status")).toHaveText(/Saved, not published/, { timeout: 5000 });

  await page.screenshot({ path: "test-results/links-desktop.png" });

  await page.reload();
  await expect(page.locator(".lk-item-title").first()).toHaveText("Skull planter");
  const saved = await (await page.context().request.get("/api/editor/links", { headers: bearer(password!) })).json();
  expect(saved.doc.items[0]).toMatchObject({ title: "Skull planter", url: "https://alexoostendurp.com/work" });
  expect(saved.unpublished).toBe(true);

  // Hide it: gone from the preview, still in the list.
  await page.getByRole("button", { name: "Hide “Skull planter” from the page" }).click();
  await expect(preview(page).getByRole("link", { name: /Skull planter/ })).toHaveCount(0);
  await expect(page.locator(".lk-item-title").first()).toHaveText("Skull planter");

  // A test server never publishes.
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.locator(".lk-status")).toHaveText(/Publishing is off on a local test server/);
});

test("reorder by keyboard on the grip", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.goto("/admin/links");
  await page.getByRole("button", { name: /Move “Website”/ }).focus();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator(".lk-item-title").first()).toHaveText("Website");
  await expect(preview(page).locator(".lb-list li").first()).toContainText("Website");
});

test("a phone gets Edit and Preview as tabs", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/links");
  await expect(page.getByRole("tab", { name: "Edit" })).toHaveAttribute("aria-selected", "true");
  await expect(page.locator(".lk-preview")).toBeHidden();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: "test-results/links-phone-edit.png" });
  await page.getByRole("tab", { name: "Preview" }).click();
  await expect(preview(page).getByRole("link", { name: /Prints/ })).toBeVisible();
  await page.screenshot({ path: "test-results/links-phone-preview.png" });
});

test("opens from the CMS rail as a sheet, and Esc closes it", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/");
  await page.getByRole("button", { name: "Link in bio" }).click();
  await expect(page.getByRole("dialog", { name: "Link in bio" })).toBeVisible();
  await expect(preview(page).getByRole("link", { name: /Prints/ })).toBeVisible();
  await page.screenshot({ path: "test-results/links-in-cms.png" });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Link in bio" })).toHaveCount(0);
});

test("the API refuses a page that doesn't fit, and a save over someone else's", async ({ request }) => {
  const h = bearer(password!);
  const cur = await (await request.get("/api/editor/links", { headers: h })).json();
  const bad = await request.put("/api/editor/links", { headers: h, data: { doc: { ...START, items: [{ id: "x", kind: "link", title: "x", url: "javascript:alert(1)" }] }, version: cur.version } });
  expect(bad.status()).toBe(422);
  const ok = await request.put("/api/editor/links", { headers: h, data: { doc: START, version: cur.version } });
  expect(ok.ok()).toBe(true);
  const stale = await request.put("/api/editor/links", { headers: h, data: { doc: START, version: cur.version } });
  expect(stale.status()).toBe(409);
});

test("the demo editor has it too, with Aerobotics' links, and publishing only pretends", async ({ page }) => {
  await page.request.post("/demo/api/editor/demo/reset");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/demo/");
  await page.getByRole("button", { name: "Link in bio" }).click();
  await expect(page.getByRole("dialog", { name: "Link in bio" })).toBeVisible();
  // Set up like their Linktree: the classic theme, Nunito Sans, @Aerobotics.
  await expect(preview(page).getByRole("heading", { name: "@Aerobotics" })).toBeVisible();
  await expect(preview(page).locator("body")).toHaveCSS("font-family", /Nunito Sans/);
  await expect(page.getByRole("radio", { name: /^Aerobotics/ })).toHaveAttribute("aria-checked", "true");
  await expect(preview(page).getByRole("link", { name: /TrueFruit Grade/ })).toBeVisible();
  await expect(preview(page).getByRole("heading", { name: "Press" })).toBeVisible();
  await page.screenshot({ path: "test-results/links-demo.png" });
  await page.locator(".lk-item-main").filter({ hasText: "Aerobotics Blog" }).click();
  await page.locator(".lk-item.is-open").getByLabel("Title", { exact: true }).fill("The Aerobotics blog");
  await expect(page.locator(".lk-status")).toHaveText(/Saved, not published/, { timeout: 5000 });
  await page.getByRole("dialog", { name: "Link in bio" }).getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page.locator(".lk-status")).toHaveText("Live");
  await page.request.post("/demo/api/editor/demo/reset");
});

test("place a picture in its frame: show all of a logo, zoom, drag", async ({ page }) => {
  await page.request.post("/demo/api/editor/demo/reset");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/demo/");
  await page.getByRole("button", { name: "Link in bio" }).click();
  const avatar = preview(page).locator(".lb-avatar img");
  await page.getByRole("dialog", { name: "Link in bio" }).getByRole("button", { name: "Adjust" }).first().click();
  await page.locator(".lk-frame").getByRole("radio", { name: "Show all of it" }).click();
  await expect(avatar).toHaveAttribute("style", /object-fit:contain/);
  await page.locator(".lk-frame").getByRole("radio", { name: "Fill the frame" }).click();
  await page.locator(".lk-frame").getByRole("button", { name: "Zoom in" }).click();
  await expect(page.locator(".lk-zoom output")).toHaveText("110%");
  await expect(avatar).not.toHaveAttribute("style", /object-fit:contain/);
  await expect(avatar).toHaveAttribute("style", /scale\(1\.1\)/);
  const box = page.locator(".lk-frame-box");
  const b = (await box.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 30, b.y + b.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect(avatar).toHaveAttribute("style", /object-position:\d+(\.\d+)?% 50%/);
  await page.screenshot({ path: "test-results/links-frame.png" });
  await page.locator(".lk-frame").getByRole("button", { name: "Reset" }).click();
  await expect(page.locator(".lk-zoom output")).toHaveText("100%");
  await page.request.post("/demo/api/editor/demo/reset");
});

test("themes: pick one, then change its colour and font", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/links");
  await expect(page.getByRole("radio", { name: /^aoost, light mat/ })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: /^Aerobotics/ }).click();
  await expect(preview(page).getByRole("heading", { name: "@aoost" })).toBeVisible();
  await expect(preview(page).locator("body")).toHaveCSS("font-family", /Nunito Sans/);
  await expect(preview(page).getByRole("link", { name: /Prints/ })).toHaveCSS("background-color", "rgb(38, 88, 203)");

  await page.getByLabel("Buttons colour code").fill("#141516");
  await expect(preview(page).getByRole("link", { name: /Prints/ })).toHaveCSS("background-color", "rgb(20, 21, 22)");
  await expect(page.getByRole("radio", { name: /^Aerobotics/ })).toHaveAttribute("aria-checked", "false");
  await page.getByLabel("Font").selectOption("inter");
  await expect(preview(page).locator("body")).toHaveCSS("font-family", /Inter/);
  await page.screenshot({ path: "test-results/links-themes.png" });

  // Back to aoost's own: the mat controls come back, the content is untouched.
  await page.getByRole("radio", { name: /^aoost, dark mat/ }).click();
  await expect(page.getByRole("radiogroup", { name: "Accent" })).toBeVisible();
  await expect(preview(page).getByRole("link", { name: /Prints/ })).toBeVisible();
  await expect(page.locator(".lk-status")).toHaveText(/Saved, not published/, { timeout: 5000 });
  const saved = await (await page.context().request.get("/api/editor/links", { headers: bearer(password!) })).json();
  expect(saved.doc.look).toMatchObject({ theme: "mat", mat: "dark", accent: "neon" });
  expect(saved.doc.items).toHaveLength(3);
});
