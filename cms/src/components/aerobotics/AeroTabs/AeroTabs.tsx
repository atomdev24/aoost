import { z } from "zod";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Btn, Pic, lines, BACKGROUNDS } from "../shared";
import { css, MAX_TABS } from "./AeroTabs.styles";

export const Tab = z.object({
  tab: z.string(),
  title: z.string(),
  /** One point per line, shown as a list. */
  points: z.string(),
  buttonLabel: z.string(),
  buttonUrl: z.string(),
  image: z.string(),
  alt: z.string(),
  /** A small reading card on the picture ("Avg. fruit size" over "72 mm"); empty hides it. */
  readingLabel: z.string(),
  readingValue: z.string(),
});
export const AeroTabsContent = z.object({ title: z.string(), tabs: z.array(Tab), bg: z.enum(BACKGROUNDS) });
export type AeroTabsContent = z.infer<typeof AeroTabsContent>;

const A = "https://aerobotics.com";
const tab = (t: Partial<z.infer<typeof Tab>> & { tab: string }) => ({ title: "", points: "", buttonLabel: "Learn more", buttonUrl: "", image: "", alt: "", readingLabel: "", readingValue: "", ...t });

/**
 * Products or features behind a row of tabs: each tab shows a title, points, a button and a picture.
 * The tabs work without a script (radio buttons and CSS), on the site and in the editor.
 */
export const AeroTabs = defineComponent<AeroTabsContent>({
  type: "AeroTabs",
  label: "Tabs: products or features, one per tab",
  category: "aerobotics",
  schema: AeroTabsContent,
  defaults: {
    content: {
      title: "One platform for size and quality, from the tree to the bin",
      tabs: [
        tab({ tab: "Fruit sizing", title: "Know your size profile weeks before harvest", points: "Measure fruit on the tree with a phone\nBuild growth curves block by block\nForecast your size distribution at harvest\nShare reports with your packhouse", buttonUrl: `${A}/true-fruit-size`, image: art("hero_size"), alt: "Measuring oranges on the tree with a phone", readingLabel: "Example reading", readingValue: "72 mm" }),
        tab({ tab: "Colour grade", title: "See colour and blemishes before you pick", points: "Grade colour from the same phone photo\nSpot blemishes early\nPlan picking around quality", buttonUrl: `${A}/true-fruit-grade`, image: art("product_grade"), alt: "TrueFruit Grade on a phone" }),
        tab({ tab: "Bin scan", title: "Size and quality for every bin at intake", points: "One photo per bin\nSize distribution, colour and blemishes\nKnow what you're packing before it's packed", buttonUrl: `${A}/true-fruit-bin-scan`, image: art("product_binscan"), alt: "Scanning a bin of lemons with a phone" }),
        tab({ tab: "Yield forecasts", title: "Plan with a forecast you can trust", points: "Fruit counts and size, combined\nBlock-by-block forecasts in the platform\nUpdate it as the season moves", buttonUrl: A, image: art("dash_yield"), alt: "A yield forecast in the Aerobotics platform" }),
      ],
      bg: "soft",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ node, content: c, ctx }) => {
    const name = `abtb-${node.id}`;
    const tabs = c.tabs.slice(0, MAX_TABS);
    return (
      <Band bg={c.bg} className="abtb">
        {c.title ? <h2 className="ab-h2 abtb-title">{c.title}</h2> : null}
        <div className="abtb-wrap">
          {tabs.map((_, i) => (
            <input key={i} className="abtb-radio" type="radio" name={name} id={`${name}-${i}`} defaultChecked={i === 0} />
          ))}
          <div className="abtb-tabs">
            {tabs.map((t, i) => (
              <label key={i} htmlFor={`${name}-${i}`}>
                {t.tab || `Tab ${i + 1}`}
              </label>
            ))}
          </div>
          <div className="abtb-panels">
            {tabs.map((t, i) => (
              <div key={i} className="abtb-panel">
                <div className="abtb-copy">
                  {t.title ? <h3 className="ab-h3">{t.title}</h3> : null}
                  {lines(t.points).length ? (
                    <ul className="abtb-points">
                      {lines(t.points).map((p, j) => (
                        <li key={j}>{p}</li>
                      ))}
                    </ul>
                  ) : null}
                  <div className="ab-btns">
                    <Btn label={t.buttonLabel} url={t.buttonUrl} kind="blue" ctx={ctx} />
                  </div>
                </div>
                <div className="abtb-media">
                  <Pic src={t.image} alt={t.alt} className="abtb-pic" sizes="(min-width:810px) 520px, 100vw" ctx={ctx} at={`tabs.${i}.image`} />
                  {t.readingValue ? (
                    <span className="abtb-reading">
                      <small>{t.readingLabel}</small>
                      <b>{t.readingValue}</b>
                    </span>
                  ) : null}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Band>
    );
  },
});
