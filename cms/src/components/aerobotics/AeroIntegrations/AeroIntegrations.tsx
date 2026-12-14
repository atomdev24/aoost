import { z } from "zod";
import { inline } from "../../../render/inline";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { art, Band, Btn, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroIntegrations.styles";

export const Partner = z.object({ name: z.string(), logo: z.string() });
export const AeroIntegrationsContent = z.object({ title: z.string(), text: z.string(), buttonLabel: z.string(), buttonUrl: z.string(), image: z.string(), alt: z.string(), partners: z.array(Partner), bg: z.enum(BACKGROUNDS) });
export type AeroIntegrationsContent = z.infer<typeof AeroIntegrationsContent>;

/** Where a partner chip sits on the ring around the photo, as percentages of the ring's box. */
export const ringPosition = (i: number, n: number) => {
  const a = (i / Math.max(n, 1)) * 2 * Math.PI - Math.PI / 2;
  return { left: `${(50 + 44 * Math.cos(a)).toFixed(2)}%`, top: `${(50 + 44 * Math.sin(a)).toFixed(2)}%` };
};

/** A rounded card: text on the left, and the partners' logos (or names) in a ring around a photo. */
export const AeroIntegrations = defineComponent<AeroIntegrationsContent>({
  type: "AeroIntegrations",
  label: "Integrations: partner logos around a photo",
  category: "aerobotics",
  schema: AeroIntegrationsContent,
  defaults: {
    content: {
      title: "Works with the tools you already use",
      text: "TrueFruit connects with the platforms growers and packers already rely on, so your data goes where it's needed. Tell us what you use and we'll talk about connecting it.",
      buttonLabel: "Talk to us",
      buttonUrl: "https://aerobotics.com/contact-us",
      image: art("hero_orchard"),
      alt: "An orchard from above",
      partners: [{ name: "Phytech", logo: "" }, ...Array.from({ length: 7 }, () => ({ name: "Partner", logo: "" }))],
      bg: "soft",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abj">
      <div className="abj-card">
        <div className="abj-copy">
          {c.title ? <h2 className="ab-h2">{c.title}</h2> : null}
          {c.text ? <p className="ab-text">{inline(c.text)}</p> : null}
          <div className="ab-btns">
            <Btn label={c.buttonLabel} url={c.buttonUrl} kind="blue" ctx={ctx} />
          </div>
        </div>
        <div className="abj-ring">
          <Pic src={c.image} alt={c.alt} className="abj-photo" sizes="240px" ctx={ctx} at="image" />
          <ul>
            {c.partners.map((p, i) => (
              <li key={i} style={ringPosition(i, c.partners.length)}>
                {p.logo ? <Pic src={p.logo} alt={p.name} className="abj-logo" sizes="80px" ctx={ctx} at={`partners.${i}.logo`} /> : <span>{p.name}</span>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Band>
  ),
});
