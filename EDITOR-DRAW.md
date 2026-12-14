# Drawing shapes and text on the board

Alex: "adding shape functionalities, similar to Figma: being able to add shapes and text to the artboard."

## Before

A Shape block existed (rectangle, ellipse, line) but only in the Insert panel, with text boxes for
colours. The Text tool dropped a text block at a fixed spot next to the selection. Nothing was drawn.

## Choices

- **Draw tools, Figma style.** Text (T), Rectangle (R), Ellipse (O) and Line (Shift L, since L opens
  Layers) in the top bar. Choose one and the board takes the pointer (crosshair); drag out the shape:
  Shift keeps it square or a circle (and snaps lines to 45°), Alt draws from the middle; a click gives
  the default size. One drawing, then back to Select (the "never a hidden mode" rule); Esc or a
  right-click puts the tool down. A ghost shows the size in page pixels (or a line's length and angle).
- **It goes where it was drawn**, using what aoost already has:
  - in a free-layout section: a layer at exactly that place, size and (for lines) angle, on the screen
    size of the frame you drew on (other sizes follow the usual derived/override rules);
  - over a stacked or grid section: placed like a dropped block (the blue-line logic), at the drawn
    width (and height for shapes);
  - below the last section: a new free-layout section with the drawing in it;
  - on empty board: parked there like a reference, drawn live and never published; drag it onto a
    frame to use it.
- A drawn text box starts typing straight away with the placeholder selected, so typing replaces it.
- **Shape block**: adds Arrow, Triangle and Star; colours use the theme colour picker; triangles and
  stars keep their outline thickness at any size.
- The drawing layer (`board/DrawLayer.tsx`, `draw-place.ts`, `draw-geometry.ts`) loads after the
  board (listed in vite.config's LATER) and is fetched once the board settles or the toolbar is hovered.
- Phones: the top bar's tools aren't shown on phones, so drawing is desktop for now.

## Not yet

- Text on empty board is parked and read-only until it's dragged onto a page (parked blocks don't edit).
- Drawing into a live (non-active) frame switches to that size first; drawing over a stacked section
  in a non-active frame adds the block at the end of that section.
- Pen/vector paths, boolean operations, and multi-select alignment of drawn shapes aren't part of this.

## Checks

- Unit: drag boxes (any direction, Shift, Alt), click vs drag, line boxes and 45° snapping,
  screen-to-artboard scaling and clamping; every Shape kind renders.
- Browser (`tests/draw-shapes.spec.ts`, public demo): a rectangle in a free-layout section lands at the
  drawn place and size; a drawn text box replaces its placeholder as you type; an ellipse on empty
  board is parked and not on the page; a rectangle over a stacked section goes in at the drawn width;
  Esc puts a tool down. The editor at 390px is unchanged (no tool group on phones).
- Editor first-layer budget 2014 → 2017 KB (the Shape upgrade and the new commands; the drawing code
  itself loads later).
