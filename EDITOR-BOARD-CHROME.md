# Board chrome: labels clear of the top bar

Polish items 2, 8 and 11 from the editor review (`claude/editor-polish-review.md`, mockup
artboard "Chrome-labels").

## Goal

Nothing the board shows should sit under the top bar or the demo note, at any zoom or pan.

## Choices

- **Sticky frame and version names.** When a frame's top scrolls up under the chrome, its name
  (and the version name above it) stays just below the top bar and any docked note, on a frosted
  chip, until the frame itself scrolls away (`board/chrome-room.ts`: `useChromeBottom`,
  `stickTop`). The chrome's height is measured, so it follows the demo pill or a sync note.
- **Slim demo pill.** The pill says "Demo · resets at 03:00". What's off (uploads, history,
  Claude) is listed under Details and on each locked control.
- **Draft pill shows the count.** "2 changes" instead of "Draft · 2 c…". The amber dot already
  says draft, and the full sentence is in the tooltip.
- **Zoom to the selection.** ⇧2, the palette ("Zoom to the selection"), and a **Selection** button
  in the zoom bar while something is selected. It fits the selected block or section in the frame
  being edited, clear of open panels.
- The block toolbar's short name and sliding in from the frame edge were already handled (#186
  for the name; ActionBar already slides left to fit).

## Not in this change

Docking the inspector by default with auto-pan (item 3) and overflow markers on hover (item 10)
are next. They change how the board behaves for everyone, so they're worth a separate look.

## Checks

- `editor/board/chrome-room.test.ts`: labels stick below the chrome, let go as the frame
  leaves, and never move down past their place.
- `tests/board-chrome.spec.ts` (demo): after scrolling, every frame name is below the chrome;
  ⇧2 zooms in on the selection; the demo pill is short; the draft pill reads "N changes".
