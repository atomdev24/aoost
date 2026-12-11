// The playlists band: the selected playlist's cover as one huge disc running off the edges (design 12b),
// tabs over it, then the playlist's name, a play button, the tracklist and Spotify's compact player.
// Mobile first: the disc fills the top of the band and fades into the tracklist; from 760px it runs
// off the left edge and the tracklist sits on the right.
export const css = `
.ao .pl{position:relative;margin-inline:calc(50% - 50vw);background:transparent;color:#EDEDED;gap:0;overflow:hidden;isolation:isolate;touch-action:pan-y pinch-zoom}
.ao .pl-sleeves{position:absolute;z-index:0;left:0;right:0;top:0;height:min(120vw,620px);overflow:hidden;pointer-events:none;touch-action:pan-y}
.ao .pl-sleeves::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(24,25,26,.8) 0,rgba(24,25,26,.35) 14%,rgba(24,25,26,0) 30%,rgba(24,25,26,0) 46%,#18191A 92%)}
.ao .pl-rec{position:absolute;margin:0;inset:0}
.ao .pl-rec[hidden],.ao .pl-list[hidden]{display:none!important}
.ao .pl-sleeve{position:absolute;left:50%;top:-14vw;width:180vw;max-width:940px;aspect-ratio:1/1;border-radius:50%;overflow:hidden;background:#2A2A2A;transform:translateX(-50%);animation:pl-in .9s cubic-bezier(.2,.8,.2,1) both}
.ao .pl-sleeve img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}
.ao .pl.is-playing .pl-sleeve img{animation:pl-spin 9s linear infinite}
@keyframes pl-spin{to{transform:rotate(360deg)}}
@keyframes pl-in{from{opacity:0;rotate:-40deg}to{opacity:1;rotate:0deg}}
.ao .pl-in{position:relative;z-index:1;width:100%;max-width:1106px;margin:0 auto;box-sizing:border-box;padding:clamp(18px,4vw,28px) max(16px,env(safe-area-inset-right,0px)) clamp(40px,8vw,72px) max(16px,env(safe-area-inset-left,0px))}
.ao .pl-top{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:8px 16px}
.ao .pl .head h2{color:#fff}
.ao .pl-head{margin:0}
.ao .pl-chips{display:flex;flex-wrap:wrap;gap:4px 14px;margin:0}
.ao .pl-chip{font:500 13px/1 var(--body);padding:12px 2px;border:0;background:none;color:#9A9A9A;cursor:var(--cur-hand);transition:color .2s;text-shadow:0 1px 8px rgba(0,0,0,.5)}
.ao .pl-chip:hover{color:#EDEDED}
.ao .pl-chip[aria-pressed="true"]{color:#fff}
.ao .pl-chip:focus-visible,.ao .pl-track:focus-visible,.ao .pl-more:focus-visible,.ao .pl-play:focus-visible{outline:2px solid #4CB3FF;outline-offset:2px}
.ao .pl-side{position:relative;min-width:0;margin-top:calc(min(120vw,620px) - 170px)}
.ao .pl-play{position:absolute;right:0;top:0;width:56px;height:56px;border-radius:50%;border:0;background:#EDEDED;color:#141516;display:grid;place-items:center;cursor:var(--cur-hand)}
.ao .pl-play svg{width:16px;height:16px;fill:currentColor}
.ao .pl-play .pl-ia,.ao .pl.is-playing .pl-play .pl-ip{display:none}
.ao .pl.is-playing .pl-play .pl-ia{display:inline}
.ao .pl-name{display:flex;flex-direction:column;gap:6px;min-height:56px;padding-right:72px;margin-bottom:clamp(14px,3vw,20px)}
.ao .pl-nt{font:600 clamp(36px,11vw,56px)/1 var(--display);letter-spacing:-0.03em;color:#fff}
.ao .pl-nc{font:400 11px/1.4 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:#8C8C8C}
.ao .pl-tracks{list-style:none;margin:0;padding:0}
.ao .pl-tracks li{margin:0;padding:0}
.ao .pl-track{display:grid;grid-template-columns:2.4em minmax(0,1fr) auto;gap:12px;align-items:baseline;width:100%;box-sizing:border-box;padding:11px 2px;border:0;border-bottom:1px solid rgba(255,255,255,.08);background:none;color:#BDBDBD;text-align:left;font:400 13px/1.35 var(--body)}
.ao button.pl-track{cursor:var(--cur-hand)}
.ao button.pl-track:hover{color:#fff}
.ao .pl-n,.ao .pl-du{font:400 11px/1 var(--mono);color:#6E6E6E;font-variant-numeric:tabular-nums}
.ao .pl-tt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ao .pl-ar{color:#7E7E7E}
.ao .pl-track[aria-current="true"]{color:#fff}
.ao .pl-track[aria-current="true"] .pl-n{color:#4CB3FF}
.ao .pl-more{display:inline-block;margin-top:14px;font:400 11px/1.4 var(--mono);color:#8C8C8C;text-decoration:none}
.ao .pl-more:hover{color:#fff}
.ao .pl-player{margin-top:clamp(20px,4vw,28px);height:80px;border-radius:12px;background:#2A2A2A;overflow:hidden}
.ao .pl-player iframe{display:block;border:0}
.ao .pl-dock{display:none}
.ao .pl-dk-b{width:44px;height:44px;border-radius:50%;border:0;background:none;color:#EDEDED;display:grid;place-items:center;cursor:var(--cur-hand)}
.ao .pl-dk-b svg{width:14px;height:14px;fill:currentColor}
.ao .pl-dk-pp{background:#EDEDED;color:#141516}
.ao .pl-dk-pp .pl-ia,.ao .pl.is-playing .pl-dk-pp .pl-ip{display:none}
.ao .pl.is-playing .pl-dk-pp .pl-ia{display:inline}
.ao .pl-dk-b:focus-visible,.ao .pl-dk-bar:focus-visible{outline:2px solid #4CB3FF;outline-offset:2px}
@media (min-width:760px){
  .ao .pl{min-height:640px}
  .ao .pl-play{display:none}
  .ao .pl-name{padding-right:0}
  .ao .pl-dock{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) minmax(0,1fr);align-items:center;gap:24px;margin-top:clamp(28px,4vw,40px);padding:12px 18px;border-radius:20px;background:rgba(44,44,46,.82);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 18px 40px rgba(0,0,0,.55),inset 0 0 0 1px rgba(255,255,255,.08)}
  .ao .pl-dk-now{display:flex;align-items:center;gap:12px;min-width:0}
  .ao .pl-dk-art{width:52px;height:52px;flex:none;border-radius:50%;overflow:hidden;background:#2A2A2A}
  .ao .pl-dk-art img{width:100%;height:100%;object-fit:cover;display:block}
  .ao .pl.is-playing .pl-dk-art img{animation:pl-spin 4s linear infinite}
  .ao .pl-dk-tx{display:flex;flex-direction:column;gap:3px;min-width:0}
  .ao .pl-dk-ti{font:500 14px/1.3 var(--body);color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ao .pl-dk-ar{font:400 12px/1.3 var(--body);color:#9A9EA2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ao .pl-dk-mid{display:flex;flex-direction:column;gap:2px}
  .ao .pl-dk-btns{display:flex;justify-content:center;gap:14px}
  .ao .pl-dk-prog{display:flex;align-items:center;gap:10px}
  .ao .pl-dk-pos,.ao .pl-dk-dur,.ao .pl-dk-cnt{font:400 11px/1 var(--mono);color:#8C8C8C;font-variant-numeric:tabular-nums}
  .ao .pl-dk-bar{position:relative;flex:1;height:20px;cursor:var(--cur-hand)}
  .ao .pl-dk-bar::before{content:"";position:absolute;left:0;right:0;top:8px;height:4px;border-radius:2px;background:rgba(255,255,255,.14)}
  .ao .pl-dk-bar i{position:absolute;left:0;top:8px;height:4px;width:0;border-radius:2px;background:#EDEDED}
  .ao .pl-dk-cnt{text-align:right;letter-spacing:.06em;text-transform:uppercase}
  .ao .pl-sleeves{right:auto;bottom:0;height:auto;width:calc(max(0px,(100% - 1106px)/2) + min(100%,1106px)*.44 + 120px)}
  .ao .pl-sleeves::after{background:linear-gradient(90deg,rgba(24,25,26,0) 50%,#18191A 98%),linear-gradient(180deg,rgba(24,25,26,.35),rgba(24,25,26,0) 20%,rgba(24,25,26,0) 80%,rgba(24,25,26,.35))}
  .ao .pl-sleeve{left:auto;right:-6%;top:50%;width:max(125%,700px);max-width:none;transform:translateY(-50%)}
  .ao .pl-in{display:grid;grid-template-columns:minmax(0,44%) minmax(0,56%)}
  .ao .pl-top,.ao .pl-side{grid-column:2}
  .ao .pl-top{padding-top:clamp(24px,4vw,48px)}
  .ao .pl-side{margin-top:clamp(28px,4vw,44px)}
}
@media (prefers-reduced-motion:reduce){.ao .pl-sleeve{animation:none}.ao .pl.is-playing .pl-sleeve img,.ao .pl.is-playing .pl-dk-art img{animation:none}.ao .pl-chip{transition:none}}
`;
