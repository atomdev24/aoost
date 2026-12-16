import type { Fields } from "@puckeditor/core";
import { backgroundField } from "../shared";
import { PART_OPTIONS, type AeroPlatformContent } from "./AeroPlatform";

export const fields: Fields<AeroPlatformContent> = {
  part: { type: "select", label: "Screen", options: PART_OPTIONS },
  shell: { type: "radio", label: "Show it inside the app window", options: [{ label: "Yes", value: true }, { label: "No, just the part", value: false }] },
  account: { type: "text", label: "Account name (made up)" },
  title: { type: "text", label: "Screen title (empty: the screen's own)" },
  note: { type: "text", label: "Line under it" },
  animate: { type: "radio", label: "Play in when it scrolls into view", options: [{ label: "Yes", value: true }, { label: "No", value: false }] },
  bg: backgroundField,
};
