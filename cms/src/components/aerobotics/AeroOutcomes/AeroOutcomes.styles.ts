export const css = `
.abou-head{display:flex;flex-direction:column;gap:20px;margin-bottom:40px}
.abou-words{display:flex;flex-direction:column;gap:14px;max-width:680px}
.abou-grid{display:grid;gap:20px;margin:0;padding:0;list-style:none}
.abou-card{position:relative;display:flex;flex-direction:column;justify-content:flex-end;height:100%;border-radius:20px;overflow:hidden;color:inherit;text-decoration:none}
.abou-photo{min-height:420px;color:#fff}
.abou-photo::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(10,22,36,.82),rgba(10,22,36,.1) 60%)}
.abou-pic{position:absolute;inset:0}
.abou-play{position:absolute;right:18px;top:18px;z-index:1;width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,.28);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.abou-play::after{content:"";position:absolute;left:17px;top:13px;border:9px solid transparent;border-left:13px solid #fff;border-right:0}
.abou-copy{position:relative;z-index:1;display:flex;flex-direction:column;gap:6px;padding:28px}
.abou-value{font-size:40px;line-height:1.05;font-weight:700;letter-spacing:-.01em}
.abou-copy small{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;opacity:.75}
.abou-copy strong{margin-top:10px;font-size:17px;font-weight:700}
.abou-copy p{font-size:15px;line-height:1.45;opacity:.85}
.abou-stat{background:var(--ab-soft)}
.abou-stat .abou-value{color:var(--ab-blue)}
.ab-bg-soft .abou-stat,.ab-bg-pale .abou-stat{background:#fff}
.ab-bg-navy .abou-stat{background:rgba(255,255,255,.07)}.ab-bg-navy .abou-stat .abou-value{color:#7FBCF5}
a.abou-card:hover .abou-pic{transform:scale(1.03)}
.abou-pic{transition:transform .5s}
@media (min-width:810px){.abou-head{flex-direction:row;align-items:flex-end;justify-content:space-between;margin-bottom:56px}.abou-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}.abou-photo{min-height:520px}.abou-value{font-size:52px}}
`;
