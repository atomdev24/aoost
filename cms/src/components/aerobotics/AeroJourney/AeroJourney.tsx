import { z } from "zod";
import { inline } from "../../../render/inline";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroJourney.styles";

export const Stage = z.object({ image: z.string(), alt: z.string(), title: z.string(), text: z.string() });
export const AeroJourneyContent = z.object({ kicker: z.string(), title: z.string(), text: z.string(), stages: z.array(Stage), bg: z.enum(BACKGROUNDS) });
export type AeroJourneyContent = z.infer<typeof AeroJourneyContent>;

/** A centred heading over numbered photo cards in a row, joined by arrows (tree → platform → packhouse). */
export const AeroJourney = defineComponent<AeroJourneyContent>({
  type: "AeroJourney",
  label: "Journey: numbered photo cards joined by arrows",
  category: "aerobotics",
  schema: AeroJourneyContent,
  defaults: {
    content: {
      kicker: "From the tree to the packhouse",
      title: "One picture of your crop, all season",
      text: "Measure in the field, forecast in the platform and check every bin at intake, so everyone works from the same numbers.",
      stages: [
        { image: art("hero_size"), alt: "Measuring fruit on the tree", title: "Measure in the field", text: "Take photos of fruit on the tree and get size, colour and quality straight away." },
        { image: art("showcase_orchard"), alt: "Oranges on the tree", title: "Forecast in the platform", text: "Growth curves and size forecasts for every block, updated after each collection." },
        { image: art("showcase_bins"), alt: "A bin of oranges at intake", title: "Check at intake", text: "Know what's in every bin before it's packed, and plan packing and sales around it." },
      ],
      bg: "navy",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abjr" center>
      <div className="abjr-head">
        {c.kicker ? <p className="ab-kicker">{c.kicker}</p> : null}
        {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
        {c.text ? <p className="ab-lede">{inline(c.text)}</p> : null}
      </div>
      <ol className="abjr-row">
        {c.stages.map((s, i) => (
          <li key={i}>
            <div className="abjr-media">
              <Pic src={s.image} alt={s.alt} className="abjr-pic" sizes="(min-width:810px) 340px, 90vw" ctx={ctx} at={`stages.${i}.image`} />
              <span className="abjr-num">{i + 1}</span>
            </div>
            <h3>{s.title}</h3>
            <p>{inline(s.text)}</p>
          </li>
        ))}
      </ol>
    </Band>
  ),
});
