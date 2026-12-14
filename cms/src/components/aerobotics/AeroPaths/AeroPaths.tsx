import { z } from "zod";
import { safeUrl } from "../../../render/links";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Btn, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroPaths.styles";

export const Path = z.object({ image: z.string(), alt: z.string(), label: z.string(), url: z.string() });
export const AeroPathsContent = z.object({
  title: z.string(),
  text: z.string(),
  buttonLabel: z.string(),
  buttonUrl: z.string(),
  paths: z.array(Path),
  bg: z.enum(BACKGROUNDS),
});
export type AeroPathsContent = z.infer<typeof AeroPathsContent>;

const A = "https://aerobotics.com";

/** A hero with the headline on the left and photo cards on the right, one per audience, each with a pill link. */
export const AeroPaths = defineComponent<AeroPathsContent>({
  type: "AeroPaths",
  label: "Hero: headline and a photo card per audience",
  category: "aerobotics",
  schema: AeroPathsContent,
  defaults: {
    content: {
      title: "Fruit size and quality data, from the orchard to the packhouse",
      text: "Measure size and colour from a phone photo, in seconds.",
      buttonLabel: "",
      buttonUrl: "",
      paths: [
        { image: art("hero_size"), alt: "Measuring oranges on the tree with a phone", label: "Growers", url: `${A}/true-fruit-size` },
        { image: art("product_binscan"), alt: "Scanning a bin of lemons at intake", label: "Packhouses", url: `${A}/true-fruit-bin-scan` },
      ],
      bg: "white",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abpt">
      <div className="abpt-row">
        <div className="abpt-copy">
          <h1 className="ab-h1 abpt-title">{c.title}</h1>
          {c.text ? <p className="ab-lede">{c.text}</p> : null}
          {c.buttonLabel ? (
            <div className="ab-btns">
              <Btn label={c.buttonLabel} url={c.buttonUrl} kind="blue" ctx={ctx} />
            </div>
          ) : null}
        </div>
        <ul className="abpt-cards">
          {c.paths.map((p, i) => (
            <li key={i} className="abpt-card">
              <Pic src={p.image} alt={p.alt} className="abpt-pic" sizes="(min-width:810px) 260px, 45vw" ctx={ctx} eager={i < 2} at={`paths.${i}.image`} />
              {p.label ? (
                <a className="abpt-pill" href={ctx.editing ? undefined : safeUrl(p.url?.trim() || "#")}>
                  {p.label}
                  <i aria-hidden="true" />
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </Band>
  ),
});
