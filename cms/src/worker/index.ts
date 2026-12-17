import { CLIENT_TTL, oauthIdentity, oauthRoute, resourceMetadataUrl } from "./oauth";
import { expiredResponse } from "./expiry";
import { authenticate, login, logout } from "./auth";
import { blocked, note, TOO_MANY } from "./guard";
import { editorApi, historyPage, livePage, preview, roleOf, staging } from "./api";
import { demoEnv, demoStub, draftStub, type Env } from "./env";
import { pickRoom } from "./demo-room";
import { cleanDemoSettings, DEMO_SETTINGS_KEY, resetsTonight } from "../model/demo-settings";
import { releaseTick } from "./release";
import { fetchInsights } from "./insights";
import { healthTick } from "./health";
import { eventTick } from "./events";
import { sendWeeklyReport } from "./report";
import { translationTick } from "./translation-watch";
import { error, html, json, secure, somethingWrong } from "./http";
import { loginPage } from "./login-page";
import { mcp } from "./mcp";
import { serveMedia } from "./media";
import { capeDay, hitKey, scanKey } from "../model/counts";
import { demoCard } from "./cards";
import { snapshotResponse } from "./snapshots";
import { signaturePublic } from "./signature";

export { DraftStore } from "./draft-store";
export { DemoStore } from "./demo-store";

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // www.alexoostendurp.com → alexoostendurp.com (keeps the path), so the editor lock and links have one address.
    {
      const u = new URL(request.url);
      if (u.hostname.startsWith("www.")) {
        u.hostname = u.hostname.slice(4);
        return Response.redirect(u.toString(), 301);
      }
    }
    // Frozen pages for the Page snapshot block are served so they can never run code (snapshots.ts).
    if (new URL(request.url).pathname.startsWith("/snapshots/")) return snapshotResponse(await env.ASSETS.fetch(request));
    // Public pages and files go straight to the static site (no sign-in work on every visit).
    if (!/^\/(admin|api|mcp|media|preview|staging|demo|hit|_published\.json|_links\.json|_cards\.json|_signature\.json|_shapes\.json|_poses\.json|sig|_expires\.json|\.well-known|oauth)(\/|$)/.test(new URL(request.url).pathname)) {
      // A page opened from a printed QR code or an NFC tag (?src=qr / nfc): counted for the weekly report.
      const u = new URL(request.url);
      const scan = request.method === "GET" ? scanKey(u.pathname, u.searchParams.get("src")) : null;
      if (scan) ctx.waitUntil(draftStub(env).bump(capeDay(Date.now()), [scan]).catch(() => undefined));
      return (await expiredResponse(request, env)) ?? env.ASSETS.fetch(request);
    }
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      return secure(await route(request, env, url, path), url);
    } catch (e) {
      // The details go to the Worker's log only: an error's own text can name files, keys or
      // internals. The reference ties what the person sees to the log line.
      const ref = crypto.randomUUID().slice(0, 8);
      console.error(`[${ref}]`, e);
      return secure(path.startsWith("/api/") || path.startsWith("/mcp") ? error(500, somethingWrong(ref), { ref }) : new Response(somethingWrong(ref), { status: 500 }), url);
    }
  },
  // At 03:00 in Cape Town the demo editor goes back to its sample site: every night, on Mondays or
  // never, as set from the real editor (Demo editor in the ⋯ menu).
  // Every 15 minutes: releases that are due go live or end (worker/release.ts).
  async scheduled(event: ScheduledController, env: Env): Promise<void> {
    if (event.cron === "0 1 * * *" && resetsTonight(await demoSettings(env), new Date())) await demoStub(env).wipe();
    // Visitor numbers from Clarity, once a day (03:00 in Cape Town).
    if (event.cron === "0 1 * * *" && env.CLARITY_API_TOKEN) await fetchInsights(env).catch(() => undefined);
    // Expired sign-in records, sign-outs and connector registrations, cleared once a day.
    if (event.cron === "0 1 * * *") await draftStub(env).kvSweep(Date.now(), CLIENT_TTL).catch(() => undefined);
    if (event.cron === "*/15 * * * *") await releaseTick(env, demoEnv(env));
    // Site health checks (AUTOMATIONS.md): a batch every 15 minutes, a new round each night.
    if (event.cron !== "0 6 * * 1") await healthTick(env, { newRound: event.cron === "0 1 * * *" }).catch((e) => console.error("health", e));
    // The weekly report, Monday mornings (AUTOMATIONS.md).
    if (event.cron === "0 6 * * 1") await sendWeeklyReport(env).catch((e) => console.error("report", e));
    // Translations whose main words changed since (AUTOMATIONS.md).
    if (event.cron === "*/15 * * * *") await translationTick(env).catch((e) => console.error("translation watch", e));
    // Event pages going live and ending (AUTOMATIONS.md).
    if (event.cron === "*/15 * * * *") await eventTick(env).catch((e) => console.error("events", e));
  },
} satisfies ExportedHandler<Env>;

/** The same request minus its bearer token, for checking the sign-in cookie alone. */
function withoutBearer(request: Request): Request {
  const headers = new Headers(request.headers);
  headers.delete("Authorization");
  return new Request(request.url, { headers });
}

