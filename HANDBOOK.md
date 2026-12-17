# aoost CMS handbook

Read this first. It is the current picture of the CMS and visual editor: what it is, how it is
built, how to work on it, and where it is going. `SPEC.md` is the original spec (still right on the
content model; some details have moved on). `DECISIONS.md` is the running log of choices.
`ROADMAP.md` holds the agreed next steps and the decisions behind them.

Last updated 19 Nov 2026.

## 1. What it is

A Framer-style visual editor and CMS. It was built for Alex's art site (alexoostendurp.com) and is
being grown into one editor that can also run the Aerobotics website once that moves in-house.
The plan is one shared editor ("the engine") with a site pack per website; they can be split into
separate deployments later. Until the split, everything lives in this repo.

- Public site: static HTML/CSS pre-rendered from JSON content, minimal JS.
- Editor: `/admin` (dark, Photoshop/Figma-style workspace, infinite board with one frame per
  breakpoint, inspector, layers, media, pages, command palette, phone layout).
- Claude connector: `/mcp` (MCP over HTTP) so Claude can read and edit the draft live.

## 2. Stack

| Concern | What |
| --- | --- |
| Code | TypeScript, React, Vite; editor engine is Puck (`@puckeditor/core`) with our own components, fields and board |
| Hosting | One Cloudflare Worker (`aoost-cms`) serves the site, `/admin`, `/api/*`, `/mcp`, `/media/*` |
| Content | JSON in `content/` (site.json, collections.json, pages/*.json), versioned by git |
| Draft | A Durable Object (`DraftStore`) holds the working draft, broadcasts edits over WebSocket to every open editor, merges new deploys into the draft (three-way) |
| Media | Cloudflare R2 bucket `aoost-media`, served and resized through the Worker |
| Auth | Cloudflare Access in front of `/admin`, `/api/editor/*`, `/mcp` (each person signs in with their email). Local dev uses a password (`AUTH_MODE=password`, `EDITOR_PASSWORD` in `.dev.vars`) |
| Publish | The editor commits `content/` to GitHub via the API; the "Deploy CMS" Action tests, builds and runs `wrangler deploy` |
| Cost | Free tiers only |

## 3. Map of the code (`cms/src`)

| Folder | What lives there |
| --- | --- |
| `schema/` | Zod content model: Site, Page, Section, Node, Responsive values, validation |
| `model/` | Pure logic: page ops, op log and diffs, three-way merge, nav, library, board references (`refs.ts`) |
| `render/` | Turns content into HTML/CSS (the same renderer for the public site, preview and editor frames) |
| `responsive/` | Breakpoint resolution (mobile base → tablet; desktop → widescreen) |
| `components/` | Blocks. Generic ones (Text, Image, Video, Gallery, Embed…) and the site pack `components/aoost/` (Hero, Projects, Journals, Playlists, Rodeo…). Each block: component, Puck fields, styles, test |
| `components/aoost/runtime/` | Small plain-JS runtimes for the public site (projects table, viewer, journals, playlists) |
| `editor/` | The editor app. `board/` (infinite canvas, frames, zoom, references), `workspace/` (top bar, rail, inspector, publish), `fields/` (custom inspector controls), `canvas/` (drops, image adjust, resize), `commands/` (palette, shortcuts), `touch/` (phone gestures), `ui/` (panels) |
| `worker/` | The Worker: routing, auth, editor API, DraftStore, media, publish, MCP server |
| `mcp/` | Tools the Claude connector exposes |

Tests: unit tests next to the code (`*.test.ts`, Vitest), browser tests in `cms/tests/` (Playwright,
against `wrangler dev`).

## 4. Key ideas

- **Responsive model:** four breakpoints. Mobile is the base; tablet (600–899) and desktop (900+)
  inherit from mobile; widescreen (1600+) inherits from desktop. Only changed values are stored.
  Content (text, media, links) is never per-breakpoint; layout and style are. Mobile is the base in
  *storage*; the editor *presents* Desktop as the reference ("Editing Desktop", "Reset to desktop")
  and writes the base for you (see DECISIONS.md, the `setOnly` note).
- **One draft, many views:** the board shows the page once per breakpoint. The active frame is
  Puck's editable preview; the others are live read-only renders of the same draft.
- **Draft vs published:** edits go to the draft (DraftStore). Publish writes `content/` to GitHub.
  New deploys are merged into the draft so a stale draft can't undo them.
- **Nothing outside a frame is on the site:** board references are stored per page in the
  DraftStore (`refs:<pageId>`), never in content, never published.
- **Variants, staging and production** (`model/variants.ts`, `editor/workspace/staging.ts`):
  - A variant is a copy of a page to try ideas on: a page with `variantOf` (its page's id),
    `variantName` and `variantIds` (copied block id → the page's block id). It always stays a
    draft, so it is never built, listed or linked on the site. Make one from the Pages panel (the
    copy icon on a page's row, shown on hover), the page switcher ("New variant of …") or ⌘K.
    Variants are listed under their page in both, with × to delete one. While one is on screen the frames turn purple and a band says
    which variant of which page it is, with Back and **Elect to staging**.
  - Electing puts the variant's content on its page (same id, address, title and nav place),
    gives copied blocks their original ids back (so section links keep working and only real
    edits count as changes) and removes the variant. Then the draft goes to staging.
  - **Staging** is a frozen copy of the draft in the DraftStore (`stg:f:`, `stg:b:`, `stg:meta`)
    with a share link, `/staging/<token>/…`, that anyone can open without signing in, rendered
    exactly like the site with a small "Staging preview" tag (noindex, not in robots). The token
    stays the same across updates; "Empty staging" turns the link off. The Publish sheet shows
    it: Copy link, Open, Empty staging, **Push to production**, and Send to/Update staging.
  - **Push to production** publishes exactly what is in staging (not the draft as it is now),
    through the same GitHub commit and rebuild as Publish, and refuses if the live site changed
    since it was staged (send it again first). Publish still publishes the draft directly.
  - **Version history** (`worker/history.ts`, `ui/HistoryPanel.tsx`, rail clock icon): the
    publish branch's commits that changed `content/`, newest first, read from GitHub (so it
    needs GITHUB_TOKEN; a test server shows "works on the live editor"). Commits now end in
    "(by <name>)" from the sign-in email. **Preview** opens `/preview/_version/<sha>/…` (behind
    the editor sign-in), rendered from that commit's files. **Restore** puts that version in the
    draft (keeping today's variants where their page exists; ⌘Z undoes it) and sends it to
    staging, so it is checked and pushed like anything else.
  - **Compare** (`workspace/CompareView.tsx`, `workspace/compare.ts`): a full-screen view with
    two renders side by side at Desktop (1440) or Mobile (390) width, scaled to fit, scrolling
    together, and the change list underneath (`pageItems` / `summarizeChanges`, the publish
    sheet's words). From the variant band ("Compare": live page vs what electing would make
    live, then Elect) and from History ("Compare": that version vs live, everything it changes
    across the site, then Restore). The live side renders the published content at
    `/preview/_live/<slug>/`; version and live previews show draft pages too (signed in).
  - The variant band sits bottom centre, beside the zoom bar, so it never covers the page.
  - Not yet: roles (anyone signed in can elect, restore and push).

- **Link in bio** (`/links`, EDITOR-LINK-IN-BIO.md): its own file `content/links.json`, its own
  draft (DraftStore `links:draft`) and its own one-file publish (`worker/links.ts`); site publishes
  leave it alone (`SEPARATE_FILES`). Edited from the rail's Links button (a sheet) or at
  `/admin/links`, where the `links` role (Team → "Link in bio") is kept. The page is static HTML
  from `render/links-page.ts`, which also draws the editor's phone preview.
- **Shapes** (EDITOR-SHAPES.md): an organic shape generator (rail "Shapes", ⌘K, `/admin/shapes`).
  Shapes are seeded recipes (`model/shapes.ts`) drawn by one WebGL 2 shader (`editor/shapes/`);
  the library is its own file, `content/shapes.json`, and pictures reach pages through "Add to media".
- **3D pose** (EDITOR-POSE.md): the studio's 3D side (Shapes | 3D, ⌘K "3D pose", `/admin/pose`).
  Models in `cms/public/pose/` (made with `pose/export_model.py`), drawn with three.js plus one
  shader for ink, hatching and sticker borders (`editor/shapes/pose/`); saved views are
  `content/poses.json`.
- **Strip style (hero).** The strip under the hero is either the scrolling ticker or a dot board
  (`tickerStyle: "scroll" | "dots"`, Hero block → "Strip style"). The dot board
  (`runtime/dots.js`) draws each line on a canvas as a grid of square dots that grow in with a
  sweep, breathe while held, then shrink away before the next line; long lines are split into
  even frames. Same lines as the ticker (day/late/both, top score, visitors). Options: seconds
  per line, faint grid on or off. Animations live in the `EFFECTS` map (only `breathe` for now);
  adding one there and to the field's options is all a new animation needs.
  Text is drawn at 4×4 sub-pixels per cell and each cell keeps its share of ink, so letter edges
  get smaller dots (smooth, not stair-stepped). Lines show in sentence case. The first time the
  board shows (once the display font is ready) a wave of dots runs across the empty grid.
- **Dot board: how lines appear.** "Breathe" (dots grow in with a sweep) or "Resolve": a rough
  ghost of the line flickers up in small dots (the letters slightly bigger, the area around them
  smaller), then a wave sweeps across where dots swell into big circles drawn with `xor` (so
  overlaps cut lens shapes) and settle into the solid letters as the ghost falls away. An effect in
  `EFFECTS` can draw for itself (`draw`), ask for the ghost cells (`ghost: radius`) and set its own
  timing; Resolve needs at least 3.6 s per line.
- **Dot board look: Glass.** "Look": Flat or Glass. Glass draws the board onto a light layer,
  then lights the canvas from it (`present`): two downscaled, blue-tinted copies added for bloom,
  the cells with a faint cool cast, and a little grain, on a black strip. Each cell's brightness
  comes from how deep it sits in its stroke (`shade`: a distance transform), plus a two-cell halo
  of dim blocks timed like the nearest lit cell. Works with every effect and idle. The editor
  loads dots.js on demand (vite `LATER`), keeping its first download under budget.
- **Dot board looks: Glass block and Liquid glass.** `runtime/lens.js` (WebGL 2) takes the canvas
  before the 2D context: the board draws as usual onto a light layer, and a shader shows it through a
  bar of square glass (glass block: ribbed, magnifying squares with bevels; liquid: soft squares, the
  light swims, caustics). Clarity bends only towards each square's rim and lays a crisp copy over the
  bent light. Settings in Hero → "glass block / liquid glass settings" (`dotGlass`; defaults from the
  studies: clarity .65, squares 18px, refraction .3, shimmer .7, wobble 1.5). Behind glass the dots
  fill their cells (solid light) and the dot grid is off. No WebGL 2: the board stays flat. The
  studies page: https://claude.ai/artifact/1oypALjRAJ5DwkCuQwirxE
- **Dot board idle and size.** "After the last line": repeat the lines, or show each line once and
  then play an idle animation (`IDLE` in dots.js: `wave`, `twinkle`; each is a level 0–1 per cell
  over time, so adding one is a function plus an editor option). `sky` ("Wave, then night sky",
  sky.js) keeps state, so it is made per board: 8 s of wave, a 1.6 s hand-over, 11 s of faint
  twinkling stars with three quick shooting stars, then the wave eases back. Lines that arrive later (the
  visitor number) still get their turn, then it idles again. "Idle animation speed" scales its
  time (0.5 = slow). "Text size" is the letter height as % of the strip.
- **Simulated visitors.** Hero → "Simulated visitors" and "how often" (rare / sometimes / often).
  `runtime/phantoms.js`: on some visits only (35/60/90%), after a wait, a cursor in the real ghost
  style turns up with its own hand (pace, how much it arcs, which way) and strings together one to
  four habits (`BEHAVIOURS`: reader, browser, arranger, fiddle, wanderer), then leaves off an edge
  or just stops. Reaches are quick (Fitts-like, ~0.15–0.6 s), each a cubic curve of its own shape
  (nearly straight, shallow or deep arc, S-bend) with a slow wobble; long reaches land a little
  short or wide and get one or two small corrections; resting hands drift. The arranger really
  picks up a projects-table piece and moves it, through a `ghostdrag` event that projects.js
  handles like a drag (never a tap, ignored while a real person holds the piece). Nothing is sent
  or counted. Skipped for reduced motion, inside Claude's previews and in automated browsers
  (`navigator.webdriver`); `?ghosts=demo` shows them quickly anywhere.
- **Hero switches.** "Progress line under the artwork" (`reelBar`) and "Click artwork to open it
  full screen" (`reelViewer`); the projects table has "Tap a piece to open it full screen"
  (`viewer`). Older content: all on.
- **Parallax.** The drift is a `transform`, so it adds to an enter animation (which animates
  `translate`) instead of cancelling it. A block can name the part that drifts with
  `data-parallax-inner`: the hero's artwork moves at the Parallax amount × the scroll speed
  (positive lags, negative runs ahead) inside its frame. It's enlarged by 45% of the amount
  (0.45 → 1.2×) from the side the drift won't uncover, and starts still on the first screen.
- **Artwork pan (hero).** "Artwork pan": off / right to left / left to right, with seconds per
  pass and distance (% of width). Pure CSS: each reel image is enlarged (`scale`) and glides
  (`translate`, alternating), on top of its own framing transform. No scroll needed; it plays from
  load. Marked `data-motion="keep"`, so it keeps playing in the editor's frames, where other site
  motion is paused (frame-css.ts).
- **No sideways overflow.** `html` and `body` clip horizontally (`overflow-x:clip`), so a block
  sliding in from the side can't widen the page on phones.
- **Resized pieces and their position.** A piece's per-size "size" is a CSS `scale`, which also
  scales the piece's `translate` (CSS applies the scale property around the element's origin, after
  the transform). `pieceTransform` (table.js) divides it out, so the site and the editor's frames put
  a resized piece's centre exactly where the layout says, drags follow the pointer 1:1, and the
  drag limits use the scaled size.
- **Placing pieces.** In the editor, click a piece and drag it (the box, not a corner) to place it
  on that size; double-click the box to let the table place it again. The spot is saved with the
  size (`ItemSize.x/y`: the piece's centre as fractions of the table's width and height, kept where
  the whole piece stays on the table) and written as `--px/--py` per size (`sizeDecls`). The site
  and the editor's frames read them (`placeOf`) and `clearLayout` pins placed pieces there (y
  against the table's final height) while the automatic ones move clear. Placing on Mobile writes
  `x: null` on Desktop when Desktop had no spot, so the bigger sizes stay automatic (`--px: none`).
  The editor frames re-lay the table whenever sizes or spots change, so they match the site.
- **Picking items on the canvas.** Clicking a piece or fixture opens its own item in the inspector
  (and closes every other open item in that block's lists), scrolled into view (`editor/canvas/
  reveal.ts`, found by the list's field label). Fixtures are slots with `fixture: true`
  (`.fixture[data-fixture=i]`, listed last so they win over pieces under them): drag the box to move
  one (its x/y % of the table), drag a corner to resize it (its width px); both shared by every
  size (`setItemKeys`). Fixture slots aren't framed or dropped onto (`slotAtPoint` skips them).
- **Nav in the editor.** Clicking the nav in the editable frame opens the Navigation panel (the
  wrapper used to be `inert`, which swallowed clicks; now it catches them and never follows links).
  The frames show the nav as the site does: links only to published pages (`live()` in
  nav/model.ts ignores editing). Logo text may be empty: the logo is then just the symbol
  (`.pill-logo.mark-only`, aria-label "Home"), which then shows even if "Sun mark" is off.
- **Frame stills and canvases.** `captureFrame` (board/stills.ts) turns canvases into pictures
  before pairing the copy's images with the page's; those pictures are marked
  `data-from-canvas` and left out of the pairing, or every image after a canvas shifts by one.

## 5. How to work on it

```
cd cms
npm ci
npm test                 # unit tests
npm run build            # type check + editor + site
npx wrangler dev --port 8787 --var AUTH_MODE:password   # local editor at /admin
E2E_PORT=8787 npx playwright test                       # browser tests
```

- Branch per change, ideally in a worktree (`git worktree add -b <name> /tmp/aoost-<name> main`,
  then symlink `cms/node_modules`). Never commit `cms/node_modules` or `.dev.vars`.
- Every push to `main` deploys (the "Deploy CMS" workflow). Open a PR, merge with
  `gh pr merge --merge`, watch the run with `gh run watch`.
- Big pieces of work get a brief (`EDITOR-*.md`, `SITE-*.md` at the root) describing the goal,
  choices and checks, then are built and merged. The briefs are a good record of why things are
  the way they are.
- Screenshots in `docs/screenshots/` are regenerated by some browser tests; restore them
  (`git restore docs/screenshots`) unless the change is about them.
- Media for local dev lives only in the cloud R2 bucket, so images uploaded through the editor show
  as broken locally. That's expected.

**Test servers never publish.** `POST /api/editor/publish` answers 403 when the server signs in
with the password (`AUTH_MODE=password`, what every local/test server uses; production uses Access)
or runs on localhost, unless `ALLOW_LOCAL_PUBLISH=1` (a stress test once clicked Publish on a local server holding the real
GitHub token and changed the live homepage). Test copies of `.dev.vars` also leave out `GITHUB_TOKEN`.

## 5b. When something goes wrong: the problem log

The editor keeps a log of what goes wrong while people edit: script errors (editor and frames),
failed requests and saves (with status and message), the live connection dropping for more than
5 seconds, freezes over 400 ms (Chrome only reports these), and failed publishes. Each entry has
when, who (their login), what happened and where the editor was (page, screen size, zoom,
selection count, browser, OS, window size, build). People add their own notes with
**Report a problem…** in the top-right "…" menu (or ⌘K). The newest 400 entries are kept in
the DraftStore (`problems`), never in content.

**Flight recorder** (`editor/flight-recorder.ts`): the editor keeps a rolling record of the last
60 seconds (a report takes it at the moment the dialog opens): slow frames and frames per second, the board starting and stopping (with zoom),
every change to a toolbar (removed, hidden, faded, off screen), window and pixel-ratio changes,
and the GPU name. A report, a freeze note and an automatic "Toolbars vanished" note all carry
it. Reading it: if a toolbar changes in the record, the page really changed (a code bug); if
the record shows the toolbars steady while the person saw them flicker, the browser's drawing
dropped them (graphics). That is what Chrome does with the blurred "glass" panels: a real
report (Chrome 157, M1, 90% page zoom) held 60 fps with every toolbar steady in the page while
the screen flickered and the report dialog showed a smeared strip. So Chrome-based browsers
start with solid panels (`editor/display.ts`); Safari keeps the glass; **Glass toolbars** in
the "…" menu switches it either way, kept per browser.

**Still pictures on the board** (`board/stills.ts`, `board/FrameStill.tsx`): four live pages
scaled on every zoom step were the root of the board's flicker (dropped pieces, a page lagging its
frame by a step, thin lines shimmering). Each frame keeps a picture of its own live page (copied
from the frame: pieces placed, current edits, fonts and images embedded, drawn through an SVG onto a
canvas at design size). The board shows the picture for every frame while it moves and for frames
you aren't editing; the edited frame fades back to live ~0.2 s after it stops. A click on a picture
is forwarded to the page under it (same block gets picked). Pictures are retaken 1.2 s after edits,
frame loads or height changes, never while the board moves (one capture blocks ~0.1 s). The site's
own animations are paused in the board's frames (`stillMotion`); Preview and the site still move.
`scripts/probes/tiles.mjs` and `stills.mjs` measure it in real Chrome.

**Warm-up** (`editor/warmup.ts`): in idle time after opening, every character the panels use is
drawn once out of sight (one small piece per idle moment), so the first inspector doesn't pay for
the font lookup (~170 ms on Alex's Mac).

**Undo in fields** (`board/keys.ts`): ⌘Z / ⇧⌘Z in a page field (inspector, panels, text typed in
a frame) is the editor's undo; the field is left first so it shows the undone value. Search boxes
keep the browser's own undo. `PuckSync` skips the echo of a canvas edit only once (redo brings that
same page object back and must reach the canvas).

**Measuring** (`cms/scripts/probes/`, see its README): `audit.mjs` (every flow, Event Timing input→paint, LoAF with source,
errors, screenshots; never clicks Publish), `trace-click.mjs` (Chrome trace of one action, broken
down), `profile.mjs` (CPU profile mapped to source; build with `SOURCEMAP=1`), `undo.mjs`,
`open.mjs` (how fast the editor opens, cold and warm, from the editor's own marks).

**Opening fast** (plan: the "aoost editor: faster opening plan" doc):
- Marks: `aoost:modules` (the start-up script has run), `aoost:draft` (draft loaded), `aoost:shell`
  (editor drawn), `aoost:board` (first frame shows its page). `open.mjs` reads them; so can anyone
  in DevTools (Performance → Timings).
- Panels, sheets and dialogs load after the board (`src/editor/parts.ts`, `lazy.tsx`): Pages,
  History, Insert, Media, Navigation, Theme, Fonts, Global, the publish sheet, Compare, the
  palette, the shortcuts sheet and the problem log. Idle time after the board fetches them one by
  one; hovering a rail button or Publish fetches that one first. A failed download is retried once,
  then the part says it couldn't load, with Reload. New panels go in `parts.ts`, and their files
  in the `LATER` list in `vite.config.ts` (or they end up in the start-up file).
- The draft is fetched by `index.html` while the script downloads (`window.__aoostPre`, used once
  by `api.ts`).
- The build fails if the start-up files grow past `scripts/bundle-budget.json` (decided with
  Alex): `check-bundle.mjs` prints the size every build. Lower the budget as phases land.
- Measured locally (median of 5, `open.mjs`): board usable cold 1010 → 816 ms, warm 423 → 319 ms;
  longest frame while opening cold 831 → 645 ms, warm 290 → 209 ms; start-up files 6 → 3,
  1644 → 1583 KB. The palette and shortcuts sheet stay in the start-up file (⌘K then typing at once
  lost letters when the palette loaded late).

**Projects table** (homepage, `components/aoost/runtime/table.js`): the site's script and the
editor's frames lay the pieces out with the same code, so the Desktop frame shows the table as the
site does at that width (the editor used to show a plain grid there). Pieces never sit on each
other: the first layout places them one at a time, each at its spot or the nearest clear one (the
table grows taller when they can't all fit, as on narrow phones), and a piece put down on another
stays where it was put while the ones in its way slide clear. "Clear" is judged on the paper with
an 8 px gap, so shadows may still overlap. Resize handles find a piece by its drawn box.

**Board layer hint**: `.bd-world` gets `will-change: transform` only while the board moves
(`is-moving` / `is-interacting`). Left on, Chrome kept the pages at the detail they were first
drawn at; after zooming in then out, four long pages overran the graphics memory and pieces of the
previews dropped out even with the board still (`scripts/probes/tiles.mjs`: 277 of 294 frames bad on
Alex's M1, 0 after).

**Pinch guard** (`editor/pinch-guard.ts`): a trackpad pinch reaches Chrome as ctrl + wheel and
Safari as gesture events, and the browser zooms the whole page unless the page cancels them.
The board only cancelled pinches on itself, so a pinch over the toolbars, rail, panels, zoom bar
or a dialog zoomed the page and pushed the toolbars out of sight ("toolbars disappeared"). The
guard cancels every pinch on the editor window and each frame (without stopping it, so the board
still zooms), except while the browser's own zoom is already on: then a pinch goes to the
browser, so pinching out undoes it. If the page is zoomed anyway, `BrowserZoomNotice` says to pinch out, and the
recorder and report context log the browser's pinch zoom.

**Start-up guard**: an inline script in `index.html` reloads once (and notes it) if a build file
fails to load or nothing draws in 15 s, then offers a Reload button; `editor/load-guard.ts` does
the same for on-demand parts and for an editor drawn without its toolbars. The service worker
serves the editor page network-first (cache only when offline, never just because the network is slow), so a refresh after
a deploy always gets the new build; build files are kept across one deploy in
`aoost-editor-assets`.

Read it:
- In the editor: "…" menu or ⌘K → **Problem log** (Copy all for a message or a chat with Claude; Clear).
- As text: `GET /api/editor/problems?format=text&limit=100` (signed in).
- Through the Claude connector: the `get_problem_log` tool (optionally `kind`: error, request,
  connection, stall, publish, report).

When Alex says "something went wrong", read the problem log first.

When the canvas and the site look different, see `EDITOR-DIAGNOSTICS.md`: `aoostDiag.problems()`
in the editor, `npm run compare` for pictures of every frame next to the site, and the ⋯ →
**Save a diagnostic report** file Alex can drop in the chat. In cloud sessions run browser tests
and the compare command with `PW_CHROME=/usr/bin/google-chrome`.



- GitHub repo: `atomdev24/aoost` (Alex's personal account).
- Cloudflare: Worker `aoost-cms`, R2 `aoost-media`, Access policy for the editor.
- Secrets: Worker secrets (GitHub token for publishing, Access settings) and `.dev.vars` locally.
  Never commit or print them.
- To let another person or Claude account work on it: give their GitHub account access to the repo,
  and add their email to the Cloudflare Access policy for editor access.

## 7. Making a second site (Aerobotics)

The engine is reusable; the aoost-specific parts are the `components/aoost/` pack, the theme in
`content/site.json`, a few hard-coded names (Alex, aoost, the repo, the domain) and the Worker and
R2 names in `cms/wrangler.jsonc`. The plan (see `ROADMAP.md`):

1. Move hard-coded names into a site config.
2. Keep generic blocks in `components/`, site packs in `components/<site>/`.
3. A second site = its own content folder, pack, theme, Worker, R2 bucket and Access policy,
   deployed from the same engine. Split into its own repo when it needs to live separately.
