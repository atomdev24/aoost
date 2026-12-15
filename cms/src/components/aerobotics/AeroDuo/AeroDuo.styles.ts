export const css = `
.abd-grid{display:grid;gap:48px;margin:0;padding:0;list-style:none}
.abd-item{display:grid;grid-template-columns:minmax(0,120px) minmax(0,1fr);gap:20px;align-items:start}
.abd-pic{aspect-ratio:3/4;height:auto;border-radius:14px}
.abd-copy{display:flex;flex-direction:column;gap:14px}
.abd-title{font-size:22px;line-height:1.2;font-weight:600}
.abd-link{display:inline-flex;align-items:center;gap:10px;font-size:15px;font-weight:600;color:var(--ab-ink);text-decoration:none}
.abd-link i{position:relative;width:20px;height:20px;border-radius:50%;background:var(--ab-blue)}
.abd-link i::after{content:"";position:absolute;left:5.5px;top:7px;width:5px;height:5px;border-top:2px solid #fff;border-right:2px solid #fff;transform:rotate(45deg)}
.abd-link:hover{color:var(--ab-blue)}
.ab-bg-navy .abd-link{color:#fff}
@media (min-width:810px){.abd-grid{grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:56px}.abd-item{grid-template-columns:minmax(0,180px) minmax(0,1fr);gap:28px}.abd-title{font-size:26px}}
`;
