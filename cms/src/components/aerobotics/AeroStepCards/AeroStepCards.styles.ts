export const css = `
.absc-head{display:flex;flex-direction:column;gap:10px;margin-bottom:40px}
.absc-list{display:flex;flex-direction:column;gap:24px;margin:0;padding:0;list-style:none}
.absc-card{display:grid;gap:28px;padding:28px;border-radius:24px;align-items:center}
.absc-navy{background:var(--ab-navy);color:#fff}
.absc-navy .ab-text{color:rgba(255,255,255,.82)}.absc-navy .ab-kicker{color:#7FBCF5}
.absc-pale{background:var(--ab-pale)}
.absc-white{background:#fff}
.absc-copy{display:flex;flex-direction:column;gap:14px}
.absc-num{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;margin-bottom:8px;border-radius:50%;background:var(--ab-blue);color:#fff;font-size:15px;font-weight:700}
.absc-pic{aspect-ratio:4/3;height:auto;border-radius:16px}
@media (min-width:810px){.absc-head{margin-bottom:56px}.absc-list{gap:32px}.absc-card{grid-template-columns:1fr 1.15fr;gap:56px;padding:48px 56px}}
`;
