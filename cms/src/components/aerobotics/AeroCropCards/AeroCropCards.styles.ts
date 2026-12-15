export const css = `
.abcc-head{display:flex;flex-direction:column;align-items:center;gap:14px;max-width:720px;margin:0 auto 40px}
.abcc-row{display:flex;gap:16px;margin:0 -20px 28px;padding:4px 20px 12px;list-style:none;overflow-x:auto;scroll-snap-type:x mandatory;scroll-padding:20px;scrollbar-width:none;outline:none}
.abcc-row::-webkit-scrollbar{display:none}
.abcc-row:focus-visible{outline:2px solid var(--ab-blue);outline-offset:4px;border-radius:12px}
.abcc-row li{position:relative;flex:0 0 68%;aspect-ratio:3/4;border-radius:16px;overflow:hidden;scroll-snap-align:start}
.abcc-row li::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(10,22,36,.6),transparent 45%)}
.abcc-pic{position:absolute;inset:0;object-position:right center}
.abcc-row b{position:absolute;left:16px;bottom:14px;z-index:1;color:#fff;font-size:17px;font-weight:600;text-align:left}
.abcc-note{margin-bottom:16px;font-size:14px;color:var(--ab-muted)}
.ab-bg-navy .abcc-note{color:rgba(255,255,255,.7)}
@media (min-width:810px){.abcc-head{margin-bottom:56px}.abcc-row{margin:0 0 32px;padding:4px 0 12px;justify-content:safe center}.abcc-row li{flex-basis:220px}}
`;
