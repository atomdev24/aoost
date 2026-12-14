import type { CustomField, Fields } from "@puckeditor/core";
import { ColorInput } from "../../editor/ui/kit";
import type { ShapeContent } from "./Shape";

/** A theme-aware colour picker; cleared means none (stored as ""). */
const colour = (label: string): CustomField<string> => ({
  type: "custom",
  label,
  render: ({ value, onChange }) => (
    <div className="ed-field">
      <span className="ed-field-label">{label}</span>
      <ColorInput label={label} value={value || undefined} onChange={(v) => onChange(v ?? "")} />
    </div>
  ),
});

export const fields: Fields<ShapeContent> = {
  kind: {
    type: "select",
    label: "Shape",
    options: [
      { label: "Rectangle", value: "rectangle" },
      { label: "Ellipse", value: "ellipse" },
      { label: "Line", value: "line" },
      { label: "Arrow", value: "arrow" },
      { label: "Triangle", value: "triangle" },
      { label: "Star", value: "star" },
    ],
  },
  fill: colour("Fill (none when cleared)"),
  stroke: colour("Outline or line colour"),
  strokeWidth: { type: "number", label: "Outline / line thickness (px)", min: 0, max: 40 },
  corners: { type: "number", label: "Rounded corners (px)", min: 0, max: 400 },
};
