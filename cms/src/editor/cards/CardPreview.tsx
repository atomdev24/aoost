import { useEffect, useRef } from "react";
import type { CardLanguage, CardsDoc, Person } from "../../model/cards";
import { renderCardPage } from "../../render/card-page";

/** One card as a phone shows it, drawn by the same code as the live card. */
export function CardPreview({ doc, person, lang }: { doc: CardsDoc; person: Person | null; lang?: CardLanguage }) {
  const frame = useRef<HTMLIFrameElement>(null);
  useEffect(() => {
    const t = setTimeout(() => {
      const d = frame.current?.contentDocument;
      if (!d) return;
      const html = person ? renderCardPage(doc, person, { preview: true, origin: location.origin, lang }) : `<!doctype html><meta charset="utf-8"><body style="font:14px system-ui;color:#5E615C;display:grid;place-items:center;height:90vh;margin:0">Add a person to see their card.</body>`;
      const y = d.scrollingElement?.scrollTop ?? 0;
      d.open();
      d.write(html);
      d.close();
      if (y) d.scrollingElement?.scrollTo(0, y);
    }, 80);
    return () => clearTimeout(t);
  }, [doc, person, lang]);
  return (
    <div className="lk-phone">
      <div className="lk-phone-screen">
        <iframe ref={frame} title="Preview of the card" className="lk-phone-frame" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" />
      </div>
    </div>
  );
}
