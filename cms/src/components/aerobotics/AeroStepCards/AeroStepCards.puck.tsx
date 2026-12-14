import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroStepCardsContent } from "./AeroStepCards";

export const fields: Fields<AeroStepCardsContent> = {
  kicker: { type: "text", label: "Small line above the headline" },
  title: { type: "textarea", label: "Headline" },
  cards: {
    type: "array",
    label: "Steps",
    arrayFields: {
      kicker: { type: "text", label: "Small line" },
      title: { type: "text", label: "Title" },
      text: { type: "textarea", label: "Text" },
      buttonLabel: { type: "text", label: "Button" },
      buttonUrl: { type: "text", label: "Button link" },
      image: mediaField("Picture", "image"),
      alt: { type: "text", label: "Picture description" },
      look: { type: "select", label: "Card colour", options: [{ label: "Navy", value: "navy" }, { label: "Pale blue", value: "pale" }, { label: "White", value: "white" }] },
    },
    defaultItemProps: { kicker: "", title: "Step", text: "", buttonLabel: "", buttonUrl: "", image: "", alt: "", look: "white" },
    getItemSummary: (item, i) => item.title || `Step ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
