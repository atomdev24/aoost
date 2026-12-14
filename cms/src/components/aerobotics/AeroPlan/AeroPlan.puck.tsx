import type { Fields } from "@puckeditor/core";
import { backgroundField } from "../shared";
import type { AeroPlanContent } from "./AeroPlan";

export const fields: Fields<AeroPlanContent> = {
  kicker: { type: "text", label: "Small line above the headline" },
  title: { type: "textarea", label: "Headline" },
  text: { type: "textarea", label: "Text (a blank line between paragraphs)" },
  primaryLabel: { type: "text", label: "Button" },
  primaryUrl: { type: "text", label: "Button link" },
  secondaryLabel: { type: "text", label: "Second button" },
  secondaryUrl: { type: "text", label: "Second button link" },
  listTitle: { type: "text", label: "List heading" },
  points: { type: "textarea", label: "What's included (one per line)" },
  bg: backgroundField,
};
