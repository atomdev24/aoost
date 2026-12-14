import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroCropCardsContent } from "./AeroCropCards";

export const fields: Fields<AeroCropCardsContent> = {
  kicker: { type: "text", label: "Small line above the headline" },
  title: { type: "textarea", label: "Headline" },
  text: { type: "textarea", label: "Text" },
  crops: {
    type: "array",
    label: "Crops",
    arrayFields: { image: mediaField("Photo", "image"), name: { type: "text", label: "Crop" } },
    defaultItemProps: { image: "", name: "Crop" },
    getItemSummary: (item, i) => item.name || `Crop ${(i ?? 0) + 1}`,
  },
  note: { type: "text", label: "Small line under the cards" },
  buttonLabel: { type: "text", label: "Button" },
  buttonUrl: { type: "text", label: "Button link" },
  bg: backgroundField,
};
