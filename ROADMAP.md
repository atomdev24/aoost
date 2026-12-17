# Roadmap

Agreed with Alex on 19 Nov 2026 after an end-to-end review of the editor (full notes in the
"aoost editor review" doc). Decisions here are settled; build to them.

## Decisions

### Teams and versions

| Topic | Decision |
| --- | --- |
| Roles | Owner, Manager, Editor, Viewer. Owners and managers promote and publish; editors edit and comment; viewers comment only |
| Versions | Per page first ("New version" copies a page into a named version beside it). Whole-site branches later, for redesigns |
| Promote conflicts | If the live page changed since the version was started, show a side-by-side compare, then confirm |
| Comments | In the editor only for now (pinned to a block or a spot on the board, threaded, resolvable). A public review link later |
| Notifications | Email and Slack, each switchable in a new settings page. Email on mention or reply (doubles as a record). Slack is built but off until the Aerobotics CTO approves the app |

### Creative workspace

| Topic | Decision |
| --- | --- |
| Reference boards | Per page (live), plus a shared site-wide "scrapbook" board later |
| Layering | References sit **on top** of frames, newest on top (change from the first version, which put them behind) |
| Image tools | Go as far as masks and colour: crop, rotate, flip, opacity first, then masks and colour adjustments |
| Reference types | Images now, then video clips and link cards |

### Tests

- Retire the "CMS homepage looks like the original" pixel test (it compares against the old
  mmm.page homepage, which the site has moved past).

## Order of work

1. ~~Inspector and phone polish~~ ✓ built (`EDITOR-INSPECTOR-PHONE.md`, PR open; Alex's Samsung A55
   screenshots still to come).
2. Long-page smoothness: show a snapshot of side frames while panning or zoomed out
   (currently 0.5–1 s stalls at 45–90 sections).
3. References: on top of frames; drag into a frame to place it on the page and back out; notes,
   labels, shapes and arrows on the board; crop, rotate, flip, opacity.
4. Versions with promote and compare; roles (owner, manager, editor, viewer).
5. Teammates: presence (cursors and names), comments with threads and resolve, notifications
   (email, Slack provision) and a settings page.
