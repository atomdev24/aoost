import { z } from "zod";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroStatement.styles";

export const Outcome = z.object({ image: z.string(), label: z.string() });
export const AeroStatementContent = z.object({
  /** The big statement: paragraphs split by a blank line. The one marked with a leading "> " is blue. */
  statement: z.string(),
  cards: z.array(Outcome),
  bg: z.enum(BACKGROUNDS),
});
export type AeroStatementContent = z.infer<typeof AeroStatementContent>;

/** "> text" marks the highlighted paragraph. */
export const paragraphs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => (p.startsWith(">") ? { text: p.replace(/^>\s*/, ""), accent: true } : { text: p, accent: false }));

/**
 * A big statement that stays put while a column of outcome cards scrolls past it. Where the browser
 * supports scroll-driven animation, each paragraph fills in from grey as it scrolls into view;
 * elsewhere it's simply shown in full.
 */
export const AeroStatement = defineComponent<AeroStatementContent>({
  type: "AeroStatement",
  label: "Statement: big words beside a column of outcome cards",
  category: "aerobotics",
  schema: AeroStatementContent,
  defaults: {
    content: {
      statement:
        "If you knew the size and colour of your fruit weeks before harvest, could see where it was falling out of spec, and knew which blocks to pick first…\n\n> How would that change your season?\n\nWith TrueFruit and a phone, your team measures thousands of fruit in the time hundreds used to take, and you plan harvest, packing and sales on real numbers.",
      cards: [
        { image: art("hero_size"), label: "Size forecasts" },
        { image: art("product_grade"), label: "Colour and quality" },
        { image: art("product_binscan"), label: "Bin scans at intake" },
        { image: art("dash_yield"), label: "Yield forecasts" },
        { image: art("feature_tree"), label: "Growth curves" },
        { image: art("hero_drone"), label: "Drone scans" },
      ],
      bg: "white",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abss">
      <div className="abss-row">
        <div className="abss-words">
          {paragraphs(c.statement).map((p, i) => (
            <p key={i} className={p.accent ? "abss-accent" : undefined}>
              {p.text}
            </p>
          ))}
        </div>
        <ol className="abss-cards">
          {c.cards.map((card, i) => (
            <li key={i}>
              <Pic src={card.image} alt="" className="abss-pic" sizes="(min-width:810px) 340px, 80vw" ctx={ctx} at={`cards.${i}.image`} />
              <span className="abss-num">{String(i + 1).padStart(2, "0")}</span>
              <b>{card.label}</b>
            </li>
          ))}
        </ol>
      </div>
    </Band>
  ),
});
