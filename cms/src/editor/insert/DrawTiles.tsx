import type { DrawTool } from "../board/draw-state";
import { closeFlyout } from "../workspace/rail-store";

const TILES: { tool: DrawTool; label: string; d: string }[] = [
  { tool: "text", label: "Text", d: "M4 4h10M9 4v11" },
  { tool: "rect", label: "Rectangle", d: "M3.5 5h11v8h-11z" },
  { tool: "ellipse", label: "Ellipse", d: "M9 4.5c3.3 0 5.5 2 5.5 4.5S12.3 13.5 9 13.5 3.5 11.5 3.5 9 5.7 4.5 9 4.5z" },
  { tool: "line", label: "Line", d: "M4 14L14 4" },
];

/**
 * Drawing on a phone, where the tool group is hidden: the Add sheet's Draw tiles. A tap closes the
 * sheet and puts the shape (or a text box) in the middle of the screen, at its default size, by
 * the same rules as drawing on the board (board/draw-place.ts).
 */
export function DrawTiles() {
  const place = (tool: DrawTool) => {
    closeFlyout();
    void import("../board/draw-place").then(({ placeDrawn }) => {
      const b = document.querySelector(".bd")?.getBoundingClientRect();
      const c = b ? { x: b.left + b.width / 2, y: b.top + b.height * 0.4 } : { x: innerWidth / 2, y: innerHeight * 0.4 };
      placeDrawn(tool, c, c);
    });
  };
  return (
    <div className="ed-ins-group ed-draw-tiles">
      <p className="ed-ins-group-label">Draw</p>
      <div className="ed-draw-tile-row">
        {TILES.map((t) => (
          <button key={t.tool} type="button" className="ed-draw-tile" onClick={() => place(t.tool)}>
            <svg viewBox="0 0 18 18" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d={t.d} />
            </svg>
            <span>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
