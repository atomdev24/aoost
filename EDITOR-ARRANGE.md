# Arrange, group and draw on phones

Polish items 13, 14 and 16 from the editor review (`claude/editor-polish-review.md`, mockup
artboards "Arrange" and "Phone").

## Goal

Several shapes in a free-layout section should be as easy to line up, stack and keep together as
in Figma, and phones should be able to draw too.

## Choices

- **Arrange bar.** When two or more free-layout layers are picked (shift-click), a frosted bar
  sits above them: align six ways, space evenly across/down (three or more), bring forward / send
  backward, and Group (or Ungroup). It follows the selection and hides while layers are dragged.
  It reuses the existing align and distribute actions, and loads after the board.
- **Stacking order.** Bring forward ⌘], Send backward ⌘[, Bring to front ⌥⌘], Send to back ⌥⌘[,
  in the palette and in a right-click "Order" menu. Order is the section's child order (later
  paints on top). Several picked layers keep their order among themselves.
- **Groups.** Group ⌘G, Ungroup ⇧⌘G, also in the right-click menu. A group is a shared `group`
  id on the layers (new optional field on Node), and grouping puts them next to each other in the
  stacking order. Clicking a grouped layer picks the whole group, so it moves and orders as one.
  Clicking a member of the group that's already picked goes inside and picks just that one.
  Copying one grouped layer gives a copy outside the group.
- **Draw tiles on phones.** The phone Add sheet starts with Text, Rectangle, Ellipse and Line.
  A tap closes the sheet and places the shape in the middle of the screen at its default size,
  by the same rules as drawing on the board.

## Not in this change

Resizing a group as one, and a group row in Layers that opens to its members. Text drawn on the
empty board is still read-only until it's dragged onto a page (item 15).

## Checks

- `editor/canvas/arrange.test.ts`, `editor/canvas/order.test.ts`, `model/groups.test.ts`.
- `tests/arrange.spec.ts` (demo): three drawn rectangles, the bar aligns them; Group, then a click
  picks all three and a second click picks one; ⌘[ and the Order menu change the stacking; on a
  phone, the Rectangle tile adds a shape.
