/* One music session shared by RTM and its same-origin Auto Chess iframe.
   A fresh shuffle bag plays every track once, never repeating at the boundary. */
(function(root){
'use strict';
const tracks=[
 ['01-party-time','PARTY TIME'],
 ['02-crush-on-you','Crush on you'],
 ['03-we-cant-stop',"We can't stop suddenly!"],
 ['04-happy-world','Happy World!'],
 ['05-top-of-the-top','Top of the top'],
 ['06-kai','解'],
 ['07-discommutant','Discommutant!'],
 ['08-chotto-hitosaji','チョットヒトサジ'],
 ['09-goodnight-siren-night','おやすみサイレンナイト - Goodnight Siren Night']
];
const key='rkbo-bgm-settings-v1';
function shuffleBag(n,last=-1,random=Math.random){
 const bag=Array.from({length:n},(_,i)=>i);
 for(let i=n-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
 if(n>1&&bag[0]===last){const j=1+Math.floor(random()*(n-1));[bag[0],bag[j]]=[bag[j],bag[0]]}
 return bag;
}
if(typeof module==='object'&&module.exports){module.exports={shuffleBag,tracks};return}
function createPlayer(){
 let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{}
 let enabled=saved.enabled!==false,volume=Number.isFinite(saved.volume)?Math.max(0,Math.min(1,saved.volume)):.23;
 const base=new URL('./assets/bgm/',document.currentScript.src),audio=new Audio();
 audio.preload='none';audio.volume=volume;audio.loop=false;
 let last=-1,bag=[],failed=0,pending=null,serial=0,blocked=false,error=false;const listeners=new Set();
 function state(){return {enabled,volume,playing:!audio.paused&&!audio.ended,blocked,error,title:last<0?'':tracks[last][1],count:tracks.length}}
 function notify(){const s=state();for(const f of listeners){try{f(s)}catch{}}}
 function save(){try{localStorage.setItem(key,JSON.stringify({enabled,volume}))}catch{}}
 function loadNext(){serial++;pending=null;if(!bag.length)bag=shuffleBag(tracks.length,last);last=bag.shift();audio.src=new URL(tracks[last][0]+'.m4a',base).href;notify()}
 function play(){
  if(!enabled||error)return;if(last<0)loadNext();if(!audio.paused||pending)return;
  const attempt=serial;blocked=false;
  pending=Promise.resolve(audio.play()).then(()=>{if(attempt===serial){pending=null;blocked=false;notify()}},()=>{if(attempt===serial){pending=null;blocked=true;notify()}});
 }
 function next(){failed=0;error=false;blocked=false;loadNext();if(enabled)play()}
 function toggle(){
  if(error){error=false;failed=0;enabled=true;loadNext();play()}
  else if(enabled){enabled=false;serial++;pending=null;audio.pause();blocked=false}
  else{enabled=true;play()}
  save();notify();
 }
 function setVolume(v){volume=Math.max(0,Math.min(1,Number(v)||0));audio.volume=volume;save();notify()}
 audio.addEventListener('ended',()=>{failed=0;loadNext();play()});
 audio.addEventListener('playing',()=>{failed=0;blocked=false;notify()});
 audio.addEventListener('pause',notify);
 audio.addEventListener('error',()=>{if(!enabled)return;if(++failed>=tracks.length){error=true;notify();return}loadNext();play()});
 const api={state,play,next,toggle,setVolume,subscribe(fn){listeners.add(fn);fn(state());return()=>listeners.delete(fn)}};
 // Browser autoplay restrictions: retry on the first trusted pointer/key gesture.
 document.addEventListener('pointerdown',e=>{if(e.isTrusted&&!e.target.closest?.('[data-bgm-action]'))play()},true);
 document.addEventListener('keydown',e=>{if(e.isTrusted&&!e.target.closest?.('[data-bgm-action]'))play()},true);
 play();return api;
}
let player;
try{if(root.parent!==root&&root.parent.location.origin===root.location.origin)player=root.parent.RKBOBGM}catch{}
root.RKBOBGM=player=player||createPlayer();
const mount=document.getElementById('rkboBgmMount');if(!mount)return;
mount.innerHTML='<button type="button" class="bgm-trigger" aria-label="배경음악 설정" aria-expanded="false" data-bgm-action>♫ <span>BGM</span></button><div class="bgm-popover" hidden><div class="bgm-title">배경음악 <small>랜덤 반복</small></div><div class="bgm-track" aria-live="polite"></div><div class="bgm-actions"><button type="button" class="bgm-play" data-bgm-action>재생</button><button type="button" class="bgm-next" data-bgm-action>다음 곡 ▸</button></div><label class="bgm-volume">음량 <input type="range" min="0" max="100" step="1" aria-label="배경음악 음량" data-bgm-action><output></output></label></div>';
const trigger=mount.querySelector('.bgm-trigger'),panel=mount.querySelector('.bgm-popover'),track=mount.querySelector('.bgm-track'),play=mount.querySelector('.bgm-play'),volume=mount.querySelector('input'),out=mount.querySelector('output');
function close(){panel.hidden=true;trigger.setAttribute('aria-expanded','false')}
trigger.onclick=()=>{panel.hidden=!panel.hidden;trigger.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)player.play()};
play.onclick=()=>{let s=player.state();if(s.enabled&&s.blocked&&!s.error)player.play();else player.toggle()};
mount.querySelector('.bgm-next').onclick=()=>player.next();
volume.oninput=()=>player.setVolume(Number(volume.value)/100);
const unsubscribe=player.subscribe(s=>{
 trigger.classList.toggle('is-playing',s.playing);trigger.classList.toggle('is-off',!s.enabled);trigger.title=s.playing?s.title+' · 재생 중':s.enabled?'배경음악 · 클릭해서 재생':'배경음악 꺼짐';track.textContent=s.error?'음원을 불러올 수 없습니다. 다시 시도해 주세요.':(s.title||'랜덤 트랙 준비 중')+(s.blocked?' · 재생 버튼을 눌러주세요':'');
 play.textContent=s.error?'다시 시도':s.enabled&&!s.blocked?'끄기':'재생';volume.value=Math.round(s.volume*100);out.value=volume.value+'%';
});
document.addEventListener('click',e=>{if(!mount.contains(e.target))close()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
root.addEventListener('pagehide',unsubscribe,{once:true});
})(typeof window==='undefined'?globalThis:window);
