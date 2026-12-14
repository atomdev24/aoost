import { z } from "zod";
import { inline } from "../../../render/inline";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Btn, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroStepCards.styles";

export const CARD_LOOKS = ["navy", "pale", "white"] as const;
export const StepCard = z.object({ kicker: z.string(), title: z.string(), text: z.string(), buttonLabel: z.string(), buttonUrl: z.string(), image: z.string(), alt: z.string(), look: z.enum(CARD_LOOKS) });
export const AeroStepCardsContent = z.object({ kicker: z.string(), title: z.string(), cards: z.array(StepCard), bg: z.enum(BACKGROUNDS) });
export type AeroStepCardsContent = z.infer<typeof AeroStepCardsContent>;

const A = "https://aerobotics.com";

/** "How it works": big numbered cards, each with its own colour, words on one side and a picture on the other. */
export const AeroStepCards = defineComponent<AeroStepCardsContent>({
  type: "AeroStepCards",
  label: "Numbered cards: how it works, one big card per step",
  category: "aerobotics",
  schema: AeroStepCardsContent,
  defaults: {
    content: {
      kicker: "How TrueFruit works",
      title: "From a photo to a decision",
      cards: [
        { kicker: "TrueFruit app", title: "Turn your phone into a digital calliper", text: "Take photos of fruit on your trees, and let our AI calculate the sizes. Measure from as soon as your fruit are 10mm for early season growth tracking.", buttonLabel: "See TrueFruit Size", buttonUrl: `${A}/true-fruit-size`, image: art("hero_size"), alt: "Measuring oranges on the tree with a phone", look: "navy" },
        { kicker: "The platform", title: "View all your yield data in one place", text: "Our platform combines AI measurements and user inputs for better business planning and sales decisions.", buttonLabel: "Take the tour", buttonUrl: A, image: art("dash_size"), alt: "TrueFruit Size in the platform", look: "pale" },
        { kicker: "TrueFruit Bin Scan", title: "Check every bin at intake", text: "Scan bins as they arrive and know their size distribution, colour and blemishes before they're packed.", buttonLabel: "See Bin Scan", buttonUrl: `${A}/true-fruit-bin-scan`, image: art("showcase_bins"), alt: "A bin of oranges at intake", look: "white" },
      ],
      bg: "soft",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="absc">
      <div className="absc-head">
        {c.kicker ? <p className="ab-kicker">{c.kicker}</p> : null}
        {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
      </div>
      <ol className="absc-list">
        {c.cards.map((s, i) => (
          <li key={i} className={`absc-card absc-${s.look}`}>
            <div className="absc-copy">
              <span className="absc-num">{i + 1}</span>
              {s.kicker ? <p className="ab-kicker">{s.kicker}</p> : null}
              <h3 className="ab-h3">{s.title}</h3>
              <p className="ab-text">{inline(s.text)}</p>
              <div className="ab-btns">
                <Btn label={s.buttonLabel} url={s.buttonUrl} kind={s.look === "navy" ? "white" : "blue"} ctx={ctx} />
              </div>
            </div>
            <Pic src={s.image} alt={s.alt} className="absc-pic" sizes="(min-width:810px) 520px, 90vw" ctx={ctx} at={`cards.${i}.image`} />
          </li>
        ))}
      </ol>
    </Band>
  ),
});
