import { z } from "zod";
import { defineComponent } from "../../types";
import { aeroboticsKit } from "../kit";
import { Band, Pic, BACKGROUNDS } from "../shared";
import { css } from "./AeroImpact.styles";

export const ImpactItem = z.object({ value: z.string(), text: z.string(), logo: z.string(), logoAlt: z.string() });
export const AeroImpactContent = z.object({ title: z.string(), items: z.array(ImpactItem), bg: z.enum(BACKGROUNDS) });
export type AeroImpactContent = z.infer<typeof AeroImpactContent>;

/** Results customers got: a big blue number, what it means, and the customer's logo under it. */
export const AeroImpact = defineComponent<AeroImpactContent>({
  type: "AeroImpact",
  label: "Results: big numbers with customer logos",
  category: "aerobotics",
  schema: AeroImpactContent,
  defaults: {
    content: {
      title: "Practical tools that lift fruit quality and the value of every crop",
      items: [
        { value: "Up to 5%", text: "More packouts by hitting your target size and quality", logo: "", logoAlt: "" },
        { value: "1000s", text: "Of fruit measured in the time hundreds used to take", logo: "", logoAlt: "Unifrutti" },
        { value: "100%", text: "Of the orchard measured, up from sampling 10%", logo: "", logoAlt: "Southern Cross Farms" },
        { value: "18+", text: "Countries where growers use Aerobotics", logo: "", logoAlt: "" },
      ],
      bg: "white",
    },
  },
  fullBleed: true,
  kit: aeroboticsKit,
  autoFrames: true,
  css,
  Render: ({ content: c, ctx }) => (
    <Band bg={c.bg} className="abi" center>
      {c.title ? <h2 className="ab-h2 abi-title">{c.title}</h2> : null}
      <ul className="abi-grid">
        {c.items.map((it, i) => (
          <li key={i}>
            <b>{it.value}</b>
            <p>{it.text}</p>
            {it.logo ? <Pic src={it.logo} alt={it.logoAlt} className="abi-logo" sizes="140px" ctx={ctx} at={`items.${i}.logo`} /> : it.logoAlt ? <span className="abi-name">{it.logoAlt}</span> : null}
          </li>
        ))}
      </ul>
    </Band>
  ),
});
