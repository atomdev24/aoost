# Event and marketing tools to build in-house

Researched 15 Dec 2026 for Alex: which paid tools around events, social and marketing we could
build into the CMS instead of renting. Not agreed yet; Alex picks what goes into the order of work.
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

## Ideas, ranked

Effort is a rough guess for one Claude session building with tests, before Alex's review.

### A. For the next event (the biggest opportunity)

| # | Tool | Replaces | What it does | Effort |
|---|---|---|---|---|
| A1 | **Staff cards** | Blinq, Popl | `/card/<name>`: photo, role, phone, WhatsApp, LinkedIn, "Save contact" (vCard), a QR for the phone screen and an NFC sticker or card that opens it. Edited in the CMS like link in bio | 2–3 days |
| A2 | **Event page kit** | Event microsites | An event template: booth number and hall map, dates, what we're showing, book a demo, team cards. Per-event link in bio and QR codes with UTM tags, so every printed QR is counted | 3–4 days (reuses templates and link in bio) |
| A3 | **Booth lead capture** | Rented scanners, Blinq, Zuant | A phone app (the editor already installs as one) at `/admin/leads`: scan a badge QR or photograph a business card (Claude reads it), 3–5 qualifying questions per event, hot/warm/cold, notes and voice memo, works offline in a hall with bad signal, then syncs to HubSpot. A "Booth" role like the link in bio role, so temps see nothing else | 1–2 weeks |
| A4 | **Instant follow-up** | Marketo/HubSpot sequences | The visitor gets an email (or WhatsApp) within minutes with what they asked for: brochure in their language, demo video, a booking link. Claude drafts the personal follow-up from the staff notes for a person to send | 3–5 days after A3 |
| A5 | **Book a demo** | Calendly, HubSpot meetings | Slots at the booth before and during the show, on the event page and the staff cards | 2–4 days (or link HubSpot meetings) |
| A6 | **Booth game and screen** | Captello, Seeker, Slido | A short game or quiz on visitors' phones (QR on the stand), a leaderboard on the booth screen, prize at the end of each day. Entry asks for an email, so it's also lead capture. Built from the rodeo game and the leaderboard ticker. A kiosk mode loops pages and live results | 1–2 weeks |
| A7 | **Photo booth and gallery** | Snapbar, Premagic | Photos at the stand with a branded frame (fynbos skull, Aerobotics), a QR to download and share, and a gallery page after the show | 4–6 days |
| A8 | **Post-event report** | momencio, Explori SlidePal | Leads by day, hour and tier, QR scans and visits per placement (Clarity), demos booked, follow-ups sent, and a summary written by Claude | 3–4 days after A3 |

### B. Everyday marketing (around the website and social)

| # | Tool | Replaces | What it does | Effort |
|---|---|---|---|---|
| B1 | **Short links, UTM and QR** | Bitly, Dub | `aoost.com/go/x` style links made in the CMS, a UTM builder, a QR for each, click counts. Same engine as the link in bio click stats | 3–5 days |
| B2 | **Share previews** | OG image tools | An automatic social card per page and post, previewed per platform before publishing | 2–3 days |
| B3 | **Signup block** | Mailchimp forms | Email or WhatsApp signup on any page and on link in bio, into HubSpot | 2 days |
| B4 | **Testimonial wall** | Senja, Famewall | Send a customer a link, they leave a quote or short video, we approve it, and it shows as a block | 4–6 days |
| B5 | **Social planner** | Buffer, Later | A calendar of posts with previews and approvals, and Claude drafting from a page or post. Posting straight to Instagram and LinkedIn needs their app reviews, so start with plan, approve and copy out | 1–2 weeks for the planner; posting later |
| B6 | **Press and media kit** | Press pages | Logos, photos, facts and contacts in one page, kept up to date from the CMS | 1–2 days |

## Recommendation

For the next event, build A1, A2 and A3 first, then A4 and A8: cards, an event page whose QR codes
are counted, lead capture that works offline, follow-up the same day, and a report. Together they
replace the scanner rental and a lead capture subscription. A6 (the game) is the best crowd-puller
if there's time, and reuses the rodeo game. From the everyday list, B1 comes first because A2 and
link in bio both need it.

Open questions for Alex: which event and its date; whether the badges carry a QR we can read (some
organisers encrypt them, so the business card photo is the fallback); whether HubSpot is the place
for leads; which languages the follow-up needs.
