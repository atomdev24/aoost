# Docked panels by default, quieter edit marks

Polish items 3 and 10 from the editor review (`claude/editor-polish-review.md`).

## Goal

Panels shouldn't cover the work, and the board shouldn't be busy with marks nobody asked to see.

## Choices

- **Docked is the default** on screens 768 px and wider. Panels sit beside the board, like
  Figma's. Floating stays under … › Panels, and anyone who already chose Floating keeps it.
  Phones keep their own layout.
- **Docked panels stay open** when you click the board (Esc or the rail still closes them).
  Before, a click on the board closed the docked panel and re-laid the board out mid-click, so a
  double-click on a picture landed on another frame.
- **Floating panels: the board slides the selection out from under them.** After a click picks
  something that sits under a floating panel, the board pans sideways just enough to clear it.
  It never pans vertically and never zooms (`viewport.ts` `panClear`).
- **Screen-size edit outlines on hover.** The orange outlines on blocks changed for one size only
  show while the pointer is over that frame. The frame label still gives the count ("29 changes
  for phones"). Show › "Screen-size edits: always" keeps them on; "Screen-size edits" off hides them.

## Checks

- `editor/board/viewport.test.ts` (`panClear`) and `editor/board/marks.test.ts`.
- `tests/docked-panels.spec.ts` (demo): docked by default, Floating still applies when chosen,
  edit outlines show only while the pointer is over the Mobile frame.
- The other demo specs pass with docked panels: board-chrome, names-and-controls, publish-safely,
  draw-shapes, auto-frames, section-bg-frame. section-bg-frame now picks a spot that's on screen.
