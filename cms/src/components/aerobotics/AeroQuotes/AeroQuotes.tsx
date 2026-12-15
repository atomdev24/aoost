import { z } from "zod";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Btn, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroQuotes.styles";

export const Quote = z.object({ quote: z.string(), person: z.string(), role: z.string(), tag: z.string(), photo: z.string(), logo: z.string(), logoAlt: z.string() });
export const AeroQuotesContent = z.object({ title: z.string(), text: z.string(), buttonLabel: z.string(), buttonUrl: z.string(), quotes: z.array(Quote), look: z.enum(["staggered", "row"]).optional(), bg: z.enum(BACKGROUNDS) });
export type AeroQuotesContent = z.infer<typeof AeroQuotesContent>;

const empty = { quote: "", person: "", role: "", tag: "", photo: "", logo: "", logoAlt: "" };

/**
 * Customer quotes as cards: the company's logo, the quote and the person. "Staggered" (the default)
 * sets them in two offset columns with the photo on the corner; "row" puts them side by side with the
 * photo across the top of each card and the heading above.
 */
export const AeroQuotes = defineComponent<AeroQuotesContent>({
  type: "AeroQuotes",
  label: "Quotes: staggered customer quote cards",
  category: "aerobotics",
  schema: AeroQuotesContent,
  defaults: {
    content: {
      title: "What our customers say",
      text: "Growers and packers around the world use TrueFruit to make better decisions about their fruit.",
      buttonLabel: "See all success stories",
      buttonUrl: "https://aerobotics.com/success-stories",
      quotes: [
        { ...empty, quote: "Previously we were measuring hundreds of fruit, now, with TrueFruit, we’re measuring thousands in the same amount of time", person: "Claude, Unifrutti", role: "South African citrus producer and packhouse", photo: art("person_claude") },
        { ...empty, quote: "Add a customer quote here.", person: "Name Surname", role: "Role, Company" },
        { ...empty, quote: "Add a customer quote here.", person: "Name Surname", role: "Role, Company" },
      ],
      look: "staggered",
      bg: "pale",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => {
    const card = (q: z.infer<typeof Quote>, i: number) => (
      <figure key={i} className="abu-card">
        {q.photo ? <Pic src={q.photo} alt={q.person} className="abu-photo" sizes="72px" ctx={ctx} at={`quotes.${i}.photo`} /> : null}
        {q.logo ? <Pic src={q.logo} alt={q.logoAlt} className="abu-logo" sizes="160px" ctx={ctx} at={`quotes.${i}.logo`} /> : null}
        <blockquote className="abu-quote">{q.quote}</blockquote>
        <figcaption>
          <b>{q.person}</b>
          {q.role ? <span>{q.role}</span> : null}
          {q.tag ? <em>{q.tag}</em> : null}
        </figcaption>
      </figure>
    );
    if (c.look === "row")
      return (
        <Band bg={c.bg} className={`abu abu-rowlook${c.title || c.text ? "" : " abu-flush"}`}>
          {c.title || c.text ? (
            <div className="abu-rowhead">
              {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
              {c.text ? <p className="ab-lede">{c.text}</p> : null}
            </div>
          ) : null}
          <div className="abu-row">
            {c.quotes.map((q, i) => (
              <figure key={i} className="abu-card">
                {q.photo ? <Pic src={q.photo} alt={q.person} className="abu-top" sizes="(min-width:810px) 360px, 90vw" ctx={ctx} at={`quotes.${i}.photo`} /> : null}
                {q.tag ? <em className="abu-chip">{q.tag}</em> : null}
                {q.logo ? <Pic src={q.logo} alt={q.logoAlt} className="abu-logo" sizes="160px" ctx={ctx} at={`quotes.${i}.logo`} /> : null}
                <blockquote className="abu-quote">{q.quote}</blockquote>
                <figcaption>
                  <b>{q.person}</b>
                  {q.role ? <span>{q.role}</span> : null}
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="ab-btns abu-btn">
            <Btn label={c.buttonLabel} url={c.buttonUrl} kind="blue" ctx={ctx} />
          </div>
        </Band>
      );
    const left = c.quotes.filter((_, i) => i % 2 === 0);
    const right = c.quotes.filter((_, i) => i % 2 === 1);
    return (
      <Band bg={c.bg} className="abu">
        <div className="abu-cols">
          <div className="abu-col">
            <div className="abu-head">
              {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
              {c.text ? <p className="ab-lede">{c.text}</p> : null}
            </div>
            {left.map((q, i) => card(q, i * 2))}
          </div>
          <div className="abu-col abu-col-b">{right.map((q, i) => card(q, i * 2 + 1))}</div>
        </div>
        <div className="ab-btns abu-btn">
          <Btn label={c.buttonLabel} url={c.buttonUrl} kind="blue" ctx={ctx} />
        </div>
      </Band>
    );
  },
});