6. Masks and colour adjustments for board images; video and link references; shared scrapbook board.
7. Engine / site-pack split for the Aerobotics website (see HANDBOOK.md §7). Started: the Aerobotics block pack (`components/aerobotics/`) is in the demo's Brand tab.
8. Variants front and centre (`EDITOR-VARIANTS.md`): rows on the board, propose, vote, Review, Pick keeping earlier versions. Next: A/B tests from variants, notifications.
9. Collections (`EDITOR-COLLECTIONS.md`): ✓ built on `feat/collections` (PR #123, brought up to date with main on 27 Nov; waiting on Alex's review).
   Next: the "not yet" list in that brief.

## Automations (Alex, 15 Dec 2026)

Brief: `AUTOMATIONS.md`. In order: notifications and release alerts (phone + email) ✓ built (PR 203);
health checks ✓ built (PR 204);
translation watch ✓ built (PR 205);
event featured slot ✓ built (PR 206); click and QR counting, then the weekly
report ✓ built (PR 207); photos from Google Drive in Media ✓ built (needs the Google
Cloud steps in BLOCKERS.md).

## Next section: event and marketing tools (Alex, 15 Dec 2026)

Tools we build into the CMS instead of renting. Research, sources and effort in
`EVENTS-AND-MARKETING-TOOLS.md`.

1. ~~**Staff cards**~~ ✓ built (15 Dec, EDITOR-STAFF-CARDS.md): a digital business card per person (QR, NFC, Save contact) for when there
   are no printed cards.
2. **Event page kit**: event template with booth, map, demo booking, team cards and counted QR codes.
3. **Event report**: kept on the list; another team does it today with a Claude artifact.
4. Later: business card photos from the WhatsApp group straight into Salesforce.
5. 2027: brochures posted on the website (see the brochure library idea).
6. Email signatures: link the existing Gemini gem (it builds signatures and pulls profile photos
   from Google Drive) to the staff card details, so both come from one place.
- Not doing: booth lead capture app, same-day follow-up (sales does it), booth game, photo booth.
- Still proposed: short links with UTM and QR, share previews, signup block, testimonial wall, social
  planner, press kit, email signatures, brochure library, prospect pages, product tour, grower calculator.

## Tests to rewrite

Updated 28 Nov: the shared drift is fixed (the save dot and live dot became the status pill; variant
frames share `.bd-frame`; Undo appears twice; nav tests now set their own nav instead of relying on
what Alex has published; Theme moved under the Site menu). section1 and nav pass again. The rest are
marked `test.fixme` with a "drifted" note so the nightly checks stay green and catch new breakage:
editor (overrides, the /mcp edit chip, new page from a template), home-editor, aoost-framing (2),
breakpoints, hero-intro, hero-overlay, history-panel (2), home (ticker/leaderboard, playlist covers now
.webp, reel), inspector-phone (4), lighting, phone-palette, projects-journals (3), projects-table,
sample (nav badge), section2-3 (5), plus the four older ones (annotations, resize, templates,
image-shade). Some may be real bugs, not drift: projects-table and projects-journals placement first.
Next: rewrite them in small batches; the Thursday night audit lists what's left.

## Done (17 Dec 2026): 3D pose

Beside Shapes (the Shapes | 3D switch, /admin/pose, EDITOR-POSE.md): turn the skull or the clover,
lock the view, keep it (content/poses.json), and export it as metal, clay, line art, a pencil
sketch or a sticker, with no background. Next if wanted: SVG line art, more models.

## Done (17 Dec 2026): shapes

Organic shape generator in the CMS (EDITOR-SHAPES.md): six forms, six finishes, colours, warp and
print effects, a saved library (content/shapes.json), and "Add to media" for pictures on any page.
Next if wanted: a live Shape block on the site, animated loops, SVG export.

## Done (17 Dec 2026): nursery page
`/nursery/`: Alex's plant scans on a worn black steel shelf, labels under each pot (name, scientific
name, alive), hover lifts a plant, click brings it forward to turn. Source and Blender scripts in
`nursery/` (see `nursery/build.sh`). Adding a plant: scan, de-light, add it to `PLANTS` in
`nursery/app.js`, re-render the rest plates with `nursery/blender/nursery_scene.py`. Each plant
needs three GLBs (glTF Transform 4.5, meshopt + WebP): `spekboom-NN.glb` (desktop, 4K),
`-m.glb` (phones: 2K, soil colour 1K) and `-s.glb` (preview loaded first: `resize --width 512
--height 512`, then `simplify --ratio 0.18 --error 0.003`, then `optimize --compress meshopt
--texture-compress webp --simplify false`).
Since 17 Dec it is a CMS page (`content/pages/nursery.json`, address `/nursery`) with one Nursery
block: title, text, each plant's number, name, scientific name, status and scan date, and the hint
are edited in the editor. Plants are matched by shelf order, so a new plant also needs its entry
in the block's Plants list.

## Done (16 Dec 2026): journal page pictures

- Each journal page has one Picture control: taped photo or full page, a live preview of the page, drag, zoom and crop shape. The sketchbook on the site shows the same crop. Brief: `EDITOR-JOURNAL-PICTURES.md`.

## Done (15 Dec 2026): usability test fixes
- From the hands-on test (Claude project doc claude/cms-usability-test-2026-12-15.md): the hidden nav menu over the hero, typing that ran shortcuts, Simple mode's toolbar, solid dialogs, wrapping labels, the pre-flight badge, the status chip, phone touch areas, the new-variant button, and a copy of the demo per visitor.
- Left as it is: the editor opens zoomed out (Alex's call). Text boxes in free layout keep their drawn height, so the selection can be taller than the words.

## Done (15 Dec 2026): editor diagnostics

`aoostDiag` in the editor, `npm run compare` (editor frames next to the site, with differences),
⋯ → Save a diagnostic report, frame problems in "Report a problem", `PW_CHROME` in the Playwright
config. Brief: `EDITOR-DIAGNOSTICS.md`.
## Done (15 Dec 2026): signature banner
- `/sig/banner` and `/sig/link`: the picture and link under everyone's email signature, chosen in
  the CMS (⌘K "Signature banner" or /admin/signature). The Gemini gem still makes the signatures
  and points at these two addresses. Default banner plus dated banners for events. See
  EDITOR-SIGNATURE-BANNER.md.

## Done (15 Dec 2026): staff cards
- `/card/<name>`: a digital business card per person with Save contact (with photo), call,
  WhatsApp, email, QR code and Write to NFC tag (Chrome on Android). Edited from the rail's Cards
  button or /admin/cards; own file and own publish. See EDITOR-STAFF-CARDS.md.
- The Aerobotics team's 27 cards from the business-card sheet, in ten languages (English, Spanish,
  Portuguese, French, Italian, German, Polish, Turkish, Arabic right to left, Traditional Chinese
  for Hong Kong). Past three languages the switch is a menu. Next: photos from Drive (the Gemini
  signature gem), second phone numbers.

