import { defineConfig } from "@playwright/test";

/**
 * Browser tests run against the real Worker (wrangler dev) serving the built site and editor.
 * The tests sign in with the editor password, so the local Worker runs in password mode
 * (production stays on Cloudflare Access). E2E_PORT picks another port when 8787 is busy.
 * PW_CHROME=/path/to/chrome runs every spec with an installed Chrome, where Playwright's own
 * browser can't be downloaded (Claude's cloud sessions: PW_CHROME=/usr/bin/google-chrome).
 */
const port = Number(process.env.E2E_PORT ?? 8787);

export default defineConfig({
  testDir: "tests",
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  // The editor's service worker stays out of the way (it would hide requests from page.route); the PWA spec turns it on.
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "off",
    serviceWorkers: "block",
    // Every test uses the shared demo (one draft, as before demo copies per visitor): the page and the
    // separate `request` helper then edit the same copy. demo-rooms.spec.ts checks copies per visitor.
    storageState: "tests/demo-shared.storage.json",
    ...(process.env.PW_CHROME ? { launchOptions: { executablePath: process.env.PW_CHROME } } : {}),
  },
  webServer: {
    command: `npm run build && npx wrangler dev --port ${port} --var AUTH_MODE:password`,
    url: `http://localhost:${port}/api/health`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
