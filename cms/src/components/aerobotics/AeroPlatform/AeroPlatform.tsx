import { z } from "zod";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { Band, BACKGROUNDS } from "../shared";
import { css } from "./AeroPlatform.styles";
import { platformMarkup, SCREENS, type PartId } from "./markup";

export const PARTS = ["farms", "map", "sizeTable", "charts", "fruit", "yield"] as const satisfies readonly PartId[];

export const AeroPlatformContent = z.object({
  part: z.enum(PARTS),
  /** Inside the app window (navigation, top bar, filters), or the part on its own. */
  shell: z.boolean(),
  /** The account name in the navigation (made up: never a real customer). */
  account: z.string(),
  /** The top bar's title; empty uses the screen's own. */
  title: z.string(),
  /** A line under it, e.g. "Illustration with made-up data". */
  note: z.string(),
  animate: z.boolean().optional(),
  bg: z.enum(BACKGROUNDS),
});
export type AeroPlatformContent = z.infer<typeof AeroPlatformContent>;

/**
 * A screen from the Aeroview platform, drawn from the platform's own styles with made-up data
 * (the platform kit, 15 Dec 2026): farm cards, the block map, the Size & Grade table, the size,
 * blemish and colour charts, fruit images or the yield table, on its own or inside the app window.
 * Its parts play in one after another when it scrolls into view. First step towards in-site
 * walkthroughs in place of Storylane.
 */
export const AeroPlatform = defineComponent<AeroPlatformContent>({
  type: "AeroPlatform",
  label: "Platform screen: a part of Aeroview, drawn live with made-up data",
  category: "aerobotics",
  schema: AeroPlatformContent,
  defaults: {
    content: { part: "sizeTable", shell: true, account: "Demo Orchards", title: "", note: "Illustration with made-up data.", animate: true, bg: "soft" },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  // No pictures to frame (every part is drawn), but the pack keeps the same switch on for all its blocks.
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => {
    const anim = c.animate !== false;
    const html = platformMarkup(c.part, { shell: c.shell, account: c.account || "Demo Orchards", title: c.title });
    return (
      <Band bg={c.bg} className="abpl">
        <div
          className={`avk avk-in${anim ? ` avk-anim${ctx.editing ? " in" : ""}` : ""}`}
          data-animate={anim && !ctx.editing ? "" : undefined}
          data-motion={anim && ctx.editing ? "keep" : undefined}
          data-part={c.part}
        >
          {/* Fixed markup from markup.ts; the only editor strings in it (account, title) are escaped there. */}
          <div className={c.shell ? "" : "avk-part"} dangerouslySetInnerHTML={{ __html: html }} />
          {c.note ? <p className="avk-note">{c.note}</p> : null}
        </div>
      </Band>
    );
  },
});

export const PART_OPTIONS = PARTS.map((p) => ({ label: SCREENS[p].label, value: p }));
