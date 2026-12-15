import { describe, expect, it } from "vitest";
import { nextReset, pickRoom, ROOM_COOKIE } from "./demo-room";

const req = (cookie?: string) => new Request("https://x.test/demo/", cookie ? { headers: { Cookie: cookie } } : {});

describe("demo rooms", () => {
  it("gives a new visitor their own copy and a cookie", () => {
    const r = pickRoom(req(), new URL("https://x.test/demo/"));
    expect(r.room).toMatch(/^[a-z0-9]{12}$/);
    expect(r.setCookie).toContain(`${ROOM_COOKIE}=${r.room}`);
    expect(r.setCookie).toContain("Path=/demo");
  });
  it("keeps a returning visitor in their copy", () => {
    expect(pickRoom(req(`${ROOM_COOKIE}=abcd1234`), new URL("https://x.test/demo/"))).toEqual({ room: "abcd1234", setCookie: null });
  });
  it("a ?room link joins that copy; shared is the old shared demo", () => {
    expect(pickRoom(req(`${ROOM_COOKIE}=abcd1234`), new URL("https://x.test/demo/?room=team-review")).room).toBe("team-review");
    expect(pickRoom(req(), new URL("https://x.test/demo/?room=shared")).room).toBeUndefined();
    expect(pickRoom(req(`${ROOM_COOKIE}=shared`), new URL("https://x.test/demo/")).room).toBeUndefined();
  });
  it("ignores a room name that isn't safe", () => {
    expect(pickRoom(req(), new URL("https://x.test/demo/?room=../../x")).room).toMatch(/^[a-z0-9]{12}$/);
  });
  it("resets at the next 01:00 UTC", () => {
    expect(new Date(nextReset(new Date("2026-12-15T18:00:00Z"))).toISOString()).toBe("2026-12-16T01:00:00.000Z");
    expect(new Date(nextReset(new Date("2026-12-15T00:30:00Z"))).toISOString()).toBe("2026-12-15T01:00:00.000Z");
  });
});
