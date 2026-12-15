import type { LinksDoc } from "../model/links";

/**
 * The demo editor's link-in-bio page: what Aerobotics' Linktree holds (Dec 2026), set up the
 * aoost way. It is what "live" means in the demo; publishing there only pretends
 * (worker/links.ts), and the nightly reset puts it back.
 */
export const DEMO_LINKS: LinksDoc = {
  profile: {
    name: "Aerobotics",
    bio: "Yield forecasting and fruit intelligence for growers and packhouses.",
    avatar: "/art/tpl_aero_mark.svg",
    // The whole logo, with room around it, instead of clipped by the circle.
    avatarFrame: { fit: "whole", zoom: 0.72, x: 50, y: 50 },
  },
  look: { mat: "light", accent: "blue" },
  socials: [
    { network: "link", url: "https://aerobotics.com/" },
    { network: "youtube", url: "https://youtu.be/vra4GX78u3U" },
  ],
  highlightFirst: true,
  items: [
    { id: "release", kind: "link", title: "Quarterly Product Release, July 2026", url: "https://youtu.be/vra4GX78u3U", note: "Watch on YouTube", image: "/art/aero_hero_drone.webp", imageAlt: "A drone over an orchard", style: "card" },
    { id: "grapes", kind: "link", title: "How TrueFruit helps table grape growers make data-driven decisions", url: "https://youtu.be/YBnJ5spQLfA", note: "South Africa", image: "/art/tpl_aero_grapes.webp", imageAlt: "Table grapes" },
    { id: "site", kind: "link", title: "Leading yield forecasting technology", url: "https://aerobotics.com/" },
    { id: "blog-h", kind: "heading", title: "Blog" },
    { id: "blog", kind: "link", title: "Aerobotics Blog", url: "https://blog.aerobotics.com" },
    { id: "press-h", kind: "heading", title: "Press" },
    { id: "agrofresh", kind: "link", title: "AgroFresh adds AI and imaging tools to FreshCloud", url: "https://www.freshplaza.com/north-america/article/9782447/agrofresh-adds-ai-and-imaging-tools-to-freshcloud-platform", note: "FreshPlaza" },
    { id: "apples", kind: "link", title: "TrueFruit now available for grapes and apples", url: "https://blog.aerobotics.com/aerobotics-expands-market-leading-truefruit-grade-to-apples-and-grapes" },
    { id: "products-h", kind: "heading", title: "Products" },
    { id: "size", kind: "link", title: "TrueFruit Size", url: "https://aerobotics.com/true-fruit-size", image: "/art/aero_product_size.webp", imageAlt: "TrueFruit Size" },
    { id: "grade", kind: "link", title: "TrueFruit Grade", url: "https://aerobotics.com/true-fruit-grade", image: "/art/aero_product_grade.webp", imageAlt: "TrueFruit Grade" },
    { id: "bins", kind: "link", title: "TrueFruit Bin Scan", url: "https://aerobotics.com/true-fruit-bin-scan", image: "/art/aero_product_binscan.webp", imageAlt: "TrueFruit Bin Scan" },
    { id: "drone", kind: "link", title: "Aerobotics Drone Scan", url: "https://aerobotics.com/drone-scan" },
    { id: "pests", kind: "link", title: "Aerobotics Pest & Disease", url: "https://aerobotics.com/pest-and-disease" },
    { id: "skybugs", kind: "link", title: "Aerobotics SkyBugs", url: "https://aerobotics.com/skybugs" },
  ],
};
