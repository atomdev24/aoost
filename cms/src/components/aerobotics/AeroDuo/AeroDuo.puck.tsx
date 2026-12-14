import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroDuoContent } from "./AeroDuo";

export const fields: Fields<AeroDuoContent> = {
  items: {
    type: "array",
    label: "Products",
    arrayFields: {
      image: mediaField("Picture", "image"),
      alt: { type: "text", label: "Picture description" },
      title: { type: "text", label: "Title" },
      text: { type: "textarea", label: "Text" },
      linkLabel: { type: "text", label: "Link" },
      linkUrl: { type: "text", label: "Link address" },
    },
    defaultItemProps: { image: "", alt: "", title: "Product", text: "", linkLabel: "Learn more", linkUrl: "" },
    getItemSummary: (item, i) => item.title || `Product ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
