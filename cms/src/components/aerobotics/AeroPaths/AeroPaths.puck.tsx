import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroPathsContent } from "./AeroPaths";

export const fields: Fields<AeroPathsContent> = {
  title: { type: "textarea", label: "Headline" },
  text: { type: "textarea", label: "Text" },
  buttonLabel: { type: "text", label: "Button (optional)" },
  buttonUrl: { type: "text", label: "Button link" },
  paths: {
    type: "array",
    label: "Photo cards",
    arrayFields: { image: mediaField("Photo", "image"), alt: { type: "text", label: "Photo description" }, label: { type: "text", label: "Pill label" }, url: { type: "text", label: "Pill link" } },
    defaultItemProps: { image: "", alt: "", label: "Audience", url: "" },
    getItemSummary: (item, i) => item.label || `Card ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