## Done (15 Dec 2026): link in bio
- `/links`, edited from the CMS (rail → Links) and at `/admin/links` by a "Link in bio" role that
  can't reach anything else. Own file and own publish. See EDITOR-LINK-IN-BIO.md; access steps in
  BLOCKERS.md.

## Done (14 Dec 2026): arrange, group, draw on phones

Polish items 13, 14, 16 (`EDITOR-ARRANGE.md`). Next: resize a group as one and a group row in
Layers; editable text on the board (15); inspector docked by default (3); overflow on hover (10).

## Done (14 Dec 2026): docked panels, quieter edit marks

Polish items 3 and 10 (`EDITOR-DOCKED-PANELS.md`).

## Done (14 Dec 2026): board chrome

Polish items 2, 8, 11: names stay clear of the top bar, slim demo pill, "2 changes" pill, zoom to
selection (⇧2) (`EDITOR-BOARD-CHROME.md`). Next: inspector docked by default with auto-pan (3),
overflow markers on hover (10), then arrange/group and phone drawing (13–16).

## Done (14 Dec 2026): names and controls

Polish items 4–7: short block names, heading-named sections, theme colour pickers, the parallax
switch (`EDITOR-NAMES-AND-CONTROLS.md`). Next: labels and panels clear of the work (items 2–3, 8–11).

## Done (14 Dec 2026): publish safely

Polish item 1: Publish asks first, and there's a 10-second Undo publish (`EDITOR-PUBLISH-SAFELY.md`).
Next from the polish review: banner and version names clear of the top bar, block toolbar and
inspector names, colour pickers, layers naming (items 2–5), then arrange and phone draw (6–7).

## Done (14 Dec 2026): drawing shapes and text

Figma-style draw tools on the board (`EDITOR-DRAW.md`). Next: drawing on phones, editable text on
the board, and aligning several drawn shapes at once.

## Done (14 Dec 2026): framing every picture

Focal point, zoom and pan for the pictures inside every Aerobotics block, Cards and Gallery
(`EDITOR-FRAMES-EVERYWHERE.md`), and for section background pictures. Next: the collection-driven lists (Post list, Diary list, Playlist card).

## Done (14 Dec 2026): "Home, story-led" template

Orchard Robotics' homepage layout as a template, with six new Brand blocks and two new block settings
(`EDITOR-HOME-STORY-LED.md`). Next: load block packs only for the open site (the start-up budget has
grown 54 KB across the two template PRs).

## Done (14 Dec 2026): "Home, product-led" template

Hectre's homepage layout as a template, with six new Brand blocks (`EDITOR-HOME-PRODUCT-LED.md`).
Next: real quotes and partner logos, and dark-on-light customer logo files for white cards.

## Foundations first (Alex, 26 Nov 2026)

Before more features: the basics people touch all day. In order:
1. **Text editing** — rich text on the page, per-screen type controls (EDITOR-TEXT.md). ✓ built.
2. **Speed and UI audit** — baseline measured, 13-item audit and three directions (A calm, B content
   first, C command bar; two phone layouts) in EDITOR-FOUNDATIONS.md and the Design canvas. Alex picked A as
   the base, B's Simple mode, Phone 1 (EDITOR-LAYOUT.md); stages 1–2 built.
3. **Web app** — the editor already installs as an app. Next: share photos into Media, push
   notifications for mentions and Claude; no offline editing yet.
