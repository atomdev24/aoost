# Blockers (things only Alex can do)

Each entry: what is needed, exact steps, and what is stubbed meanwhile.

## Facile Sans licence
- `assets/fonts/FacileSans-info.txt` says "Freeware, Non-Commercial". Please confirm on https://www.fontspace.com/facile-sans-font-f20188 that web embedding on a personal, non-commercial site is allowed. If it is not, delete `assets/fonts/FacileSans-Regular.otf`; the site falls back to Space Grotesk automatically.

## Deploy Action needs a Cloudflare token
- The workflow `.github/workflows/deploy-cms.yml` builds and runs `wrangler deploy` whenever the editor publishes (a commit under `content/` on `cms-v1`). It needs a repository secret:
  1. Cloudflare dashboard → My Profile → API Tokens → Create Token → template "Edit Cloudflare Workers" → limit it to your account → Create.
  2. GitHub → `atomdev24/aoost` → Settings → Secrets and variables → Actions → New repository secret → name `CLOUDFLARE_API_TOKEN`, paste the token.
  3. If the deploy then asks which account to use, add a second secret `CLOUDFLARE_ACCOUNT_ID` (Cloudflare dashboard → Workers & Pages → Account ID on the right).
- Until then the workflow runs the tests and the build and prints a warning instead of deploying. Publishing from the editor still commits to `cms-v1`; deploy by hand with `cd cms && npm run deploy:preview`.

## Social profile links
- The footer, the nav's social icons and the Links page point at `https://www.instagram.com/` and `https://open.spotify.com/` because your profile URLs are not in the repo. Until there is a Site settings panel, set them in `content/site.json` under `settings.socials` (and the Instagram button on the Links page in the editor), then publish.

## Rodeo page
- `/rodeo` links to `https://alexoostendurp.com/` (the current site, where the game lives). Moving the game itself into the new site is outside this run (SPEC §10).

## After the run (from PLAN Phase 0)
- Cloudflare Access for the editor and the connector: steps are in `docs/auth.md`. Until then the editor, `/api/editor` and `/mcp` are protected by `EDITOR_PASSWORD` only.
- Cut-over to the real domain is not part of this run. When you do it, change `PUBLISH_BRANCH` in `cms/wrangler.toml` and the branch in `.github/workflows/deploy-cms.yml`.

## Publish progress: let the token read GitHub Actions (optional)
- Since Editor Sections 2 and 3 the Publish button shows "Rebuilding…" until the deploy Action for that commit finishes, then "Live". It reads the run's status through `GET /api/editor/publish/status`, using the same `GITHUB_TOKEN` the editor publishes with.
- If the token can't read Actions, the editor waits about 25 seconds, then shows "Live" with the note "GitHub didn't report the rebuild. It usually takes about a minute." Nothing breaks.
- To get the real status: GitHub → Settings → Developer settings → Personal access tokens → Fine-grained tokens → the editor's token → Repository permissions → **Actions: Read-only** → Save. (A classic token with the `repo` scope can already read it.) No new secret is needed.

