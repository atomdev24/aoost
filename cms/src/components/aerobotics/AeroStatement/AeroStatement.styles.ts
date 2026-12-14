export const css = `
.abss-row{display:grid;gap:40px}
.abss-words{display:flex;flex-direction:column;gap:28px}
.abss-words p{font-size:26px;line-height:1.25;font-weight:600;letter-spacing:-.01em;color:var(--ab-ink)}
.abss-words p.abss-accent{color:var(--ab-blue)}
.abss-cards{display:flex;flex-direction:column;gap:20px;margin:0;padding:0;list-style:none}
.abss-cards li{position:relative;aspect-ratio:16/10;border-radius:16px;overflow:hidden;box-shadow:0 12px 32px rgba(23,41,62,.16)}
.abss-cards li::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,22,36,.55),transparent 55%)}
.abss-pic{position:absolute;inset:0}
.abss-num,.abss-cards b{position:absolute;left:18px;z-index:1;color:#fff}
.abss-num{top:14px;font-size:12px;font-weight:700;opacity:.8}
.abss-cards b{top:32px;font-size:18px;font-weight:600}
.ab-bg-navy .abss-words p{color:#fff}.ab-bg-navy .abss-words p.abss-accent{color:#7FBCF5}
@media (min-width:810px){
  .abss-row{grid-template-columns:1.2fr 1fr;gap:72px;align-items:start}
  .abss-words{position:sticky;top:120px}
  .abss-words p{font-size:36px}
  .abss-cards{gap:28px;padding:40px 0}
  .abss-cards li{width:86%}
  .abss-cards li:nth-child(even){margin-left:14%;transform:rotate(1.5deg)}
  .abss-cards li:nth-child(odd){transform:rotate(-1.5deg)}
}
@supports (animation-timeline:view()){
  @media (prefers-reduced-motion:no-preference){
    /* Driven by the whole band's scroll, not the pinned words, so it can't stall half-filled. */
    .abss-row{view-timeline:--abss block}
    .abss-words p{animation:abss-fill linear both;animation-timeline:--abss;animation-range:cover 12% cover 28%}
    .abss-words p:nth-child(2){animation-range:cover 28% cover 40%}
    .abss-words p:nth-child(n+3){animation-range:cover 40% cover 58%}
    @keyframes abss-fill{from{opacity:.22}to{opacity:1}}
  }
}
`;
