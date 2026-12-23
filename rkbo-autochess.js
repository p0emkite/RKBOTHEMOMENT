/* RTM Auto Chess launch + creator-only match roster inspection and simulation. */
(function(root){
'use strict';
const R=root.RKBOAutoRoster,P=root.RKBOAutoPlayers;
if(!R||!Array.isArray(P))return;
const TEAM_NAMES=Object.fromEntries(P.map(p=>[p.team,p.teamLabel]));
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canManage=()=>root.RKBOAdminBridge?.isAuthorized?.()===true;
let dialog,frame,admin,nav,selected=new Set(),team='DOO',grade='',query='',only=false,ready=false,busy=false,dirty=false,epoch=0,matchIds=[],matchFavorite=null;
const q=id=>dialog.querySelector('#'+id);
const tone=(n,target)=>n===target?'complete':n>target?'over':'missing';
const delta=(n,t)=>n===t?'완료':n>t?(n-t)+'명 초과':(t-n)+'명 부족';
function status(message,error=false){q('rac-status').textContent=message;q('rac-status').classList.toggle('error',error)}
function syncAccess(){
 const allowed=canManage();q('rac-manage').hidden=!allowed||!admin.hidden;
 if(!allowed&&!admin.hidden){epoch++;ready=false;busy=false;dirty=false;selected.clear();admin.hidden=true;frame.hidden=false;frame.inert=false;q('rac-close').focus()}
}
function render(){
 if(!canManage()||admin.hidden)return;
 const r=R.report(P,[...selected]);
 q('rac-mobile-summary').innerHTML='<b class="'+tone(r.total,80)+'">'+r.total+'/80</b>'+R.TARGET.map((t,c)=>'<span class="'+tone(r.costs[c],t)+'">'+(c+1)+'코 '+r.costs[c]+'/'+t+'</span>').join('');
 q('rac-total').innerHTML='<strong>'+r.total+'<small> / 80</small></strong><span class="'+tone(r.total,80)+'">'+delta(r.total,80)+'</span>';
 q('rac-costs').innerHTML=R.GRADES.map((g,c)=>'<div class="rac-kpi grade-'+c+'"><span>'+ (c+1)+'코 · '+g+'</span><strong>'+r.costs[c]+'<small> / '+R.TARGET[c]+'</small></strong><b class="'+tone(r.costs[c],R.TARGET[c])+'">'+delta(r.costs[c],R.TARGET[c])+'</b></div>').join('');
 q('rac-matrix').innerHTML=R.TEAMS.map((t,ti)=>'<tr><th><button type="button" data-team="'+t+'" class="'+(team===t?'active':'')+'">'+E(TEAM_NAMES[t])+'</button></th>'+r.counts[ti].map((n,c)=>{const avail=r.available[ti][c],cap=Math.min(avail,R.CAPS[c]),cls=n>cap?'over':avail&&!n?'missing':n?'complete':'na';return '<td class="'+cls+'" title="'+(avail?'보유 후보 '+avail+'명 · 허용 1~'+cap+'명':'해당 등급 후보 없음')+'">'+(avail?n+'<small>/'+cap+'</small>':'—')+'</td>'}).join('')+'<td class="'+tone(r.teams[ti],10)+'"><b>'+r.teams[ti]+'/10</b> <small>'+delta(r.teams[ti],10)+'</small></td></tr>').join('');
 q('rac-section-title').textContent=TEAM_NAMES[team]+' · '+r.teams[R.TEAMS.indexOf(team)]+'/10';
 q('rac-violations').textContent=r.violations.length?'구단 내 코스트 조건: '+r.violations.filter(x=>x.type==='missing').length+'곳 미선발 · '+r.violations.filter(x=>x.type==='over').length+'곳 상한 초과':'구단별 코스트 최소·최대 조건 충족';
 const scroll=q('rac-players').scrollTop, focused=document.activeElement?.dataset?.player;
 const matches=P.filter(p=>p.team===team&&(!grade||p.grade===grade)&&(!only||selected.has(p.id))&&(!query||[p.name,p.rawName,p.pos,p.id].join(' ').toLowerCase().includes(query))).sort((a,b)=>R.cost(b)-R.cost(a)||b.ovr-a.ovr||a.name.localeCompare(b.name,'ko'));
 q('rac-players').innerHTML=matches.length?matches.map(p=>'<label class="rac-player grade-'+R.cost(p)+(selected.has(p.id)?' chosen':'')+'"><input type="checkbox" data-player="'+E(p.id)+'" '+(selected.has(p.id)?'checked':'')+(!ready||busy?' disabled':'')+'><span class="rac-player-name">'+(p.id===matchFavorite?'★ ':'')+E(p.name)+'</span><span class="rac-grade">'+(R.cost(p)+1)+'코 · '+E(p.grade)+'</span><span>'+E(p.pos)+'</span><b>'+p.ovr+'</b></label>').join(''):'<p class="rac-empty">조건에 맞는 선수가 없습니다.</p>';
 q('rac-players').scrollTop=scroll;
 if(focused){const target=[...q('rac-players').querySelectorAll('[data-player]')].find(e=>e.dataset.player===focused);target?.focus({preventScroll:true})}
 q('rac-fill').disabled=!ready||busy;q('rac-clear').disabled=!ready||busy;q('rac-random').disabled=!ready||busy;q('rac-reload').disabled=busy;
 q('rac-valid').textContent=r.valid?'✓ 80명 및 모든 선발 조건 충족':'선발 조건 미충족 · 게시 불가';
 q('rac-valid').className=r.valid?'complete':'missing';
 q('rac-public').textContent=dirty?'선발 시뮬레이션 · 실제 경기에는 미반영':matchIds.length?'현재 경기 80인 명단 · 내 선수: '+(P.find(p=>p.id===matchFavorite)?.name||'선택 선수'):'경기 시작 전 · 선발 시뮬레이션';
}
function load(){
 if(!canManage())return;
 selected=new Set(matchIds);dirty=false;ready=true;
 status(matchIds.length?'현재 경기의 80인 명단을 표시합니다. 체크 변경은 시뮬레이션이며 실제 경기에는 반영되지 않습니다.':'내 선수 선택 후 경기를 시작하면 실제 명단을 확인할 수 있습니다. 지금은 선발 조건을 시뮬레이션할 수 있습니다.');
 render();
 frame.contentWindow?.postMessage({type:'rkbo-autochess-pool-request'},location.origin);
}
function receiveMatch(e){
 if(!dialog?.open||e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='rkbo-autochess-match-pool')return;
 const {ids,favoriteId}=e.data;
 if(!Array.isArray(ids)||!ids.includes(favoriteId)||!R.report(P,ids).valid)return;
 matchIds=[...ids];matchFavorite=favoriteId;
 if(!admin.hidden&&!dirty){selected=new Set(matchIds);ready=true;status('현재 경기 명단 · 내 선수 '+(P.find(p=>p.id===favoriteId)?.name||'')+' 포함 확인');render()}
}
function openAdmin(){
 if(!canManage()||busy)return;
 frame.hidden=true;frame.inert=true;admin.hidden=false;q('rac-manage').hidden=true;admin.scrollTop=0;q('rac-back').focus({preventScroll:true});load();
}
function closeAdmin(){
 if(busy)return;if(dirty&&!confirm('선발 시뮬레이션을 종료하고 게임으로 돌아갈까요?'))return;
 epoch++;dirty=false;ready=false;admin.hidden=true;frame.hidden=false;frame.inert=false;syncAccess();q('rac-manage').focus();
}
function closeGame(){
 if(busy)return;if(!admin.hidden){closeAdmin();return}
 if(!confirm('알토체스에서 나갈까요? 현재 대전은 종료됩니다.'))return;
 dialog.close();frame.removeAttribute('src');matchIds=[];matchFavorite=null;nav.focus();
}
function openGame(){
 if(dialog.open)return;
 dialog.showModal();if(!frame.hasAttribute('src'))frame.src='./autochess/index.html?v=territory-inspect-1';syncAccess();q('rac-close').focus();
}
function creatorConnected(){syncAccess()}
function init(){
 if(document.getElementById('rac-launch'))return;
 nav=document.createElement('button');nav.type='button';nav.id='rac-launch';nav.className='rac-launch';nav.innerHTML='알토체스 <span>New!</span>';
 document.querySelector('.nav-right')?.prepend(nav);nav.addEventListener('click',openGame);
 dialog=document.createElement('dialog');dialog.className='rac-dialog';dialog.id='rac-dialog';dialog.setAttribute('aria-label','RKBO AUTO CHESS');
 dialog.innerHTML=`<div class="rac-shell">
 <header class="rac-head"><div class="rac-brand"><b>RKBO AUTO CHESS</b><span>60차 · 8개 구단</span></div><div class="rac-head-controls"><button id="rac-manage" type="button" hidden>선수 선발 관리</button><button id="rac-close" type="button">RTM으로 나가기</button></div></header>
 <iframe id="rac-frame" title="RKBO AUTO CHESS 게임" allow="autoplay" loading="lazy"></iframe>
 <section id="rac-admin" class="rac-admin" hidden aria-label="관리자 선수 선발 패널">
  <div class="rac-admin-top"><div><h2>60차 선수 선발</h2><p id="rac-public">경기 명단 확인 중</p></div><button id="rac-back" type="button">게임으로 돌아가기</button></div>
  <div id="rac-mobile-summary" class="rac-mobile-summary" aria-label="실시간 선발 현황"></div>
  <div class="rac-overview"><div class="rac-kpi rac-total"><span>전체 선발</span><div id="rac-total"></div></div><div id="rac-costs" class="rac-costs"></div></div>
  <div class="rac-rules"><b id="rac-valid" role="status"></b><span id="rac-violations"></span><span>구단 10명 · 후보 있는 코스트 1~5명 · 후보 없는 코스트 0명</span></div>
  <div class="rac-workspace">
    <section class="rac-table-area"><h3>구단별 선발 현황</h3><div class="rac-table-wrap"><table><thead><tr><th>구단</th><th>1코</th><th>2코</th><th>3코</th><th>4코</th><th>5코</th><th>선발</th></tr></thead><tbody id="rac-matrix"></tbody></table></div><p class="rac-hint">구단 이름을 누르면 해당 후보가 표시됩니다. 코스트별 숫자는 현재 선발 / 최대 허용 인원입니다.</p></section>
    <section class="rac-candidates"><div class="rac-candidate-head"><h3 id="rac-section-title"></h3><span>이름 · 코스트 · 포지션 · OVR</span></div><div class="rac-filters"><input id="rac-search" type="search" placeholder="선수명 / 포지션 검색" aria-label="선수 검색"><select id="rac-grade" aria-label="코스트 필터"><option value="">전체 코스트</option>${R.GRADES.map((g,c)=>`<option value="${g}">${c+1}코 · ${g}</option>`).join('')}</select><label><input id="rac-only" type="checkbox"> 선발만</label></div><div id="rac-players" class="rac-players"></div></section>
  </div>
  <footer class="rac-foot"><div id="rac-status" aria-live="polite"></div><div class="rac-footer-actions"><button id="rac-reload" type="button">현재 경기 명단 보기</button><button id="rac-clear" type="button">전체 해제</button><button id="rac-fill" type="button">부족 인원 자동 채우기</button><button id="rac-random" type="button">새 자동 선발 시뮬레이션</button></div></footer>
 </section></div>`;
 document.body.append(dialog);frame=q('rac-frame');admin=q('rac-admin');
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeGame()});
 q('rac-close').onclick=closeGame;q('rac-manage').onclick=openAdmin;q('rac-back').onclick=closeAdmin;
 q('rac-search').oninput=e=>{query=e.target.value.trim().toLowerCase();render()};q('rac-grade').onchange=e=>{grade=e.target.value;render()};q('rac-only').onchange=e=>{only=e.target.checked;render()};
 q('rac-matrix').onclick=e=>{const t=e.target.closest('[data-team]');if(!canManage()||!t)return;team=t.dataset.team;render()};
 q('rac-players').onchange=e=>{if(!canManage()||!ready||busy||!e.target.matches('[data-player]'))return;const id=e.target.dataset.player;if(!P.some(p=>p.id===id))return;e.target.checked?selected.add(id):selected.delete(id);dirty=true;status('선발 시뮬레이션 중 · 실제 경기에는 반영되지 않습니다.');render()};
 q('rac-clear').onclick=()=>{if(!canManage()||busy||!ready)return;if(selected.size&&!confirm('현재 편집 중인 선발을 모두 해제할까요?'))return;selected.clear();dirty=true;status('선발을 초기화했습니다.');render()};
 q('rac-fill').onclick=()=>{if(!canManage()||busy||!ready)return;const ids=R.complete(P,[...selected]);if(!ids){status('현재 선발을 유지하면서 80명 조건을 충족할 수 없습니다. 초과 인원 또는 편중된 코스트를 해제하세요.',true);return}selected=new Set(ids);dirty=true;status('기존 체크를 유지하며 조건에 맞는 80명을 채웠습니다. 실제 경기에는 반영되지 않습니다.');render()};
 q('rac-reload').onclick=()=>{if(!canManage()||busy)return;if(dirty&&!confirm('시뮬레이션을 초기화하고 현재 경기 명단을 불러올까요?'))return;load()};
 q('rac-random').onclick=()=>{if(!canManage()||!ready)return;const ids=R.complete(P,matchFavorite?[matchFavorite]:[]);if(!ids){status('조건에 맞는 명단을 만들지 못했습니다.',true);return}selected=new Set(ids);dirty=true;status('새로운 80인 시뮬레이션을 만들었습니다. 실제 경기에는 반영되지 않습니다.');render()};
 root.addEventListener('message',receiveMatch);
 root.addEventListener('rkbo-admin-connected',creatorConnected);root.addEventListener('rkbo-admin-disconnected',syncAccess);
 syncAccess();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);
