import { useEffect, useRef } from "react";
import type { LinksDoc } from "../../model/links";
import { linksCss, renderLinksPage } from "../../render/links-page";

/**
 * The page as a phone shows it, drawn by the same code as the live page. The first draw writes the
 * whole document; after that only the stylesheet and the body change, so the fonts don't reload and
 * the preview keeps its scroll while you type.
 */
export function Preview({ doc, siteName }: { doc: LinksDoc; siteName?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const drawn = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => {
      const d = frame.current?.contentDocument;
      if (!d) return;
      const html = renderLinksPage(doc, { preview: true, siteName });
      const style = d.querySelector("style");
      if (!drawn.current || !style || !d.body) {
        d.open();
        d.write(html);
        d.close();
        drawn.current = true;
        return;
      }
      style.textContent = linksCss(doc);
      const body = /<body>([\s\S]*)<\/body>/.exec(html)?.[1] ?? "";
      d.body.innerHTML = body;
      const theme = d.querySelector('meta[name="theme-color"]');
      theme?.setAttribute("content", doc.look.mat === "dark" ? "#18191A" : "#ECEDE7");
    }, 60);
    return () => clearTimeout(t);
  }, [doc, siteName]);

  return (
    <div className="lk-phone">
      <div className="lk-phone-screen">
        <iframe ref={frame} title="Preview of the link-in-bio page" className="lk-phone-frame" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" />
      </div>
    </div>
  );
}
