# Editor diagnostics: seeing what the canvas shows

Goal (Alex, 15 Dec 2026): give Claude (and Alex) tools to see how the editor and the published
site render, so a "the canvas doesn't match the site" problem can be found from numbers and
pictures instead of screen recordings.

## What there is

1. **`aoostDiag` in the editor** (`cms/src/editor/diag/`). In the browser console, or from a
   Playwright script, on `/admin`:
   - `aoostDiag.frames()`: every frame on the board (edited, other sizes, variants): size, layout
     mode (standards or quirks), frame height vs the page's own height, the still picture's height
     and where its content ends, each section's top and height, and anything hanging below the page.
   - `aoostDiag.problems()`: the same, read as plain sentences ("Tablet frame is 33 px taller than
     its page"), empty when all is well.
   - `aoostDiag.picture(bp)`: a PNG data URL of one frame as the board draws it.
2. **Compare command**: `npm run compare` (in `cms/`, with `wrangler dev` running). For every
   page and every frame on the board it takes the frame as the board draws it
   (`aoostDiag.picture`) and the draft preview (`/preview`) at the same width, scrolled one screen
   at a time the way a visitor sees it, and lists: layout mode, where each page ends, the rows
   that differ, and `aoostDiag.problems()`. Pictures: editor, site and the differences in magenta.
   Writes `cms/test-results/compare/index.html` (for a person) and `report.md` (for Claude); exits
   1 when something differs. `--page home,about`, `--sizes mobile,desktop`, `--demo` (the
   Aerobotics demo, no password), `--base <url>` and `--draft report.json` (load the page from a
   diagnostic report into the local draft first; refused for anything but localhost).
3. **Diagnostic report from the editor**: ⋯ → **Save a diagnostic report** downloads one JSON file:
   the page's draft, `aoostDiag.frames()` and `problems()`, the editor context and the last minute
   of the flight recorder, and a small picture of each frame. Drop it in the Claude project; Claude
   loads the draft locally with `npm run compare -- --draft <file>` and sees exactly what you see.
   "Report a problem" also attaches `aoostDiag.problems()` to the problem log.
4. **Browser tests in cloud sessions**: `PW_CHROME=/usr/bin/google-chrome npx playwright test`
   (and `npm run compare`) use an installed Chrome when Playwright's own browser can't be
   downloaded. Set once in `playwright.config.ts`, so every spec takes it.

## Choices

- Measurements come from the real frames on the board, not a second renderer: what is measured is
  what Alex sees.
- The diff uses sharp, already a dev dependency (no new dependency).
- The site is captured screen by screen, not in one tall window: a tall window makes `100vh`
  sections grow, which no visitor sees.
- The diagnostics code loads after the editor (its own file), so the editor starts no slower.
- The report holds the draft of the page on screen and nothing personal (no emails, no tokens).

## Also needed (Alex)

The editor's Claude connector (`/mcp`) lets Claude read the live draft and the problem log
directly. It isn't connected to Claude yet: steps in `BLOCKERS.md`, "Connect your own Claude
account".

## Checks

- Unit tests for the problem rules (`diag/rules.test.ts`).
- `tests/diagnostics.spec.ts`: `aoostDiag` answers on the home page, a report carries the frames,
  the diagnostic report downloads with the draft and frames in it.

## Known limits

- Pictures of frames don't show WebGL canvases (the home hero's dots, the record, the rodeo
  game): the board's still pictures have the same gap. On the active frame you see the live page.
- Scroll-driven effects (the dark room fading in) are caught mid-way on the site, so those rows
  always differ a little. Intended editor/site differences (Aerobotics: first FAQ open, form badge,
  TrueFruit scroll story) show up too.
