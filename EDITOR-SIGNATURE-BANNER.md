# Signature banner

**Goal.** Control the banner under everyone's email signature from the CMS, without the CMS making
signatures (Alex, 15 Dec 2026). Signatures are still made by the Gemini gem (later a Claude skill);
the gem's template points the banner at two fixed addresses on this site, so changing the banner
here changes it in every signature already in use. Not needed soon; built so it's ready.

**Choices**
- *Two fixed addresses.* `/sig/banner` (the picture) and `/sig/link` (a redirect to where clicking
  goes). They never change, so a signature made once keeps following the CMS.
- *Its own document*, like link in bio and staff cards: `content/signature.json`
  (model/signature.ts) with its own draft and publish (worker/separate-doc.ts, worker/signature.ts).
  A site publish never touches it (`SEPARATE_FILES`).
- *What it holds.* A default banner (picture, link, alt words) and a list of banners for a while
  (an event, a launch), each with optional From and Until days (Cape Town) and an off switch. The
  first one in the list that is on wins; otherwise the default.
- *Judged at each request.* The Worker reads what is live and picks the banner for today's Cape Town
  date, so a dated banner starts and ends without a publish.
- *Pictures email programs can show.* PNG, JPEG or GIF only (Outlook doesn't show WebP or AVIF). An
  upload is served as the original file from R2, never a WebP variant. `Cache-Control: max-age=300`
  on the picture. No banner (or a missing file) gives a 1×1 clear GIF, never a broken picture.
- *Caches.* Gmail and other services keep their own copy of pictures, so a new banner can take a
  while to show in some inboxes, and it also changes in emails already sent when they're reopened.
- *Editing.* One screen (editor/signature/), two doors: ⌘K "Signature banner" (a sheet over the
  workspace) and /admin/signature. "Showing today" with a sample signature, the dated banners
  (reorder with ↑ ↓), the default banner, and the snippet for the gem's template with Copy. Editors
  and up.
- *Where it lives.* On this site until the Aerobotics site moves into the editor; then the gem's two
  addresses switch to the Aerobotics domain once.

**Checks.** `model/signature.test.ts` (validation, picture types, schedule order, fallback, notes,
snippet escaping).

**Next.** Put the two addresses in the Gemini gem's template when the banner is first needed; click
counts once short links exist.
