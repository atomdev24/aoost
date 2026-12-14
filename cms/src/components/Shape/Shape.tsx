import type { CSSProperties } from "react";
import { z } from "zod";
import { colorValue } from "../../responsive/css";
import { defineComponent } from "../types";

export const SHAPE_KINDS = ["rectangle", "ellipse", "line", "arrow", "triangle", "star"] as const;

/**
 * A plain shape, filled and/or outlined: rectangle, ellipse, line, arrow, triangle or star. Drawn
 * with the Rectangle, Ellipse and Line tools (board/DrawLayer.tsx); best in free-layout sections,
 * where it can sit anywhere, at any size and angle.
 */
export const ShapeContent = z.object({
  kind: z.enum(SHAPE_KINDS),
  fill: z.string(),
  stroke: z.string(),
  strokeWidth: z.number().min(0).max(40),
  /** Rectangle corners, px. */
  corners: z.number().min(0).max(400),
});
export type ShapeContent = z.infer<typeof ShapeContent>;

/** Points of a five-pointed star in a 100 × 100 box. */
export const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 19.1 : 50;
  const a = (Math.PI / 5) * i - Math.PI / 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)},${(50 + r * Math.sin(a) * 1.05 + 2.5).toFixed(1)}`;
}).join(" ");

export const Shape = defineComponent<ShapeContent>({
  type: "Shape",
  label: "Shape: rectangle, ellipse, line, arrow, triangle or star",
  category: "basic",
  schema: ShapeContent,
  defaults: { content: { kind: "rectangle", fill: "#0075E1", stroke: "", strokeWidth: 0, corners: 0 }, style: { w: 220, h: 140, minHeight: "40px" } },
  css: `
.shape{width:100%;height:100%;min-height:inherit;box-sizing:border-box}
.shape-line,.shape-arrow{display:flex;align-items:center;min-height:12px}
.shape-line>i,.shape-arrow>i{position:relative;display:block;width:100%;border-radius:999px}
.shape-arrow>i{border-radius:999px 0 0 999px}
.shape svg{display:block;width:100%;height:100%;overflow:visible}
`,
  Render: ({ content }) => {
    const fill = content.fill.trim() ? colorValue(content.fill.trim()) : "transparent";
    const stroke = content.stroke.trim() ? colorValue(content.stroke.trim()) : "";
    if (content.kind === "line" || content.kind === "arrow") {
      const t = Math.max(1, content.strokeWidth || 2);
      const c = stroke || fill;
      const head = Math.max(6, t * 3);
      return (
        <div className={`shape shape-${content.kind}`} aria-hidden="true">
          <i style={{ height: t, background: c, borderColor: c, ...(content.kind === "arrow" ? { width: `calc(100% - ${head}px)` } : {}) }}>
            {content.kind === "arrow" ? <b style={{ position: "absolute", right: -head, top: "50%", transform: "translateY(-50%)", borderStyle: "solid", borderColor: "transparent", borderLeftColor: c, borderWidth: `${head * 0.6}px 0 ${head * 0.6}px ${head}px` }} /> : null}
          </i>
        </div>
      );
    }
    if (content.kind === "triangle" || content.kind === "star") {
      const points = content.kind === "triangle" ? "50,0 100,100 0,100" : STAR;
      return (
        <div className={`shape shape-${content.kind}`} aria-hidden="true">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none">
            <polygon points={points} fill={fill} stroke={stroke || "none"} strokeWidth={stroke ? content.strokeWidth : 0} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
        </div>
      );
    }
    const style: CSSProperties = {
      background: fill,
      border: stroke && content.strokeWidth ? `${content.strokeWidth}px solid ${stroke}` : undefined,
      borderRadius: content.kind === "ellipse" ? "50%" : content.corners ? `${content.corners}px` : undefined,
    };
    return <div className={`shape shape-${content.kind}`} style={style} aria-hidden="true" />;
  },
});
