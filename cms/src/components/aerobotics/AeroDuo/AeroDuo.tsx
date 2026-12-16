import { z } from "zod";
import { inline } from "../../../render/inline";
import { safeUrl } from "../../../render/links";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroDuo.styles";

export const DuoItem = z.object({ image: z.string(), alt: z.string(), title: z.string(), text: z.string(), linkLabel: z.string(), linkUrl: z.string() });
export const AeroDuoContent = z.object({ items: z.array(DuoItem), bg: z.enum(BACKGROUNDS) });
export type AeroDuoContent = z.infer<typeof AeroDuoContent>;

const A = "https://aerobotics.com";

/** Products side by side: a picture beside each one's title, text and an arrow link. */
export const AeroDuo = defineComponent<AeroDuoContent>({
  type: "AeroDuo",
  label: "Products side by side: picture, title, text, link",
  category: "aerobotics",
  schema: AeroDuoContent,
  defaults: {
    content: {
      items: [
        {
          image: art("product_size"),
          alt: "TrueFruit Size on a phone in the orchard",
          title: "In the orchard",
          text: "Measure fruit size and colour on the tree with a phone, build growth curves and forecast your size profile before harvest.",
          linkLabel: "Explore TrueFruit Size",
          linkUrl: `${A}/true-fruit-size`,
        },
        {
          image: art("product_binscan"),
          alt: "TrueFruit Bin Scan at intake",
          title: "At the packhouse",
          text: "Scan bins as they arrive and know their size distribution, colour and blemishes before they're packed.",
          linkLabel: "Explore TrueFruit Bin Scan",
          linkUrl: `${A}/true-fruit-bin-scan`,
        },
      ],
      bg: "white",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abd">
      <ul className="abd-grid">
        {c.items.map((it, i) => (
          <li key={i} className="abd-item">
            <Pic src={it.image} alt={it.alt} className="abd-pic" sizes="(min-width:810px) 200px, 40vw" ctx={ctx} at={`items.${i}.image`} />
            <div className="abd-copy">
              {/* The block has no heading of its own: its items are the next level after the page's h1. */}
              <h2 className="abd-title">{it.title}</h2>
              <p className="ab-text">{inline(it.text)}</p>
              {it.linkLabel ? (
                <a className="abd-link" href={ctx.editing ? undefined : safeUrl(it.linkUrl?.trim() || "#")}>
                  {it.linkLabel}
                  <i aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
    </Band>
  ),
});
