import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroIntegrationsContent } from "./AeroIntegrations";

export const fields: Fields<AeroIntegrationsContent> = {
  title: { type: "textarea", label: "Headline" },
  text: { type: "textarea", label: "Text" },
  buttonLabel: { type: "text", label: "Button" },
  buttonUrl: { type: "text", label: "Button link" },
  image: mediaField("Photo in the middle", "image"),
  alt: { type: "text", label: "Photo description" },
  partners: {
    type: "array",
    label: "Partners",
    arrayFields: { name: { type: "text", label: "Name" }, logo: mediaField("Logo (optional; the name shows without one)", "image") },
    defaultItemProps: { name: "Partner", logo: "" },
    getItemSummary: (item, i) => item.name || `Partner ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
