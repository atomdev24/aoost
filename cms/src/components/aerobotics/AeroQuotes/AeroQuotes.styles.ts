export const css = `
.abu-cols{display:grid;gap:24px}
.abu-col{display:flex;flex-direction:column;gap:24px}
.abu-head{position:relative;display:flex;flex-direction:column;gap:14px;padding-top:56px;margin-bottom:16px}
.abu-head::before{content:"\\201C";position:absolute;left:-4px;top:-36px;font:700 120px/1 Georgia,serif;color:var(--ab-blue)}
.abu-card{position:relative;display:flex;flex-direction:column;gap:18px;padding:28px;border-radius:16px;background:#fff;box-shadow:0 6px 24px rgba(23,41,62,.06)}
.abu-photo{position:absolute;right:-12px;top:-28px;width:72px;height:72px;border-radius:50%;border:3px solid #fff}
.abu-logo{width:auto;max-width:140px;height:36px;object-fit:contain;object-position:left center}
.abu-quote{position:relative;padding-left:22px;font-size:17px;line-height:1.45;color:var(--ab-ink)}
.abu-quote::before{content:"\\201C";position:absolute;left:0;top:-4px;font:700 28px/1 Georgia,serif;color:var(--ab-blue)}
.abu-card figcaption{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding-left:22px}
.abu-card figcaption b{font-size:16px;font-weight:700}
.abu-card figcaption span{font-size:13px;color:var(--ab-muted)}
.abu-card figcaption em{margin-top:8px;padding:3px 10px;border-radius:70px;background:var(--ab-chip);font-size:12px;font-style:normal;font-weight:600;color:var(--ab-navy)}
.abu-btn{justify-content:flex-start;margin-top:32px}
.ab-bg-navy .abu-card{color:var(--ab-ink)}
.abu-rowhead{display:flex;flex-direction:column;gap:14px;max-width:680px;margin-bottom:32px}
.abu-row{display:grid;gap:20px}
.abu-flush.ab-sec{padding-top:0}
.abu-rowlook .abu-card{padding:0 0 24px;overflow:hidden}
.abu-rowlook .abu-card>:not(.abu-top){margin-inline:24px}
.abu-top{aspect-ratio:16/10;height:auto}
.abu-chip{align-self:flex-start;margin-top:-4px;padding:3px 10px;border-radius:70px;background:var(--ab-chip);font-size:12px;font-style:normal;font-weight:600;color:var(--ab-navy)}
.abu-rowlook .abu-card:not(:has(.abu-top)){padding-top:24px}
@media (min-width:810px){.abu-row{grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:24px}.abu-rowlook .abu-btn{margin-top:40px}}
@media (min-width:810px){.abu-cols{grid-template-columns:repeat(2,minmax(0,1fr));gap:40px;align-items:start}.abu-col{gap:40px}.abu-col-b{padding-top:72px}.abu-col:first-child .abu-card{margin-left:auto;width:88%}.abu-btn{margin-top:48px}}
`;
