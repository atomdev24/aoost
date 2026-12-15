export const css = `
.abi-title{max-width:760px;margin:0 auto 48px}
.abi-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:40px 24px;margin:0;padding:0;list-style:none}
.abi-grid li{display:flex;flex-direction:column;align-items:center;gap:10px}
.abi-grid b{font-size:34px;line-height:1.1;font-weight:700;color:var(--ab-blue)}
.abi-grid p{max-width:220px;font-size:15px;line-height:1.4;color:var(--ab-text)}
.abi-logo{width:auto;max-width:120px;height:40px;margin-top:10px;object-fit:contain;filter:grayscale(1);opacity:.8}
.abi-name{margin-top:10px;font-size:13px;font-weight:700;color:var(--ab-muted)}
.ab-bg-navy .abi-grid b{color:#fff}.ab-bg-navy .abi-grid p{color:rgba(255,255,255,.82)}
@media (min-width:810px){.abi-title{margin-bottom:64px}.abi-grid{grid-template-columns:repeat(auto-fit,minmax(0,1fr))}.abi-grid b{font-size:44px}}
`;
