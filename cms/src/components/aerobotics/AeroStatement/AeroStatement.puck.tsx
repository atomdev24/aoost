import type { Fields } from "@puckeditor/core";
import { mediaField } from "../../../editor/fields/media";
import { backgroundField } from "../shared";
import type { AeroStatementContent } from "./AeroStatement";

export const fields: Fields<AeroStatementContent> = {
  statement: { type: "textarea", label: "Statement (a blank line between paragraphs; start one with > to make it blue)" },
  cards: {
    type: "array",
    label: "Outcome cards",
    arrayFields: { image: mediaField("Photo", "image"), label: { type: "text", label: "Label" } },
    defaultItemProps: { image: "", label: "Outcome" },
    getItemSummary: (item, i) => item.label || `Card ${(i ?? 0) + 1}`,
  },
  bg: backgroundField,
};