const PWA_FILES = /^\/admin\/(manifest\.webmanifest|sw\.js|app-icon-\d+\.png)$/;

async function route(request: Request, env: Env, url: URL, path: string): Promise<Response> {
  // Public API
  if (path === "/api/health") return json({ ok: true, authMode: env.AUTH_MODE });
  // A link-in-bio click or a card's contact saved (sendBeacon from the public pages): counted, nothing else kept.
  if (path === "/hit" && request.method === "POST") {
    const key = hitKey((await request.text()).slice(0, 100));
    if (key) await draftStub(env).bump(capeDay(Date.now()), [key]);
    return new Response(null, { status: 204 });
  }
  if (path === "/api/login" && request.method === "POST") return login(request, env);
  if (path === "/api/logout" && request.method === "POST") return logout(request, env);
  if (path === "/_published.json" || path === "/_links.json" || path === "/_cards.json" || path === "/_signature.json" || path === "/_shapes.json" || path === "/_poses.json" || path === "/_expires.json") return new Response("Not found", { status: 404 });
  // The email signature banner: two fixed addresses every signature points at (worker/signature.ts).
  if (path === "/sig" || path.startsWith("/sig/")) return (await signaturePublic(env, path)) ?? new Response("Not found", { status: 404 });

  if (path.startsWith("/media/")) return serveMedia(request, env, url);
  // A staging share link: public on purpose (like a Framer staging link); the long random token is the key.
  if (path === "/staging" || path.startsWith("/staging/")) return staging(env, url);

  if (path === "/demo") return Response.redirect(new URL("/demo/", url).toString(), 302);
  if (path.startsWith("/demo/")) return demo(request, env, url, path.slice("/demo".length));

  // Sign-in for the Claude connector from claude.ai (OAuth); see oauth.ts.
  const oauth = await oauthRoute(request, env, url);
  if (oauth) return oauth;

  // A bearer token may be a password guess: wrong ones are counted per network address, and past
  // the limit the password isn't checked at all. Sign-in cookies and the connector's own tokens
  // (long random keys, not guessable) keep working, so a block can't lock out real editing.
  const bearer = /^Bearer\s+\S/i.test(request.headers.get("Authorization") ?? "");
  const tooMany = bearer && (await blocked(request, env));
  const who = await authenticate(tooMany ? withoutBearer(request) : request, env);
  if (bearer && !who && !/^\/mcp\/?$/.test(path)) {
    // (/mcp checks the connector's tokens first, below)
    if (tooMany) return error(429, TOO_MANY);
    await note(request, env);
  }

  if (path === "/api/session") return json({ ok: !!who, authMode: env.AUTH_MODE, passwordSet: env.AUTH_MODE === "access" || !!env.EDITOR_PASSWORD });

  if (path.startsWith("/api/editor/")) {
    if (!who) return error(401, "Sign in to the editor first.");
    return editorApi(request, env, url, who);
  }

  // Someone who only looks after the link-in-bio page gets that page's editor, and nothing else.
  const linksOnly = who?.via === "access" && roleOf(env, who, await draftStub(env).getTeam()) === "links";

  if (path === "/mcp" || path === "/mcp/") {
    if (linksOnly) return error(403, "This sign-in can only change the link-in-bio page.");
    const agent = who ?? (await oauthIdentity(request, env));
    if (!agent && tooMany) return error(429, TOO_MANY);
    if (!agent && bearer) await note(request, env);
    if (!agent)
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32001, message: "Unauthorized. Connect through OAuth, or send the editor password as a bearer token." } }), {
        status: 401,
        headers: { "Content-Type": "application/json", "WWW-Authenticate": `Bearer realm="aoost", resource_metadata="${resourceMetadataUrl(url.origin)}"` },
      });
    // Remember that the connector reached us with valid credentials (the editor's "Claude connected" pill).
    if (agent.via !== "session") await draftStub(env).noteConnector().catch(() => {});
    return mcp(request, env);
  }


  if (path === "/preview" || path.startsWith("/preview/")) {
    if (!who) return Response.redirect(new URL("/admin/login", url).toString(), 302);
    if (linksOnly) return Response.redirect(new URL("/admin/links", url).toString(), 302);
    // A past version (the sign-in that covers /preview covers these too).
    if (path.startsWith("/preview/_version/")) return historyPage(env, url);
    if (path === "/preview/_live" || path.startsWith("/preview/_live/")) return livePage(env, url);
    return preview(env, url);
  }

  if (path === "/admin" || path.startsWith("/admin/")) {
    if (path === "/admin/login") return who ? Response.redirect(new URL("/admin/", url).toString(), 302) : html(loginPage);
    // The home-screen app's manifest, icons and service worker carry no content, so they load without the editor sign-in.
    if (PWA_FILES.test(path)) return env.ASSETS.fetch(request);
    if (!who) return Response.redirect(new URL("/admin/login", url).toString(), 302);
    if (linksOnly && !/\.[a-z0-9]+$/i.test(path) && path !== "/admin/links" && path !== "/admin/links/") return Response.redirect(new URL("/admin/links", url).toString(), 302);
    // The editor is a single-page app: every /admin route gets its shell.
    const isAsset = /\.[a-z0-9]+$/i.test(path);
    const res = await env.ASSETS.fetch(isAsset ? request : new Request(new URL("/admin/", url), request));
    const headers = new Headers(res.headers);
    headers.set("X-Robots-Tag", "noindex");
    if (!isAsset) headers.set("Cache-Control", "no-store");
    return new Response(res.body, { status: res.status, headers });
  }

  if (path.startsWith("/api/") || path.startsWith("/mcp")) return error(404, "Not built yet.");
  return env.ASSETS.fetch(request);
}

