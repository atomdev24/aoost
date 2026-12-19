import { expect, test, type Page } from "@playwright/test";
import { bearer, editorPassword, signIn } from "./helpers";

/**
 * 3D pose (EDITOR-POSE.md): the studio's 3D side at /admin/pose and from the Shapes switch. The
 * skull draws, dragging turns it, Lock stops that, Save keeps the view (saved on the server), the
 * line-art and sticker looks draw, a PNG with no background is see-through, and it fits a phone.
 * WebGL in cloud containers: run with Chrome's SwiftShader (EDITOR-SHAPES.md, shapes.spec.ts).
 */
const password = editorPassword();
test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");
test.use({ launchOptions: { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"], ...(process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : {}) } });

async function startFresh(page: Page) {
  const req = page.context().request;
  const cur = await (await req.get("/api/editor/poses", { headers: bearer(password!) })).json();
  const res = await req.put("/api/editor/poses", { headers: bearer(password!), data: { doc: { views: [] }, version: cur.version } });
  expect(res.ok()).toBe(true);
}
const saved = async (page: Page) => (await (await page.context().request.get("/api/editor/poses", { headers: bearer(password!) })).json()).doc.views as { name: string; model: string; turn: number; style: string }[];

/** How many distinct colours the preview shows (a drawn model has many; a blank frame one). */
async function drawn(page: Page) {
  return page.locator(".pose-preview canvas").evaluate((c: HTMLCanvasElement) => {
    const s = document.createElement("canvas");
    s.width = 48;
    s.height = 48;
    const ctx = s.getContext("2d")!;
    ctx.drawImage(c, 0, 0, 48, 48);
    const d = ctx.getImageData(0, 0, 48, 48).data;
    const colours = new Set<number>();
    for (let i = 0; i < d.length; i += 4) colours.add((d[i]! >> 4) * 4096 + (d[i + 1]! >> 4) * 256 + (d[i + 2]! >> 4) * 16 + (d[i + 3]! >> 4));
    return colours.size;
  });
}
const turn = async (page: Page) => Number((await page.getByLabel("Turn", { exact: true }).inputValue()).trim());

test("pose the skull, lock it, save the view, make a sticker", async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/pose");
  await expect(page.getByRole("heading", { name: "3D pose" })).toBeVisible();
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });
  await expect.poll(() => drawn(page)).toBeGreaterThan(10);

  // Drag to turn.
  const before = await turn(page);
  const box = (await page.locator(".pose-preview canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => turn(page)).not.toBe(before);

  // Locked: dragging does nothing, the turn sliders are off.
  await page.getByRole("button", { name: "Lock" }).click();
  const locked = await turn(page);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  expect(await turn(page)).toBe(locked);
  await expect(page.getByLabel("Turn", { exact: true })).toBeDisabled();

  // Save the view.
  await page.getByRole("button", { name: "Save view" }).click();
  await expect(page.getByText(/Saved as "Skull 1"/)).toBeVisible();
  await expect(page.locator(".shp-library li")).toHaveCount(1);
  await expect.poll(async () => (await saved(page)).map((v) => [v.model, v.turn])).toEqual([["skull", locked]]);

  // Line art, then a sticker: the saved view follows (it saves as you go).
  await page.getByRole("tab", { name: "Look" }).click();
  await page.locator(".pose-looks button", { hasText: "Ink" }).click();
  await expect.poll(async () => (await saved(page))[0]?.style).toBe("line");
  await expect.poll(() => drawn(page)).toBeGreaterThan(3);
  await page.locator(".pose-looks button", { hasText: "Sticker" }).click();
  await expect.poll(async () => (await saved(page))[0]?.style).toBe("flat");

  // The download: a PNG whose corners are see-through.
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const file = await (await download).path();
  const corner = await page.evaluate(async (bytes) => {
    const blob = new Blob([new Uint8Array(bytes)], { type: "image/png" });
    const bmp = await createImageBitmap(blob);
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0);
    return { alpha: ctx.getImageData(2, 2, 1, 1).data[3], w: bmp.width, middle: ctx.getImageData(bmp.width / 2, bmp.height / 2, 1, 1).data[3] };
  }, [...(await import("node:fs")).readFileSync(file!)]);
  expect(corner).toEqual({ alpha: 0, w: 2400, middle: 255 });
});

test("move the model: the Move switch, shift-drag, arrow keys and the sliders", async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, password!);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/pose");
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });
  const across = async () => Number(await page.getByLabel("Left / right", { exact: true }).inputValue());
  const upDown = async () => Number(await page.getByLabel("Up / down", { exact: true }).inputValue());
  const canvas = page.locator(".pose-preview canvas");
  const box = (await canvas.boundingBox())!;
  const drag = async (dx: number, dy: number, shift = false) => {
    if (shift) await page.keyboard.down("Shift");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, { steps: 4 });
    await page.mouse.up();
    if (shift) await page.keyboard.up("Shift");
  };

  // Move: a plain drag moves right and up, and doesn't turn.
  await page.getByRole("radio", { name: "Move" }).click();
  const turned = await turn(page);
  await drag(60, -40);
  await expect.poll(across).toBeGreaterThan(0.1);
  expect(await upDown()).toBeGreaterThan(0.1);
  expect(await turn(page)).toBe(turned);
  // Shift-drag turns while Move is on.
  await drag(60, 0, true);
  await expect.poll(() => turn(page)).not.toBe(turned);

  // Arrow keys nudge; one undo puts a run of presses back.
  await page.getByRole("button", { name: "Centre and fit" }).click();
  await canvas.focus();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(across).toBeCloseTo(-0.04, 3);
  await page.waitForTimeout(700);
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(across).toBe(0);

  // Zoomed in, the model can move further than half the frame.
  await page.getByRole("radio", { name: "Turn" }).click();
  await page.getByLabel("Zoom", { exact: true }).fill("3");
  await page.getByLabel("Left / right", { exact: true }).fill("2");
  await expect.poll(across).toBe(2);
  await expect.poll(() => drawn(page)).toBeGreaterThan(3);
});

