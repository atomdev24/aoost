import { eventNews } from "../model/events";
import type { Env } from "./env";
import { liveSite } from "./health";
import { notify } from "./notify";

/**
 * Event pages (AUTOMATIONS.md, piece 4): the Worker already holds and ends them by the day
 * (expiry.ts); this tells the team when one goes live and when one has ended. Each once.
 */
export async function eventTick(env: Env, today = new Date().toISOString().slice(0, 10)) {
  if (env.IS_DEMO) return;
  const live = await liveSite(env);
  if (!live) return;
  for (const n of eventNews(live.site, today)) await notify(env, { ...n, kind: "event", level: "info" }, { skipIfSeen: true });
}
