import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroImpactContent } from "./AeroImpact";

export const fields: Fields<AeroImpactContent> = {
  title: { type: "textarea", label: "Headline" },
  items: {
    type: "array",
    label: "Results",
    arrayFields: { value: { type: "text", label: "Number" }, text: { type: "textarea", label: "What it means" }, logo: mediaField("Customer logo (optional)", "image"), logoAlt: { type: "text", label: "Customer name" } },
    defaultItemProps: { value: "10x", text: "", logo: "", logoAlt: "" },
    getItemSummary: (item, i) => item.value || `Result ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