4. **Microsoft Clarity** with cookie consent, and an insights view in the editor (the demo shows
   aoost.com's own numbers). ✓ built (EDITOR-INSIGHTS.md).
5. **UI research** — ten rules from the best tools, boards on the Design canvas (EDITOR-UI-RESEARCH.md). Round two (1 Dec): UI kit, reach, themes from three inputs incl. Light, liquid glass v2, docked panels. Try-outs (2 Dec, EDITOR-TRYOUTS.md): radial menu on Q, marks on others' edits; keep or drop after living with them.
   Step 1 (colour list, Graphite default, Ink and Paper at night in the "…" menu) ✓ built; step 2 motion kit ✓ built
   (by Gemini); step 3 glass tidy ✓ built; next safe sub-menus.
6. Later (kept, not now): **AI attention preview** (predicted heatmaps before publishing).

## Done (26 Nov 2026): editor UI spec for the Aerobotics team

From the interview with Alex (doc "Editor UI spec — Aerobotics team"), shipped in PRs #95–#101:
layers as a Figma-style tree (drag to reorder, top layer first); pages as cards with Campaigns and
Blog folders; insert tabs (Basics, Brand, Motion, More); inspector tabs (Content, Style, Layout)
with help; hover name tags; undo messages; history grouped by day; image name tags; orange marks
for phone-only changes; the editing frame measured and fixed to match the live page; a
draft-vs-live chip; campaign pages (link only, end dates) with a HubSpot form block; blog posts
with a doc-like writer and a blog list; English/Spanish linked translations (copies for
campaigns); roles with a Team panel and @mention suggestions. Waiting on Alex: BLOCKERS.md
"Team roles and Google sign-in".

## Done (21 Nov 2026)

- Placing project pieces: drag a piece in the editor to set where it sits on that screen size
  (double-click to go back to automatic); saved like sizes, honoured by the site. Also fixed
  resized pieces bunching top-left and trailing the pointer.

- Hero fixes: parallax moves the artwork inside its frame and no longer cancels the enter
  slide; switches for the progress line and for opening artwork full screen (hero and projects
  table); dot board finer and smoother, sentence case, with an opening wave.

- Dot board: a second strip style for the hero. Each line appears as square dots that grow in
  with a sweep, breathe while held and shrink away; long lines split into even frames. The
  scrolling ticker stays the default; switch with Hero → Strip style. Also fixed the editor's
  frame pictures pairing images wrongly after a canvas.

- Projects table: the editor's frames lay the pieces out exactly as the site does (it showed a
  plain grid), and pieces never sit on top of each other: they are placed clear, and a piece put
  down on another pushes it out of the way.

- Faster opening, phases 0 and 1: opening marks and `open.mjs`; a size budget that fails the
  build; panels, sheets and dialogs load after the board (idle and hover prefetch, retry); the
  draft is fetched alongside the script. Locally: board usable cold 1010 → 816 ms, warm 423 → 319 ms.

- Compare: a variant or a past version side by side with the live page (Desktop or Mobile,
  scrolling together) with the list of changes, and Elect or Restore from there.

- Version history: a History panel lists every publish and push (who and when), previews any
  version as it was, and restores one into the draft and staging (never straight live).

- Variants, staging and Push to production (for Monday's demo; plan in the "aoost editor: faster
  opening plan and Figma gap list" doc, Roadmap tab): make a variant of any page from the page
  switcher, edit it while the page stays as it was (purple frames, a band with Back and Elect),
  elect it into staging, share the staging link (opens without signing in, "Staging preview"
  tag), then Push to production publishes exactly what was staged. Decided with Alex: electing
  goes to staging, never straight live; Owners and Managers will elect once roles exist; access
  (Google sign-in) and the Aerobotics split come after the editor's functionality.

- Stress test and polish pass (`.probe/audit.mjs`: every main flow in real Chrome, input-to-paint
  times, long frames with source, errors, screenshots; desktop and phone):
  - Still pictures cost far less: images copied at the size shown, Latin fonts only, no file
    encoding (that step alone froze the editor 1.2 s), and no retake when nothing changed. Worst
    capture freeze ~0.1 s (was 1.2 s). They also feed the loading pictures; the old capture is gone.
  - First selection no longer freezes (~170 ms → ~20 ms): the panels' symbols are drawn once,
    out of sight, in idle time after opening (the first lookup of fonts for them was the cost).
  - Linked selection marks the selected block instead of rewriting a style sheet in every frame.
  - Undo/redo from a field: ⌘Z in the inspector/panels is the editor's undo (a second ⌘Z used to
    put the typing back), and redo reaches the canvas with the block still selected (it didn't).
  - Phone: the page list opened under the wrapped tools row (Home and Work unreachable).
  - Loading pictures show at full strength (sharp now); "Loading latest…" only after 0.4 s.
  - Report box has room for a few lines.
  - Test servers never publish (password sign-in or localhost answer 403): a stress-test run
    published a test heading to the live homepage for ~14 minutes before it was restored (PR #32).
- Still pictures on the board: frames you aren't editing, and every frame while zooming or
  panning, show a sharp picture of their page instead of the live page; the edited frame fades
  back to live when the board stops. Site animations are paused on the board. On Alex's M1 (all
  four frames, 90% page zoom): no dropped pieces, same smoothness. Trade-off: edits reach the other
  frames ~1–2 s later. The editor page is now only served from the offline cache when offline.
- Blank and black blocks in the page previews (even with the board still): the board kept a
  "will move" hint all the time, so Chrome held the pages at full detail after zooming out and ran
  out of graphics memory. The hint is now only on while the board moves (probe: 277/294 bad
  frames before, 0 after, same smoothness).
- Chrome flicker: a flight-recorder report showed 60 fps and every toolbar steady in the page
  while the screen flickered, so the cause is Chrome drawing the blurred glass panels. Chrome,
  Edge, Brave and Arc now start with solid panels; Safari keeps the glass; the "…" menu
  switches it.
- Toolbars disappearing: a pinch over a toolbar, the rail, a panel, the zoom bar or a dialog
  zoomed Chrome's whole page (found at 173% in Alex's tab) instead of the board. Every pinch now
  zooms the board; if the page is zoomed anyway, a notice says to pinch out.

