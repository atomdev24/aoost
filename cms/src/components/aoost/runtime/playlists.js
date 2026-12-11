/* playlists: tabs (or a sideways swipe on the disc) pick a playlist, its cover shows as one huge disc that
   spins while music plays, and the tracklist plays through Spotify's own embed (the iFrame API).
   Logged-out visitors get Spotify's previews. */
import { blockData, blockEl, IN_CLAUDE } from './shared.js';

export function initPlaylists(){
const D=blockData('playlists'),root=blockEl('playlists');if(!D||!root)return;
const LISTS=(D.playlists||[]).filter(p=>p&&p.id);if(!LISTS.length)return;
const sec=root.querySelector('.pl')||root,playBtn=root.querySelector('.pl-play'),chips=[...root.querySelectorAll('.pl-chip')],recs=[...root.querySelectorAll('.pl-rec')],lists=[...root.querySelectorAll('.pl-list')];
let cur=0,ctrl=null,pending=null,playing=false,started=false;
function setPlaying(on){playing=on;sec.classList.toggle('is-playing',on);if(playBtn)playBtn.setAttribute('aria-label',on?'Pause':'Play');}

function select(i){if(i===cur||!LISTS[i])return;cur=i;
  chips.forEach((c,k)=>c.setAttribute('aria-pressed',k===i));
  /* unhiding restarts the disc's fade-in turn (none with reduced motion) */
  recs.forEach((r,k)=>r.hidden=k!==i);lists.forEach((l,k)=>l.hidden=k!==i);
  pending=null;started=false;setPlaying(false);if(ctrl)ctrl.loadUri('spotify:playlist:'+LISTS[i].id);}
function mark(uri){const l=lists[cur];if(!l)return;l.querySelectorAll('.pl-track').forEach(b=>{if(b.dataset.uri===uri)b.setAttribute('aria-current','true');else b.removeAttribute('aria-current');});}
function play(uri){mark(uri);if(!ctrl){pending=uri;return;}ctrl.loadUri(uri);ctrl.play();}
function firstUri(){const b=lists[cur]&&lists[cur].querySelector('button.pl-track[aria-current]')||lists[cur]&&lists[cur].querySelector('button.pl-track');return b&&b.dataset.uri;}

chips.forEach((c,k)=>c.addEventListener('click',()=>select(k)));
if(playBtn)playBtn.addEventListener('click',()=>{if(ctrl&&(playing||started)){ctrl.togglePlay();return;}const u=firstUri();if(u){started=true;play(u);}});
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
    c.addListener&&c.addListener('playback_update',e=>{const d=e&&e.data||{},u=d.playingURI;if(u&&u.startsWith('spotify:track:'))mark(u);if('isPaused' in d){setPlaying(!d.isPaused);if(!d.isPaused)started=true;}});});};
const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.async=true;document.head.appendChild(s);
}
