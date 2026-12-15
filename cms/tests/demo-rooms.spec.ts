import { expect, test } from "@playwright/test";

/** Each demo visitor edits their own copy; a ?room link shares one (worker/demo-room.ts). */
test("two visitors get their own copies, and a room link joins one", async ({ browser }) => {
  const visitor = async (url = "/demo/") => {
    const context = await browser.newContext({ storageState: undefined });
    const page = await context.newPage();
    await page.goto(url);
    const session = await (await page.request.get("/demo/api/session")).json();
    return { context, page, room: session.room as string };
  };
  const a = await visitor();
  const b = await visitor();
  expect(a.room).toMatch(/^[a-z0-9]{12}$/);
  expect(b.room).not.toBe(a.room);

  // A's change stays in A's copy.
  const { site } = await (await a.page.request.get("/demo/api/editor/site")).json();
  const home = { ...site.pages[0], title: "Visitor A's home" };
  expect((await a.page.request.post("/demo/api/editor/ops", { data: { ops: [{ op: "putPage", page: home }] } })).ok()).toBe(true);
  const titleIn = async (v: { page: import("@playwright/test").Page }) => (await (await v.page.request.get("/demo/api/editor/site")).json()).site.pages[0].title;
  expect(await titleIn(a)).toBe("Visitor A's home");
  expect(await titleIn(b)).not.toBe("Visitor A's home");

  // A's link puts someone else in A's copy.
  const c = await visitor(`/demo/?room=${a.room}`);
  expect(c.room).toBe(a.room);
  expect(await titleIn(c)).toBe("Visitor A's home");
  for (const v of [a, b, c]) await v.context.close();
});