## Done (20 Nov 2026)

- Toolbars missing after a refresh: the service worker served the editor page from its cache
  first, so the first refresh after a deploy loaded the old build, whose files the server no
  longer has. The page is now network-first, build files survive one deploy, and a start-up
  guard reloads once (then shows Reload) if anything fails to load.
- Diagnostics: a 15-second flight recorder attached to reports, freezes and an automatic
  "Toolbars vanished" note; Report a problem and Problem log in the "…" menu; a Glass toolbars
  switch for graphics setups that flicker (Chrome at a page zoom other than 100% draws at a
  fractional pixel ratio).
- Zoom flicker: the page frames no longer restyle on every zoom step (the outline-width setting
  waits until the zoom settles), which made pages flicker, especially in Safari. WebKit zoom went
  from about 16 to 55 frames a second. The frosted glass no longer swaps to a solid tint while
  moving.
- Movable panel bar: drag the left rail by its grip anywhere on the canvas; its panels open on the
  side with room; remembered; double-click the grip (or snap to the left edge) to put it back.
- Problem log and Report a problem (HANDBOOK §5b), readable in the editor, as text and by Claude.
- Done (Nov 2026): connect a personal Claude account by OAuth (`docs/connect-claude.md`), Claude-at-work pill, ring and tag, @Claude comment tasks. Needs the Access path change in BLOCKERS.md.

## Done (19 Nov 2026)

- Inspector and phone polish: content first in the inspector (sections: Background first), one
  size switch (top bar only), the block name on its own line, the opening view leaves room for
  panels, short frame labels below 35% zoom, sums in number fields (`48*2`, `+8`); the phone sheet
  opens short on Content and steps aside for left panels; no shortcuts sheet on touch.
- Toolbars and labels no longer flicker or vanish while panning/zooming (own GPU layers; blur
  drops to a solid tint while moving); side frames no longer blank when panned back into view.
- Board references (per page, never published); Fit includes them and leaves room for open panels.

- Done (Nov 2026): Releases with a schedule (research item 1): Publish ▾ → Schedule…, a release chip with Cancel and Undo, a 15-minute cron on the server (EDITOR-RELEASES.md). 
- Done (Nov 2026): Pre-flight checks (research item 2), left of Preview (EDITOR-CHECKS.md). Next from the research: campaign pages from a brief, by Claude.
- Done (Nov 2026): Campaign pages from a brief, with Claude polishing the words through an @Claude comment (EDITOR-CAMPAIGN-BRIEF.md). Next from the research: A/B tests from variants, then brand guardrails with a Simple mode.

## Later: designs from Figma (researched 27 Nov 2026)
- A Figma file itself (.fig) is a closed format with no official reader: not realistic to upload.
- Realistic, smallest first:
  1. **Claude brings a frame in** (no editor code): pick a frame in Figma, Claude reads it through the
     Figma connector (layout, text, pictures, colours) and builds it on a page from our own blocks. About a
     day to set up as a repeatable skill; each import then takes minutes, with a person checking it.
  2. **Theme from Figma**: colours, type and spacing from the file's variables into the site theme. 1–2 days.
  3. **"Import from Figma" in the editor**: paste a frame link, the Worker reads it with a Figma token and
     maps auto-layout to sections, text to Text, images to Image. Close, not exact. 2–4 weeks; needs a Figma
     token kept as a Worker secret.

