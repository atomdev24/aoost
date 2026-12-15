import { expect, test, type Page } from "@playwright/test";
import { bearer, editorPassword, signIn } from "./helpers";

/**
 * Staff cards (EDITOR-STAFF-CARDS.md): at /admin/cards on its own and as the Cards sheet in the
 * CMS; a new person's address follows their name; a half-typed phone number doesn't block saving;
 * the preview shows the card; publishing is refused on a test server.
 */
const password = editorPassword();
test.skip(!password, "needs EDITOR_PASSWORD in .dev.vars");

const START = { look: { theme: "mat", mat: "light", accent: "blue", font: "lexend" }, company: "Aerobotics", people: [] };

async function startFresh(page: Page) {
  const req = page.context().request;
  const cur = await (await req.get("/api/editor/cards", { headers: bearer(password!) })).json();
  const res = await req.put("/api/editor/cards", { headers: bearer(password!), data: { doc: START, version: cur.version } });
  expect(res.ok()).toBe(true);
}

const preview = (page: Page) => page.frameLocator(".lk-phone-frame");

test("add a person: the address follows the name, fields save, the preview shows the card", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/cards");
  await expect(page.getByRole("heading", { name: "Staff cards" })).toBeVisible();
  await page.getByRole("button", { name: "+ Person" }).click();
  const name = page.getByLabel("Name", { exact: true });
  await name.fill("Sam Example");
  await expect(page.getByRole("button", { name: /Sam Example.*\/card\/sam-example/ })).toBeVisible();
  await page.getByLabel("Phone").fill("+27 82");
  await expect(page.getByText("Write it with the country code")).toBeVisible();
  await page.getByLabel("Job title").fill("Head of Design");
  await expect(page.locator(".lk-status")).toHaveText(/Saved|Unpublished/);
  await page.getByLabel("Phone").fill("+27 82 000 0000");
  await expect(preview(page).getByRole("heading", { name: "Sam Example" })).toBeVisible();
  await expect(preview(page).getByRole("link", { name: /Call/ })).toHaveAttribute("href", "tel:+27820000000");
  await expect(preview(page).getByRole("link", { name: /Save contact/ })).toHaveAttribute("href", "/card/sam-example.vcf");
  await expect(page.locator(".cd-qr-img svg")).toBeVisible();
  // Saved on the server.
  await expect
    .poll(async () => (await (await page.context().request.get("/api/editor/cards", { headers: bearer(password!) })).json()).doc.people[0]?.phone)
    .toBe("+27 82 000 0000");
  await page.reload();
  await expect(page.getByRole("button", { name: /Sam Example/ })).toBeVisible();
});

test("phones: Edit and Preview tabs at 390 with no sideways scroll", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/cards");
  await page.getByRole("button", { name: "+ Person" }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole("tab", { name: "Preview" }).click();
  await expect(preview(page).getByRole("heading", { name: "New person" })).toBeVisible();
});

test("the CMS rail opens the Cards sheet, Esc closes it", async ({ page }) => {
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/");
  await page.getByRole("button", { name: "Staff cards" }).click();
  await expect(page.getByRole("dialog", { name: "Staff cards" })).toBeVisible();
  // Wait for the cards to load (the board behind is still settling before that).
  await expect(page.getByRole("button", { name: "+ Person" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Staff cards" })).toBeHidden();
});

test("the API refuses a taken address, and publishing on a test server", async ({ request }) => {
  const cur = await (await request.get("/api/editor/cards", { headers: bearer(password!) })).json();
  const two = { ...START, people: [{ id: "a", slug: "sam", name: "A" }, { id: "b", slug: "sam", name: "B" }] };
  const bad = await request.put("/api/editor/cards", { headers: bearer(password!), data: { doc: two, version: cur.version } });
  expect(bad.status()).toBe(422);
  const pub = await request.post("/api/editor/cards/publish", { headers: bearer(password!) });
  expect(pub.ok()).toBe(false);
});

test("the demo has a shareable Aerobotics sample card, with its contact file", async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/card/aerobotics");
  await expect(page.getByRole("heading", { name: "Aerobotics" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Save contact/ })).toHaveAttribute("href", "/demo/card/aerobotics.vcf");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const vcf = await request.get("/demo/card/aerobotics.vcf");
  expect(await vcf.text()).toContain("FN:Aerobotics");
  expect((await request.get("/demo/card/nobody")).status()).toBe(404);
});

test("Write to NFC sticker is in the editor only, never on the public card", async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { NDEFReader: unknown }).NDEFReader = class {
      write() {
        return Promise.reject(Object.assign(new Error("no"), { name: "NotSupportedError" }));
      }
    };
  });
  await page.goto("/demo/card/aerobotics");
  await page.click(".cd-share summary");
  await expect(page.getByText("NFC")).toHaveCount(0);
  await signIn(page, password!);
  await startFresh(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin/cards");
  await page.getByRole("button", { name: "+ Person" }).click();
  // Not live yet: the button waits for Publish.
  await expect(page.getByRole("button", { name: "Write to NFC sticker" })).toBeDisabled();
});

test("the demo card switches between English and Spanish, and remembers it", async ({ page }) => {
  await page.goto("/demo/card/aerobotics");
  await expect(page.getByRole("link", { name: /Save contact/ })).toBeVisible();
  await page.getByRole("button", { name: "ES" }).click();
  await expect(page.getByRole("link", { name: /Guardar contacto/ })).toBeVisible();
  await expect(page.getByText("Tecnología líder en previsión de cosecha")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("link", { name: /Guardar contacto/ })).toBeVisible();
  await page.goto("/demo/card/aerobotics?lang=en");
  await expect(page.getByRole("link", { name: /Save contact/ })).toBeVisible();
});

test("a Spanish phone opens the card in Spanish", async ({ browser }) => {
  const ctx = await browser.newContext({ locale: "es-ES" });
  const page = await ctx.newPage();
  await page.goto("/demo/card/aerobotics");
  await expect(page.getByRole("link", { name: /Guardar contacto/ })).toBeVisible();
  await ctx.close();
});
