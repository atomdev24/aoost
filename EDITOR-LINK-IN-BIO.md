# Link in bio

**Goal.** A cleaner, more flexible replacement for the Linktree page linked from Instagram and the
other profiles: on the site's own address (`/links`), in the site's look, edited from the CMS by
Alex and, on its own, by the social media manager (an outside freelancer) without access to the
rest of the editor.

**Choices**
- *Its own document.* `content/links.json` (model/links.ts), not a page in the site's draft. It
  has its own draft in the DraftStore and its own publish, a commit of that one file. So the social
  media manager never publishes Alex's unfinished page edits, and a site publish never touches the
  links (`SEPARATE_FILES` in schema/files.ts: a site publish neither deletes it nor calls the draft
  stale because of it).
- *What it holds.* Profile (picture, name, one line), profile icons (Instagram, TikTok, YouTube,
  Spotify, SoundCloud, email, website), and an ordered list of links and headings. A link has a
  title, address, optional note, optional picture (a small square, or a big picture card), and can
  be hidden or scheduled (show from / until, Cape Town days). Look: light or dark cutting mat, and
  a blue, neon or ink accent; the first link can stand out. Things Linktree limits or charges for
  (scheduling, big picture cards, no branding, own domain, own analytics) are simply there.
- *The page.* render/links-page.ts: one static HTML file with a small inline stylesheet and no
  site script, so it opens instantly in Instagram's in-app browser. The homepage's cutting mat and
  ruler, Lexend and JetBrains Mono, paper cards with a hairline. Hidden and ended links are left out
  at build; links still to come are in the page but hidden, and a tiny inline script shows them on
  their day, so scheduling needs no rebuild. Clarity counts visits, as on the rest of the site.
  If a site page ever takes `/links`, that page wins and the build says so.
- *Editing.* One editor (editor/links/), two doors: the rail's **Links** button in the CMS (a sheet
  over the workspace, ⌘K "Link in bio") and **/admin/links** on its own. Profile, Links, Profiles
  and Look cards beside a phone preview drawn by the same renderer as the live page. Changes save
  half a second after typing; Publish puts them live (the site rebuilds in about a minute, and the
  editor follows the rebuild). Discard puts the draft back to what is live. On phones, Edit and
  Preview are tabs. Drag a row by its grip, or arrow keys on the grip, to reorder.
- *Placing pictures* (Alex: "the Aerobotics logo is being clipped off, and there's no way to adjust
  it"). Every picture (profile, thumbnail, card) has **Adjust**: drag it in a frame of the same
  shape to choose what stays in view (or arrow keys), zoom 50–400%, and **Fill the frame** or
  **Show all of it** (for logos). Stored as `avatarFrame` / `imageFrame` ({ fit, zoom, x, y }) and
  drawn with the same CSS on the page and in the editor (`frameStyle`: object-fit, object-position,
  scale), so the preview is exact.
- *Two people at once.* Every save carries the version it was based on; a save over someone else's
  newer one is refused and their version is loaded with a note. Idle editors look for changes
  every 20 seconds and when the tab comes back.
- *Access for the social media manager.* A new role, **Link in bio** (`links`), outside the
  viewer → owner ladder: it reaches the links routes, its own identity, picture uploads and the
  rebuild's progress, and nothing else (no reading the draft, the media library, comments,
  previews or the Claude connector). The Worker sends that person from any /admin address to
  /admin/links. They sign in through Cloudflare Access like everyone else (BLOCKERS.md).

- *In the demo editor* (/demo, for showing Aerobotics): the Links button is there too, with
  what Aerobotics' Linktree holds (videos, Blog, Press, Products; demo/links.ts), set up to look like that Linktree (the Aerobotics theme, the
  logo as it is, @Aerobotics). Publishing there only pretends
  (the published copy becomes the demo's "live" page), uploads stay off, and the nightly reset
  puts it back.
- *Themes.* Two styles: **Cutting mat** (aoost's own: paper rows on the mat, light or dark,
  accent) and **Classic buttons** (Linktree's layout: solid, centred buttons with the picture
  inset on the left, a ⋮ mark, bold centred headings, a 16:9 card). Classic takes any button and
  background colour (picker or hex code; the text turns black or white to stay readable) and
  square, rounded or pill corners. Either style takes one of five Google fonts (Lexend, Nunito
  Sans, Inter, DM Sans, Space Grotesk). **Themes** in the Look card are ready-made starting
  points (`LINK_PRESETS`: aoost light, aoost dark, Aerobotics, Classic ink); picking one changes
  only the look, the picture shape and the @handle, never the links. The profile picture can be a
  circle or "as it is" (a logo with no circle), and the name can show as @handle.

**Checks.** `model/links.test.ts`, `render/links-page.test.ts`, `model/roles.test.ts` (the role),
`worker/publish.test.ts` (a site publish leaves links.json alone and the other way round);
browser `tests/link-in-bio.spec.ts`: add a link and see it in the preview, saved after a reload,
hide, publish refused on a test server, reorder by keyboard, phone tabs at 390 with no sideways
scroll, the CMS sheet opens from the rail and closes on Esc, the API refuses bad addresses and
stale saves; themes: pick one, change its colour and font, go back, links untouched.
