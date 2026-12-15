# Automations

Alex, 15 Dec 2026: Zapier-style automations inside the CMS, running on the Worker's own scheduled
jobs and requests, with no paid service. Alex picked six: the event featured slot, health checks,
the weekly report, translation watch, release alerts, and picking photos from Google Drive.
Notifications go to phones and, once Resend is set up, email (Alex chose both).

## Goal

Things the team does by hand on a calendar (put the event page up a week before a show, take it
down after, check nothing broke, see what got clicked) happen on their own. When something needs a
person, they hear about it on their phone.

## Choices

- **One inbox, three ways out.** Every automation writes a notice to one inbox kept with the real
  draft (⋯ → Notifications…). From there it goes to phones (web push to the installed editor
  app) and email (Resend's free tier), each switchable per kind. Managers and Owners get them. The
  demo never notifies anyone.
- **Phone notifications carry no payload.** A push only wakes the editor app's service worker,
  which reads the newest notice from the inbox and shows it. Nothing to encrypt, so all it needs
  is a signed VAPID token and one Worker secret (`VAPID_KEY`). Works on Android Chrome and on an
  iPhone once the editor is on the Home Screen. Gone subscriptions are dropped.
- **Email is optional** and switches on when `RESEND_API_KEY`, `NOTIFY_EMAIL` and `NOTIFY_FROM`
  are set (BLOCKERS.md). Plain text-first emails, one link back.
- **Crons stay free.** The existing jobs do the work: every 15 minutes (releases, events, the
  health checks in small batches, since a free Worker run can make only 50 outside requests) and
  01:00 UTC (03:00 Cape Town; nightly checks). The weekly report adds a Monday 06:00 UTC run
  (08:00 Cape Town).

## The pieces, in build order

1. **Notifications and release alerts** (this brief's first PR). A scheduled release that goes
   live, ends, or is stopped (and why) sends a notice.
2. **Health checks.** Every night, and a batch every 15 minutes in between: each live page
   answers, links out of the site still work, the live site is what the editor last published
   (a deploy that didn't finish, or a commit made outside the editor), ended campaigns aren't
   still linked from the link in bio or the nav, and the ready-to-publish "fix" checks on what's
   live. One notice per new problem, not every night for the same one.
3. **Translation watch.** When the main language of a block changes after it was translated, each
   language with a translated value for it is marked out of date (in the checks list and the
   inbox), until that language's value is changed or marked still right.
4. **Event featured slot.** An event (name, dates, its page, its link-in-bio entry) puts its page
   live a set number of days before (7 by default) and its link first in the link in bio, then
   after the event takes the link down and turns the page into a "thanks for visiting" page, so
   printed QR codes keep working. Uses the link in bio's own show-from/until and a page
   go-live day checked by the Worker, like the existing end day, so nothing waits on a rebuild.
5. **Counting, then the weekly report.** Link-in-bio clicks and QR scans are counted by the
   Worker (a redirect for links, a `?src=qr` tag on printed and card QR codes), per day, in their
   own small store. Monday morning: visits (Clarity), the top pages, clicks per link, scans per QR,
   card contact saves, against the week before. In the inbox, on phones, and by email.
6. **Photos from Google Drive.** In Media, "From Google Drive" opens Google's own file picker
   (signed in as the person picking, so it sees what they see); picked photos are copied into
   the media library like an upload. Needs a Google Cloud OAuth client and API key (BLOCKERS.md).

## Checks

- Unit tests next to each model and worker file (notices, VAPID signing, each automation's
  decision as a pure function).
- Worker: each cron path with a stub fetch; the demo never notifies.
- Editor: the Notifications sheet at desktop and 390px, turning phone notifications on in the
  installed app on Alex's Samsung A55.