const noindex = (res: Response, store = false) => {
  const headers = new Headers(res.headers);
  headers.set("X-Robots-Tag", "noindex");
  if (store) headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, headers });
};

/**
 * /demo/*: the editor with the wireframe demo site, open to anyone with the link and kept apart
 * from the real draft. It lives outside the paths Cloudflare Access guards (/admin, /api/editor,
 * /preview), so the editor's files are read from /admin here, and its API and previews answer
 * under /demo. Nothing here can publish, reach GitHub, the media library or the connector.
 */
async function demo(request: Request, env: Env, url: URL, rest: string): Promise<Response> {
  // Each visitor edits their own copy (demo-room.ts); the cookie keeps them in it.
  const { room, setCookie } = pickRoom(request, url);
  const res = await demoIn(request, env, url, rest, room);
  if (!setCookie || res.status === 101) return res;
  const out = new Response(res.body, res);
  out.headers.append("Set-Cookie", setCookie);
  return out;
}

async function demoIn(request: Request, env: Env, url: URL, rest: string, room: string | undefined): Promise<Response> {
  const denv = demoEnv(env, room);
  // Switched off from the real editor: the editor's files still load, everything else says so.
  if (!(await demoSettings(env)).enabled && !rest.startsWith("/assets/")) {
    if (rest.startsWith("/api/")) return error(403, "The demo is switched off.");
    return html("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Demo off</title><body style='margin:0;display:grid;place-items:center;min-height:100vh;background:#161618;color:#ececee;font:16px/1.5 system-ui,sans-serif'><p>This demo is switched off for now.</p>", 503);
  }
  const at = (p: string) => {
    const u = new URL(url);
    u.pathname = p;
    return u;
  };
  if (rest === "/api/session") return json({ ok: true, authMode: "demo", passwordSet: true, demo: true, reset: room ? "nightly" : (await demoSettings(env)).reset, room: room ?? "shared" });
  if (rest === "/api/logout" || rest === "/api/login") return json({ ok: true });
  if (rest.startsWith("/api/editor/")) {
    const u = at(rest);
    return editorApi(new Request(u, request), denv, u, { via: "session", who: "demo" });
  }
  if (rest.startsWith("/api/")) return error(404, "Not in the demo.");
  // The demo's sample staff cards, public so they can be shared (worker/cards.ts).
  if (rest.startsWith("/card/")) return (await demoCard(denv, url, rest)) ?? new Response("Not found", { status: 404 });
  if (rest === "/preview" || rest.startsWith("/preview/")) {
    if (rest.startsWith("/preview/_version/")) return html("<!doctype html><meta charset=utf-8><title>Not in the demo</title><p style='font:16px system-ui;padding:40px'>Past versions are off in the demo.</p>", 404);
    const u = at(rest);
    return noindex(rest === "/preview/_live" || rest.startsWith("/preview/_live/") ? await livePage(denv, u) : await preview(denv, u), true);
  }
  if (rest.startsWith("/staging/")) return staging(denv, at(rest));
  // The editor's own files (scripts, styles, icons). No service worker: the demo is never a home-screen app.
  if (/\.[a-z0-9]+$/i.test(rest)) {
    if (rest === "/sw.js" || rest === "/manifest.webmanifest") return new Response("Not found", { status: 404 });
    return env.ASSETS.fetch(new Request(at("/admin" + rest), request));
  }
  // Any other /demo route: the editor's page, pointed at /demo.
  const shell = await env.ASSETS.fetch(new Request(at("/admin/"), request));
  const text = (await shell.text())
    .replace(/<link rel="manifest"[^>]*>\s*/, "")
    .replace(/(src|href)="\/admin\//g, '$1="/demo/')
    // the page's own early requests (the draft, its state, the problem log) go to the demo too
    .replace(/\("\/api\/editor\//g, '("/demo/api/editor/')
    .replace(/<title>[^<]*<\/title>/, "<title>Editor demo</title>")
    .replace("<head>", '<head>\n    <meta name="aoost-demo" content="1" />');
  return noindex(new Response(text, { status: shell.status, headers: { "Content-Type": "text/html; charset=utf-8" } }), true);
}

/** The demo's settings, kept with the real draft. */
async function demoSettings(env: Env) {
  return cleanDemoSettings(await draftStub({ ...env, IS_DEMO: undefined }).kvGet(DEMO_SETTINGS_KEY));
}

