/**
 * The block packs, bundled in. The Worker, the site build, the MCP tools and the unit tests get
 * every pack from here, as before. The editor's own build swaps this file for
 * bundled-packs.lazy.ts (see vite.config.ts) and loads only the packs the open site needs
 * (src/editor/packs.ts), so the other sites' blocks stay out of its start-up file.
 */
import { trueFruitComponents } from "./TrueFruitSeason/pack";
import { aoostComponents } from "./aoost/pack";
import { aeroboticsComponents } from "./aerobotics";
import type { ComponentDef } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const bundledPacks: ComponentDef<any>[] = [...trueFruitComponents, ...aoostComponents, ...aeroboticsComponents];
