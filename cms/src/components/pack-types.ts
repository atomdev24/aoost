/**
 * Which block types belong to which pack. Tiny on purpose: the editor reads it at start-up to know
 * which pack a page needs before any pack has loaded. pack-types.test.ts keeps it in step with the
 * packs themselves.
 */
export type PackId = "aoost" | "aerobotics" | "truefruit";

export const PACK_TYPES: Record<PackId, readonly string[]> = {
  truefruit: ["TrueFruitSeason"],
  aoost: ["AoostHero", "AoostProjects", "AoostViewer", "AoostJournals", "AoostTools", "AoostPlaylistBand", "AoostDrawingWall", "AoostRodeo", "AoostFooter", "AoostAbout", "AoostNursery"],
  aerobotics: ["AeroHero", "AeroLogos", "AeroSplit", "AeroChart", "AeroReadings", "AeroCrops", "AeroShowcase", "AeroProductCard", "AeroFeatures", "AeroText", "AeroTestimonial", "AeroStories", "AeroStats", "AeroPhotoGrid", "AeroPricing", "AeroFaq", "AeroSteps", "AeroEvents", "AeroOffices", "AeroPageHeader", "AeroPaths", "AeroDuo", "AeroTabs", "AeroQuotes", "AeroImpact", "AeroIntegrations", "AeroStatement", "AeroStepCards", "AeroJourney", "AeroCropCards", "AeroOutcomes", "AeroPlan", "AeroPlatform", "AeroCta", "AeroFooter"],
};

const BY_TYPE = new Map(Object.entries(PACK_TYPES).flatMap(([id, types]) => types.map((t) => [t, id as PackId])));

/** The pack a block type comes from, or undefined for the everyday blocks that are always there. */
export const packOf = (type: string): PackId | undefined => BY_TYPE.get(type);

/** Every pack that a piece of content (a site, a page, a template) uses, found by its block types. */
export function packsIn(content: unknown): PackId[] {
  const found = new Set<PackId>();
  const json = JSON.stringify(content) ?? "";
  for (const m of json.matchAll(/"type":"([A-Za-z0-9]+)"/g)) {
    const id = packOf(m[1]!);
    if (id) found.add(id);
  }
  return [...found];
}
