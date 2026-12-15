# Home, story-led: a page template from orchard.ai's layout

Alex asked for Orchard Robotics' homepage (orchard.ai, checked 14 Dec 2026) as a template, the same
way as "Home, product-led" (EDITOR-HOME-PRODUCT-LED.md). Built on that branch so it can reuse AeroQuotes.

## Choices

- **Layout, not a copy.** Orchard's order of bands and their patterns, in Aerobotics words, photos,
  colours and type. No Orchard copy, logos, photos or maroon/red palette.
- **Existing blocks** where they fit: AeroHero (the photo hero and the closing photo band), AeroPageHeader
  and the demo HubSpot form (Orchard's "See it on your own farm" form), AeroFaq, AeroFooter.
- **Two new settings on existing blocks** (older content keeps its look):
  - AeroFaq › Layout: "Title beside" puts the title on the left (it stays put on desktop) and the
    questions on the right; plus an optional line under the questions.
  - AeroQuotes › Layout: "In a row" puts the cards side by side with the photo across the top.
- **Six new blocks** (Insert › Brand):
  - `AeroStatement`: big statement beside a column of tilted, numbered outcome cards. The words stay put on
    desktop and fill in from grey as the band scrolls (CSS scroll-driven animation, keyed to the band
    so it can't stall; full colour where unsupported or with reduced motion). "> " marks the blue line.
  - `AeroStepCards`: "How it works" as big numbered cards, each navy, pale or white.
  - `AeroJourney`: centred heading over numbered photo cards joined by arrows (navy band).
  - `AeroCropCards`: a swipeable row of tall crop photo cards (scroll-snap, keyboard-reachable).
  - `AeroOutcomes`: customer results; photo cards with the number on the photo (play mark for videos),
    plain stat cards without a photo.
  - `AeroPlan`: navy pricing card, the offer and buttons left, ticked "what's included" right.
- **Honest content.** Numbers, quotes and pricing wording come from Aerobotics' own site and blocks
  (Southern Cross 10% → 100%, AC Foods growth curves, 25x larger samples, 10x faster, 10mm, per-acre
  subscription and starter package). Two quote cards stay placeholders.
- Crop cards use the catalogue covers cropped to the right so the wordmark doesn't show; swap in
  plain crop photos when there are some.

## Orchard → template

| Orchard band | Template section | Block |
| --- | --- | --- |
| Rounded photo hero | Hero | AeroHero |
| "If you knew…" statement with outcome cards | Statement | AeroStatement |
| "How we help our farmers" 1–2–3 cards | How it works | AeroStepCards |
| "What your farm could be, today" | From tree to packhouse | AeroJourney |
| Crop carousel | Crops | AeroCropCards |
| Grower stories with big numbers | Customer results | AeroOutcomes |
| Quote cards | Customer quotes | AeroQuotes (In a row) |
| "One price per acre" | Pricing | AeroPlan |
| "See it on your own farm" form | Get started + Form | AeroPageHeader + HubSpot form |
| FAQ, title beside | FAQ | AeroFaq (Title beside) |
| Closing photo CTA | Closing photo | AeroHero (centred, shorter) |
| Footer | Footer | AeroFooter |

## Checks

- Unit tests per block and setting, the pack test and the templates test; rendered at 1440 and 390 px;
  the statement's fill checked at five scroll positions.
- Editor first-layer budget 1984 → 2012 KB. With #180 that's +54 KB from Brand blocks in two PRs, which makes
  loading the block packs later (only the open site's pack) worth doing next.
