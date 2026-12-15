import { useSyncExternalStore } from "react";
import { registerFields } from "../components/fields";
import { packsIn, type PackId } from "../components/pack-types";
import { onComponentsAdded, registerComponents } from "../components/registry";
import type { ComponentDef } from "../components/types";
import { DEMO } from "./demo";

/**
 * Block packs load on demand (Dec 2026): the editor's start-up file carries only the everyday
 * blocks, and each site's own blocks arrive in their own file. The demo is the Aerobotics site
 * (Aerobotics and TrueFruit blocks), the real editor is aoost. A pack the open content uses is
 * loaded before the board shows (App.tsx); one that turns up later (a template, a paste, a
 * teammate's change) loads then, and the board redraws when it arrives.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loaded = { components: ComponentDef<any>[]; fields: Record<string, Record<string, any>> };

const LOADERS: Record<PackId, () => Promise<Loaded>> = {
  aoost: () =>
    Promise.all([import("../components/aoost/pack"), import("../components/aoost/pack.fields")]).then(([c, f]) => ({ components: c.aoostComponents, fields: f.aoostFields })),
  aerobotics: () =>
    Promise.all([import("../components/aerobotics"), import("../components/aerobotics/fields")]).then(([c, f]) => ({ components: c.aeroboticsComponents, fields: f.aeroboticsFields })),
  truefruit: () =>
    Promise.all([import("../components/TrueFruitSeason/pack"), import("../components/TrueFruitSeason/pack.fields")]).then(([c, f]) => ({ components: c.trueFruitComponents, fields: f.trueFruitFields })),
};

/** The packs that belong to the site this editor opens. */
export const sitePacks = (): PackId[] => (DEMO ? ["aerobotics", "truefruit"] : ["aoost"]);

const loading = new Map<PackId, Promise<void>>();

/** Loads a pack once and adds its blocks and fields to the editor. A failed load can be tried again. */
export function loadPack(id: PackId): Promise<void> {
  let p = loading.get(id);
  if (!p) {
    p = LOADERS[id]().then(({ components, fields }) => {
      // Fields first: the block lists rebuilt on registerComponents read them.
      registerFields(fields);
      registerComponents(components);
    });
    p.catch(() => loading.delete(id));
    loading.set(id, p);
  }
  return p;
}

/** Loads the site's own packs plus any other pack that this content uses. */
export function loadPacksFor(content: unknown): Promise<void> {
  const ids = new Set<PackId>([...sitePacks(), ...packsIn(content)]);
  return Promise.all([...ids].map(loadPack)).then(() => undefined);
}

/** Every pack: for the parts that can add any site's blocks (templates, campaign briefs, collection examples). */
export const loadAllPacks = (): Promise<void> => Promise.all((Object.keys(LOADERS) as PackId[]).map(loadPack)).then(() => undefined);

/**
 * After the board shows, the other packs download in a quiet moment, so a template or example
 * that uses them is ready when picked. They stay out of the start-up file either way.
 */
export function warmOtherPacks() {
  if (typeof window === "undefined") return;
  const w = window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
  const go = () => void loadAllPacks().catch(() => undefined);
  setTimeout(() => (w.requestIdleCallback ? w.requestIdleCallback(go, { timeout: 5000 }) : go()), 3000);
}

/** Loads a pack as soon as content that needs it appears (call with the store's subscribe). */
export function watchPacks(subscribe: (fn: () => void) => () => void, content: () => unknown): () => void {
  let queued = false;
  return subscribe(() => {
    if (queued || loading.size === Object.keys(LOADERS).length) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      for (const id of packsIn(content())) if (!loading.has(id)) void loadPack(id).catch(() => undefined);
    });
  });
}

// A counter that goes up whenever blocks are added, for the parts that list or draw blocks.
let version = 0;
const listeners = new Set<() => void>();
onComponentsAdded(() => {
  version++;
  for (const fn of listeners) fn();
});
const subscribeVersion = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Re-renders the caller whenever a pack adds blocks; the value changes each time. */
export const usePacksVersion = () => useSyncExternalStore(subscribeVersion, () => version, () => version);
