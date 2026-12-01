// Writes the generated editor themes (High contrast, Light, Aerobotics) from src/editor/theme-gen.ts.
import { writeFileSync } from "node:fs";
import { themesCss } from "../src/editor/theme-gen";
writeFileSync(new URL("../src/editor/themes.generated.css", import.meta.url), themesCss());
console.log("wrote src/editor/themes.generated.css");
