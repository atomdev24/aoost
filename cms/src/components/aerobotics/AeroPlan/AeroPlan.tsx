import { z } from "zod";
import { inline } from "../../../render/inline";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { Band, Btn, lines, BACKGROUNDS } from "../shared";
import { css } from "./AeroPlan.styles";

export const AeroPlanContent = z.object({
  kicker: z.string(),
  title: z.string(),
  /** Paragraphs split by a blank line. */
  text: z.string(),
  primaryLabel: z.string(),
  primaryUrl: z.string(),
  secondaryLabel: z.string(),
  secondaryUrl: z.string(),
  listTitle: z.string(),
  /** One ticked point per line. */
  points: z.string(),
  bg: z.enum(BACKGROUNDS),
});
export type AeroPlanContent = z.infer<typeof AeroPlanContent>;

/** How pricing works, as one rounded card: the offer and buttons on the left, what's included (ticked) on the right. */
export const AeroPlan = defineComponent<AeroPlanContent>({
  type: "AeroPlan",
  label: "Plan card: how pricing works and what's included",
  category: "aerobotics",
  schema: AeroPlanContent,
  defaults: {
    content: {
      kicker: "Simple pricing",
      title: "One subscription per acre.",
      text: "We charge an annual subscription per acre, with volume discounts on the per-acre rate.\n\nOur starter package is an easy, low-cost way to test the TrueFruit product suite in the field.",
      primaryLabel: "Request a quote",
      primaryUrl: "https://aerobotics.com/request-a-demo",
      secondaryLabel: "See pricing",
      secondaryUrl: "https://aerobotics.com/pricing",
      listTitle: "Every package includes",
      points: "Pick the crops you work with\nChoose the products you are interested in\nVolume-based pricing per acre\nDedicated support for your team",
      bg: "white",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abpl">
      <div className="abpl-card">
        <div className="abpl-offer">
          {c.kicker ? <p className="ab-kicker">{c.kicker}</p> : null}
          {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
          {c.text
            .split(/\n\s*\n/)
            .filter((p) => p.trim())
            .map((p, i) => (
              <p key={i} className="ab-text">
                {inline(p.trim())}
              </p>
            ))}
          <div className="ab-btns">
            <Btn label={c.primaryLabel} url={c.primaryUrl} kind="white" ctx={ctx} />
            <Btn label={c.secondaryLabel} url={c.secondaryUrl} kind="outline" ctx={ctx} />
          </div>
        </div>
        <div className="abpl-list">
          {c.listTitle ? <p className="abpl-list-title">{c.listTitle}</p> : null}
          <ul>
            {lines(c.points).map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>
      </div>
    </Band>
  ),
});
