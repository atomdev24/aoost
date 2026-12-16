/** Editor-only: the block packs' content fields, bundled in (swapped for the .lazy file in the editor build, like bundled-packs.ts). */
import { trueFruitFields } from "./TrueFruitSeason/pack.fields";
import { aoostFields } from "./aoost/pack.fields";
import { aeroboticsFields } from "./aerobotics/fields";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const bundledPackFields: Record<string, Record<string, any>> = { ...trueFruitFields, ...aoostFields, ...aeroboticsFields };
