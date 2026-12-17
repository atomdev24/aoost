/** The nursery page's own look (it was a standalone page): a warm plaster stage, mono labels, light Lexend text. */
export const css = `
.nursery{--ink:#1d1d1b;--mute:#6b6862;--bg:#f3f1ec;background:var(--bg);color:var(--ink);font-family:Lexend,system-ui,sans-serif}
.nursery #stage{position:relative;height:min(76vh,760px);min-height:460px;overflow:hidden;touch-action:pan-y;background:#dcd8d1 center/cover no-repeat}
.nursery #stage.still{background-image:url(/nursery/plate_black_desk_rest.jpg)}
.nursery #stage canvas{display:block;width:100%;height:100%;max-width:none}
.nursery #stage::after{content:'';position:absolute;left:0;right:0;bottom:0;height:90px;background:linear-gradient(transparent,var(--bg));pointer-events:none}
.nursery #stage.inspecting{touch-action:none}
.nursery #labels{position:absolute;inset:0;pointer-events:none}
.nursery #labels.still{display:flex;justify-content:center;align-items:flex-end;gap:clamp(24px,8vw,120px);padding-bottom:22%}
.nursery #labels.still .label{position:static}
.nursery .label{position:absolute;left:0;top:0;pointer-events:auto;display:grid;justify-items:center;gap:3px;padding:8px 10px;border:0;background:none;color:var(--ink);font:12px/1.25 'JetBrains Mono',ui-monospace,monospace;cursor:pointer;transition:opacity .3s;white-space:nowrap;min-width:44px;min-height:44px}
.nursery .label .no{color:#3d3a35;font-size:11px}
.nursery .label .nm{font:400 14px/1.2 Lexend,sans-serif}
.nursery .label .lt{font-style:italic;color:#3d3a35}
.nursery .st{display:inline-flex;align-items:center;gap:6px;color:#3d3a35;margin-top:2px}
.nursery .st i{width:6px;height:6px;border-radius:50%;background:#3f9b52}
.nursery .st.gone i{background:#9a958d}
.nursery .label:focus-visible,.nursery #close:focus-visible{outline:2px solid #2236F2;outline-offset:2px}
.nursery .inspecting .label{opacity:0;pointer-events:none}
.nursery #loading{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font:12px 'JetBrains Mono',monospace;color:var(--mute);letter-spacing:.08em}
.nursery #panel{position:absolute;left:clamp(20px,4vw,48px);bottom:clamp(64px,8vw,96px);display:grid;gap:4px;font:12px/1.3 'JetBrains Mono',monospace}
.nursery #panel .no,.nursery #panel .sc,.nursery #panel .hint{color:var(--mute)}
.nursery #panel .nm{font:300 clamp(28px,4vw,44px)/1.05 Lexend,sans-serif;margin:2px 0}
.nursery #panel .lt{font-style:italic;color:var(--mute);font-size:14px}
.nursery #panel .hint{margin-top:10px}
.nursery #close{position:absolute;right:clamp(12px,3vw,36px);top:clamp(12px,3vw,28px);width:44px;height:44px;border:0;border-radius:50%;background:rgba(29,29,27,.06);color:var(--ink);cursor:pointer;display:grid;place-items:center}
.nursery #close[hidden],.nursery #panel[hidden],.nursery #loading[hidden]{display:none}
.nursery .inspecting #close{display:grid}
.nursery #rest{position:absolute;inset:0;background:center/cover no-repeat;opacity:0;pointer-events:none}
.nursery #stage>canvas{position:relative}
.nursery-text{max-width:1200px;margin:0 auto;padding:56px clamp(20px,4vw,48px) 96px;display:flex;flex-wrap:wrap;gap:20px 80px}
.nursery-text h1{margin:0;font-family:Lexend,system-ui,sans-serif;text-transform:none;flex:1 1 240px;font-weight:300;font-size:clamp(44px,6vw,64px);line-height:1;letter-spacing:-.02em;color:var(--ink)}
.nursery-text p{margin:0;font-family:Lexend,system-ui,sans-serif;flex:2 1 420px;max-width:620px;font-size:clamp(17px,1.6vw,20px);line-height:1.55;font-weight:300;color:#3b3a36;white-space:pre-line}
@media (max-width:700px){.nursery #stage.still{background-image:url(/nursery/plate_black_phone_rest.jpg)}}
@media (max-width:640px){.nursery #stage{height:62vh;min-height:420px}}
`;
