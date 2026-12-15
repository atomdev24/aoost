import type { LinksDoc } from "../model/links";

/**
 * The demo editor's link-in-bio page: what Aerobotics' Linktree holds (Dec 2026), set up the
 * aoost way. It is what "live" means in the demo; publishing there only pretends
 * (worker/links.ts), and the nightly reset puts it back.
 */
export const DEMO_LINKS: LinksDoc = {
  // As on Linktree: the mark as it is (no circle), the name as @Aerobotics, no bio.
  profile: { name: "Aerobotics", avatar: "/art/tpl_aero_mark.svg", avatarShape: "plain", handle: true },
  // The "Aerobotics" theme (model/links.ts LINK_PRESETS): solid blue buttons on white, Nunito Sans.
  look: { theme: "classic", mat: "light", accent: "blue", font: "nunito-sans", button: "#2658CB", background: "#FFFFFF", corners: "rounded" },
  socials: [],
  items: [
    { id: "release", kind: "link", title: "Aerobotics Quarterly Product Release - July 2026", url: "https://youtu.be/vra4GX78u3U", image: "/art/aero_hero_drone.webp", imageAlt: "A drone over an orchard" },
    { id: "grapes", kind: "link", title: "How TrueFruit is Helping Table Grape Growers Make Data-Driven Decisions | South Africa", url: "https://youtu.be/YBnJ5spQLfA", image: "/art/tpl_aero_grapes.webp", imageAlt: "Table grapes" },
    { id: "site", kind: "link", title: "Leading Yield Forecasting Technology", url: "https://aerobotics.com/", image: "/art/aero_hero_home.webp", imageAlt: "Aerobotics in an orchard", style: "card" },
    { id: "blog-h", kind: "heading", title: "Blog" },
    { id: "blog", kind: "link", title: "Aerobotics Blog", url: "https://blog.aerobotics.com", image: "/art/aero_hero_orchard.webp", imageAlt: "An orchard" },
    { id: "press-h", kind: "heading", title: "Press" },
    { id: "agrofresh", kind: "link", title: "AgroFresh adds AI and imaging tools to FreshCloud platform", url: "https://www.freshplaza.com/north-america/article/9782447/agrofresh-adds-ai-and-imaging-tools-to-freshcloud-platform", image: "/art/tpl_aero_apples.webp", imageAlt: "Apples" },
    { id: "apples", kind: "link", title: "TrueFruit now available for grapes and apples", url: "https://blog.aerobotics.com/aerobotics-expands-market-leading-truefruit-grade-to-apples-and-grapes", image: "/art/aero_showcase_bins.webp", imageAlt: "Fruit bins" },
    { id: "products-h", kind: "heading", title: "Products" },
    { id: "size", kind: "link", title: "TrueFruit Size", url: "https://aerobotics.com/true-fruit-size", image: "/art/aero_product_size.webp", imageAlt: "TrueFruit Size" },
    { id: "grade", kind: "link", title: "TrueFruit Grade", url: "https://aerobotics.com/true-fruit-grade", image: "/art/aero_product_grade.webp", imageAlt: "TrueFruit Grade" },
    { id: "bins", kind: "link", title: "TrueFruit Bin Scan", url: "https://aerobotics.com/true-fruit-bin-scan", image: "/art/aero_product_binscan.webp", imageAlt: "TrueFruit Bin Scan" },
    { id: "drone", kind: "link", title: "Aerobotics Drone Scan", url: "https://aerobotics.com/drone-scan", image: "/art/aero_dash_yield.webp", imageAlt: "Drone Scan" },
    { id: "pests", kind: "link", title: "Aerobotics Pest & Disease", url: "https://aerobotics.com/pest-and-disease", image: "/art/aero_feature_tree.webp", imageAlt: "A tree" },
    { id: "skybugs", kind: "link", title: "Aerobotics SkyBugs", url: "https://aerobotics.com/skybugs", image: "/art/aero_dash_size.webp", imageAlt: "SkyBugs" },
  ],
};
