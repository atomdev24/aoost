export const css = `
.abjr-head{display:flex;flex-direction:column;align-items:center;gap:14px;max-width:720px;margin:0 auto 48px}
.abjr.ab-bg-navy .ab-kicker{color:#7FBCF5}
.abjr-row{display:grid;gap:20px;margin:0;padding:0;list-style:none;text-align:left}
.abjr-row li{position:relative;display:flex;flex-direction:column;gap:10px;padding:12px 12px 24px;border-radius:20px;background:rgba(255,255,255,.06)}
.ab-bg-white .abjr-row li,.ab-bg-soft .abjr-row li,.ab-bg-pale .abjr-row li{background:#fff}
.abjr-media{position:relative;margin-bottom:8px}
.abjr-pic{aspect-ratio:4/3;height:auto;border-radius:12px}
.abjr-num{position:absolute;left:12px;top:12px;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:50%;background:var(--ab-blue);color:#fff;font-size:14px;font-weight:700}
.abjr-row h3{padding:0 8px;font-size:19px;font-weight:600}
.abjr-row p{padding:0 8px;font-size:15px;line-height:1.45;opacity:.82}
@media (min-width:810px){
  .abjr-head{margin-bottom:64px}
  .abjr-row{grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:40px}
  .abjr-row li:not(:last-child)::after{content:"";position:absolute;right:-28px;top:38%;width:16px;height:16px;border-top:2px solid currentColor;border-right:2px solid currentColor;transform:rotate(45deg);opacity:.5}
}
`;
