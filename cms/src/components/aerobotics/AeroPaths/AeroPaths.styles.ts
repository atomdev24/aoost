export const css = `
.abpt.ab-sec{padding:104px 0 64px;overflow:hidden}
.abpt-row{display:grid;gap:40px;align-items:center}
.abpt-copy{display:flex;flex-direction:column;gap:20px;max-width:560px}
.abpt-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:0;padding:0 0 26px;list-style:none;position:relative}
.abpt-cards::before{content:"";position:absolute;inset:-10% -20%;background:radial-gradient(closest-side,var(--ab-pale),transparent);z-index:0}
.abpt-card{position:relative;z-index:1}
.abpt-pic{aspect-ratio:3/4;border-radius:16px;height:auto}
.abpt-card:nth-child(even){margin-top:32px}
.abpt-pill{position:absolute;left:50%;bottom:-22px;transform:translateX(-50%);display:inline-flex;align-items:center;gap:12px;height:44px;padding:0 10px 0 22px;border-radius:70px;background:#fff;box-shadow:0 8px 24px rgba(23,41,62,.14);color:var(--ab-ink);font-size:15px;font-weight:600;text-decoration:none;white-space:nowrap}
.abpt-pill i{position:relative;width:24px;height:24px;border-radius:50%;background:var(--ab-blue)}
.abpt-pill i::after{content:"";position:absolute;left:7px;top:8.5px;width:6px;height:6px;border-top:2px solid #fff;border-right:2px solid #fff;transform:rotate(45deg)}
.abpt-pill:hover{color:var(--ab-blue)}
@media (min-width:810px){.abpt.ab-sec{padding:144px 0 104px}.abpt-row{grid-template-columns:1.1fr 1fr;gap:56px}.abpt-cards{gap:24px}}
`;
