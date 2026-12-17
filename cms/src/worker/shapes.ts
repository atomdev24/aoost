import { SHAPES_FILE, shapesToFile, starterShapes, validateShapes, type ShapesDoc } from "../model/shapes";
import { separateDoc } from "./separate-doc";

/**
 * /api/editor/shapes: the shape studio's saved recipes (EDITOR-SHAPES.md), content/shapes.json,
 * saved as you go and published on their own. Nothing on the site reads them: pictures made from
 * them go to the media library.
 */
const shapes = separateDoc<ShapesDoc>({
  kind: "shapes",
  file: SHAPES_FILE,
  built: "_shapes.json",
  validate: validateShapes,
  toFile: shapesToFile,
  starter: async () => starterShapes(),
  demo: starterShapes,
  what: "the shapes",
  commitMessage: "Update the saved shapes",
});

export const shapesApi = shapes.api;
