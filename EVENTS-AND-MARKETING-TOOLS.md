# Event and marketing tools to build in-house

Researched 15 Dec 2026 for Alex: which paid tools around events, social and marketing we could
build into the CMS instead of renting. Alex sorted the first list on 15 Dec 2026 (below). Leads go to Salesforce, not HubSpot.
The roadmap's "Next section: event and marketing tools" lists the short version.

## What we already have to build on

- Link in bio (`/links`, own role for a freelancer), with ideas queued: click stats with UTM tags,
  a featured slot, embeds, an email or WhatsApp signup block, per-channel pages with QR codes,
  share previews, edit history (EDITOR-LINK-IN-BIO.md).
- Campaign pages from a brief, with a HubSpot form block (EDITOR-CAMPAIGN-BRIEF.md).
- Microsoft Clarity and the Insights view (EDITOR-INSIGHTS.md).
- Roles, staging links that open without signing in, scheduled releases.
- The rodeo game and the homepage leaderboard ticker (a redesign is already on the later list).
- The Aerobotics block pack and templates.

## The market, in short

- **Booth lead capture** is the biggest spend. Organisers rent badge scanners at about $350 to $705
  per device or licence per show. Apps like Blinq charge about $500 per event plus seats, or $4,999 a
  year; momencio, Captello, Mobly, Zuant and Romify sell similar tools. What they all do: scan a badge
  QR, NFC tap or business card, ask a few qualifying questions, rate the lead (hot, warm, cold), add
  notes or a voice memo, work offline, and sync to HubSpot or Salesforce.
- **Follow-up is slow.** The average trade show lead waits about 42 hours for a reply (HBR study
  cited by Ticket Fairy). Tools now send the visitor an email on the spot and score leads with AI.
- **Booth activations** (games, quizzes, scavenger hunts, photo booths, live polls) draw people in
  and double as lead capture: Captello, Seeker, Snapbar, Slido.
- **New in Dec 2026** (BizBash): QR self check-in and seating, AI concierges on event sites, AI
  recaps and post-event reports (Explori SlidePal), personalised floor plan routes (ExpoFP).
- **Everyday marketing tools** people pay for: short links with UTM and QR (Bitly, Dub), link in bio
  (Linktree, Beacons), digital business cards with NFC (Blinq, Popl), testimonial walls (Senja,
  Famewall), social schedulers (Buffer, Later, SocialPilot), forms (Typeform, Jotform).

Sources: blinq.me/blog/best-trade-show-lead-capture-apps,
ticketfairy.com/blog/2026/04/20/beyond-badge-scanners-trade-show-lead-capture-tech-in-2026,
bizbash.com/event-tech/new-event-tech-tools-for-december-2026,
bitly.com/blog/linktree-alternatives, famewall.io/blog/small-business-tools.

## Alex's call (15 Dec 2026)

### On the roadmap

| # | Tool | Replaces | What it does | Effort |
|---|---|---|---|---|
| 1 | **Staff cards** (first) | Blinq, Popl | `/card/<name>`: photo, role, phone, WhatsApp, LinkedIn, "Save contact" (vCard), a QR for the phone screen and an NFC sticker or card that opens it. For when there are no printed cards. Edited in the CMS like link in bio | 2–3 days |
| 2 | **Event page kit** | Event microsites | An event template: booth number and hall map, dates, what we're showing, book a demo, team cards. Per-event link in bio and QR codes with UTM tags, so every printed QR is counted | 3–4 days |
| 3 | **Event report** (kept, not Alex's) | momencio, Explori SlidePal | Already done by another team with a Claude artifact. Later: feed it the QR scans and page visits from the event page | Later |
| 4 | **Business cards to Salesforce** (later) | Manual entry | Today the team posts card photos in the WhatsApp group and Claude turns an export into Salesforce leads, with people updating them by hand. Later: a photo goes in, Claude reads it, the lead lands in Salesforce with the event and the rep, and someone only checks it | Later |

### Not doing

- Booth lead capture app (the WhatsApp process stays for now; see 4).
- Same-day follow-up (the sales team does this themselves).
- Booth game and photo booth.

### Everyday marketing (still proposed)

| # | Tool | Replaces | What it does | Effort |
|---|---|---|---|---|
| B1 | **Short links, UTM and QR** | Bitly, Dub | `/go/x` links made in the CMS, a UTM builder, a QR for each, click counts. Same engine as the link in bio click stats; the event kit needs it | 3–5 days |
| B2 | **Share previews** | OG image tools | An automatic social card per page and post, previewed per platform before publishing | 2–3 days |
| B3 | **Signup block** | Mailchimp forms | Email or WhatsApp signup on any page and on link in bio | 2 days |
| B4 | **Testimonial wall** | Senja, Famewall | Send a customer a link, they leave a quote or short video, we approve it, and it shows as a block | 4–6 days |
| B5 | **Social planner** | Buffer, Later | A calendar of posts with previews and approvals, Claude drafting from a page or post. Posting straight to Instagram and LinkedIn needs their app reviews, so start with plan, approve and copy out | 1–2 weeks |
| B6 | **Press and media kit** | Press pages | Logos, photos, facts and contacts in one page | 1–2 days |

## More ideas (proposed 15 Dec 2026)

| # | Tool | Replaces | What it does | Effort |
|---|---|---|---|---|
| C1 | **Email signatures** | Signature tools | A Gemini gem already makes signatures (it pulls profile photos from Google Drive; people paste the result into Gmail). Link it to the staff card details so both come from one place, and add a link to the card | 1–2 days with cards |
| C2 | **Brochure library** (Alex wants brochures on the site in 2027) | Shared drives, PDFs on WhatsApp | Every brochure in every language on one page, picked by crop and language, with a short link per rep, so we see which ones get opened. Links into the staff cards and event pages | 3–5 days |
| C3 | **Prospect pages** | Dock, Aligned (deal rooms) | A rep makes a page for one grower in minutes from a template: their crop, a matching case study, demo video, brochure, contacts and next steps. Private link, and the rep sees when it's opened | 1–2 weeks |
| C4 | **Product tour** | Storylane, Arcade | A clickable walk-through of the product from screenshots, as a block on any page, for the site, the event screen and prospect pages | 1 week |
| C5 | **Grower calculator** | Lead magnet tools | A simple "what would this save on your farm" calculator (hectares, crop, current scouting cost) that ends in a demo request | 4–6 days, numbers from sales |

## Order

Staff cards first, then short links (B1, which the event kit needs), then the event page kit. Of the
new ideas, email signatures ride along with the cards, and the brochure library and prospect pages
look strongest for sales.
