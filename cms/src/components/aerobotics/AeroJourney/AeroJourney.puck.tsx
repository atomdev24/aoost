import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroJourneyContent } from "./AeroJourney";

export const fields: Fields<AeroJourneyContent> = {
  kicker: { type: "text", label: "Small line above the headline" },
  title: { type: "textarea", label: "Headline" },
  text: { type: "textarea", label: "Text" },
  stages: {
    type: "array",
    label: "Cards",
    arrayFields: { image: mediaField("Photo", "image"), alt: { type: "text", label: "Photo description" }, title: { type: "text", label: "Title" }, text: { type: "textarea", label: "Text" } },
    defaultItemProps: { image: "", alt: "", title: "Stage", text: "" },
    getItemSummary: (item, i) => item.title || `Card ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
