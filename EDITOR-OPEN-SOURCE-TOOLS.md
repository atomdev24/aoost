# Open-source tools in the CMS (15 Dec 2026)

From the usability test's shortlist; Alex picked these (LiveDemo and Tolgee left out: no server to run them on).
All free, no new accounts, nothing that needs a server of ours.

## Pagefind: site search (MIT)
- `build-site.ts` indexes `dist/` after every build into `dist/pagefind/` (small chunks, one index per page language).
- Only `<main>` of pages search engines may see is indexed (`data-pagefind-body`): no campaign pages, unlisted pages, nav or footer.
- The nav search (`runtime/search.ts`) uses it on the live site: whole-text, ranked, with a highlighted excerpt. Diary entries and artwork titles still come from `search.json`. Editor previews (no index) keep `search.json` alone.

## axe-core: accessibility before publishing (MPL-2.0)
- The publish sheet's phone check (`workspace/checks.ts`) also runs axe's automatic WCAG 2.2 A/AA rules in the same out-of-sight preview, as one more line: "N accessibility problems", worst first, in plain words where we have them.
- axe (550 KB) loads only when the publish sheet runs its checks. Picture descriptions and tap sizes stay with our own checks.

## rrweb-snapshot: Page snapshot block (MIT)
- `npm run snapshot -- <url> <name>` freezes a real page (styles and pictures inlined, no scripts) into `static/snapshots/<name>.html` and lists it in `index.json`. `--auth state.json` for pages behind a login, `--hide` and `--replace` to anonymise before anything is captured (replacements reach the title and alt text, titles and link addresses too). Hide cookie banners with `--hide` as well.
- The Page snapshot block (Insert › More) shows one, scaled to the block's width with CSS alone; "Visitors can scroll it" lets people scroll inside. Its frame is sandboxed with nothing allowed and the Worker serves `/snapshots/` with a sandbox policy, so a snapshot can never run code.
- First step towards in-site product demos (the Storylane replacement): hotspots and steps on top come next.

## Pictures: WebP from every browser (jSquash WebP, Apache-2.0)
- How it works today: the editor resizes uploads in the browser to WebP copies (480, 960, 1600, 2400 px), the Worker stores them in R2 and serves the smallest that fits. No Cloudflare paid image service.
- Gap 1: Safari (Mac and iPhone) can't make WebP from a canvas, so its uploads had no copies and visitors got the full-size original. Now jSquash's WebP encoder (WebAssembly) does it there, loaded only when needed.
- Gap 2: pictures Claude uploads through the connector arrive without copies. When the media library opens, up to six such pictures get their copies made in the browser and sent with `PUT /api/editor/media?key=`.
- Photon (WebAssembly in the Worker) was the other option; left out because the free Workers plan allows 10 ms of CPU per request, too little to resize a photo.

## Checks
- Unit tests: Pagefind marker, axe summary, snapshot cleaning and block, sandbox header, the resized-copies route.
- Build: the index is written and counts only listed pages; axe, the encoder and its WebAssembly load later (not in the start-up budget).
