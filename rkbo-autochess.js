/* RTM Auto Chess launch + creator-only roster publishing. Uses the existing authenticated GitHub bridge. */
(function(root){
'use strict';
const R=root.RKBOAutoRoster,P=root.RKBOAutoPlayers,PATH='data/autochess-60.json';
if(!R||!Array.isArray(P))return;
const TEAM_NAMES=Object.fromEntries(P.map(p=>[p.team,p.teamLabel]));
const E=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const canManage=()=>root.RKBOAdminBridge?.isAuthorized?.()===true;
let dialog,frame,admin,nav,selected=new Set(),team='DOO',grade='',query='',only=false,sha=null,ready=false,busy=false,dirty=false,epoch=0,published=null,resumeAfterAuth=false;
const q=id=>dialog.querySelector('#'+id);
const tone=(n,target)=>n===target?'complete':n>target?'over':'missing';
const delta=(n,t)=>n===t?'완료':n>t?(n-t)+'명 초과':(t-n)+'명 부족';
function status(message,error=false){q('rac-status').textContent=message;q('rac-status').classList.toggle('error',error)}
function syncAccess(){
 const allowed=canManage();q('rac-manage').hidden=!allowed||!admin.hidden;q('rac-connect').hidden=allowed||!admin.hidden;
 if(!allowed&&!admin.hidden){epoch++;ready=false;busy=false;dirty=false;selected.clear();admin.hidden=true;frame.hidden=false;frame.inert=false;q('rac-connect').hidden=false;q('rac-close').focus()}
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
 q('rac-players').innerHTML=matches.length?matches.map(p=>'<label class="rac-player grade-'+R.cost(p)+(selected.has(p.id)?' chosen':'')+'"><input type="checkbox" data-player="'+E(p.id)+'" '+(selected.has(p.id)?'checked':'')+(!ready||busy?' disabled':'')+'><span class="rac-player-name">'+E(p.name)+'</span><span class="rac-grade">'+(R.cost(p)+1)+'코 · '+E(p.grade)+'</span><span>'+E(p.pos)+'</span><b>'+p.ovr+'</b></label>').join(''):'<p class="rac-empty">조건에 맞는 선수가 없습니다.</p>';
 q('rac-players').scrollTop=scroll;
 if(focused){const target=[...q('rac-players').querySelectorAll('[data-player]')].find(e=>e.dataset.player===focused);target?.focus({preventScroll:true})}
 q('rac-save').disabled=!ready||busy||!r.valid;q('rac-fill').disabled=!ready||busy;q('rac-clear').disabled=!ready||busy;q('rac-random').disabled=!ready||busy;q('rac-reload').disabled=busy;
 q('rac-valid').textContent=r.valid?'✓ 80명 및 모든 선발 조건 충족 · 게시 가능':'선발 조건 미충족 · 게시 불가';
 q('rac-valid').className=r.valid?'complete':'missing';
 q('rac-public').textContent=published?.mode==='fixed'?'현재 게시: 관리자 선발 80명':published?.mode==='random'?'현재 게시: 매 경기 자동 선발':'게시 명단 확인 필요';
}
async function load(){
 if(!canManage()||busy)return;
 const token=++epoch;busy=true;ready=false;status('GitHub에서 현재 게시 명단을 불러오는 중…');render();
 try{
  const result=await root.RKBOAdminBridge.readJson(PATH);
  if(token!==epoch||!canManage())return;
  sha=result.sha;published=R.normalizeConfig(P,result.data);
  if(!published&&result.data)throw Error('게시 파일 형식 또는 선발 조건 오류. 파일을 확인해 주세요.');
  if(!published)published={version:1,season:60,mode:'random',selectedIds:[]};
  selected=new Set(published.selectedIds);dirty=false;ready=true;status(published.mode==='fixed'?'게시된 80명을 불러왔습니다. 수정 후 게시하세요.':'자동 선발 모드입니다. 직접 체크하거나 자동 채우기를 이용하세요.');
 }catch(e){if(token===epoch&&canManage())status('불러오기 실패: '+e.message,true)}
 finally{if(token===epoch){busy=false;render()}}
}
async function save(mode){
 if(!canManage()||!ready||busy)return;
 const ids=mode==='fixed'?[...selected]:[];
 const data=R.normalizeConfig(P,{version:1,season:60,mode,selectedIds:ids});
 if(!data){status('전체 80명, 각 구단 및 코스트 조건을 확인하세요.',true);return}
 if(!confirm(mode==='fixed'?'선발한 80명을 모든 회원의 새 게임에 게시할까요?':'관리자 고정 명단을 해제하고 매 경기 자동 선발로 전환할까요?'))return;
 const token=++epoch;busy=true;status('GitHub에 게시 중…');render();
 try{
  // The bridge uses the verified creator PAT and optimistic file SHA. No token is passed to the game.
  const result=await root.RKBOAdminBridge.writeJson(PATH,data,sha);
  if(token!==epoch||!canManage())return;
  if(!result?.content?.sha)throw Error('게시 응답에서 파일 버전을 확인하지 못했습니다.');
  sha=result.content.sha;published=data;selected=new Set(data.selectedIds);dirty=false;
  frame.contentWindow?.postMessage({type:'rkbo-autochess-roster',config:data},location.origin);
  status('✓ 게시 완료. 현재 진행 중인 게임은 유지되며 새 게임부터 적용됩니다. 다른 회원은 RTM 배포 갱신 후 적용됩니다.');
 }catch(e){if(token===epoch&&canManage())status('게시 실패: '+e.message+' · 최신 명단을 다시 불러온 뒤 재시도하세요.',true)}
 finally{if(token===epoch){busy=false;render()}}
}
function openAdmin(){
 if(!canManage()||busy)return;
 frame.hidden=true;frame.inert=true;admin.hidden=false;q('rac-manage').hidden=true;admin.scrollTop=0;q('rac-back').focus({preventScroll:true});load();
}
function closeAdmin(){
 if(busy)return;if(dirty&&!confirm('아직 게시하지 않은 선발 변경을 버리고 게임으로 돌아갈까요?'))return;
 epoch++;dirty=false;ready=false;admin.hidden=true;frame.hidden=false;frame.inert=false;syncAccess();q('rac-manage').focus();
}
function closeGame(){
 if(busy)return;if(!admin.hidden){closeAdmin();return}
 if(!confirm('알토체스에서 나갈까요? 현재 대전은 종료됩니다.'))return;
 dialog.close();frame.removeAttribute('src');nav.focus();
}
function openGame(){
 if(dialog.open)return;resumeAfterAuth=false;
 dialog.showModal();if(!frame.hasAttribute('src'))frame.src='./autochess/index.html?v=20261222-1';syncAccess();q('rac-close').focus();
}
function connectCreator(){
 if(canManage()){openAdmin();return}
 const bridge=root.RKBOAdminBridge;
 if(typeof bridge?.openAuth!=='function'){
  const url=new URL(location.href);url.searchParams.set('admin','1');location.href=url.href;return;
 }
 resumeAfterAuth=true;dialog.close();bridge.openAuth();
}
function creatorConnected(){
 syncAccess();if(!canManage()||!resumeAfterAuth)return;
 resumeAfterAuth=false;root.RKBOAdminBridge?.closeAuth?.();openGame();openAdmin();
}
function init(){
 if(document.getElementById('rac-launch'))return;
 nav=document.createElement('button');nav.type='button';nav.id='rac-launch';nav.className='rac-launch';nav.innerHTML='알토체스 <span>New!</span>';
 document.querySelector('.nav-right')?.prepend(nav);nav.addEventListener('click',openGame);
 dialog=document.createElement('dialog');dialog.className='rac-dialog';dialog.id='rac-dialog';dialog.setAttribute('aria-label','RKBO AUTO CHESS');
 dialog.innerHTML=`<div class="rac-shell">
 <header class="rac-head"><div class="rac-brand"><b>RKBO AUTO CHESS</b><span>60차 · 8개 구단</span></div><div class="rac-head-controls"><button id="rac-connect" type="button" title="검증된 제작자만 관리 가능">제작자 인증</button><button id="rac-manage" type="button" hidden>선수 선발 관리</button><button id="rac-close" type="button">RTM으로 나가기</button></div></header>
 <iframe id="rac-frame" title="RKBO AUTO CHESS 게임" allow="autoplay" loading="lazy"></iframe>
 <section id="rac-admin" class="rac-admin" hidden aria-label="관리자 선수 선발 패널">
  <div class="rac-admin-top"><div><h2>60차 선수 선발</h2><p id="rac-public">게시 명단 확인 중</p></div><button id="rac-back" type="button">게임으로 돌아가기</button></div>
  <div id="rac-mobile-summary" class="rac-mobile-summary" aria-label="실시간 선발 현황"></div>
  <div class="rac-overview"><div class="rac-kpi rac-total"><span>전체 선발</span><div id="rac-total"></div></div><div id="rac-costs" class="rac-costs"></div></div>
  <div class="rac-rules"><b id="rac-valid" role="status"></b><span id="rac-violations"></span><span>구단 10명 · 보유 등급 최소 1명 · 1~4코 최대 4명 / 5코 최대 3명</span></div>
  <div class="rac-workspace">
    <section class="rac-table-area"><h3>구단별 선발 현황</h3><div class="rac-table-wrap"><table><thead><tr><th>구단</th><th>1코</th><th>2코</th><th>3코</th><th>4코</th><th>5코</th><th>선발</th></tr></thead><tbody id="rac-matrix"></tbody></table></div><p class="rac-hint">구단 이름을 누르면 해당 후보가 표시됩니다. 코스트별 숫자는 현재 선발 / 최대 허용 인원입니다.</p></section>
    <section class="rac-candidates"><div class="rac-candidate-head"><h3 id="rac-section-title"></h3><span>이름 · 코스트 · 포지션 · OVR</span></div><div class="rac-filters"><input id="rac-search" type="search" placeholder="선수명 / 포지션 검색" aria-label="선수 검색"><select id="rac-grade" aria-label="코스트 필터"><option value="">전체 코스트</option>${R.GRADES.map((g,c)=>`<option value="${g}">${c+1}코 · ${g}</option>`).join('')}</select><label><input id="rac-only" type="checkbox"> 선발만</label></div><div id="rac-players" class="rac-players"></div></section>
  </div>
  <footer class="rac-foot"><div id="rac-status" aria-live="polite"></div><div class="rac-footer-actions"><button id="rac-reload" type="button">게시 명단 불러오기</button><button id="rac-clear" type="button">전체 해제</button><button id="rac-fill" type="button">부족 인원 자동 채우기</button><button id="rac-random" type="button">자동 선발 모드 게시</button><button id="rac-save" type="button" class="primary">80명 선발 게시</button></div></footer>
 </section></div>`;
 document.body.append(dialog);frame=q('rac-frame');admin=q('rac-admin');
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeGame()});
 q('rac-close').onclick=closeGame;q('rac-connect').onclick=connectCreator;q('rac-manage').onclick=openAdmin;q('rac-back').onclick=closeAdmin;
 q('rac-search').oninput=e=>{query=e.target.value.trim().toLowerCase();render()};q('rac-grade').onchange=e=>{grade=e.target.value;render()};q('rac-only').onchange=e=>{only=e.target.checked;render()};
 q('rac-matrix').onclick=e=>{const t=e.target.closest('[data-team]');if(!canManage()||!t)return;team=t.dataset.team;render()};
 q('rac-players').onchange=e=>{if(!canManage()||!ready||busy||!e.target.matches('[data-player]'))return;const id=e.target.dataset.player;if(!P.some(p=>p.id===id))return;e.target.checked?selected.add(id):selected.delete(id);dirty=true;status('선발 편집 중 · 게시 전에는 회원 게임에 반영되지 않습니다.');render()};
 q('rac-clear').onclick=()=>{if(!canManage()||busy||!ready)return;if(selected.size&&!confirm('현재 편집 중인 선발을 모두 해제할까요?'))return;selected.clear();dirty=true;status('선발을 초기화했습니다.');render()};
 q('rac-fill').onclick=()=>{if(!canManage()||busy||!ready)return;const ids=R.complete(P,[...selected]);if(!ids){status('현재 선발을 유지하면서 80명 조건을 충족할 수 없습니다. 초과 인원 또는 편중된 코스트를 해제하세요.',true);return}selected=new Set(ids);dirty=true;status('기존 체크를 유지하며 조건에 맞는 80명을 채웠습니다. 검토 후 게시하세요.');render()};
 q('rac-reload').onclick=()=>{if(!canManage()||busy)return;if(dirty&&!confirm('미게시 변경을 버리고 게시 명단을 불러올까요?'))return;load()};
 q('rac-save').onclick=()=>save('fixed');q('rac-random').onclick=()=>save('random');
 root.addEventListener('rkbo-admin-connected',creatorConnected);root.addEventListener('rkbo-admin-disconnected',syncAccess);
 syncAccess();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(window);
