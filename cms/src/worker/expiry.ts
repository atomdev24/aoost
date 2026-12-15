import { windowAnswer, type PageWindow } from "../model/events";
import type { Env } from "./env";

type Windows = Record<string, PageWindow | string>;
let cache: { at: number; map: Windows } | null = null;

/** Slug → its window (go-live day, end day, where to send visitors after), from the built site's _expires.json (read at most once a minute per isolate). */
async function expiries(env: Env, request: Request): Promise<Windows> {
  if (cache && Date.now() - cache.at < 60_000) return cache.map;
  let map: Windows = {};
  try {
    const res = await env.ASSETS.fetch(new Request(new URL("/_expires.json", request.url)));
    if (res.ok) map = (await res.json()) as Windows;
  } catch {
    /* no file: nothing expires */
  }
  cache = { at: Date.now(), map };
  return map;
}

/** "/expo/" and "/expo.html" → "/expo". */
export const pageSlug = (path: string) => (path === "/" || path === "/index.html" ? "/" : path.replace(/\.html$/, "").replace(/\/+$/, "") || "/");

/**
 * Campaign pages on a schedule (AUTOMATIONS.md): before their go-live day they answer 404, and
 * after their end day they either send visitors on (302, so printed QR codes keep working) or
 * answer 410 Gone with the site's 404 page, so links in old emails land somewhere friendly.
 * Returns null for everything else.
 */
export async function expiredResponse(request: Request, env: Env, today = new Date().toISOString().slice(0, 10)): Promise<Response | null> {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  const path = new URL(request.url).pathname;
  if (/\.(?!html$)[a-z0-9]+$/i.test(path)) return null; // files, not pages
  const answer = windowAnswer((await expiries(env, request))[pageSlug(path)], today);
  if (!answer) return null;
  if (typeof answer === "object") return new Response(null, { status: 302, headers: { Location: new URL(answer.redirect, request.url).toString(), "Cache-Control": "no-store" } });
  const notFound = await env.ASSETS.fetch(new Request(new URL("/404.html", request.url)));
  return new Response(notFound.ok ? notFound.body : answer === "gone" ? "This page has ended." : "Not found.", { status: answer === "gone" ? 410 : 404, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
