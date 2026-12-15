import type { LinksDoc } from "../model/links";

/**
 * The demo editor's link-in-bio page: Aerobotics' links, pointing at the demo's own pages. It is
 * what "live" means in the demo; publishing there only pretends (worker/links.ts), and the nightly
 * reset puts it back.
 */
export const DEMO_LINKS: LinksDoc = {
  profile: { name: "Aerobotics", bio: "Tree and fruit intelligence for growers and packhouses.", avatar: "/art/tpl_aero_mark.svg" },
  look: { mat: "light", accent: "blue" },
  socials: [
    { network: "link", url: "https://aerobotics.com" },
    { network: "youtube", url: "https://www.youtube.com/" },
    { network: "mail", url: "mailto:hello@example.com" },
  ],
  highlightFirst: true,
  items: [
    { id: "demo", kind: "link", title: "Request a demo", url: "/request-a-demo", note: "30 minutes with the team" },
    { id: "interpoma", kind: "link", title: "Meet us at Interpoma 2026", url: "/events/interpoma-2026", note: "Bolzano, stand B12", image: "/art/aero_hero_orchard.webp", imageAlt: "An apple orchard from above", style: "card" },
    { id: "size", kind: "link", title: "TrueFruit Size", url: "/true-fruit-size", note: "Fruit sizing from a phone", image: "/art/aero_product_size.webp", imageAlt: "TrueFruit Size on a phone" },
    { id: "company", kind: "heading", title: "Company" },
    { id: "about", kind: "link", title: "About us", url: "/about-us" },
    { id: "careers", kind: "link", title: "Careers", url: "/careers", note: "We're hiring" },
    { id: "contact", kind: "link", title: "Contact us", url: "/contact-us" },
  ],
};
