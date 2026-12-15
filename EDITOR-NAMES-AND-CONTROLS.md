# Names and controls

Polish items 4–7 from the editor review (`claude/editor-polish-review.md`, mockup artboards
"Inspector" and "Layers").

## Goal

Panels should say what things are in a word, and controls should look the way they behave.

## Choices

- **Short block names.** Block labels are written "Short: what it is". Layers, the inspector
  header, the on-canvas tag and the tools use the short part ("Cards"). The rest is the hint:
  under the inspector title ("A row of matching cards · on Home") and on hover in Layers. One
  helper: `editor/block-names.ts`.
- **Sections named after their heading.** An unnamed section shows its first heading (a heading-
  styled Text, or a block's title/heading field), clipped to 32 characters. Otherwise it's
  "Section N" as before. Double-click still renames. The name is only shown, never saved, so it
  follows the heading as it changes.
- **Layer snippets in plain words.** Text layers no longer show markdown (`**Products**`).
- **Theme colour pickers.** Cards (button, title, card), Button, Product card (panel) and Readings
  (colour square) use the full colour picker (theme colours, eyedropper, hex) instead of a hex
  text box. Stored values stay hex or `token:name`, and the blocks read both.
- **Parallax switch.** Parallax is an on/off switch. When it's on, a Strength slider appears
  (right moves with the scroll, left against it). Before, a halfway thumb read "Off".

## Checks

- `editor/block-names.test.ts`: names, hints, heading-named sections, clipping, fallbacks.
- `tests/names-and-controls.spec.ts` (demo): no layer repeats a description; Cards has its hint;
  the inspector header reads "Cards" with the hint; Cards has colour pickers; the parallax switch
  shows the strength slider.
