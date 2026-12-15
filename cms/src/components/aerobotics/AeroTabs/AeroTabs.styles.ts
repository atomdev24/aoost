/** The most tabs one block shows (the CSS below has a rule per tab). */
export const MAX_TABS = 8;
const each = (f: (n: number) => string) => Array.from({ length: MAX_TABS }, (_, i) => f(i + 1)).join("\n");

export const css = `
.abtb-title{text-align:center;margin-bottom:32px}
.abtb-radio{position:absolute;opacity:0;width:1px;height:1px;pointer-events:none}
.abtb-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;border-bottom:1px solid var(--ab-line);margin:0 -20px 40px;padding:0 20px}
.abtb-tabs::-webkit-scrollbar{display:none}
.abtb-tabs label{flex:1 0 auto;padding:14px 18px;font-size:15px;font-weight:600;color:var(--ab-muted);text-align:center;white-space:nowrap;cursor:pointer;border-bottom:2px solid transparent;margin-bottom:-1px;border-radius:8px 8px 0 0;transition:color .15s,background-color .15s}
.abtb-tabs label:hover{color:var(--ab-ink)}
.abtb-panel{display:none;gap:32px;align-items:center}
.abtb-copy{display:flex;flex-direction:column;gap:20px}
.abtb-points{display:flex;flex-direction:column;gap:8px;padding-left:20px;font-size:16px;line-height:1.45;color:var(--ab-text)}
.abtb-media{position:relative}
.abtb-pic{aspect-ratio:4/3;height:auto;border-radius:16px}
.abtb-reading{position:absolute;right:12px;top:12px;display:flex;flex-direction:column;gap:2px;padding:10px 16px;border-radius:12px;background:#fff;box-shadow:0 8px 24px rgba(23,41,62,.14)}
.abtb-reading small{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--ab-muted)}
.abtb-reading b{font-size:26px;line-height:1.1;font-weight:700;color:var(--ab-blue)}
${each((n) => `.abtb-radio:nth-of-type(${n}):checked~.abtb-panels>.abtb-panel:nth-child(${n}){display:grid}`)}
${each((n) => `.abtb-radio:nth-of-type(${n}):checked~.abtb-tabs>label:nth-child(${n}){color:var(--ab-blue);border-bottom-color:var(--ab-blue);background:#fff}`)}
${each((n) => `.abtb-radio:nth-of-type(${n}):focus-visible~.abtb-tabs>label:nth-child(${n}){outline:2px solid var(--ab-blue);outline-offset:-2px}`)}
.ab-bg-navy .abtb-tabs{border-color:rgba(255,255,255,.2)}.ab-bg-navy .abtb-tabs label{color:rgba(255,255,255,.7)}.ab-bg-navy .abtb-points{color:rgba(255,255,255,.85)}
@media (min-width:810px){.abtb-title{margin-bottom:48px}.abtb-tabs{margin:0 0 56px;padding:0}.abtb-panel{grid-template-columns:1fr 1.1fr;gap:64px}}
`;
