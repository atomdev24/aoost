// The frozen page is laid out at its captured width and scaled to the block's width with CSS alone:
// tan(atan2(a, b)) turns two lengths into a plain ratio, so no script is needed on the site or in the editor.
export const css = `
.snap{margin:0}
.snap-view{position:relative;width:100%;overflow:hidden;container-type:inline-size;border-radius:inherit;background:#fff}
.snap-view iframe{position:absolute;left:0;top:0;border:0;transform-origin:0 0;scale:tan(atan2(100cqw,var(--snap-w)));pointer-events:none}
.snap.is-live .snap-view iframe{pointer-events:auto}
.snap figcaption{margin-top:10px;font-size:var(--t-small,14px);opacity:.7}
`;