## Make the editor sign-in last longer
- The editor now installs as a home-screen app (Share → Add to Home Screen on the iPhone). With the default Access session it keeps asking for the email code.
- Cloudflare dashboard → Zero Trust → Access → Applications → the editor app → Edit → Session Duration → **1 month** → Save.
- Only you can do this (it's your Cloudflare account). Nothing is stubbed: until then the app works, it just asks for the code more often.

## Team roles and Google sign-in (Nov 2026)
Roles are built (Owner, Manager, Editor, Viewer; … → Team in the editor) and enforced by the
Worker. They only tell people apart when the editor is behind Cloudflare Access, which it is
(`AUTH_MODE = "access"` in `cms/wrangler.toml`). Until anyone is added in Team, everyone who can
sign in stays an owner, as before, and whoever saves the team list always stays an owner.
1. **Make yourself a permanent owner:** Cloudflare dashboard → Workers & Pages → the aoost
   Worker → Settings → Variables → add `OWNER_EMAILS` = the email you sign in with (comma-separate
   more). Or ask Claude to add it to `cms/wrangler.toml` once you say which email.
2. **Google sign-in:** Cloudflare Zero Trust (free up to 50 users) → Settings → Authentication →
   Login methods → Add new → Google. It asks for a Google OAuth client: Google Cloud console →
   APIs & Services → Credentials → Create credentials → OAuth client ID → Web application →
   Authorised redirect URI `https://rapid-cake-bd62.cloudflareaccess.com/cdn-cgi/access/callback`
   → paste the client ID and secret back into Cloudflare.
3. **Who may sign in:** Zero Trust → Access → Applications → the editor app → Policies → allow
   "Emails ending in" `@aerobotics.com`, plus any guests by email. Keep `/mcp` outside the
   Access app (the Claude connector signs in with its bearer token).
4. For the Aerobotics site this is a CTO decision (which Google Workspace, who may sign in).
- Not built: email or Slack notifications for @mentions and replies. Email needs a sending
  service (Cloudflare Email Routing can't send to arbitrary inboxes; Resend/Postmark have free
  tiers but are new accounts) and Slack needs the CTO's approval for the app. @mentions in
  comments already suggest teammates from the Team list.

## Connect your own Claude account (Nov 2026)
The site now signs Claude in with OAuth (`docs/connect-claude.md`). Cloudflare Access must let
Claude's requests through to these paths, while the editor itself stays behind Access:
1. Cloudflare dashboard → Zero Trust → Access → Applications → the editor app → Edit. If its
   paths include `/mcp*`, remove that path (keep `/admin*`, `/api/editor/*`, `/preview*`).
   `/oauth/*` and `/.well-known/*` must not be covered either (they aren't unless the app covers
   the whole domain; if it does, add a second application for those three paths with the
   policy action **Bypass**, Include: Everyone).
2. Claude → Customize → Connectors → + → Add custom connector → name `aoost`, URL
   `https://alexoostendurp.com/mcp` → Add → on the site's "Connect Claude" page press **Allow**.
3. Test in a chat: "list my aoost pages". Then open the editor and ask for a small change: the
   Claude pill should appear under the top bar.
Without step 1 the connector says it can't reach the server; nothing else breaks.

## Visitor insights (Microsoft Clarity), Nov 2026
- Done by Alex: Clarity project `zju5sls37v` and the `CLARITY_API_TOKEN` secret on the aoost-cms Worker.
- Left: in the editor, ⋯ → **Visitor insights…** → paste `zju5sls37v` → Save → **Publish**. Clarity
  starts counting from then; the first numbers show the next morning (or press Fetch now).
- If Fetch now says the token wasn't accepted: Clarity → Settings → Data Export → generate a new token,
  then replace the secret in Cloudflare (Workers & Pages → aoost-cms → Settings → Variables and Secrets).

## Give the social media manager the link-in-bio page (Dec 2026)
The page is at `/links` once it has been published once (CMS → **Links** in the rail → Publish).
To let the freelancer edit it, and nothing else:
1. **First make sure you stay an owner:** adding anyone to the team turns on roles, and anyone
   not on the list becomes a Viewer. Whoever saves the team list stays an owner, but to be safe add
   `OWNER_EMAILS` = your sign-in email (Cloudflare dashboard → Workers & Pages → aoost-cms →
   Settings → Variables), or ask Claude to put it in `cms/wrangler.toml`.
2. **Let them through Cloudflare Access:** Zero Trust → Access → Applications → the editor app →
   Policies → the allow policy → Include → add their email. They sign in with a one-time code sent
   to that email (or Google, if that login method is on).
3. **Give them the role:** editor → ⋯ → Team → add their email as **Link in bio** → Save.
4. Send them `https://alexoostendurp.com/admin/links`. Any other editor address sends them there.
Removing them: take them out of Team and out of the Access policy.

## Phone notifications from the automations (AUTOMATIONS.md)
- Needs one Worker secret, `VAPID_KEY`, a private key only the server holds. From `cms/` on the Mac, signed in to Cloudflare (`npx wrangler login`): `node scripts/vapid-key.mjs`. It makes the key and stores it as the secret without printing it.
- Then on the phone: open the installed editor app → ⋯ → Notifications… → Turn on → Allow → Send a test. On an iPhone the editor must be on the Home Screen first (Share → Add to Home Screen).
- Until then the Notifications sheet says "Not set up on the server yet" and alerts still collect in its list.

## Email notifications from the automations (AUTOMATIONS.md)
- Alex chose phone and email. Email uses Resend's free tier (3,000 emails a month, 100 a day), which is a new account, so it's yours to make:
  1. Sign up at https://resend.com with your email.
  2. Domains → Add domain → `alexoostendurp.com` → add the DNS records it shows in Cloudflare (DNS → Records). This is a DNS change, so only you make it. Wait for "Verified".
  3. API Keys → Create API key → "Sending access" → copy it.
  4. From `cms/`: `npx wrangler secret put RESEND_API_KEY` (paste), then `npx wrangler secret put NOTIFY_EMAIL` (where alerts go; comma-separate several) and `npx wrangler secret put NOTIFY_FROM` (`aoost <alerts@alexoostendurp.com>`). Secrets, not dashboard text variables: each publish redeploys with `wrangler deploy`, which replaces dashboard variables with the ones in `wrangler.toml`.
- Until then the Notifications sheet says email isn't set up and only phones and the inbox get alerts.

## Photos from Google Drive in Media (AUTOMATIONS.md)
- The "From Drive" button in Media shows once the server has three public values from a Google Cloud project (free). Steps, signed in with the Google account you use for Drive:
  1. https://console.cloud.google.com → project picker → New project → name it `aoost` → Create. Note its **Project number** (Dashboard → Project info).
  2. APIs & Services → Library → enable **Google Picker API** and **Google Drive API**.
  3. APIs & Services → OAuth consent screen → External → app name `aoost`, your email → Save. Scopes: add `.../auth/drive.file`. Test users: add your email and any teammate's (until you publish the app, only test users can sign in; `drive.file` needs no Google review).
  4. Credentials → Create credentials → OAuth client ID → Web application → Authorised JavaScript origins: `https://alexoostendurp.com` → Create. Copy the **Client ID**.
  5. Credentials → Create credentials → API key → Edit → Application restrictions: Websites → `https://alexoostendurp.com/*` → API restrictions: Google Picker API → Save. Copy the **key**.
  6. Send the three values to Claude to put under `[vars]` in `cms/wrangler.toml` (they're public: the key only works from the site), or store each with `npx wrangler secret put GOOGLE_CLIENT_ID` (and `GOOGLE_API_KEY`, `GOOGLE_APP_ID`). Not dashboard text variables: the next deploy would remove them.
- Until then Media shows only Upload.
