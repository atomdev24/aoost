# Staff cards

**Goal.** A digital business card per person, for when there are no printed cards (Alex, 15 Dec
2026): open by QR code, NFC tag or link, and save the person to your phone's contacts in one tap.
First of the event tools (EVENTS-AND-MARKETING-TOOLS.md).

**Choices**
- *Its own document*, like link in bio: `content/cards.json` (model/cards.ts) with its own draft and
  publish (worker/separate-doc.ts now serves both; worker/links.ts and worker/cards.ts configure
  it). A site publish never touches it (`SEPARATE_FILES`).
- *What it holds.* Every card: company, logo, look (the link-in-bio looks). New cards start clean:
  white with solid buttons, the Aerobotics theme (Alex: "super clean, no grid"); the cutting mat
  stays a choice under Style. Each person: photo (framed like link in bio), name, job title, company
  if different, one line, phone, WhatsApp (on the phone number or another), email, LinkedIn,
  website, the address (`/card/<slug>`, follows the name until edited), hidden.
- *The page.* render/card-page.ts, one static file per person at `/card/<slug>` drawn with link in
  bio's stylesheet: Save contact (filled), Call, WhatsApp, Email, LinkedIn, Website, then "Share
  this card": the QR code and the phone's share sheet (or copy the link).
- *NFC stickers, editors only* (Alex, 15 Dec: "reserved for myself"). **Write to NFC sticker** is in
  the signed-in editor's QR card (editor/cards/nfc.ts, Web NFC: Chrome on Android), not on the
  public card. A phone can't be tapped to another phone from a website (no card emulation in Web
  NFC), so the way to share by tap is a sticker on the back of the phone case. `noindex`: cards carry phone
  numbers.
- *Save contact.* `/card/<slug>.vcf` (vCard 3.0, built with the page) works without script. With
  script, the page draws the photo into a 320 px JPEG and adds it to the contact before the
  download, so the contact gets the picture (uploads are WebP variants, which contact apps don't
  read).
- *QR codes* are drawn at build and in the editor (qrcode-generator, MIT). The editor downloads them
  as PNG (1200 px, for print) or SVG.
- *Editing.* One editor (editor/cards/), two doors: the rail's **Cards** button (⌘K "Staff cards")
  and **/admin/cards**. People list, the person's card, QR code and link, Every card (company, logo,
  look), and the phone preview. A half-typed phone number, email or address stays in its field
  (marked) and isn't saved until it fits, so the rest keeps saving. Editors and up; there's no
  separate role yet.
- *Two languages* (Alex picked the switch, 15 Dec 2026). Every card → Main language and Second
  language (en, es, pt, fr, de, it, af). Each person gets "In <language>" job title and line
  (blank falls back to the main one). The card shows an EN | ES switch; every word on it (job title,
  line, buttons) is in the page for each language and CSS shows the chosen one, so switching is
  instant and works in Instagram's browser. It starts in a language chosen before on that phone,
  then `?lang=`, then the phone's languages, then the main one. The contact file stays in the
  main language. Button words: render/card-labels.ts.
- *Many languages* (Alex, 15 Dec 2026, for Fruit Logistica Berlin and Hong Kong and Fruit
  Attraction). Every card → Main language, then "Also in" checkboxes: en, es, pt, fr, it, de, pl,
  tr, ar, zh (Traditional, `zh-Hant`), af. Up to three shows the EN | ES buttons; more shows a
  native menu with each language in its own words (Türkçe, العربية, 中文). Arabic sets `dir=rtl`;
  phone numbers and emails sit in `<bdi dir="ltr">`. Per person, the translations fold into one
  "Translations" section. The team's cards came from the business-card sheet (job title plus
  region where the sheet's title ended in ":"; its own Turkish title for Volkan kept).
- *A shareable sample.* The demo editor's cards (demo/cards.ts: the Aerobotics account) are served
  publicly at `/demo/card/<slug>`, from whatever the demo last pretend-published, so a mock can be
  shared without touching the real site. The nightly reset puts it back.
- *Where the cards live.* On this site (alexoostendurp.com/card/…) until the Aerobotics site moves
  into the editor; the engine goes with the site pack.

**Checks.** `model/cards.test.ts` (validation, slugs, WhatsApp, vCard escaping and folding),
`render/card-page.test.ts` (links, escaping, QR, build output, preview); browser
`tests/staff-cards.spec.ts`: add a person, the address follows the name, a half-typed phone doesn't
block saving, the preview, saved after reload, 390 px tabs with no sideways scroll, the rail sheet
and Esc, the API refuses a taken address, publishing refused on a test server.

**Next.** Link the Gemini signature gem to these details; per-event cards from the event page kit;
click counts once short links exist.
