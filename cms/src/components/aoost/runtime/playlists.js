/* playlists: tabs (or a sideways swipe on the disc) pick a playlist, its cover shows as one huge disc that
   spins while music plays, and the tracklist plays through Spotify's own embed (the iFrame API).
   From 760px a bar along the bottom (the dock) has our own controls and progress, driving that embed.
   Logged-out visitors get Spotify's previews. */
import { blockData, blockEl, IN_CLAUDE } from './shared.js';

export function initPlaylists(){
const D=blockData('playlists'),root=blockEl('playlists');if(!D||!root)return;
const LISTS=(D.playlists||[]).filter(p=>p&&p.id);if(!LISTS.length)return;
const sec=root.querySelector('.pl')||root,playBtn=root.querySelector('.pl-play'),chips=[...root.querySelectorAll('.pl-chip')],recs=[...root.querySelectorAll('.pl-rec')],lists=[...root.querySelectorAll('.pl-list')];
let cur=0,ctrl=null,pending=null,playing=false,started=false,dur=0;
const dock=root.querySelector('.pl-dock'),dk=s=>dock&&dock.querySelector(s);
const fmt=ms=>{const t=Math.max(0,Math.round(ms/1000));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
const btns=()=>[...(lists[cur]?lists[cur].querySelectorAll('button.pl-track'):[])];
function dockTrack(b){if(!dock||!b)return;const t=b.querySelector('.pl-ti'),a=b.querySelector('.pl-ar'),k=btns().indexOf(b);
  dk('.pl-dk-ti').textContent=t?t.textContent:'';dk('.pl-dk-ar').textContent=a?a.textContent.replace(/^\s*·\s*/,''):'';
  if(k>=0)dk('.pl-dk-no').textContent=String(k+1).padStart(2,'0');const d=b.querySelector('.pl-du');if(d&&!dur)dk('.pl-dk-dur').textContent=d.textContent;}
function dockPos(pos,d){if(!dock)return;if(d)dur=d;const f=dur?Math.min(1,pos/dur):0;
  dk('.pl-dk-bar i').style.width=(f*100).toFixed(2)+'%';dk('.pl-dk-bar').setAttribute('aria-valuenow',Math.round(f*100));
  dk('.pl-dk-pos').textContent=fmt(pos);if(dur)dk('.pl-dk-dur').textContent=fmt(dur);}
function dockList(i){if(!dock)return;const L=LISTS[i]||{},img=recs[i]&&recs[i].querySelector('img'),art=dk('.pl-dk-art');
  if(art){art.innerHTML='';if(img){const m=new Image();m.alt='';m.src=img.currentSrc||img.src;art.appendChild(m);}}
  dk('.pl-dk-pl').textContent=L.title||'';dk('.pl-dk-n').textContent=String(L.n||btns().length).padStart(2,'0');dur=0;dockPos(0,0);dockTrack(btns()[0]);}
function setPlaying(on){playing=on;sec.classList.toggle('is-playing',on);if(playBtn)playBtn.setAttribute('aria-label',on?'Pause':'Play');const pp=dk('.pl-dk-pp');if(pp)pp.setAttribute('aria-label',on?'Pause':'Play');}

function select(i){if(i===cur||!LISTS[i])return;cur=i;
  chips.forEach((c,k)=>c.setAttribute('aria-pressed',k===i));
  /* unhiding restarts the disc's fade-in turn (none with reduced motion) */
  recs.forEach((r,k)=>r.hidden=k!==i);lists.forEach((l,k)=>l.hidden=k!==i);
  pending=null;started=false;setPlaying(false);dockList(i);if(ctrl)ctrl.loadUri('spotify:playlist:'+LISTS[i].id);}
function mark(uri){const l=lists[cur];if(!l)return;l.querySelectorAll('.pl-track').forEach(b=>{if(b.dataset.uri===uri){b.setAttribute('aria-current','true');dockTrack(b);}else b.removeAttribute('aria-current');});}
function play(uri){mark(uri);if(!ctrl){pending=uri;return;}ctrl.loadUri(uri);ctrl.play();}
function firstUri(){const b=lists[cur]&&lists[cur].querySelector('button.pl-track[aria-current]')||lists[cur]&&lists[cur].querySelector('button.pl-track');return b&&b.dataset.uri;}

chips.forEach((c,k)=>c.addEventListener('click',()=>select(k)));
function playPause(){if(ctrl&&(playing||started)){ctrl.togglePlay();return;}const u=firstUri();if(u){started=true;play(u);}}
function step(d){const b=btns();if(!b.length)return;const k=b.findIndex(x=>x.getAttribute('aria-current')==='true');const n=b[((k<0?0:k)+d+b.length)%b.length];if(n&&n.dataset.uri){started=true;dur=0;play(n.dataset.uri);}}
if(playBtn)playBtn.addEventListener('click',playPause);
if(dock){dk('.pl-dk-pp').addEventListener('click',playPause);dk('.pl-dk-prev').addEventListener('click',()=>step(-1));dk('.pl-dk-next').addEventListener('click',()=>step(1));
  const bar=dk('.pl-dk-bar');const seekTo=f=>{if(ctrl&&dur){ctrl.seek(Math.round(f*dur/1000));dockPos(f*dur);}};
  bar.addEventListener('click',e=>{const r=bar.getBoundingClientRect();seekTo(Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)));});
  bar.addEventListener('keydown',e=>{if(!dur)return;const p=parseFloat(bar.getAttribute('aria-valuenow'))/100;if(e.key==='ArrowRight'){e.preventDefault();seekTo(Math.min(1,p+.05));}if(e.key==='ArrowLeft'){e.preventDefault();seekTo(Math.max(0,p-.05));}});}
/* a sideways swipe over the disc (above the tracklist) changes playlist */
let sx=null,sy=0;
sec.addEventListener('pointerdown',e=>{if(e.target.closest('.pl-side,button,a,iframe')){sx=null;return;}sx=e.clientX;sy=e.clientY;});
sec.addEventListener('pointerup',e=>{if(sx===null)return;const dx=e.clientX-sx,dy=e.clientY-sy;sx=null;
  if(Math.abs(dx)>50&&Math.abs(dy)<60){const n=LISTS.length;select((cur+(dx<0?1:n-1))%n);}});
lists.forEach(l=>l.addEventListener('click',e=>{const b=e.target.closest('button.pl-track');if(b&&b.dataset.uri)play(b.dataset.uri);}));

if(IN_CLAUDE)return;
const host=document.getElementById('spHost');if(!host)return;
const prev=window.onSpotifyIframeApiReady;
window.onSpotifyIframeApiReady=API=>{if(typeof prev==='function')try{prev(API);}catch(e){}
  API.createController(host,{uri:'spotify:playlist:'+LISTS[cur].id,width:'100%',height:80},c=>{ctrl=c;
    if(pending){const u=pending;pending=null;play(u);}
    c.addListener&&c.addListener('playback_update',e=>{const d=e&&e.data||{},u=d.playingURI;if(u&&u.startsWith('spotify:track:'))mark(u);if('isPaused' in d){setPlaying(!d.isPaused);if(!d.isPaused)started=true;}if(typeof d.position==='number')dockPos(d.position,d.duration);});});};
const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;document.head.appendChild(s);
}
