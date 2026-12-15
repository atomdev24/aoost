export const css = `
.abpl-card{display:grid;gap:36px;padding:32px 24px;border-radius:24px;background:var(--ab-navy);color:#fff}
.abpl-offer{display:flex;flex-direction:column;gap:16px}
.abpl-card .ab-kicker{color:#7FBCF5}
.abpl-card .ab-text{color:rgba(255,255,255,.82)}
.abpl-card .ab-btn-outline{border-color:#fff;color:#fff}
.abpl-card .ab-btns{margin-top:8px}
.abpl-list-title{margin-bottom:16px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.7)}
.abpl-list ul{display:flex;flex-direction:column;gap:14px;margin:0;padding:0;list-style:none}
.abpl-list li{position:relative;padding-left:32px;font-size:16px;line-height:1.4}
.abpl-list li::before{content:"";position:absolute;left:0;top:1px;width:20px;height:20px;border-radius:50%;background:var(--ab-blue)}
.abpl-list li::after{content:"";position:absolute;left:7px;top:5px;width:5px;height:9px;border-right:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(45deg)}
@media (min-width:810px){.abpl-card{grid-template-columns:1.1fr 1fr;gap:72px;padding:64px 72px;align-items:center}}
`;
