import { z } from "zod";
import type { ComponentKit } from "../../types";
import { defineComponent } from "../../types";
import { css } from "./AoostNursery.styles";

/**
 * The nursery (/nursery): Alex's 3D-scanned plants on a shelf. The scene itself (Blender stills, the
 * live GLB plants, the leaf light) is built from the repo's nursery/ folder into /nursery/app.bundle.js;
 * this block gives it the stage and all of its words, so they're edited like any other page.
 * Plants are matched by shelf order: the first entry names the first pot. Adding a pot needs a new
 * scan in nursery/app.js (see ROADMAP.md), not just an entry here.
 */
export const NurseryPlant = z.object({
  no: z.string(),
  name: z.string(),
  latin: z.string(),
  /** "alive" shows a green dot; anything else ("gone") a grey one. */
  status: z.string(),
  scanned: z.string(),
});
export const AoostNurseryContent = z.object({
  heading: z.string(),
  intro: z.string(),
  plants: z.array(NurseryPlant),
  hint: z.string(),
});
export type AoostNurseryContent = z.infer<typeof AoostNurseryContent>;

export const nurseryKit: ComponentKit = {
  id: "nursery",
  css: "",
  // The font loader asks for weights only, so the italic scientific names are slanted by the browser.
  googleFonts: ["Lexend:wght@300;400", "JetBrains Mono:wght@400"],
  // Like the standalone page did: the shelf's words don't jump from a fallback font.
  blockingFonts: true,
  script: "/nursery/app.bundle.js",
};

const isAlive = (s: string) => /^\s*alive\s*$/i.test(s);

export const AoostNursery = defineComponent<AoostNurseryContent>({
  type: "AoostNursery",
  label: "Nursery: the plant shelf in 3D",
  category: "aoost",
  kit: nurseryKit,
  fullBleed: true,
  schema: AoostNurseryContent,
  defaults: {
    content: {
      heading: "nursery",
      intro: "I love plants. I'm not great at keeping them alive. So the ones that grow get scanned and kept here, and if they don't make it, they stay.",
      plants: [
        { no: "01", name: "Spekboom", latin: "Portulacaria afra", status: "alive", scanned: "16.12.2026" },
        { no: "02", name: "Spekboom", latin: "Portulacaria afra", status: "alive", scanned: "16.12.2026" },
      ],
      hint: "drag to turn · esc or tap outside to put it back",
    },
  },
  css,
  Render: ({ content, ctx }) => {
    // The editor runs no scripts: it shows the resting render with the labels in a row under it.
    const still = ctx.editing;
    return (
      <div className="nursery">
        <div id="stage" className={still ? "still" : undefined}>
          <div id="labels" className={still ? "still" : undefined}>
            {still
              ? content.plants.map((p, i) => (
                  <span className="label" key={i}>
                    <span className="no">{p.no}</span>
                    <span className="nm">{p.name}</span>
                    <span className="lt">{p.latin}</span>
                    <span className={isAlive(p.status) ? "st" : "st gone"}>
                      <i />
                      {p.status}
                    </span>
                  </span>
                ))
              : null}
          </div>
          {still ? null : <div id="loading">loading plants</div>}
          <div id="panel" hidden aria-live="polite">
            <span className="no" />
            <span className="nm" />
            <span className="lt" />
            <span className="st" />
            <span className="sc" />
            <span className="hint">{content.hint}</span>
          </div>
          <button id="close" type="button" aria-label="Put the plant back" hidden>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" fill="none" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="nursery-text">
          {content.heading ? <h1>{content.heading}</h1> : null}
          {content.intro ? <p>{content.intro}</p> : null}
        </div>
        <script type="application/json" id="nursery-data" dangerouslySetInnerHTML={{ __html: JSON.stringify({ plants: content.plants }).replace(/</g, "\\u003c") }} />
      </div>
    );
  },
});
