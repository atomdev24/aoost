/**
 * The Aeroview platform's look (read from app.aerobotics.com on 15 Dec 2026: Nunito Sans, navy
 * #17293E, blue #0075E1, antd tables, recharts colours), from the platform kit artifact. Scoped
 * under .avk so it can't touch the rest of the page.
 */
export const css = `
.avk{--av-navy:#17293E;--av-blue:#0075E1;--av-text:#333;--av-sub:#848484;--av-sub-2:#666;--av-line:#EEE;--av-line-2:#F0F0F0;--av-th:#FAFAFA;--av-page:#F6F6F6;--av-r:4px;--av-size:#89E0E0;--av-blem-0:#FFE6E6;--av-blem-1:#FFB3B3;--av-blem-2:#FF8080;--av-blem-3:#E42222;--av-col-1:#0D5D07;--av-col-2:#649B2A;--av-col-3:#BABF0C;--av-col-4:#E7C80A;--av-col-5:#F2A20C;--av-col-6:#EE7A0E;--av-heat-hi:#0D5D07;--av-heat-mid:#649B2A;--av-grade:#DCEFD7;--av-size-head:#DCE9F8;
  color:var(--av-text);font:300 16px/1.4 "Nunito Sans",-apple-system,"Segoe UI",sans-serif;text-align:left}
.avk *{box-sizing:border-box}
.avk h3,.avk h4{margin:0}
.avk-in{max-width:1240px;margin:0 auto}
.avk-part{background:var(--av-page);border-radius:10px;padding:16px}
.avk-part.is-bare{background:none;padding:0}
.avk .av-app{display:grid;grid-template-columns:210px minmax(0,1fr);min-height:560px;border-radius:10px;overflow:hidden;background:var(--av-page);box-shadow:0 20px 60px rgba(23,41,62,.18)}
.avk .av-nav{display:flex;flex-direction:column;background:var(--av-navy);color:#fff;font-size:14px}
.avk .av-nav-top{display:flex;align-items:center;justify-content:space-between;padding:14px 16px 6px}
.avk .av-logo{width:18px;height:18px}
.avk .av-account{padding:8px 16px 12px;font-weight:700;font-size:16px;border-bottom:1px solid rgba(255,255,255,.12)}
.avk .av-nav ul{list-style:none;margin:0;padding:8px;display:flex;flex-direction:column;gap:2px}
.avk .av-nav li>span{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:var(--av-r);color:#fff;font-weight:700;font-size:13px}
.avk .av-nav li>span.is-on{background:rgba(255,255,255,.15)}
.avk .av-nav li.sub>span{padding-left:34px;font-weight:300;font-size:12px;opacity:.85}
.avk .av-nav li.sub>span.is-on{opacity:1;font-weight:700}
.avk .av-nav .sep{height:1px;background:rgba(255,255,255,.12);margin:6px 0}
.avk .av-nav-foot{margin-top:auto;padding:12px 16px;border-top:1px solid rgba(255,255,255,.12);font-weight:700;font-size:13px;display:flex;gap:8px;align-items:center}
.avk .av-ico{width:16px;height:16px;flex:none;stroke:currentColor;fill:none;stroke-width:1.5}
.avk .av-beta{margin-left:auto;padding:1px 6px;border-radius:3px;background:#4CAF50;color:#fff;font-size:10px;font-weight:700}
.avk .av-main{display:flex;flex-direction:column;min-width:0}
.avk .av-top{display:flex;align-items:center;gap:10px;height:52px;padding:0 20px;background:#fff;border-bottom:1px solid var(--av-line)}
.avk .av-top h3{font-size:20px;font-weight:700}
.avk .av-top .grow{flex:1}
.avk .av-action{color:var(--av-blue);font-size:14px;font-weight:400}
.avk .av-badge{min-width:16px;height:16px;padding:0 4px;border-radius:3px;background:#D93025;color:#fff;font-size:10px;font-weight:700;line-height:16px;text-align:center}
.avk .av-chip{display:inline-flex;align-items:center;height:20px;padding:0 8px;border:1px solid var(--av-blue);border-radius:999px;font-size:12px;font-weight:700;color:var(--av-blue);background:#fff}
.avk .av-chip.is-on{background:var(--av-blue);color:#fff}
.avk .av-chip.is-quiet{border-color:#DCE6F2;background:#EEF4FB;font-weight:400}
.avk .av-filters{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 20px;background:#fff;border-bottom:1px solid var(--av-line)}
.avk .av-select{display:inline-flex;align-items:center;gap:8px;height:32px;padding:0 10px;border:1px solid #D9D9D9;border-radius:var(--av-r);background:#fff;font-size:14px;font-weight:300}
.avk .av-select.is-on{border-color:var(--av-blue);color:var(--av-blue);background:#F0F7FF}
.avk .av-select svg{width:10px;height:10px;stroke:currentColor;fill:none;stroke-width:1.6}
.avk .av-body{flex:1;padding:16px 20px}
.avk .av-btn{display:inline-flex;align-items:center;height:32px;padding:0 14px;border-radius:var(--av-r);border:1px solid #D9D9D9;background:#fff;font-size:14px;font-weight:400}
.avk .av-btn.is-primary{background:var(--av-blue);border-color:var(--av-blue);color:#fff}
.avk .av-seg{display:inline-flex}
.avk .av-seg span{height:32px;padding:0 12px;display:inline-flex;align-items:center;border:1px solid #D9D9D9;font-size:14px}
.avk .av-seg span:first-child{border-radius:2px 0 0 2px}
.avk .av-seg span:last-child{border-radius:0 2px 2px 0;margin-left:-1px}
.avk .av-seg span.is-on{border-color:var(--av-blue);color:var(--av-blue);position:relative;font-weight:700}
.avk .av-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:16px;border-bottom:1px solid #E5E5E5;padding-bottom:14px}
.avk .av-farms{display:flex;flex-wrap:wrap;gap:16px}
.avk .av-farm{width:288px;max-width:100%;background:#fff;border-radius:var(--av-r);box-shadow:0 1px 3px rgba(0,0,0,.08);overflow:hidden}
.avk .av-farm svg{display:block;width:100%;height:200px}
.avk .av-farm-body{padding:14px 16px 16px}
.avk .av-farm h4{font-size:20px;font-weight:700}
.avk .av-farm .owner{font-size:12px;color:var(--av-sub)}
.avk .av-people{display:flex;align-items:center;margin:12px 0 18px}
.avk .av-avatar{width:24px;height:24px;margin-right:-2px;border-radius:50%;border:2px solid #fff;background:var(--av-navy);color:#fff;font-size:9px;font-weight:700;display:grid;place-items:center}
.avk .av-avatar.more{background:#C3C3C3}
.avk .av-people .link{margin-left:auto;font-size:12px;color:var(--av-blue)}
.avk .av-people .view{margin-left:auto;font-size:12px;color:#848484;background:#F2F4F7;padding:2px 8px;border-radius:4px}
.avk .av-stats{display:flex;justify-content:space-between}
.avk .av-stat span{display:block;font-size:12px;color:var(--av-sub)}
.avk .av-stat b{font-size:16px;font-weight:700}
.avk .av-map{position:relative;width:100%;aspect-ratio:1000/560;overflow:hidden;border-radius:var(--av-r);background:#3E3A2E}
.avk .av-map>svg{position:absolute;inset:0;width:100%;height:100%}
.avk .av-map-filter{position:absolute;left:12px;top:12px;display:flex;gap:8px;padding:8px;background:#fff;border-radius:var(--av-r)}
.avk .av-metric{position:absolute;left:12px;bottom:14px;display:flex;align-items:center;gap:22px;padding:10px 14px;background:#fff;border-radius:var(--av-r)}
.avk .av-toggle{width:28px;height:16px;border-radius:8px;background:var(--av-blue);position:relative}
.avk .av-toggle::after{content:"";position:absolute;right:2px;top:2px;width:12px;height:12px;border-radius:50%;background:#fff}
.avk .av-metric b{font-size:14px;font-weight:700}
.avk .av-metric small{display:block;font-size:11px;color:var(--av-sub)}
.avk .av-metric strong{font-size:16px;font-weight:700}
.avk .av-legend{position:absolute;right:12px;bottom:14px;width:190px;padding:8px 10px;background:rgba(30,30,30,.55);border-radius:var(--av-r);color:#fff;font-size:10px}
.avk .av-legend .ramp{height:6px;border-radius:3px;margin-top:4px;background:linear-gradient(90deg,#0E6B6E,#2FB5B5,#6FE3E3,#C9F7F7)}
.avk .av-legend .ends{display:flex;justify-content:space-between}
.avk .av-zoom{position:absolute;right:12px;top:40%;display:flex;flex-direction:column;background:#fff;border-radius:2px}
.avk .av-zoom span{width:28px;height:28px;display:grid;place-items:center;font-size:18px;color:#444}
.avk .av-card{background:#fff;border-radius:var(--av-r);padding:16px}
.avk .av-card-head{display:flex;flex-wrap:wrap;align-items:center;gap:14px;margin-bottom:12px}
.avk .av-card-head h4{font-size:16px;font-weight:700}
.avk .av-table-wrap{overflow-x:auto}
.avk .av-table{width:100%;border-collapse:collapse;font-size:12px}
.avk .av-table th{background:var(--av-th);color:rgba(0,0,0,.88);font-weight:600;text-align:left;padding:8px 6px;border-bottom:1px solid var(--av-line-2);white-space:nowrap}
.avk .av-table td{padding:0 6px;height:30px;border-bottom:1px solid var(--av-line-2);font-weight:400;white-space:nowrap}
.avk .av-table td .lk{color:var(--av-blue)}
.avk .av-table td.heat{padding:2px 1px;width:52px}
.avk .av-table td.heat span{display:block;height:24px;line-height:24px;padding-left:6px;color:#fff;font-weight:700}
.avk .av-table th.wk{width:52px}
.avk .av-table tr.groups th{text-align:center}
.avk .av-table th.g-size{background:var(--av-size-head)}
.avk .av-table th.g-grade{background:var(--av-grade)}
.avk .av-more{margin-top:10px;text-align:right;font-size:12px;color:var(--av-blue)}
.avk .av-charts{display:grid;grid-template-columns:1.25fr 1fr 1.2fr;gap:12px}
.avk .av-chart{background:#fff;border-radius:var(--av-r);padding:14px 16px 10px}
.avk .av-chart h4{font-size:16px;font-weight:700;display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.avk .av-chart h4 small{font-size:12px;font-weight:400;color:var(--av-sub-2)}
.avk .av-chart h4 small b{color:var(--av-text)}
.avk .av-chart svg{display:block;width:100%;height:auto;font-family:inherit}
.avk .av-chart .axis{text-align:center;font-size:13px;color:var(--av-sub-2);margin-top:2px}
.avk .av-tabs{display:inline-flex;gap:4px}
.avk .av-tabs span{padding:2px 8px;border-radius:var(--av-r);font-size:13px;font-weight:600;color:var(--av-sub-2);background:#F3F3F3}
.avk .av-tabs span.is-on{color:var(--av-blue);background:#EAF3FD}
.avk .av-thumbs{display:grid;grid-template-columns:repeat(12,1fr);gap:8px}
.avk .av-thumbs div{aspect-ratio:3/4;border-radius:2px;background:#EEE;overflow:hidden}
.avk .av-thumbs svg{width:100%;height:100%;display:block}
.avk .avk-note{margin:10px 0 0;font-size:12px;color:var(--av-sub)}
@media (max-width:900px){.avk .av-app{grid-template-columns:1fr}.avk .av-nav{display:none}.avk .av-charts{grid-template-columns:1fr}.avk .av-thumbs{grid-template-columns:repeat(4,1fr)}}
@media (max-width:600px){.avk .av-top{height:auto;flex-wrap:wrap;padding:10px 14px}.avk .av-top .av-action,.avk .av-top .av-badge{display:none}.avk .av-body{padding:12px}.avk .av-map{aspect-ratio:4/5}.avk .av-metric,.avk .av-legend,.avk .av-zoom{display:none}.avk .av-farm{width:100%}}
/* Playing in: the parts appear one after another when the block scrolls into view (runtime/effects.ts adds .in). */
.avk-anim.in .fade{animation:avk-fade .5s ease both}
.avk-anim.in .grow-y{transform-box:fill-box;transform-origin:bottom;animation:avk-grow .7s cubic-bezier(.2,.8,.2,1) both}
html.js .avk-anim:not(.in) .fade{opacity:0}
html.js .avk-anim:not(.in) .grow-y{transform-box:fill-box;transform-origin:bottom;transform:scaleY(0)}
@keyframes avk-fade{from{opacity:0;transform:translateY(4px)}}
@keyframes avk-grow{from{transform:scaleY(0)}}
@media (prefers-reduced-motion:reduce){.avk-anim .fade,.avk-anim .grow-y{animation:none!important;opacity:1!important;transform:none!important}}
`;
