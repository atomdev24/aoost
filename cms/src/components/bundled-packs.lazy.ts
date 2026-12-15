/** The editor build's stand-in for bundled-packs.ts: no pack up front; src/editor/packs.ts loads them. */
import type { ComponentDef } from "./types";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const bundledPacks: ComponentDef<any>[] = [];
