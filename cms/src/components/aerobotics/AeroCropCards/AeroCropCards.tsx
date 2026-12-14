import { z } from "zod";
import { inline } from "../../../render/inline";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { Band, Btn, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroCropCards.styles";

export const CropCard = z.object({ image: z.string(), name: z.string() });
export const AeroCropCardsContent = z.object({ kicker: z.string(), title: z.string(), text: z.string(), crops: z.array(CropCard), note: z.string(), buttonLabel: z.string(), buttonUrl: z.string(), bg: z.enum(BACKGROUNDS) });
export type AeroCropCardsContent = z.infer<typeof AeroCropCardsContent>;

const T = "/art/tpl_aero_";

/** The crops you support as tall photo cards in a row that swipes sideways, under a centred heading. */
export const AeroCropCards = defineComponent<AeroCropCardsContent>({
  type: "AeroCropCards",
  label: "Crop cards: a swipeable row of crop photos",
  category: "aerobotics",
  schema: AeroCropCardsContent,
  defaults: {
    content: {
      kicker: "Built for your crop",
      title: "Precision for the fruit you grow",
      text: "From citrus to cherries, TrueFruit is trained on your crop and works in orchards and vineyards around the world.",
      crops: [
        { image: `${T}citrus.webp`, name: "Citrus" },
        { image: `${T}apples.webp`, name: "Apples" },
        { image: `${T}grapes.webp`, name: "Table grapes" },
        { image: `${T}cherries.webp`, name: "Cherries" },
        { image: `${T}avocado.webp`, name: "Avocado" },
      ],
      note: "Growing something else? Ask us what's coming next.",
      buttonLabel: "Talk to us about your crop",
      buttonUrl: "https://aerobotics.com/contact-us",
      bg: "pale",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abcc" center>
      <div className="abcc-head">
        {c.kicker ? <p className="ab-kicker">{c.kicker}</p> : null}
        {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
        {c.text ? <p className="ab-lede">{inline(c.text)}</p> : null}
      </div>
      <ul className="abcc-row" tabIndex={0} aria-label="Crops">
        {c.crops.map((k, i) => (
          <li key={i}>
            <Pic src={k.image} alt="" className="abcc-pic" sizes="260px" ctx={ctx} at={`crops.${i}.image`} />
            <b>{k.name}</b>
          </li>
        ))}
      </ul>
      {c.note ? <p className="abcc-note">{c.note}</p> : null}
      <div className="ab-btns">
        <Btn label={c.buttonLabel} url={c.buttonUrl} kind="blue" ctx={ctx} />
      </div>
    </Band>
  ),
});
