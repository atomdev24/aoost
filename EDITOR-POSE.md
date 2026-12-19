# 3D pose: turn a model, keep the view, make a picture

**Goal.** Alex (17 Dec 2026): beside Shapes, a space to pose 3D models like the skull and the
clover. Rotate it, lock the view in, and keep it as a drawing reference. Then save the view as a
picture for designs: a PNG with no background, a sticker, and a line-art or sketch version drawn
from the model.

**Choices**
- *Where.* The Shapes studio gets a switch in its top bar: Shapes | 3D. `/admin/pose` opens the 3D
  side on its own (`/admin/shapes` still opens Shapes), ⌘K "3D pose" opens it in the CMS. three.js
  and the editor load only when the 3D side opens (vite `LATER`; start-up file unchanged).
- *Models.* `cms/public/pose/skull.glb` and `clover.glb`, served under /admin/ (behind the editor
  sign-in, never on the public site). Made from Alex's Blender files with `pose/export_model.py`
  (one mesh, no modifiers, seams merged, smooth, centred) and gltf-transform (meshopt): skull
  262k triangles in 1.1 MB, clover 180k in 0.7 MB. The clover uses `Clover_original` decimated:
  the remeshed `Clover` has rings in its surface that its Blender material hides. "Your file…"
  opens any .glb for the visit (not saved: a view must name a model everyone can load).
- *Posing.* The model turns, the camera and light stay: drag to turn (turntable: turn round the up
  axis, then tip towards you), wheel or pinch to zoom; sliders for turn, tip, roll, zoom and lens
  (flat, like a technical drawing, to wide). *Moving* (Alex, 19 Dec): a **Turn | Move** switch by
  Lock sets what a plain drag does (shift swaps it; right- or middle-drag and two fingers always
  move), arrow keys nudge the focused preview (shift: further, one undo per run), and "Left /
  right", "Up / down" sliders sit under Frame. The model can go further off centre when zoomed in
  (up to ±zoom halves of the frame, max 4), so any part can be brought to the middle. Saved views
  keep where it sits (x, y).
- *Several models, guides, background picture, shadow* (Alex, 19 Dec). "+ Add" puts a copy of
  the picked model beside it (up to 8; the camera steps back so they fit); chips under "In the
  picture" or a tap in the preview pick which one the Pose controls and drags act on, each with
  its own turn, tip, roll, place and Size. The first model stays in the view's own fields and the
  rest go in `more`, so older views load unchanged. **Guides** (Thirds, Grid, Centre) sit over the
  preview only, remembered per device. **Scene** tab: a background picture from the media library
  or an upload (`backdrop`: url, focal x/y, zoom 1–4, like the main editor's picture crop; the
  Background drag mode pans it, the wheel zooms it) and a shadow: Drop (soft copy away from the
  light) or Ground (a pool under each model), with strength, softness and distance. The models are
  drawn in WebGL on nothing, then a 2D pass adds background colour or picture, shadows and the
  models, so exports and thumbnails match the preview. Quick views: front,
  ¾, side, back, top, below. **Lock** stops the model moving (the look still changes); a saved view
  opens locked.
- *Looks.* Metal (studio reflections), Clay (matte, for drawing reference), Line art, Sketch
  (pencil hatching from the light, slightly hand-drawn lines), Silhouette (flat colour). Ink
  outline on any of them, line thickness and detail (outline only up to every crease). Sticker:
  a die-cut border of any width and colour, and no background. Starting looks: Chrome, Clay, Ink,
  Pencil, Sticker, Neon.
- *How it's drawn* (`editor/shapes/pose/`). three.js renders the shaded model and a picture of
  surface direction and depth (multisampled, so rims are smooth). One full-screen shader then
  finds ink lines from cover, bends in depth and turns in surface direction, hatches from the
  light, fills, and grows the sticker border. Line and border widths are per 1000 px of picture
  height, so a 3600 px export looks like the preview, only sharper.
- *Saving.* A view is a small recipe (model, angles, frame, look), never a picture: content/
  poses.json, its own document like shapes and cards (`worker/poses.ts`), saved as you go and
  published on its own. Pictures: "Download PNG" or "Add to media" (1600, 2400 or 3600 px on the
  long side, six picture shapes).
- *Taste.* Plain words, the studio's dark glass panels, no cowboy anything.

**Checks.** `model/poses.test.ts` (every look and quick view valid, ids, angles).
`tests/pose.spec.ts` (draws, drag turns, Lock holds, Save keeps the view, looks save as you go,
a no-background PNG is see-through at the corner and solid in the middle, the Shapes switch,
390px). WebGL in the cloud: Chrome with `--use-gl=angle --use-angle=swiftshader`.

**Later.** SVG export of the line art (trace the lines), more models (monkey, spekboom scans),
soft shadow under stickers, several models in one picture.
- *Round three* (Alex, 19 Dec: "add these"). **A look per model**: with several models the Look tab
  asks "All models" or "<model> only"; a model's own style, colour, ink and outline live in its
  `look` and win over the view's. Each model is now drawn on its own (beauty, normals, composite)
  and stacked in list order, so **Bring forward / Send back** reorder the list; **Line up** and
  **Space evenly** tidy positions. **Light presets** (Studio, Rim, Hard sun, Soft window) set the
  light plus two new fields, `rim` (a light from behind) and `fill` (soft light). **Models**:
  Spekboom and Spekboom bush, made from the nursery v2 scans with `pose/slim_glb.mjs` (textures and
  UVs dropped, welded, meshopt; 0.6 and 0.8 MB). **More…** by the export buttons: a turntable
  (MP4 via WebCodecs + mediabunny, or GIF via gifenc; 3–8 s; all models or the picked one), an A4
  300 dpi sticker sheet (4–12 stickers, models in turn), and the line art traced to SVG
  (imagetracerjs). All three load only when used; mediabunny is kept out of the start-up file in
  vite.config.ts.
