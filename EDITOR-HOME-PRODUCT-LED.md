# Home, product-led: a page template from hectre.com's layout

Alex asked for Hectre's homepage (hectre.com, checked 14 Dec 2026) as a template in the editor.

## Goal

A whole-page template (Templates › "Home, product-led") with Hectre's order of sections and their
patterns, built from Aerobotics blocks so every part is editable.

## Choices

- **Layout, not a copy.** The bands, their order and their patterns follow Hectre. The words,
  pictures, colours and type are Aerobotics' (Systems/Aerobotics visual system.md): no Hectre copy,
  logos, photos or cream/red palette. Hectre is a competitor, and a look-alike could be taken for
  their site.
- **New blocks where none fitted** (Insert › Brand):
  - `AeroPaths`: headline left, a tall photo card per audience with a white pill link (Hectre's Growers / Packhouse hero).
  - `AeroDuo`: products side by side, a picture beside each title, text and arrow link.
  - `AeroTabs`: products behind a row of tabs, each with points, a button, a picture and an optional
    reading card. No script: radio buttons and CSS, named per block, up to 8 tabs.
  - `AeroQuotes`: staggered quote cards (odd ones left under the heading, even ones right, lower),
    with an optional logo, photo on the corner and a small tag.
  - `AeroImpact`: big blue results with the customer's logo, or name, underneath.
  - `AeroIntegrations`: a rounded card, text left, partner logos (or names) in a ring around a photo.
- **Existing blocks for the rest:** logo strip (AeroLogos), numbers band (AeroStats), call to action, footer.
- **Honest content.** Numbers and quotes come from Aerobotics' own site (up to 5% packouts,
  Unifrutti's quote, Southern Cross 10% → 100%, 18+ countries, > 130 million fruit). Where there's
  no real one yet (two quotes, the partners after Phytech) the template says "Add a customer quote
  here" / "Partner" rather than inventing them. The "72 mm" reading card is labelled "Example reading".
- Customer logos in the repo are white artwork (for photos), so the new blocks show names on white
  until dark-on-light logo files are added.

## Hectre → template

| Hectre band | Template section | Block |
| --- | --- | --- |
| Floating nav | (site nav) | Aerobotics nav |
| Headline + Growers / Packhouse photo cards | Hero | AeroPaths |
| Customer logo strip | Logos | AeroLogos |
| Orchard Management / Fruit Quality | Products | AeroDuo |
| "Trusted in 22 countries · 3.8 billion fruit" | Numbers | AeroStats |
| Tabbed products (Fruit sizing, Color grade…) | Product tabs | AeroTabs |
| Customer success stories (staggered cards) | Customer quotes | AeroQuotes |
| 250x · 10x · 10% → 3% · 37% with logos | Results | AeroImpact |
| Integrations ring | Integrations | AeroIntegrations |
| "Supercharge your fruit" CTA | Call to action | AeroCta |
| Footer | Footer | AeroFooter |

## Checks

- Unit tests per block, the pack test (fields for every setting, no script links) and the templates test.
- Rendered at 1440 and 390 px.
- Editor first-layer budget 1958 → 1984 KB for the six blocks (all block packs load at start-up; see
  the performance ideas about loading them later).
