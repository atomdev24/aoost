/**
 * Each demo visitor gets their own copy of the demo (usability test, 15 Dec 2026): everyone used to
 * edit one shared draft until the nightly reset, so colleagues trying it at once ran into each
 * other's changes. A cookie names the visitor's copy; `?room=<name>` joins (and keeps) a named copy,
 * so a link with a room is how two people edit together; `?room=shared` is the old shared demo,
 * which the real editor's demo settings still reset.
 */
export const ROOM_COOKIE = "aoost_demo_room";
const ROOM = /^[a-z0-9-]{4,40}$/;
const SHARED = "shared";

export type RoomChoice = { room: string | undefined; setCookie: string | null };

const cookieOf = (request: Request): string | null => {
  const m = new RegExp(`(?:^|;\\s*)${ROOM_COOKIE}=([^;]+)`).exec(request.headers.get("Cookie") ?? "");
  return m ? decodeURIComponent(m[1]!) : null;
};

const newRoom = () => crypto.randomUUID().replace(/-/g, "").slice(0, 12);

const cookie = (value: string) => `${ROOM_COOKIE}=${encodeURIComponent(value)}; Path=/demo; Max-Age=${7 * 86400}; SameSite=Lax; Secure; HttpOnly`;

/** Which copy this request edits, and the cookie to set (if it changes). `undefined` is the shared demo. */
export function pickRoom(request: Request, url: URL): RoomChoice {
  const asked = url.searchParams.get("room")?.toLowerCase().trim();
  if (asked && (asked === SHARED || ROOM.test(asked))) return { room: asked === SHARED ? undefined : asked, setCookie: cookie(asked) };
  const had = cookieOf(request);
  if (had === SHARED) return { room: undefined, setCookie: null };
  if (had && ROOM.test(had)) return { room: had, setCookie: null };
  const room = newRoom();
  return { room, setCookie: cookie(room) };
}

/** The next reset of a visitor's copy: 03:00 in Cape Town (01:00 UTC), as the shared demo's. */
export function nextReset(now: Date): number {
  const at = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 1, 0, 0));
  if (at.getTime() <= now.getTime()) at.setUTCDate(at.getUTCDate() + 1);
  return at.getTime();
}
