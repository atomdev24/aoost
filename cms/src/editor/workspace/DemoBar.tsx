import { useEffect, useRef, useState } from "react";
import { DEMO_LIMITS, demoStrip } from "../demo/limits";
import { InDock } from "./Dock";

/**
 * The demo editor's chip in the top bar and a thin strip under it: the strip always says what's
 * off, and the chip (or Details on the strip) opens the full list and "Reset demo". Controls that
 * are off carry their own lock (demo/DemoLock.tsx).
 */
export function DemoBar() {
  const [open, setOpen] = useState(false);
  const [resetEvery, setResetEvery] = useState("nightly");
  const [room, setRoom] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    fetch("/api/session")
      .then((r) => r.json() as Promise<{ reset?: string; room?: string }>)
      .then((r) => {
        if (r.reset) setResetEvery(r.reset);
        if (r.room) setRoom(r.room);
      })
      .catch(() => {});
  }, []);
  const roomLink = room ? `${location.origin}/demo/?room=${room}` : "";
  const copyLink = () => {
    void navigator.clipboard?.writeText(roomLink).then(() => setCopied(true));
  };
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    // a click on the canvas (its own frame) takes the focus away from this window
    const blur = () => setOpen(false);
    window.addEventListener("pointerdown", away);
    window.addEventListener("keydown", esc);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("blur", blur);
      window.removeEventListener("pointerdown", away);
      window.removeEventListener("keydown", esc);
    };
  }, [open]);

  const reset = async () => {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/editor/demo/reset", { method: "POST", credentials: "same-origin" });
      if (!res.ok) throw new Error();
      setNote(room && room !== "shared" ? "Your copy is back to the sample site." : "The demo is back to its sample site.");
    } catch {
      setNote("Couldn't reset the demo. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ed-demo" ref={box}>
      {/* In the top dock, under the top bar (it used to sit at the bottom, over the variant band). */}
      <InDock slot="top" name="demo">
        <div className="ed-demo-strip" role="note">
          <span>{demoStrip(resetEvery)}</span>
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setOpen(true)}
          >
            Details
          </button>
        </div>
      </InDock>
      <button type="button" className="ed-demo-chip" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>
        Demo
      </button>
      {open ? (
        <div className="ed-demo-card" role="dialog" aria-label="About this demo">
          <h2>This is a demo editor</h2>
          <p>Everything else works on a sample site, so try it freely. Nothing here touches a real website.</p>
          {room && room !== "shared" ? (
            <p className="ed-demo-room">
              This is your own copy: nobody else sees your changes. To edit it together, send this link:{" "}
              <button type="button" className="ed-linkbtn" onClick={copyLink}>
                {copied ? "Link copied" : "Copy link"}
              </button>
            </p>
          ) : room === "shared" ? (
            <p className="ed-demo-room">This is the shared demo: everyone with this link edits the same copy.</p>
          ) : null}
          <ul className="ed-demo-limits">
            {Object.values(DEMO_LIMITS).map((l) => (
              <li key={l.title}>
                <b>{l.title}</b> {l.why}
              </li>
            ))}
          </ul>
          <div className="ed-demo-actions">
            <button type="button" className="ed-btn ed-btn-sm" disabled={busy} onClick={() => void reset()}>
              {busy ? "Resetting…" : "Reset demo"}
            </button>
            <button type="button" className="ed-btn ed-btn-sm ed-btn-primary" onClick={() => setOpen(false)}>
              Got it
            </button>
          </div>
          {note ? (
            <p className="ed-demo-note" role="status">
              {note}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
