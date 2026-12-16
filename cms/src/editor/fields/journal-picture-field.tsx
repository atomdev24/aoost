import type { CustomField } from "@puckeditor/core";
import { part } from "../lazy";

/** The journal page picture control loads when a page is first opened (it isn't needed to open the editor). */
const JournalPicture = part("journal picture", () => import("./JournalPicture").then((m) => m.JournalPicture));

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const journalPictureField = (label: string): CustomField<any> => ({
  type: "custom",
  label,
  render: ({ name }) => <JournalPicture name={name} label={label} />,
});
