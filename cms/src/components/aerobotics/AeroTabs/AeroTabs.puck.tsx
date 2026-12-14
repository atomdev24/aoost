import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroTabsContent } from "./AeroTabs";

export const fields: Fields<AeroTabsContent> = {
  title: { type: "textarea", label: "Headline" },
  tabs: {
    type: "array",
    label: "Tabs (up to 8)",
    arrayFields: {
      tab: { type: "text", label: "Tab name" },
      title: { type: "text", label: "Title" },
      points: { type: "textarea", label: "Points (one per line)" },
      buttonLabel: { type: "text", label: "Button" },
      buttonUrl: { type: "text", label: "Button link" },
      image: mediaField("Picture", "image"),
      alt: { type: "text", label: "Picture description" },
      readingLabel: { type: "text", label: "Reading card label (optional)" },
      readingValue: { type: "text", label: "Reading card value (optional)" },
    },
    defaultItemProps: { tab: "New tab", title: "", points: "", buttonLabel: "Learn more", buttonUrl: "", image: "", alt: "", readingLabel: "", readingValue: "" },
    getItemSummary: (item, i) => item.tab || `Tab ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
