import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroQuotesContent } from "./AeroQuotes";

export const fields: Fields<AeroQuotesContent> = {
  title: { type: "textarea", label: "Headline" },
  text: { type: "textarea", label: "Text" },
  buttonLabel: { type: "text", label: "Button" },
  buttonUrl: { type: "text", label: "Button link" },
  quotes: {
    type: "array",
    label: "Quotes",
    arrayFields: {
      quote: { type: "textarea", label: "Quote" },
      person: { type: "text", label: "Person" },
      role: { type: "text", label: "Role and company" },
      tag: { type: "text", label: "Small tag (optional, e.g. 700+ staff)" },
      photo: mediaField("Photo (optional)", "image"),
      logo: mediaField("Company logo (optional)", "image"),
      logoAlt: { type: "text", label: "Company name" },
    },
    defaultItemProps: { quote: "", person: "", role: "", tag: "", photo: "", logo: "", logoAlt: "" },
    getItemSummary: (item, i) => item.person || `Quote ${(i ?? 0) + 1}`,
  },
  look: { type: "radio", label: "Layout", options: [{ label: "Staggered", value: "staggered" }, { label: "In a row", value: "row" }] },
  bg: backgroundField,
};
