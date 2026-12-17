# Shapes: an organic shape generator

**Goal.** Alex (17 Dec 2026): a procedural generator for organic shapes that become cover art,
magazine art and other decoration on the site. Make a shape, keep the ones worth keeping, then
change colours and add effects (warping and so on). Built into the CMS. References: stippled cast
forms, ink splashes, soft glowing cactus and stem forms, a lichen-like vein network, cell circles,
molecule-like branches.

**Choices**
- *A recipe, not a picture.* A shape is a small JSON recipe: form, seed, a few 0–1 numbers,
  five colours, effects, picture shape. The same seed always gives the same shape
  (`model/shapes.ts`, mulberry32), so a saved shape can be reopened and re-coloured at any time
  and exported at any size without losing sharpness.
- *How it's drawn.* WebGL 2, one fragment shader (`editor/shapes/shader.ts`). The recipe becomes up
  to 64 tapered capsules (plus holes, plus Voronoi points for Cells) in JS; the shader melts them
  into one signed distance field (smooth union), bends space for the effects, then lights the
  shape from the field's slope. No libraries, no server work.
- *Forms*: Blobs, Branches, Splash, Stems, Ring, Cells. *Finishes*: Soft 3D, Glow, Stipple,
  Halftone, Flat, Contour. *Effects*: Warp (and its size), Twirl, Ripple, Veins, Shadow (a hard
  printed shadow plus a cast one), Soften, Grain, Paper, Colour split. Mirror copies (2–8), turn,
  size, picture shape (4:5, 1:1, 3:4, 2:3, 9:16, 16:9).
- *Starting points.* Eight presets drawn from the references; Shuffle gives a new seed and "Try"
  shows six neighbouring seeds to pick from. Undo and redo (⌘Z, ⇧⌘Z).
- *Saving.* Save puts the shape in the library; an opened shape saves its changes as you go
  ("Make a copy" to branch off). The library is its own document, `content/shapes.json`, like link
  in bio, staff cards and the signature banner (`worker/shapes.ts`, `separate-doc.ts`): saved in
  the draft store at once, Publish keeps it in the repo's history. A site publish never touches it.
- *Getting a picture out.* "Add to media" draws a PNG (1600, 2400 or 3600px on the long side) and
  uploads it to the media library, so any picture block can use it (the usual WebP copies are
  made). "Download" saves the PNG. "No background" exports with transparency.
- *Where.* Rail button "Shapes", ⌘K "Shapes" (a sheet over the workspace), and /admin/shapes on
  its own. Editors and up. Loaded only when opened (vite `LATER`).
- *Taste.* Not cowboy-themed; palettes are plain (ink on paper, deep blue, jade, coral net, night,
  moss, aoost blue and pink, bone).

**Checks.** `model/shapes.test.ts` (seeds repeat, every form stays inside the shader's limits,
fitting, validation). `tests/shapes.spec.ts` (preset draws, Save, live saving of an opened shape,
the rail sheet, 390px).

**Later.** A live "Shape" block that draws a recipe on the site (slow motion of the warp); short
animated loops (video export); SVG export of the outline; more forms (coral, lichen growth by
simulation).
