export const css = `
.abj-card{display:grid;gap:40px;align-items:center;padding:32px 24px;border-radius:24px;background:#fff}
.abj-copy{display:flex;flex-direction:column;gap:18px}
.abj-ring{position:relative;width:100%;max-width:420px;aspect-ratio:1;margin:0 auto}
.abj-photo{position:absolute;left:24%;top:24%;width:52%;height:52%;border-radius:50%}
.abj-ring ul{margin:0;padding:0;list-style:none}
.abj-ring li{position:absolute;display:flex;align-items:center;justify-content:center;width:68px;height:68px;margin:-34px 0 0 -34px;border-radius:16px;background:#fff;box-shadow:0 6px 20px rgba(23,41,62,.1)}
.abj-ring li span{padding:0 6px;font-size:11px;line-height:1.15;font-weight:700;color:var(--ab-navy);text-align:center;overflow-wrap:anywhere}
.abj-logo{width:48px;height:48px;object-fit:contain}
.ab-bg-navy .abj-card{color:var(--ab-ink)}.ab-bg-navy .abj-card .ab-text{color:var(--ab-text)}
@media (min-width:810px){.abj-card{grid-template-columns:1fr 1fr;gap:56px;padding:56px 72px}.abj-ring li{width:76px;height:76px;margin:-38px 0 0 -38px}}
`;
