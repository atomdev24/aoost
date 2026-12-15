import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { bearer, editorPassword, signIn } from "./helpers";

/**
 * Keeping the editor whole and reporting what goes wrong:
 * - a refresh after a deploy loads the new build (the page is never served stale from the cache);
 * - if part of the editor fails to load, it reloads itself once and notes why;
 * - "Report a problem" and the problem log are in the "…" menu, and a report carries the last 60 s, taken when it opens;
 * - Chrome starts with solid toolbars (its blur flickers while zooming); glass is a switch in the "…" menu.
 */
const password = editorPassword();
type Item = { kind: string; message: string; detail?: string };
const log = async (request: import("@playwright/test").APIRequestContext) => (await (await request.get("/api/editor/problems", { headers: bearer(password!) })).json()).items as Item[];

test.describe("editor diagnostics", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.use({ viewport: { width: 1512, height: 900 } });

  test("the editor's build file failing to load (an old build after a deploy): it reloads once, draws its toolbars, and notes it", async ({ page, request }) => {
    await request.delete("/api/editor/problems", { headers: bearer(password!) });
    await signIn(page, password!);
    let blocked = 0;
    await page.route(/\/admin\/assets\/index-[\w-]+\.js$/, (route) => (blocked++ === 0 ? route.fulfill({ status: 404, contentType: "text/html", body: "<!doctype html>gone" }) : route.continue()));
    await page.goto("/admin/?page=home");
    await expect(page.locator(".ed-island-right")).toBeVisible({ timeout: 20_000 });
    expect(blocked).toBeGreaterThanOrEqual(2);
    await expect.poll(async () => (await log(request)).some((p) => /build file failed to load/.test(p.message)), { timeout: 15_000 }).toBe(true);
  });

  test("the … menu has Report a problem and the log; a report carries what happened before it was opened", async ({ page, request }) => {
    await request.delete("/api/editor/problems", { headers: bearer(password!) });
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    await page.waitForSelector(".bd-frame-active iframe");
    // Some activity for the recording: a zoom.
    const bd = (await page.locator(".bd").boundingBox())!;
    await page.mouse.move(bd.x + bd.width / 2, bd.y + bd.height / 2);
    await page.keyboard.down("Control");
    for (let i = 0; i < 12; i++) await page.mouse.wheel(0, -6);
    await page.keyboard.up("Control");
    await page.waitForTimeout(500);

    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("menuitem", { name: "Report a problem…" }).click();
    await page.getByLabel("What happened?").fill("Toolbar blinked while zooming");
    await page.getByRole("button", { name: "Save report" }).click();
    await expect(page.getByText("Saved to the problem log")).toBeVisible();
    await expect.poll(async () => (await log(request)).find((p) => p.kind === "report")?.detail ?? "").toMatch(/Last 60 s/);
    const detail = (await log(request)).find((p) => p.kind === "report")!.detail!;
    expect(detail).toMatch(/board moving \(zoom/);
    expect(detail).toMatch(/Now: top bar left: shown/);
    // What the board's frames looked like (aoostDiag.problems()), so nobody has to ask.
    expect(detail).toMatch(/^Frames:/m);
    const text = await (await request.get("/api/editor/problems?format=text", { headers: bearer(password!) })).text();
    expect(text).toMatch(/Last 60 s/);

    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "More", exact: true }).click();
    await page.getByRole("menuitem", { name: "Problem log" }).click();
    await expect(page.getByRole("dialog", { name: "Problem log" })).toContainText("Toolbar blinked while zooming");
    await request.delete("/api/editor/problems", { headers: bearer(password!) });
  });

  test("aoostDiag measures the frames, and the … menu saves a diagnostic report with them", async ({ page }) => {
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    await page.waitForSelector(".bd-frame-active iframe");
    await page.waitForFunction(() => "aoostDiag" in window);
    const frames = await page.evaluate(() => (window as unknown as { aoostDiag: { frames(): { bp: string; mode: string; frameHeight: number; pageHeight: number }[] } }).aoostDiag.frames());
    expect(frames.length).toBeGreaterThan(0);
    for (const f of frames) {
      expect(f.frameHeight).toBeGreaterThan(0);
      expect(f.pageHeight).toBeGreaterThan(0);
    }
    expect(Array.isArray(await page.evaluate(() => (window as unknown as { aoostDiag: { problems(): string[] } }).aoostDiag.problems()))).toBe(true);
    const picture = await page.evaluate(() => (window as unknown as { aoostDiag: { picture(bp: string): Promise<string | null> } }).aoostDiag.picture("desktop"));
    expect(picture).toMatch(/^data:image\/png;base64,/);

    await page.getByRole("button", { name: "More", exact: true }).click();
    const download = page.waitForEvent("download");
    await page.getByRole("menuitem", { name: "Save a diagnostic report" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/^aoost-diagnostic-home-.*\.json$/);
    const report = JSON.parse(readFileSync(await file.path(), "utf8"));
    expect(report.kind).toBe("aoost-diagnostic-report");
    expect(report.page.id).toBe("home");
    expect(report.frames.length).toBe(frames.length);
    expect(report.context.page).toBe("home");
    expect(Array.isArray(report.problems)).toBe(true);
  });

  // Superseded by glass-style.spec.ts: since 27 Nov the toolbars start as liquid glass, with a choice in the "…" menu.
  test.fixme("Chrome starts with solid toolbars (its blur flickers while zooming); glass switches on, stays on after a reload, and back off", async ({ page }) => {
    await signIn(page, password!);
    await page.goto("/admin/?page=home");
    await page.waitForSelector(".ed-island-right");
    const blur = () => page.locator(".ed-island-right").evaluate((e) => getComputedStyle(e).backdropFilter);
    const glassItem = () => page.getByRole("menuitemcheckbox", { name: /Glass toolbars/ });
    expect(await blur()).toBe("none");
    await page.getByRole("button", { name: "More", exact: true }).click();
    await expect(glassItem()).toHaveAttribute("aria-checked", "false");
    await glassItem().click();
    await expect.poll(blur).toContain("blur");
    await page.reload();
    await page.waitForSelector(".ed-island-right");
    expect(await blur()).toContain("blur");
    await page.getByRole("button", { name: "More", exact: true }).click();
    await expect(glassItem()).toHaveAttribute("aria-checked", "true");
    await glassItem().click();
    await expect.poll(blur).toBe("none");
  });
});

test.describe("editor service worker", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test.use({ serviceWorkers: "allow", viewport: { width: 1512, height: 900 } });

  test("a stale page in the cache never wins over the live one (a refresh after a deploy loads the new build)", async ({ page }) => {
    await signIn(page, password!);
    await page.goto("/admin/");
    await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller), { timeout: 15_000 }).toBe(true);
    // Pretend an older build's page is what the cache holds.
    await page.evaluate(async () => {
      for (const k of await caches.keys()) if (k.startsWith("aoost-editor-") && k !== "aoost-editor-assets") await (await caches.open(k)).put("/admin/", new Response("<!doctype html><title>stale</title><p id=stale>old build</p>", { headers: { "Content-Type": "text/html" } }));
    });
    await page.reload();
    await expect(page.locator("#stale")).toHaveCount(0);
    await expect(page.locator(".ed-island-right")).toBeVisible({ timeout: 20_000 });
  });
});

test.describe("local test servers", () => {
  test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
  test("never publish, whatever credentials they have", async ({ request }) => {
    const res = await request.post("/api/editor/publish", { headers: bearer(password!), data: {} });
    expect(res.status()).toBe(403);
    expect((await res.json()).error).toMatch(/local test server/);
  });
});
