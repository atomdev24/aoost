/** What the demo editor (/demo/) can't do, and why, in one place: the strip, its card and the lock marks read it. */
export type DemoLimit = "uploads" | "publish" | "history" | "claude" | "code" | "shared";

export const DEMO_LIMITS: Record<DemoLimit, { title: string; why: string }> = {
  uploads: { title: "Uploads", why: "Uploads need the real editor. Use a sample picture instead." },
  publish: { title: "Publishing", why: "Publish and Push to production only pretend: nothing reaches a real site." },
  history: { title: "Version history", why: "Past versions come from the real site, so they're off here." },
  claude: { title: "Claude", why: "Claude connects to the real editor only." },
  code: { title: "Code on the page", why: "Code blocks run sandboxed only, so nothing can reach the page." },
  shared: { title: "Yours and temporary", why: "Each visitor gets their own copy (a link with ?room= shares one), and it goes back to the sample site at 03:00." },
};

/**
 * The strip's one line: a slim pill that says it's the demo and when it resets. What's off is in
 * Details (and on each locked control), so the pill stays short and clear of the frame labels.
 */
export const demoStrip = (reset: string) =>
  `Demo · ${reset === "never" ? "kept until reset" : reset === "weekly" ? "resets Mondays at 03:00" : "resets at 03:00"}`;
