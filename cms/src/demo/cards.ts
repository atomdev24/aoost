import { CARDS_LOOK, type CardsDoc } from "../model/cards";

/**
 * The demo editor's staff cards: a sample card for the Aerobotics account, to show and share
 * (/demo/card/aerobotics). Publishing in the demo only pretends, and the nightly reset puts it back.
 * Phone and email are left for whoever shows it to fill in.
 */
export const DEMO_CARDS: CardsDoc = {
  look: { ...CARDS_LOOK },
  company: "Aerobotics",
  // English and Spanish, with the switch (the visitor's phone language picks the first one shown).
  languages: ["en", "es"],
  logo: "/art/tpl_aero_logo.svg",
  people: [
    {
      id: "aero",
      slug: "aerobotics",
      name: "Aerobotics",
      role: "Leading yield forecasting technology",
      note: "Tree-by-tree insights for fruit growers, from drone and phone scans.",
      company: "",
      website: "https://www.aerobotics.com",
      linkedin: "https://www.linkedin.com/company/aerobotics",
      avatar: "/art/tpl_aero_mark.svg",
      avatarShape: "plain",
      translations: { es: { role: "Tecnología líder en previsión de cosecha", note: "Información árbol por árbol para productores de fruta, con escaneos de dron y móvil." } },
    },
  ],
};
