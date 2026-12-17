import { POSES_FILE, posesToFile, starterPoses, validatePoses, type PosesDoc } from "../model/poses";
import { separateDoc } from "./separate-doc";

/**
 * /api/editor/poses: the 3D pose studio's saved views (EDITOR-POSE.md), content/poses.json, saved
 * as you go and published on their own. Nothing on the site reads them: pictures made from them go
 * to the media library.
 */
const poses = separateDoc<PosesDoc>({
  kind: "poses",
  file: POSES_FILE,
  built: "_poses.json",
  validate: validatePoses,
  toFile: posesToFile,
  starter: async () => starterPoses(),
  demo: starterPoses,
  what: "the 3D views",
  commitMessage: "Update the saved 3D views",
});

export const posesApi = poses.api;
