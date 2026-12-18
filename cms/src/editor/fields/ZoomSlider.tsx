/**
 * Zoom for a framed picture: 100% just covers the frame, up to 400%. It zooms into the focal
 * point (adjust.ts zoomTo), so the focal point above it picks where.
 */
export function ZoomSlider({ zoom, onChange }: { zoom: number; onChange: (zoom: number) => void }) {
  const z = Math.max(1, Math.min(4, zoom));
  return (
    <div className="ed-row ed-zoom">
      <span className="ed-label" title="Zoom into the focal point">
        Zoom
      </span>
      <div className="ed-control">
        <input className="ed-range" type="range" min={1} max={4} step={0.05} value={z} aria-label="Zoom" aria-valuetext={`${Math.round(z * 100)}%`} onChange={(e) => onChange(Number(e.target.value))} />
        <span className="ed-range-value">{Math.round(z * 100)}%</span>
      </div>
    </div>
  );
}
