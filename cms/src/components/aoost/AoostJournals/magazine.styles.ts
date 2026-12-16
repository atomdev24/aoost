// The magazine on the journals shelf (AoostJournals, kind "magazine"): its cover image, or a blank
// paper cover marked "work in progress", bigger than the A6 sketchbooks, square corners, a few page edges. When opened
// (runtime/journals.js, openRoom) it has magazine proportions, white pages and no cover board.
// Hand-written. Sketchbooks get none of these classes.
export const magazineCss = `
.ao .jr.jr-mag{--w:clamp(150px,21vw,250px);aspect-ratio:210/275}
.ao .jr-cv.jr-magcv{border-radius:1px 2px 2px 1px;background:var(--cbg,#F4F3EF);box-shadow:1px 1px 0 #DCD8CE,2px 2px 0 #F4F3EF,3px 3px 0 #D2CDC1,8px 16px 22px -6px rgba(0,0,0,.5)}
.ao .jr-cv.jr-magcv::before{background:linear-gradient(90deg,rgba(0,0,0,.16),rgba(0,0,0,.04) 2.5%,rgba(255,255,255,.2) 3.5%,transparent 6%),linear-gradient(160deg,rgba(255,255,255,.35),transparent 50%)}
.ao .jr-wip{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-3deg);white-space:nowrap;padding:6px 10px;border:1.5px dashed #B3AE9F;border-radius:4px;font:500 clamp(8px,1.05vw,11px)/1 var(--mono);letter-spacing:.12em;text-transform:uppercase;color:#8A867A}
.ao .jvr-mag .jvr-book{padding:0;border-radius:1px}
.ao .jvr-mag .jvr-sw{border-radius:1px}
`;