test("several models, guides, a background picture and a shadow", async ({ page }) => {
  test.setTimeout(120_000);
  await signIn(page, password!);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/pose");
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });
  const slider = (name: string) => page.getByLabel(name, { exact: true });

  // Three skulls, each posed on its own.
  await page.getByRole("button", { name: "+ Add" }).click();
  await page.getByRole("button", { name: "+ Add" }).click();
  await expect(page.locator(".pose-object[role=radio]")).toHaveText(["Skull 1", "Skull 2", "Skull 3"]);
  await expect(page.locator(".pose-picked")).toHaveText("Skull 3");
  await slider("Turn").fill("90");
  await page.getByRole("radio", { name: "Skull 1" }).click();
  expect(Number(await slider("Turn").inputValue())).toBe(-30);
  // Tapping a model in the preview picks it (Skull 3 sits on the left).
  const box = (await page.locator(".pose-preview canvas").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.17, box.y + box.height * 0.55);
  await expect(page.locator(".pose-picked")).toHaveText("Skull 3");
  expect(Number(await slider("Turn").inputValue())).toBe(90);
  await page.getByRole("button", { name: "Remove Skull 3" }).click();
  await expect(page.locator(".pose-object[role=radio]")).toHaveCount(2);

  // Guides: on screen only, remembered on this device.
  await page.getByRole("button", { name: "Guides" }).click();
  await expect(page.locator(".pose-guides line")).toHaveCount(4);
  await page.getByRole("radio", { name: "Grid" }).click();
  expect(await page.locator(".pose-guides line").count()).toBeGreaterThan(10);
  await page.reload();
  await expect(page.locator(".pose-guides")).toBeVisible();
  await page.getByRole("button", { name: "Guides" }).click();
  await expect(page.locator(".pose-guides")).toHaveCount(0);
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });

  // A background picture, uploaded, then zoomed and dragged.
  await page.getByRole("tab", { name: "Scene" }).click();
  await page.getByRole("button", { name: "Add a background picture" }).click();
  await page.locator(".pose-pick input[type=file]").setInputFiles("../art/hero.jpg");
  await expect(page.locator(".pose-backdrop img")).toBeVisible({ timeout: 20_000 });
  await slider("Picture zoom").fill("2");
  await expect(page.getByRole("radio", { name: "Background" })).toHaveAttribute("aria-checked", "true");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 60, box.y + box.height / 2, { steps: 4 });
  await page.mouse.up();
  await expect.poll(async () => Number(await slider("Picture left / right").inputValue())).toBeLessThan(50);

  // A drop shadow; the PNG has the picture behind (no see-through corners).
  await page.locator(".shp-panel").getByRole("radio", { name: "Drop" }).click();
  await expect(slider("Distance")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PNG" }).click();
  const file = await (await download).path();
  const corner = await page.evaluate(async (bytes) => {
    const bmp = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: "image/png" }));
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0);
    const d = ctx.getImageData(2, 2, 1, 1).data;
    return { alpha: d[3], dark: d[0]! < 30 && d[1]! < 30 && d[2]! < 30 };
  }, [...(await import("node:fs")).readFileSync(file!)]);
  expect(corner).toEqual({ alpha: 255, dark: false });
});

