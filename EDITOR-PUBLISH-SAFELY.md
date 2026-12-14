# Publish safely

Polish item 1 from the editor review (`claude/editor-polish-review.md`, mockup "Main" artboard).

## Goal

One click on **Publish** used to put the draft live straight away. That's how the demo got
published by accident during the review. Publishing should ask first and be easy to take back.

## Choices

- The top-bar button reads **Publish…** and opens the publish sheet. The palette's "Publish…"
  and ⌘⇧P do the same. Nothing goes live from a single click anywhere.
- The sheet's main button says what it does: **Publish N changes now**. Enter on the sheet does
  the same (not while typing a version name or on another button).
- After a publish, a toast shows **Published to the live site · N changes**, a 10-second
  countdown and **Undo publish**.
- Undo publish puts the previous live version back live, and the edits that were just published
  come back as unpublished changes, so nothing is lost. The server always publishes the draft, so
  the draft holds the old version only while that publish runs (`swapSite`, no undo step). The
  publish is logged in History as "Undo publish: back to the previous version".
- On phones the sheet spans the screen under the top bar and sits above the inspector card. Before
  this, the card covered the sheet's button.
- The toast loads only once there is a publish to undo.

## Checks

- `editor/workspace/publish-undo.test.ts`: undo is offered with what was live before; undo
  publishes that version, keeps the edits as a draft, adds no undo step, and only works once.
- `tests/publish-safely.spec.ts` (demo, 1440 and 390 px): the button opens the sheet and
  nothing is posted; Publish now posts once; the toast appears; Undo publish posts again and
  the change count comes back.
- `tests/phone-palette.spec.ts`: the palette's Publish opens the sheet instead of publishing.
