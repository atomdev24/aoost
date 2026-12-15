# Framing every picture in every block

Alex: "I'd like to be able to zoom and adjust positioning for all components."

## Before

Focal point, Cover / Fit / Free (zoom and pan), per screen size, worked for the Image and Video blocks
(the node's own `frame`) and for the pictures inside the four aoost blocks (hand-written `frames()`
lists). Pictures inside every other block (all the Aerobotics blocks, Cards, Gallery) couldn't be framed.

## Choices

- **One generic mechanism** (`components/pic-frames.ts`) instead of a hand-written slot list per block:
  - a block sets `autoFrames: true` and marks each picture it draws with `data-pic="<field path>"`
    ("image", "cards.2.image"); the Aerobotics `Pic` helper takes it as `at`;
  - `autoSlots()` finds every picture address in the content (any depth), so the slots always match
    the content, and new blocks get framing by marking their pictures;
  - the frame is kept beside the field as `<field>Frame` ("imageFrame", "photoFrame"), so one item can
    hold several framed pictures (a quote's photo and logo). No schema change: the extra key is
    ignored by rendering and validation, and pictures without one render as before.
- `FrameSlot` gains `key` (where the frame is kept; default "frame", so the aoost blocks are unchanged)
  and `field` (which inspector field shows it). The editor's slot lookup, double-click adjust, inspector
  row and per-size reset all pass the key through.
- **Every picture field in the inspector** now shows the framing row (Cover / Fit / Free, focal point)
  when its block supports it; otherwise it's the plain row as before.
- **Covered:** all 34 Aerobotics blocks (photos, screens, backgrounds, quote photos and logos, event
  logos, feature icons, partner logos, logo strips), Cards and Gallery.
- **Not covered, on purpose:** the footer's faint wordmark and the crop icons (fixed artwork, not
  content); blocks that show collection pictures rather than content (Post list, Diary list, Playlist
  card), which would need framing on the collection entry; TrueFruitSeason (its markup is a string).

## Checks

- Unit: `autoSlots` and `slotsFor`; field lookup, storing beside the field (writing out defaults),
  top-level add and remove; the page CSS for a framed picture per size; and a pack-wide test that every
  picture each Aerobotics block draws is marked and every mark is a real slot.
- Browser (`tests/auto-frames.spec.ts`, public demo, no password needed): a hero photo card in a list and
  the integrations ring photo both move on double-click and drag; the inspector shows the framing row.
- Editor first-layer budget 2012 → 2014 KB.

## Follow-up: section backgrounds

- `SectionBackground.frame` (a `FrameFit`), kept in each size's background, so it's per size the
  same way the picture, video and tint are. CSS: `.s-<id>>.s-bg img` per size (the section clips it).
- Double-click the background where there's no block to adjust it (adjust mode has a section
  target now); the section's "Background picture" row shows Cover / Fit / Free and the focal point.
- Browser test: `tests/section-bg-frame.spec.ts` (public demo): the desktop hero background moves, the
  phone frame keeps its picture.
