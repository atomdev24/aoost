import { z } from "zod";
import { inline } from "../../../render/inline";
import { safeUrl } from "../../../render/links";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Btn, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroOutcomes.styles";

export const OutcomeCard = z.object({ image: z.string(), video: z.boolean(), value: z.string(), label: z.string(), title: z.string(), text: z.string(), url: z.string() });
export const AeroOutcomesContent = z.object({ kicker: z.string(), title: z.string(), text: z.string(), buttonLabel: z.string(), buttonUrl: z.string(), cards: z.array(OutcomeCard), bg: z.enum(BACKGROUNDS) });
export type AeroOutcomesContent = z.infer<typeof AeroOutcomesContent>;

const S = "https://aerobotics.com/success-stories/";
const card = (c: Partial<z.infer<typeof OutcomeCard>>) => ({ image: "", video: false, value: "", label: "", title: "", text: "", url: "", ...c });

/**
 * Customer results: a heading with a button beside it, then cards with a big number. Cards with a
 * photo show the number on it (a play mark for videos); cards without one are plain white stat cards.
 */
export const AeroOutcomes = defineComponent<AeroOutcomesContent>({
  type: "AeroOutcomes",
  label: "Outcomes: customer results with big numbers",
  category: "aerobotics",
  schema: AeroOutcomesContent,
  defaults: {
    content: {
      kicker: "Customer stories",
      title: "What does a season with TrueFruit look like? Ask our customers",
      text: "Growers and packers around the world use TrueFruit to measure more fruit, forecast with confidence and pack to spec.",
      buttonLabel: "All success stories",
      buttonUrl: "https://aerobotics.com/success-stories",
      cards: [
        card({ image: art("story_2"), value: "10% → 100%", label: "Orchard measured", title: "Southern Cross Farms", text: "From sampling 10% of the orchard to full-orchard intelligence for better citrus quality.", url: `${S}southern-cross-testimonial` }),
        card({ image: art("story_3"), video: true, value: "Right size, on time", label: "Growth curves", title: "AC Foods", text: "Tracking fruit size and building growth curves to deliver the right size fruit at the right time.", url: `${S}ac-foods-testimonial` }),
        card({ value: "25x", label: "Larger sample sizes", title: "Measure more fruit", text: "More fruit measured than with traditional sampling, so your size distribution is representative." }),
        card({ value: "10x", label: "Faster in the field", title: "Photos, not callipers", text: "Taking pictures instead of measuring by hand lets your team cover more ground." }),
      ],
      bg: "white",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abou">
      <div className="abou-head">
        <div className="abou-words">
          {c.kicker ? <p className="ab-kicker">{c.kicker}</p> : null}
          {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
          {c.text ? <p className="ab-lede">{inline(c.text)}</p> : null}
        </div>
        <div className="ab-btns">
          <Btn label={c.buttonLabel} url={c.buttonUrl} kind="outline" ctx={ctx} />
        </div>
      </div>
      <ul className="abou-grid">
        {c.cards.map((k, i) => {
          const body = (
            <>
              {k.image ? <Pic src={k.image} alt="" className="abou-pic" sizes="(min-width:810px) 540px, 90vw" ctx={ctx} at={`cards.${i}.image`} /> : null}
              {k.image && k.video ? <span className="abou-play" aria-label="Video" /> : null}
              <div className="abou-copy">
                <b className="abou-value">{k.value}</b>
                {k.label ? <small>{k.label}</small> : null}
                {k.title ? <strong>{k.title}</strong> : null}
                {k.text ? <p>{inline(k.text)}</p> : null}
              </div>
            </>
          );
          const cls = `abou-card ${k.image ? "abou-photo" : "abou-stat"}`;
          return (
            <li key={i}>
              {k.url && !ctx.editing ? (
                <a className={cls} href={safeUrl(k.url)}>
                  {body}
                </a>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Band>
  ),
});