test("a look for each model, order, light presets, a spekboom, and the other exports", async ({ page }) => {
  test.setTimeout(150_000);
  await signIn(page, password!);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/pose");
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });

  // Two models; the second becomes a spekboom in pink line art, the first stays metal.
  await page.getByRole("button", { name: "+ Add" }).click();
  await page.locator(".pose-models button", { hasText: /^Spekboom$/ }).click();
  await expect(page.locator(".pose-object[role=radio]")).toHaveText(["Skull", "Spekboom"]);
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });
  await page.getByRole("tab", { name: "Look" }).click();
  await page.getByRole("radio", { name: "Spekboom only" }).click();
  await page.locator(".pose-looks button", { hasText: "Neon" }).click();
  await expect(page.getByRole("radio", { name: "Line art" })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("radio", { name: "All models" }).click();
  await expect(page.getByRole("radio", { name: "Metal" })).toHaveAttribute("aria-checked", "true");
  await page.locator(".pose-lights button", { hasText: "Rim" }).click();
  expect(Number(await page.getByLabel("Rim light", { exact: true }).inputValue())).toBeCloseTo(0.9);

  // Back: the spekboom goes behind the skull (first in the list).
  await page.getByRole("tab", { name: "Pose" }).click();
  await page.getByRole("button", { name: "Send back" }).click();
  await expect(page.locator(".pose-object[role=radio]")).toHaveText(["Spekboom", "Skull"]);
  await page.getByRole("button", { name: "Line up" }).click();
  await page.getByRole("button", { name: "Space evenly" }).click();

  // More exports: a sticker sheet (A4 PNG) and the line art as an SVG.
  await page.getByRole("button", { name: "More…" }).click();
  const section = (n: number) => page.locator(".pose-more section").nth(n);
  await page.getByRole("radio", { name: "4", exact: true }).click();
  await page.getByRole("button", { name: "Make the sheet" }).click();
  await expect(section(1).getByRole("button", { name: /^Download/ })).toBeVisible({ timeout: 60_000 });
  let download = page.waitForEvent("download");
  await section(1).getByRole("button", { name: /^Download/ }).click();
  const sheet = (await import("node:fs")).readFileSync((await (await download).path())!);
  expect(sheet.readUInt32BE(16)).toBe(2480);
  await page.getByRole("button", { name: "Make the SVG" }).click();
  await expect(section(2).getByRole("button", { name: /^Download/ })).toBeVisible({ timeout: 60_000 });
  download = page.waitForEvent("download");
  await section(2).getByRole("button", { name: /^Download/ }).click();
  const svg = (await import("node:fs")).readFileSync((await (await download).path())!, "utf8");
  expect(svg).toMatch(/^<svg[^>]*viewBox/);
  expect((svg.match(/<path /g) ?? []).length).toBeGreaterThan(20);
});

test("the 3D side opens from the Shapes switch, and fits a phone", async ({ page }) => {
  test.setTimeout(90_000);
  await signIn(page, password!);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/shapes");
  await page.getByRole("tab", { name: "3D" }).click();
  await expect(page.getByRole("heading", { name: "3D pose" })).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/pose$/);
  await page.locator(".pose-models button", { hasText: "Clover" }).click();
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });
  await expect.poll(() => drawn(page)).toBeGreaterThan(10);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/pose");
  await expect(page.locator(".pose-loading")).toBeHidden({ timeout: 20_000 });
  await expect.poll(() => drawn(page)).toBeGreaterThan(10);
  const box = await page.locator(".pose-preview canvas").boundingBox();
  expect(box!.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
