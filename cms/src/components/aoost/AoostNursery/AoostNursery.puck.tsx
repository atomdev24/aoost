import type { Fields } from "@puckeditor/core";
import type { AoostNurseryContent } from "./AoostNursery";

export const fields: Fields<AoostNurseryContent> = {
  heading: { type: "text", label: "Title" },
  intro: { type: "textarea", label: "Text under the shelf" },
  plants: {
    type: "array",
    label: "Plants (in shelf order, left to right)",
    arrayFields: {
      no: { type: "text", label: "Number" },
      name: { type: "text", label: "Name" },
      latin: { type: "text", label: "Scientific name" },
      status: { type: "text", label: "Status (alive shows a green dot)" },
      scanned: { type: "text", label: "Scanned on" },
    },
    defaultItemProps: { no: "03", name: "New plant", latin: "", status: "alive", scanned: "" },
    getItemSummary: (p) => [p.no, p.name].filter(Boolean).join(" ") || "Plant",
  },
  hint: { type: "text", label: "Hint when a plant is open" },
};
