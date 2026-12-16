# Journal page pictures: preview, zoom and crop

Alex, 16 Dec 2026: "when I upload a picture to a journal, a preview of what the picture would look like in
the journal, and also having control over how it looks in terms of zoom in, or if I want to crop it onto the page."

## Goal

Choosing a picture for a sketchbook page shows the page as visitors will see it, and the picture can be
moved, zoomed and cropped there. What the editor shows is what the site shows.

## Choices

- One "Picture" control per page replaces "Scan that fills the page" and "Or: a photo taped to the page".
  Two buttons choose how it sits: **Taped photo** (above the note, slightly turned, with tape) or
  **Fill the page** (covers the page, or both pages of a two-page spread). The data stays `image` / `photo`.
- The preview is the page itself: its paper (or dark pages), date and note.
- Drag the picture to choose what shows (arrow keys too), a Zoom slider from 100 % to 400 % (+ and − keys),
  and for a taped photo a shape: its own, Square, Tall (4:5) or Wide (4:3). Reset clears it.
- Stored as `crop: {x, y, zoom, shape, ar}` on the page. Never below 100 %, so the picture always fills its
  frame. `ar` is the photo's own shape, so its own shape can be zoomed too.
- One set of rules for both (`runtime/crop.js`): object-fit cover, object-position x% y%, and scale around
  the same point. The site needs no extra script.
- Pages without a crop render exactly as before.

## Checks

- Unit: `runtime/crop.test.ts` (values, styles, frame shapes, panning stops at the edges).
- Browser: `tests/journal-picture.spec.ts`: preview, shape, zoom and drag at 1440 and 390, switching to
  Fill the page, Reset; the sketchbook on the site shows the crop. Screenshots in `docs/screenshots/journal-picture/`.
