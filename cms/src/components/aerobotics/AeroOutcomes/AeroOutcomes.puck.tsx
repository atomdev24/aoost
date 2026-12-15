import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroOutcomesContent } from "./AeroOutcomes";

export const fields: Fields<AeroOutcomesContent> = {
  kicker: { type: "text", label: "Small line above the headline" },
  title: { type: "textarea", label: "Headline" },
  text: { type: "textarea", label: "Text" },
  buttonLabel: { type: "text", label: "Button" },
  buttonUrl: { type: "text", label: "Button link" },
  cards: {
    type: "array",
    label: "Cards",
    arrayFields: {
      value: { type: "text", label: "Big number" },
      label: { type: "text", label: "What it measures" },
      title: { type: "text", label: "Customer or title" },
      text: { type: "textarea", label: "Text" },
      image: mediaField("Photo (optional; without one it's a plain stat card)", "image"),
      video: { type: "radio", label: "Video story", options: [{ label: "Yes", value: true }, { label: "No", value: false }] },
      url: { type: "text", label: "Link (optional)" },
    },
    defaultItemProps: { image: "", video: false, value: "10x", label: "", title: "", text: "", url: "" },
    getItemSummary: (item, i) => item.title || item.value || `Card ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
