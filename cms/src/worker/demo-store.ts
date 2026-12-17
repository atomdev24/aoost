import { demoSite } from "../demo/site";
import { unsafeForDemo } from "../demo/safety";
import { applyOps, diffSite, type Op } from "../model/ops";
import { siteToFiles, type ContentFiles } from "../schema";
import { DraftStore } from "./draft-store";
import { nextReset } from "./demo-room";

/**
 * The demo editor's draft (/demo/): the same store as the real one, started from the wireframe
 * demo site instead of what is live, and kept apart from it (its own Durable Object). Anyone with
 * the link can edit it; "Reset demo" and a nightly job put it back.
 */
/** The most the demo site may hold, as saved text (2 MB). */
export const DEMO_MAX_CHARS = 2_000_000;

export class DemoStore extends DraftStore {
  /** "Live" for the demo is the wireframe site (or whatever was last pretend-published). */
  protected override async built(): Promise<ContentFiles> {
    return siteToFiles(demoSite());
  }

  override async apply(opsJson: string, origin: string, summary?: string, changedNodeIds?: string[], by?: string) {
    const ops = JSON.parse(opsJson) as Op[];
    const next = applyOps(await this.load(), ops);
    // Anyone can edit the demo, so it can't be filled up: the sample site is well under 200 KB.
    const why = JSON.stringify(next).length > DEMO_MAX_CHARS ? "The demo site is full. Reset the demo to start again." : unsafeForDemo(next);
    if (why) return { ok: false as const, issues: [{ path: "", message: why }] };
    return super.apply(opsJson, origin, summary, changedNodeIds, by);
  }

  /** A visitor's own copy ("room:…") clears itself at the next 03:00 Cape Town after it's used. */
  private get isRoom() {
    return this.ctx.id.name?.startsWith("room:") ?? false;
  }
  protected override async save(site: Parameters<DraftStore["save"]>[0]) {
    await super.save(site);
    if (this.isRoom && (await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(nextReset(new Date()));
  }
  override async alarm() {
    if (!this.isRoom) return;
    // Someone still in it sees it go back to the sample site; an empty copy just goes.
    if (this.ctx.getWebSockets().length) return this.wipe();
    await this.ctx.storage.deleteAll();
    this.site = null;
  }

  /** The connector never talks to the demo. */
  override async noteConnector() {}

  /** Back to the wireframe site: draft, comments, activity, staging and history all go. */
  async wipe(): Promise<void> {
    const before = await this.load();
    const version = this.version;
    await this.ctx.storage.deleteAll();
    this.site = null;
    const fresh = await this.load();
    this.version = version;
    await this.save(fresh);
    this.broadcast({ type: "ops", ops: diffSite(before, fresh), version: this.version, origin: "demo-reset", summary: "Demo reset" });
    this.broadcast({ type: "comments", threads: [] });
  }
}
