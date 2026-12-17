# Editor try-outs (2 Dec 2026)

Two ideas from UI research round two (EDITOR-UI-RESEARCH.md) that were left as try-outs: live with them before
they become part of the editor. Both are on by default and can be turned off in **… › Try-outs** (kept per browser,
`aoost.tryouts`).

## Radial menu (hold Q)
- Hold **Q** anywhere in the editor: eight actions in a ring round the pointer. Move towards one and let go of Q to
  run it. Tap Q instead and the ring stays open for a click. Esc, a click outside or a right-click closes it. Arrow
  keys go round the ring; Enter runs the lit one.
- With a block selected (clockwise from the top): Duplicate, Copy, Move up, Hide here, **Delete** (straight down,
  furthest from a slip), Move down, Paste, Comment. With nothing selected: Add a block, Redo, Fit all, Preview,
  Search, Paste, Undo, Comment.
- Each action keeps its direction, so hands learn it (Blender's pie menus). The actions are the same ones the
  shortcuts and ⌘K run (`commands/run.ts`). Delete never runs from a release in the first 300 ms.
- Not while typing, and not on phones (no keyboard). The cheat sheet (?) lists it.
- Code: `tryouts/radial.ts` (rings, wedge maths), `RadialMenu.tsx` (loads after the board), `radial-store.ts`,
  key handling in `board/keys.ts`. The pointer is followed inside page frames too (their moves are scaled back
  to the editor's pixels; the copies Puck passes up for dragging are ignored).

## Others' edits
- Blocks a teammate or Claude changed while you have the page open keep a dashed outline in that person's colour
  and a tag with their name and how long ago ("Sam Lee · 3 min ago"; Claude in Claude's colour). The tags stay
  the same size on screen at any zoom.
- A mark goes when you select the block, after ten minutes, or when the try-out is off. Your own edits are never
  marked. Deploy merges and demo resets aren't marked.
- Another window's save carries whole pages; the editor now works out which blocks changed
  (`model/edited-nodes.ts`), so the existing 2-second flash shows on teammates' edits too, not only Claude's.
- Code: `tryouts/edit-marks.ts` (who changed what), `EditMarks.tsx` (in the editing frame).

## Checks
- Unit: `tryouts/radial.test.ts`, `tryouts/edit-marks.test.ts`, `model/edited-nodes.test.ts`.
- Browser: `tests/tryouts.spec.ts` (hold Q and let go over Duplicate; tap stays open; off in the menu; two
  editors and Claude, marks with names, selecting clears). Screenshots in `docs/screenshots/editor-tryouts/`.

## To decide after living with them
- Keep, change or drop each one. If kept: whether Q is the right key, which eight actions, and whether marks
  should also show on the other frames and in Layers.
