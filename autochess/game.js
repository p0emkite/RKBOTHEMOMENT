
'use strict';
const ALL_PLAYERS=window.RKBOAutoPlayers, ROSTER=window.RKBOAutoRoster, BOARD=window.RKBOBoard, ABILITIES=window.RKBOSkills, LEAGUE=window.RKBOLeague, EMBED={};
let PLAYERS=[], favoriteId=null, starting=false, imageMetadata={};
const PHASE_SECONDS=Object.freeze({opening:35,prep:30,choice:20,result:5,battle:32});
const phaseClock=window.RKBOPhaseClock.create();let lastClockSecond=-1;
function armPhase(phase,seconds,done){lastClockSecond=-1;phaseClock.arm(phase,seconds,()=>{if(s?.phase===phase)done()});paintPhaseClock()}
function armPreparation(){armPhase('prep',s.round===1?PHASE_SECONDS.opening:PHASE_SECONDS.prep,startFight)}
function prepAllowed(){phaseClock.poll();return s?.phase==='prep'}
function paintPhaseClock(){
 if(!s)return;
 const timed=phaseClock.read(),phase=s.phase;
 let seconds=timed?.phase===phase?timed.seconds:phase==='battle'?Math.max(0,Math.ceil(PHASE_SECONDS.battle-(combat?.time||0))):0;
 let ratio=timed?.phase===phase?timed.ratio:phase==='battle'?Math.max(0,1-(combat?.time||0)/PHASE_SECONDS.battle):0;
 const el=$('phaseClock'),value=$('phaseClockValue');
 el.dataset.phase=phase;el.classList.toggle('urgent',phase==='prep'&&seconds<=5);el.classList.toggle('warning',phase==='prep'&&seconds<=10&&seconds>5);
 value.textContent=phase==='end'?'—':String(seconds).padStart(2,'0');$('phaseProgress').style.width=(ratio*100)+'%';
 $('stageTime').textContent=phase==='prep'?'자동 전투까지':phase==='choice'?'자동 선택까지':phase==='result'?'다음 단계까지':phase==='battle'?'전투 남은 시간':'경기 종료';
 const reward=$('rewardClock');if(reward)reward.textContent=phase==='choice'?seconds+'초':'';
 const result=$('nextAuto');if(result)result.textContent=(result.dataset.final==='yes'?'최종 결과':'다음 라운드')+' · '+seconds+'초';
 if(phase==='prep'&&seconds>0&&seconds<=5&&seconds!==lastClockSecond){lastClockSecond=seconds;beep('click')}
}
function pollPhase(){phaseClock.poll();paintPhaseClock()}
function renderTimeline(){
 const info=roundInfo(),rounds=LEAGUE.rounds.filter(r=>r.stage===info.stage);
 const timeline=$('roundTimeline');timeline.style.setProperty('--round-count',rounds.length);
 timeline.innerHTML=rounds.map(r=>{const label=r.coach?'전술':r.kind==='draft'?'선택':r.kind==='neutral'?(r.stage===1?'훈련':r.stage>=5?'보스':'보급'):'리그';const title=r.kind==='neutral'?LEAGUE.wave(r).name:r.kind==='draft'?'스카우트 드래프트':r.coach?'감독 전술 + 감독전':'감독전';return '<span class="round-step '+r.kind+' '+(r.index===s.round?'current':r.index<s.round?'past':'')+'" title="'+r.label+' · '+esc(title)+'" '+(r.index===s.round?'aria-current="step"':'')+'>'+r.label+'<small>'+label+'</small></span>'}).join('');
}

const byId=Object.fromEntries(ALL_PLAYERS.map(p=>[p.id,p]));
for(const [type,m] of Object.entries(LEAGUE.NEUTRALS))byId['neutral-'+type]={...m,id:'neutral-'+type,neutral:true,typeKey:type,team:'NEUTRAL',teamLabel:'중립 유닛',pos:'보급',traits:[],cost:0,image:null};
const roundInfo=()=>LEAGUE.get(s.round),roundLabel=()=>roundInfo()?.label||'—';const $=s=>document.getElementById(s);const rnd=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const isNum=x=>typeof x==='number'&&Number.isFinite(x);let uid=1;
const COSTS={'브론즈':1,'실버':2,'골드':3,'코랄':4,'다이아몬드':5};const COLORS=['','#ad836d','#b6c0d2','#dec05c','#ec947c','#84d8ea'];
const TEAMS={DOO:{name:'두산',color:'#557db9',icon:'DOO',desc:'활력: 최대 체력 증가'},HAN:{name:'한화',color:'#fa8b4e',icon:'HAN',desc:'불꽃: 기본 공격 피해 증가'},KIA:{name:'KIA',color:'#ef7376',icon:'KIA',desc:'맹공: 공격 피해 증가'},LG:{name:'LG',color:'#ed89ab',icon:'LG',desc:'기동: 공격 속도 증가'},LOT:{name:'롯데',color:'#54a7ba',icon:'LOT',desc:'결속: 방어력 증가'},NC:{name:'NC',color:'#d4bd74',icon:'NC',desc:'통찰: 시작 에너지 증가'},SAM:{name:'삼성',color:'#76a7f1',icon:'SAM',desc:'질주: 공격 속도 증가'},SSG:{name:'SSG',color:'#e05b61',icon:'SSG',desc:'집중: 치명타 확률 증가'}};
const ROLES={SP:{name:'선발',icon:'SP',desc:'강속구: 스킬 피해 증가'},RP:{name:'불펜',icon:'RP',desc:'템포: 에너지 획득량 증가'},CP:{name:'마무리',icon:'CP',desc:'마무리: 낮은 체력 적에게 추가 피해'},C:{name:'포수',icon:'C',desc:'수비 지휘: 치료·보호막 강화'},IF:{name:'내야',icon:'IF',desc:'철벽: 방어력·체력 증가'},OF:{name:'외야',icon:'OF',desc:'장거리: 치명타 확률 증가'},DH:{name:'지명',icon:'DH',desc:'거포: 공격 피해 증가'}};
const STYLES={POWER:{name:'파워',icon:'PWR',desc:'강타: 공격 피해 증가'},CONTACT:{name:'정교',icon:'CNT',desc:'정교함: 공격 속도 증가'},SPEED:{name:'스피드',icon:'SPD',desc:'질주: 이동 속도·치명타 증가'},DEFENSE:{name:'철벽',icon:'DEF',desc:'철벽: 방어력 증가'},CONTROL:{name:'제구',icon:'CTL',desc:'집중: 스킬 피해 증가'},STAMINA:{name:'체력',icon:'STA',desc:'활력: 최대 체력 증가'}};
const ITEMS=[{id:'bat',icon:'⚾',name:'강화 배트',desc:'공격력 +24%',buff:{atk:.24}},{id:'glove',icon:'🧤',name:'수비 글러브',desc:'방어력 +25',buff:{armor:25}},{id:'spike',icon:'👟',name:'스파이크',desc:'공격속도 +22% · 이동속도 +15%',buff:{as:.22,ms:.15}},{id:'helmet',icon:'⛑',name:'보호 헬멧',desc:'최대 체력 +22%',buff:{hp:.22}},{id:'rosin',icon:'💎',name:'로진백',desc:'시작 에너지 +45 · 에너지 획득 +10%',buff:{energy:45,regen:.1}},{id:'wrist',icon:'💪',name:'손목 보호대',desc:'치명타 확률 +16%',buff:{crit:.16}}];ITEMS.push({id:'ball',icon:'🥎',name:'변화구',desc:'스킬 위력 +22%',buff:{skill:.22}},{id:'cap',icon:'🧢',name:'주장 모자',desc:'시작 보호막 14%',buff:{shield:.14}});
const labels={atk:'공격력',armor:'방어력',hp:'체력',as:'공격속도',ms:'이동속도',crit:'치명타',energy:'시작 에너지',regen:'에너지 획득',skill:'스킬 위력',shield:'시작 보호막',drain:'피해 흡혈',reduce:'피해 감소',refund:'스킬 후 에너지',stack:'공격당 공속 (10회)',revive:'1회 부활 체력',heal:'치유력',fin:'체력 35% 미만 적에게 피해'};
function buffText(b){return Object.entries(b).map(([k,v])=>labels[k]+' +'+(['armor','energy','refund'].includes(k)?v:Math.round(v*100)+'%')).join(' · ')}
const recipes=[
 [['거포의 방망이',{atk:.62}],['공수겸장',{atk:.24,drain:.2}],['폭주 기관차',{atk:.2,stack:.07}],['몸쪽 승부',{atk:.29,hp:.28}],['초구 강타',{atk:.32,energy:55}],['만루포',{atk:.25,crit:.32}],['장외 홈런',{atk:.22,skill:.44}],['주장의 한 방',{atk:.32,shield:.24}]],
 [['황금 글러브',{armor:42,reduce:.2}],['다이빙 캐치',{armor:32,as:.32}],['철벽 내야',{armor:38,hp:.36}],['더블 플레이',{armor:28,refund:27}],['역동작 송구',{armor:32,crit:.27}],['마구 포구',{armor:30,skill:.38}],['수비 사령관',{armor:33,shield:.25}]],
 [['번개 주루',{as:.54,ms:.36}],['돌격 대장',{as:.32,hp:.3}],['퀵 모션',{as:.32,regen:.45}],['도루왕',{crit:.28,as:.34}],['슬라이딩 포크',{skill:.37,as:.32}],['선두 타자',{as:.33,shield:.22}]],
 [['철인의 헬멧',{hp:.2,revive:.4}],['끈질긴 승부',{hp:.32,regen:.48}],['사구의 달인',{hp:.32,crit:.25}],['강철 어깨',{hp:.32,skill:.42}],['홈 플레이트',{hp:.4,shield:.22}]],
 [['완벽한 제구',{energy:45,refund:36}],['결정구',{energy:70,crit:.27}],['마운드 지배자',{skill:.48,energy:60}],['불펜 방패',{shield:.3,refund:24}]],
 [['끝내기 한 방',{crit:.44,fin:.45}],['낙차 큰 커브',{crit:.26,skill:.48}],['승부사의 직감',{crit:.28,shield:.24}]],
 [['마구의 정석',{skill:.7,heal:.5}],['배터리 호흡',{skill:.42,shield:.22,heal:.35}]],
 [['영원한 주장',{shield:.46,reduce:.12}]]
];
const recipeKey=(a,b)=>[a,b].sort().join('+');
const completed=recipes.flatMap((row,i)=>row.map(([name,buff],j)=>{
 const a=ITEMS[i],b=ITEMS[i+j];return {id:recipeKey(a.id,b.id),parts:[a,b],icon:a.icon,name,buff,desc:buffText(buff)}
}));
const ITEMBY=Object.fromEntries([...ITEMS,...completed].map(o=>[o.id,o]));
function gearPlan(items,id){
 const next=items.slice(),i=next.findIndex(k=>!ITEMBY[k].parts);
 if(!ITEMBY[id].parts&&i>=0){const result=ITEMBY[recipeKey(next[i],id)];next[i]=result.id;return {next,result}}
 if(next.length>=3)return null;
 next.push(id);return {next,result:ITEMBY[id]}
}
function mergeGear(all){
 let items=[];for(const id of all){const plan=gearPlan(items,id);if(plan)items=plan.next;else s.inventory.push(id)}
 return items
}
function equip(index,uid=s.selected){
 if(!prepAllowed())return false;
 const u=s.units.find(x=>x.uid===uid),id=s.inventory[index];
 if(!u||!id){toast('먼저 선수를 선택하세요.');return false}
 const plan=gearPlan(u.items,id);if(!plan){toast('장비 슬롯이 가득 찼습니다.');return false}
 u.items=plan.next;s.inventory.splice(index,1);
 const msg=unitName(u)+' · '+plan.result.name+(plan.result.id!==id?' 완성':' 장착');
 toast(msg);log(msg,'good');beep('buy');render();return true
}
const COACHES=[{id:'scrap',icon:'🪙',name:'스카우트 지원',desc:'즉시 7G와 무료 새로고침 2회 획득.'},{id:'rookie',icon:'🎯',name:'저코스트 특훈',desc:'1~2코스트 선수의 공격력과 체력 +15%.'},{id:'veteran',icon:'📈',name:'선수단 성장',desc:'즉시 경험치 7 획득.'},{id:'def',icon:'🛡',name:'철벽 전략',desc:'모든 아군 방어력 +9, 최대 체력 +8%.'},{id:'mana',icon:'⚡',name:'속공 지시',desc:'모든 아군 시작 에너지 +25.'},{id:'win',icon:'🏆',name:'성과급 계약',desc:'승리할 때마다 추가 2G 획득.'},{id:'equip',icon:'🧰',name:'장비실 지원',desc:'즉시 무작위 장비 2개 획득.'},{id:'attack',icon:'🔥',name:'공격적 운용',desc:'모든 아군 공격력 +12%.'}];
const grades=['실버','골드','다이아'];
const perks=[
 [
 ['기본기 훈련',{as:.12}],['기동 야구',{ms:.28,crit:.06}],['몸 만들기',{hp:.14}],['마운드 레슨',{skill:.18}],['집중 훈련',{crit:.12}],['선발 보호',{shield:.12}],['타격 분석',{regen:.18}],
 ['지역 후원','매 전투 준비 때 1G 추가',{gold:1}],['재도전','감독전 패배 시 2G',{loss:2}],['개막 선물','즉시 12G',{cash:12}],['추가 지명','무료 새로고침 6회',{roll:6}],['응급 처치','감독 체력 12 회복',{life:12}]
 ],
 [
 ['프랜차이즈 스타','전장 최다 구단 시너지 +1 (동률 시 구단 코드순)',{club:1}],
 ['벤치 클리닉','매 전투 준비 때 벤치 선수 공격력과 체력 영구 +4% (최대 5회)',{train:1}],
 ['주전 경쟁','1성',{atk:.27,as:.18},'one'],['올스타 후보','2성',{hp:.22,atk:.19},'two'],
 ['배터리 캠프','투수',{skill:.38,energy:20},'pitch'],['타격 캠프','타자',{atk:.24,crit:.14},'bat'],
 ['육성 계약','1코',{atk:.35,hp:.32},'cheap'],['중심 타선','3코',{as:.38,crit:.14},'mid'],
 ['장비 전문가','장비 보유',{atk:.17,armor:20},'worn'],['맨손 투혼','장비 없음',{hp:.26,as:.26},'bare'],
 ['역전의 발판','감독 체력 50 이하',{atk:.28,reduce:.13},'half'],
 ['재활 센터',{drain:.13}],['정밀 투구',{refund:14}],['구원 등판',{shield:.24}],
 ['관중 수입','매 전투 준비 때 2G 추가',{gold:2}],['연습 경기','매 전투 준비 때 경험치 1 추가',{xp:1}],
 ['잠재력 발굴','매 전투 준비 때 무료 새로고침 1회',{free:1}],['장비 계약','즉시 무작위 완성 장비 1개',{full:1}],
 ['우승 포상금','즉시 20G',{cash:20}],['유망주 영입','즉시 무작위 3코 선수 3명',{cost:3,n:3}]
 ],
 [
 ['FA 시장 개방','매 전투 준비 때 무료 새로고침 2회',{free:2}],['부자 구단주','이자 상한 10G · 즉시 10G',{rich:1,cash:10}],
 ['외국인 용병','즉시 무작위 5코 선수 1명과 완성 장비 1개',{cost:5,n:1,full:1}],
 ['영구결번','전장 최고 코스트 1명',{atk:.7,hp:.6},'ace'],
 ['신인 육성의 대가','1~2코',{atk:.46,hp:.42},'rookies'],
 ['마지막 승부','감독 체력 30 이하',{atk:.55,as:.35,reduce:.18},'last'],
 ['레전드의 귀환','3성',{atk:.55,hp:.45},'three'],['명문 구단','4~5코',{skill:.54,energy:32},'elite'],
 ['전방 압박','사거리 1~2칸',{hp:.42,reduce:.16},'front'],['외야 저격수','사거리 3칸 이상',{as:.38,crit:.22},'back'],
 ['초호화 라커룸','즉시 무작위 완성 장비 2개',{full:2}],['대형 스폰서','즉시 32G',{cash:32}],
 ['해외 전지훈련','즉시 경험치 18과 8G',{experience:18,cash:8}],['기적의 재활','감독 체력 25 회복 · 8G',{life:25,cash:8}],
 ['에이스 군단','즉시 무작위 4코 선수 3명과 6G',{cost:4,n:3,cash:6}],
 ['불사조',{revive:.25}],['장타 쇼',{stack:.045,atk:.12}],['승부의 정석',{fin:.6,crit:.15}],['구단의 방패',{reduce:.19,armor:12}],['연속 등판',{energy:38,regen:.38}]
 ]];
COACHES.forEach(c=>c.grade=0);
perks.forEach((group,grade)=>group.forEach(([name,label,data,when],i)=>{
 const buff=when?data:typeof label==='object'?label:null;
 const desc=buff?(when?label:'아군 전체')+' · '+buffText(buff):label;
 COACHES.push({id:'perk'+grade+'-'+i,name,grade,desc,icon:buff?'◆':'✦',buff,when,reward:buff?null:data})
}));
const coachBy=Object.fromEntries(COACHES.map(c=>[c.id,c]));
const perkValue=k=>s.coaches.reduce((n,id)=>n+(coachBy[id]?.reward?.[k]||0),0);
function applyReward(x,first){
 const r=x.reward||{};
 s.gold+=first?(r.cash||0):(r.gold||0);
 s.freeRoll+=first?(r.roll||0):(r.free||0);
 const xp=first?r.experience:r.xp;if(xp)gainXP(xp);
 if(!first){if(r.train)for(const u of bench())u.training=Math.min(5,(u.training||0)+1);return}
 if(r.life)s.hp=Math.min(100,s.hp+r.life);
 for(let i=0;i<r.full;i++)s.inventory.push(rnd(completed).id);
 for(let i=0;i<r.n;i++)toast(grantRecruit(rnd(COSTPOOL[r.cost]).id));
}
function teamBuffs(u,p,group){
 const buffs=[];
 if(u.training)buffs.push({atk:u.training*.04,hp:u.training*.04});
 for(const id of s.coaches){
  const c=coachBy[id];if(!c?.buff)continue;
  const k=c.when,n=p.cost,r=ABILITIES.RANGES[p.role];
  if(!k||({one:u.star===1,two:u.star===2,three:u.star===3,pitch:p.type==='투수',bat:p.type!=='투수',cheap:n===1,mid:n===3,elite:n>=4,rookies:n<=2,front:r<=2,back:r>=3,half:s.hp<=50,last:s.hp<=30,worn:u.items.length>0,bare:!u.items.length,ace:k==='ace'&&group.reduce((a,b)=>!a||byId[b.id].cost>byId[a.id].cost?b:a,null)===u})[k])buffs.push(c.buff)
 }
 return buffs
}
function interestLimit(){return perkValue('rich')?10:5}
const BOTNAMES=['백호 감독','푸른 사자','불꽃 독수리','라이트닝','마린스','다이노스','윈드볼'];const TEAMKEYS=Object.keys(TEAMS);const MAXBENCH=BOARD.BENCH;const MAX_LEVEL=10;
function role(p){return ['SP','RP','CP','C','DH'].includes(p.pos)?p.pos:['1B','2B','3B','SS'].includes(p.pos)?'IF':'OF'}
function style(p){let r=p.ratings||{};let options=p.type==='투수'?[['POWER',r['구위']],['CONTROL',r['제구']],['DEFENSE',r['피안타 억제']],['STAMINA',r['체력']]]:[['POWER',r['파워']],['CONTACT',r['정확']],['SPEED',r['주루']],['DEFENSE',r['수비']]];return options.sort((a,b)=>(b[1]??0)-(a[1]??0))[0][0]}
for(let p of ALL_PLAYERS){p.cost=COSTS[p.grade]||1;p.role=role(p);p.style=style(p);p.traits=[p.team,p.role,p.style];p.color=COLORS[p.cost]}
let COSTPOOL=[];const XP={1:2,2:2,3:5,4:8,5:11,6:15,7:20,8:26,9:34};
const SHOP_ODDS={1:[100,0,0,0,0],2:[100,0,0,0,0],3:[67,28,5,0,0],4:[46,35,17,2,0],5:[31,35,25,8,1],6:[22,29,29,16,4],7:[15,23,30,24,8],8:[11,17,29,30,13],9:[8,13,25,34,20],10:[5,10,20,40,25]};
let s, frameId=0, lastTs=0, combat=null, toastTimer, audioCtx=null, soundOn=true, imageCache=new Map(), logs=[],scoutId=null,scoutPinned=false,detailUid=null,hoverTrait=null,dragUid=null,promoted=new Map(),fusionRuns=[],fusionRaf=0,fusionHidden=new Set(),fusionSerial=0;
function esc(str){return String(str??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]))}
function photoURL(p,branch=false){if(p.neutral)return './neutral/'+p.typeKey+'.png';const e=imageMetadata[p.id];if(e?.path){const stored=window.RKBOData.assetURL(e.path,e.commit,e.rev);if(stored)return stored;return 'https://raw.githubusercontent.com/p0emkite/RKBOTHEMOMENT/'+(/^[a-f0-9]{40}$/i.test(e.commit||'')?e.commit:'main')+'/'+e.path.split('/').map(encodeURIComponent).join('/')}if(!p.image)return '';if(EMBED[p.id])return EMBED[p.id];return (branch?'https://raw.githubusercontent.com/p0emkite/RKBOTHEMOMENT/'+(p.imageCommit||'main')+'/':'../')+p.image.split('/').map(encodeURIComponent).join('/')}
function photoHTML(p,shop=false){let url=photoURL(p);return `<span class="fback">${esc(p.name.slice(0,4))}</span>${url?`<img alt="" draggable="false" loading="eager" ${shop?(url.startsWith('https://')?'crossorigin="anonymous" ':'')+'fetchpriority="high" data-card-portrait onload="window.RKBOPortrait.fit(this)" ':''}src="${esc(url)}" onerror="if(this.hasAttribute('crossorigin')){this.removeAttribute('crossorigin');this.src=this.src;return}this.onerror=null;this.style.display='none'">`:''}`}
function getImg(p){if(imageCache.has(p.id))return imageCache.get(p.id);let url=photoURL(p);if(!url){imageCache.set(p.id,null);return null}let im=new Image();im.src=url;im.onerror=()=>{if(!EMBED[p.id]&&im.src!==photoURL(p,true)){im.src=photoURL(p,true)}else{imageCache.set(p.id,null)}};imageCache.set(p.id,im);return im}
function essential(p){let r=p.ratings||{};let get=(key,f=70)=>isNum(r[key])?r[key]:f;return p.type==='투수'?{pow:get('구위'),acc:get('제구'),def:get('피안타 억제'),speed:get('체력'),stamina:get('체력'),eye:get('피홈런 억제')}:{pow:get('파워'),acc:get('정확'),def:get('수비'),speed:get('주루'),stamina:get('수비'),eye:get('선구')}}
function newUnit(p,slot,star=1){return {uid:uid++,id:p.id,star,slot,items:[]}}
function unitName(u){return byId[u.id]?.name||'선수'}
function poolCost(id){let used=s?.units.filter(u=>u.id===id).reduce((sum,u)=>sum+3**(u.star-1),0)||0;return [0,18,15,12,9,7][byId[id].cost]-used}
function weightedCost(lvl){let a=SHOP_ODDS[lvl]||SHOP_ODDS[3],n=Math.random()*100;for(let i=0;i<a.length;i++){n-=a[i];if(n<0)return i+1}return 1}
function rollShop(){let list=[];for(let i=0;i<5;i++){let c=weightedCost(s.level);let eligible=COSTPOOL[c].filter(p=>poolCost(p.id)>list.filter(id=>id===p.id).length);if(!eligible.length)eligible=PLAYERS.filter(p=>poolCost(p.id)>0);list.push(rnd(eligible)?.id||null)}s.shop=list;s.lock=false}
function log(msg,type=''){logs.unshift({msg,type});if(logs.length>35)logs.pop();renderLogs()}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2000)}
function beep(kind='hit'){if(!soundOn)return;try{if(!audioCtx){audioCtx=new(window.AudioContext||window.webkitAudioContext)()}if(audioCtx.state==='suspended')audioCtx.resume();let o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;let params={buy:[640,900,.085,.08,'sine'],hit:[135,48,.065,.023,'triangle'],skill:[480,125,.17,.045,'triangle'],crit:[220,52,.12,.055,'square'],win:[520,880,.22,.06,'sine'],loss:[190,105,.25,.045,'triangle'],click:[300,350,.05,.035,'sine']};let [f1,f2,d,amp,type]=params[kind]||params.hit;o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(amp,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+d+.025)}catch{}}
// The selected player is guaranteed in the match pool, not in the opening shop.
function postMatchPool(){if(parent!==window&&PLAYERS.length===ROSTER.TOTAL)parent.postMessage({type:'rkbo-autochess-match-pool',ids:PLAYERS.map(p=>p.id),favoriteId},location.origin)}
window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===parent&&e.data?.type==='rkbo-autochess-pool-request')postMatchPool()});
function chooseFavorite(){
 $('favoriteTitle').textContent='1-1 · 이번 경기의 내 선수';
 const dialog=$('favoriteDialog'),list=$('favoriteList'),search=$('favoriteSearch'),team=$('favoriteTeam'),start=$('favoriteStart'),cancel=$('favoriteCancel');
 let selected=favoriteId;
 if(!selected)try{const saved=localStorage.getItem('rkbo-auto-chess-favorite-60');if(byId[saved])selected=saved}catch{}
 team.innerHTML='<option value="">전체 구단</option>'+ROSTER.TEAMS.map(t=>'<option value="'+t+'">'+esc(TEAMS[t].name)+'</option>').join('');
 team.value='';search.value='';cancel.hidden=!s;
 function draw(){
  const q=search.value.trim().toLowerCase(), club=team.value;
  const matching=ALL_PLAYERS.filter(p=>(!club||p.team===club)&&(!q||[p.name,p.rawName,p.teamLabel,p.pos,p.grade].join(' ').toLowerCase().includes(q))).sort((a,b)=>ROSTER.TEAMS.indexOf(a.team)-ROSTER.TEAMS.indexOf(b.team)||b.cost-a.cost||b.ovr-a.ovr||a.name.localeCompare(b.name,'ko'));
  $('favoriteCount').textContent=matching.length+'명 / '+ALL_PLAYERS.length+'명';
  list.innerHTML=matching.length?matching.map(p=>'<button type="button" class="favorite-row" data-favorite-id="'+esc(p.id)+'" aria-pressed="'+(selected===p.id)+'" style="--cost:'+p.color+'"><b>'+esc(p.name)+'</b><em>'+p.cost+'코</em><small>'+esc(TEAMS[p.team].name)+' · '+esc(p.pos)+' · OVR '+p.ovr+'</small><span class="favorite-check">'+(selected===p.id?'✓':'')+'</span></button>').join(''):'<div class="favorite-empty">검색에 맞는 선수가 없습니다.</div>';
  detail();
 }
 function detail(){
  const p=byId[selected];start.disabled=!p;
  $('favoriteCurrent').innerHTML=p?'<div class="portrait" style="--cost:'+p.color+'">'+photoHTML(p)+'</div><div><b>'+esc(p.name)+'</b><small>'+esc(p.teamLabel)+' · '+p.cost+'코 · 출전 보장</small></div>':'<div><b>선수 한 명을 선택하세요</b><small>나머지 79명은 조건에 맞춰 자동 선발됩니다.</small></div>';
  for(const item of list.querySelectorAll('[data-favorite-id]')){const on=item.dataset.favoriteId===selected;item.setAttribute('aria-pressed',String(on));item.querySelector('.favorite-check').textContent=on?'✓':''}
 }
 return new Promise(resolve=>{
  const finish=id=>{dialog.close();search.oninput=team.onchange=list.onclick=start.onclick=cancel.onclick=dialog.oncancel=null;resolve(id)};
  search.oninput=team.onchange=()=>{list.scrollTop=0;draw()};
  list.onclick=e=>{const b=e.target.closest('[data-favorite-id]');if(!b||!byId[b.dataset.favoriteId])return;selected=b.dataset.favoriteId;detail()};
  start.onclick=()=>{if(byId[selected])finish(selected)};
  cancel.onclick=()=>{if(s)finish(null)};
  dialog.oncancel=e=>{e.preventDefault();if(s)finish(null)};
  draw();dialog.showModal();list.scrollTop=0;
 });
}
async function startNew(force=false){
 if(starting)return;
 starting=true;document.querySelector('.app').inert=true;
 const photos=(async()=>{try{const row=await window.RKBOData.publicRow('data/card-images.json',AbortSignal.timeout(4500));if(row){imageMetadata=JSON.parse(row.content).images||{};imageCache.clear()}}catch(e){console.warn('[Auto Chess] image metadata fallback',e)}})();
 try{
  const chosen=await chooseFavorite();if(!chosen)return;
  const ids=ROSTER.complete(ALL_PLAYERS,[chosen]);
  if(!ids||!ids.includes(chosen))throw Error('선택한 선수를 포함한 80인 선수 풀을 구성하지 못했습니다.');
  await photos;
  favoriteId=chosen;try{localStorage.setItem('rkbo-auto-chess-favorite-60',chosen)}catch{}
  PLAYERS=ids.map(id=>byId[id]);COSTPOOL=Array.from({length:6},(_,i)=>PLAYERS.filter(p=>p.cost===i));
  $('poolBadge').textContent='60차 · 80명 · 내 선수 '+byId[chosen].name;
  document.querySelector('.wordmark small').innerHTML='60차 시즌 · <span class="favorite-name" title="'+esc(byId[chosen].name)+'">★ '+esc(byId[chosen].name)+'</span>';
  beginGame();postMatchPool();log('내 선수 '+byId[chosen].name+' · 이번 경기 상점 후보에 포함됐습니다.','good');
 }catch(e){console.error(e);alert('선수 풀을 불러오지 못했습니다. '+e.message);if(!s)setTimeout(()=>startNew(true),0)}finally{starting=false;document.querySelector('.app').inert=false}
}
function beginGame(){clearDrag();phaseClock.clear();cancelAnimationFrame(frameId);combat=null;clearFusion();uid=1;logs=[];scoutId=null;scoutPinned=false;detailUid=null;hoverTrait=null;dragUid=null;promoted.clear();const clubs=[...TEAMKEYS];const pref=clubs.splice(Math.floor(Math.random()*clubs.length),1)[0];s={round:1,phase:'prep',hp:100,gold:baseIncome(LEAGUE.get(1)),xp:0,level:1,pendingIncome:null,freeRoll:0,locked:false,lock:false,shop:[],units:[],selected:null,inspect:null,inventory:[],coaches:[],speed:2,streak:0,wins:0,losses:0,pveWins:0,pveLosses:0,deferredLoot:[],bots:BOTNAMES.map((name,i)=>({id:i,name,hp:100,club:clubs[i],wins:0,losses:0,roster:[],draftPicks:[]})),opp:null,pref,lastResult:null};rollShop();selectOpponent();$('overlay').classList.remove('show');$('resultbox').classList.remove('show');armPreparation();log('빈 전장에서 시작합니다. 상점에서 영입한 뒤 제한 시간 내에 배치하세요.','good');log('1단계: 훈련 로봇과 세 번 전투하고 리그에 진출합니다.','good');render()}
function active(){return s.units.filter(u=>u.slot.startsWith('board:'))}function bench(){return s.units.filter(u=>u.slot.startsWith('bench:'))}function at(slot){return s.units.find(u=>u.slot===slot)}
// Every level grants exactly one field slot. Automatic deployment is a
// last-second fallback; it never rearranges manually positioned units.
function deploymentCap(level=s.level){return clamp(Math.floor(level),1,Math.min(MAX_LEVEL,BOARD.SIDE_CELLS))}
function autoDeploymentCount(){return Math.max(0,Math.min(deploymentCap()-active().length,bench().length))}
function autoDeploy(){
 const need=autoDeploymentCount();if(!need)return [];
 const candidates=bench().filter(u=>BOARD.validSlot(u.slot)).sort((a,b)=>Number(a.slot.split(':')[1])-Number(b.slot.split(':')[1])).slice(0,need);
 const center={x:0,y:0},cells=Array.from({length:BOARD.SIDE_CELLS},(_,i)=>({slot:'board:'+i,index:i,point:BOARD.center(i+BOARD.SIDE_CELLS)}));
 for(const c of cells){center.x+=c.point.x/cells.length;center.y+=c.point.y/cells.length}
 const available=cells.filter(c=>!at(c.slot)).sort((a,b)=>BOARD.distance(a.point,center)-BOARD.distance(b.point,center)||a.index-b.index);
 const placed=[];for(let i=0;i<Math.min(candidates.length,available.length);i++){const u=candidates[i];u.slot=available[i].slot;placed.push(u)}
 return placed
}
function getEmptyBench(){for(let i=0;i<MAXBENCH;i++)if(!at('bench:'+i))return 'bench:'+i;return null}
function costPay(p){return p.cost}
function ownership(id){let units=s.units.filter(u=>u.id===id),stars=[0,0,0,0];for(let u of units)stars[u.star]++;return{units,stars,board:units.filter(u=>u.slot.startsWith('board:')).length,bench:units.filter(u=>u.slot.startsWith('bench:')).length,total:stars[1]+stars[2]*3+stars[3]*9}}
function upgradeAfterBuy(id){let o=ownership(id);if(o.stars[1]<2)return 0;return o.stars[2]>=2?3:2}
function progression(o){if(o.stars[3]&&o.total===o.stars[3]*9)return{goal:3,progress:9,max:9,complete:true};return o.stars[2]?{goal:3,progress:o.stars[1]+3*o.stars[2],max:9,complete:false}:{goal:2,progress:o.stars[1],max:3,complete:false}}
function ownedText(o){return [1,2,3].filter(i=>o.stars[i]).map(i=>`${'★'.repeat(i)} ${o.stars[i]}명`).join(' · ')||'미보유'}
function purchaseBlock(id,slot=null){
 if(s.phase!=='prep')return '배치 단계에만 영입할 수 있습니다.';
 const p=byId[id];if(!p||p.neutral||!s.shop.includes(id))return '영입할 수 없는 선수';
 if(s.gold<p.cost)return '골드 부족';
 if(slot!==null){if(!BOARD.validSlot(slot))return '배치할 수 없는 칸';if(at(slot))return '빈 칸에 놓아주세요';if(slot.startsWith('board:')&&active().length>=deploymentCap())return '출전 정원 초과';return ''}
 if(!getEmptyBench()&&!upgradeAfterBuy(id))return '벤치 만석';return ''
}
function clearScout(){scoutId=null;scoutPinned=false;hoverTrait=null}
function setScout(id,pin=false){if(!byId[id])return;scoutId=id;scoutPinned=pin;if(pin){detailUid=null;renderDetail()}applyHighlights()}
function applyHighlights(){document.querySelectorAll('.token[data-player-id]').forEach(el=>{let p=byId[el.dataset.playerId];el.classList.toggle('match-highlight',!el.classList.contains('enemy-token')&&((scoutId&&p?.id===scoutId)||(hoverTrait&&p?.traits.includes(hoverTrait))))});document.querySelectorAll('.trait[data-trait]').forEach(el=>el.classList.toggle('match-highlight',!!scoutId&&byId[scoutId]?.traits.includes(el.dataset.trait)));document.querySelectorAll('.offer-info').forEach(el=>el.classList.toggle('active',scoutPinned&&el.dataset.scout===scoutId))}
function previewShopOdds(){let current=SHOP_ODDS[s.level]||SHOP_ODDS[3],next=SHOP_ODDS[Math.min(MAX_LEVEL,s.level+1)]||current;$('shopOdds').innerHTML='<span class="odds-label">등장 확률</span>'+current.map((n,i)=>`<span class="odds-chip" data-zero="${n===0}" style="--oc:${COLORS[i+1]}" title="${i+1}코스트: 현재 ${n}%${s.level<MAX_LEVEL?' · 다음 레벨 '+next[i]+'%':''}">${i+1}<b> ${n}%</b></span>`).join('')}
function renderEconomy(){let i=roundIncome();$('interestValue').textContent='+'+i.save;$('interestPips').innerHTML=Array.from({length:interestLimit()},(_,n)=>'<i class="'+(n<i.save?'on':'')+'"></i>').join('');$('interestMeter').title='라운드 종료 시 이자 +'+i.save+'G · '+(i.save===interestLimit()?'최대 이자 달성':((i.save+1)*10-s.gold)+'G 더 모으면 +'+(i.save+1)+'G') ;$('interestMeter').setAttribute('aria-label','예상 이자 '+i.save+'골드, 최대 '+interestLimit()+'골드');$('income').title=`다음 수입: 기본 ${i.base}G · 이자 ${i.save}G · 연속 보너스 ${i.streak}G (감독전 승리 +1G는 즉시 지급)`;$('benchWarning').hidden=bench().length<MAXBENCH;$('benchCount').classList.toggle('capacity-full',bench().length>=MAXBENCH);$('ownCount').classList.toggle('capacity-full',active().length>=deploymentCap());$('ownCount').title='감독 레벨 '+s.level+' · 최대 '+deploymentCap()+'명 출전'+(autoDeploymentCount()>0?' · 준비 종료 시 '+autoDeploymentCount()+'명 자동 출전':'');$('xpBtn').title=s.level>=MAX_LEVEL?'최대 레벨':`다음 레벨까지 ${XP[s.level]-s.xp} XP · 구매 시 +5 XP`;$('rollBtn').title=s.freeRoll?'무료 새로고침 1회 사용':'2G를 사용하여 상점 새로고침 (D/R)';$('lockBtn').title=s.lock?'다음 라운드까지 남은 상점 유지':'상점의 미영입 선수를 다음 라운드까지 유지';previewShopOdds()}
function fitTokens(){
 const a=$('arena'),g=$('grid'),l=BOARD.layout(a.clientWidth,a.clientHeight);
 g.style.left=l.left+'px';g.style.top=l.top+'px';g.style.width=l.boardW+'px';g.style.height=l.boardH+'px';
 const zones=$('fieldZones');Object.assign(zones.style,{left:l.left+'px',top:l.top+'px',width:l.boardW+'px',height:l.boardH+'px'});
 const pts=[];for(let i=1;i<=BOARD.COLS*2;i++)pts.push([i*.5,i%2?3:3.25]);
 const path=pts.map(([x,y])=>(x/BOARD.X_SPAN*100)+'% '+((y-.024)/BOARD.Y_SPAN*100)+'%').concat([...pts].reverse().map(([x,y])=>(x/BOARD.X_SPAN*100)+'% '+((y+.024)/BOARD.Y_SPAN*100)+'%'));
 zones.style.setProperty('--division-path','polygon('+path.join(',')+')');
 g.style.setProperty('--cell-w',100/BOARD.X_SPAN+'%');g.style.setProperty('--cell-h',100/BOARD.Y_SPAN+'%');
 g.style.setProperty('--tile-token',Math.max(12,Math.min(108,l.tileH*.88,l.tileW*.80))+'px');
 a.style.setProperty('--capacity-y',Math.round(l.top+l.boardH*.19)+'px');a.style.setProperty('--capacity-size',Math.round(Math.max(30,Math.min(92,l.boardH*.13,l.boardW*.12)))+'px');
 a.style.setProperty('--diamond-size',Math.round(l.boardH*.41)+'px');a.style.setProperty('--base-offset',Math.round(l.boardH*.41*Math.SQRT1_2)+'px');
}
let dragState=null,dragGhost=null,dragFrame=0,suppressDragClickUntil=0;
function clearDropHighlights(){document.querySelectorAll('.dropbad,.dropok,.drag-source,.drag-sell').forEach(e=>e.classList.remove('dropbad','dropok','drag-source','drag-sell'))}
function clearDrag(){
 const d=dragState;dragState=null;dragUid=null;
 if(dragFrame)cancelAnimationFrame(dragFrame);dragFrame=0;
 if(dragGhost)dragGhost.remove();dragGhost=null;clearDropHighlights();
 if(d?.active){suppressDragClickUntil=performance.now()+350;
  try{if(d.capture?.hasPointerCapture?.(d.pointerId))d.capture.releasePointerCapture(d.pointerId)}catch{}
  if(s?.phase==='prep'){$('sellBtn').disabled=!s.selected;$('sellBtn').textContent=s.selected?'판매 · '+sellVal(s.units.find(u=>u.uid===s.selected)||{id:PLAYERS[0].id,star:1})+'G':'선택 선수 판매'}
 }
}
function dragValid(d){if(!d||!s||d.game!==s||d.round!==s.round||s.phase!=='prep')return false;
 if(d.kind==='buy')return s.shop[d.index]===d.id;
 if(d.kind==='item')return s.inventory[d.index]===d.id;
 if(d.kind==='unit')return s.units.some(u=>u.uid===d.uid&&u.slot===d.origin);
 return false
}
function dragTargetBlock(d,slot,sellTarget=false){
 if(!dragValid(d))return '배치 시간이 끝났거나 대상이 변경됐습니다.';
 if(sellTarget)return d.kind==='unit'?'':'선수만 판매할 수 있습니다.';
 if(!BOARD.validSlot(slot))return '배치할 수 없는 칸';
 const target=at(slot);
 if(d.kind==='buy')return purchaseBlock(d.id,slot);
 if(d.kind==='item')return !target?'선수에게 장비를 놓아주세요':gearPlan(target.items,d.id)?'':'장비 3칸이 모두 찼습니다.';
 const u=s.units.find(x=>x.uid===d.uid);
 return slot.startsWith('board:')&&!u.slot.startsWith('board:')&&!target&&active().length>=deploymentCap()?'출전 정원 초과':''
}
function completeDrag(d,slot,sellTarget=false){
 if(!prepAllowed())return false;
 const block=dragTargetBlock(d,slot,sellTarget);if(block){toast(block);return false}
 if(d.kind==='buy')return buy(d.index,slot);
 if(d.kind==='item')return equip(d.index,at(slot).uid);
 if(sellTarget){s.selected=d.uid;sell();return true}
 move(d.uid,slot);return true
}
function dragSource(el){
 if(!el||!s||s.phase!=='prep'||starting)return null;
 const card=el.closest('[data-buy]');if(card&&!card.disabled){const index=Number(card.dataset.buy),id=s.shop[index];if(id)return {kind:'buy',index,id,source:card}}
 const item=el.closest('[data-item]');if(item&&!item.disabled){const index=Number(item.dataset.item),id=s.inventory[index];if(id)return {kind:'item',index,id,source:item}}
 const token=el.closest('.token[data-unit]:not(.enemy-token)');if(token){const uid=Number(token.dataset.unit),u=s.units.find(x=>x.uid===uid);if(u)return {kind:'unit',uid,id:u.id,origin:u.slot,source:token}}
 return null
}
function makeDragPreview(d){
 const ghost=document.createElement('div');ghost.className='drag-preview';
 if(d.kind==='item'){const item=ITEMBY[d.id];ghost.innerHTML='<span class="drag-item-icon">'+item.icon+'</span><b>'+esc(item.name)+'</b>'}
 else{const p=byId[d.id];ghost.style.setProperty('--drag-color',p.color);ghost.innerHTML='<div class="portrait">'+photoHTML(p)+'</div><b>'+esc(p.name)+(d.kind==='buy'?' · '+p.cost+'G':'')+'</b>'}
 document.body.appendChild(ghost);return ghost
}
function locateDrop(x,y){
 const el=document.elementFromPoint(x,y);
 return {slot:el?.closest('[data-slot]')||null,sell:el?.closest('#sellBtn')||null}
}
function paintDrag(){
 const d=dragState;if(!d?.active)return;
 if(!dragValid(d)){clearDrag();return}
 const {slot,sell}=locateDrop(d.x,d.y),target=sell||slot;
 document.querySelectorAll('.dropbad,.dropok').forEach(el=>{if(el!==target)el.classList.remove('dropbad','dropok')});
 const blocked=target?dragTargetBlock(d,slot?.dataset.slot,!!sell):'';
 if(target){target.classList.toggle('dropok',!blocked);target.classList.toggle('dropbad',!!blocked)}
 if(dragGhost&&d.kind==='item'){
  const u=slot&&at(slot.dataset.slot),plan=u&&gearPlan(u.items,d.id),item=plan?.result||ITEMBY[d.id];
  const caption=dragGhost.querySelector('b');if(caption)caption.textContent=blocked||((item.id!==d.id?'완성 · ':'')+item.name+' · '+item.desc)
 }
 if(dragGhost){dragGhost.style.transform='translate3d('+Math.min(d.x+12,Math.max(0,innerWidth-130))+'px,'+Math.max(0,d.y-55)+'px,0)';dragGhost.classList.toggle('invalid',!!blocked)}
}
function dragScroll(){
 dragFrame=0;const d=dragState;if(!d?.active)return;
 if(!dragValid(d)){clearDrag();return}
 // Scroll the mobile game document when a dragged item nears the viewport edge.
 const margin=55,dy=d.y<margin?-Math.ceil((margin-d.y)*.20):d.y>innerHeight-margin?Math.ceil((d.y-(innerHeight-margin))*.20):0;
 if(dy){window.scrollBy(0,Math.max(-22,Math.min(22,dy)));paintDrag()}
 dragFrame=requestAnimationFrame(dragScroll)
}
function dragDown(e){
 if(e.button!==0||e.isPrimary===false)return;
 if(dragState)clearDrag();suppressDragClickUntil=0;
 const d=dragSource(e.target);if(!d||!prepAllowed())return;
 dragState={...d,game:s,round:s.round,pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,x:e.clientX,y:e.clientY,active:false,capture:null}
}
function dragMove(e){
 const d=dragState;if(!d||d.pointerId!==e.pointerId)return;
 if(!dragValid(d)){clearDrag();return}
 d.x=e.clientX;d.y=e.clientY;
 if(!d.active){if(Math.hypot(d.x-d.startX,d.y-d.startY)<7)return;d.active=true;
  d.capture=d.source.closest('#shop,#inventory,#grid,#benchGrid')||d.source;
  try{d.capture.setPointerCapture(e.pointerId)}catch{}
  d.source.classList.add('drag-source');dragGhost=makeDragPreview(d);
  if(d.kind==='unit'){dragUid=d.uid;$('sellBtn').disabled=false;$('sellBtn').textContent='여기에 놓으면 판매';$('sellBtn').classList.add('drag-sell')}
  dragFrame=requestAnimationFrame(dragScroll)
 }
 e.preventDefault();paintDrag()
}
function dragUp(e){
 const d=dragState;if(!d||d.pointerId!==e.pointerId)return;
 if(!d.active){clearDrag();return}
 e.preventDefault();const {slot,sell}=locateDrop(e.clientX,e.clientY);
 clearDrag();if(slot||sell)completeDrag(d,slot?.dataset.slot,!!sell)
}
function sellVal(u){return byId[u.id].cost*3**(u.star-1)-(u.star>1?1:0)}
function gainXP(n){s.xp+=n;while(s.level<MAX_LEVEL&&s.xp>=XP[s.level]){s.xp-=XP[s.level];s.level++;log(`감독 레벨 ${s.level} 달성! 출전 가능 ${deploymentCap()}명`,'good')}if(s.level===MAX_LEVEL)s.xp=0}
function unitMerge(id,originMap=new Map()){let events=[];for(let star=1;star<3;star++){while(true){let same=s.units.filter(u=>u.id===id&&u.star===star).sort((a,b)=>Number(!a.slot.startsWith('board:'))-Number(!b.slot.startsWith('board:'))||a.uid-b.uid);if(same.length<3)break;let keep=same[0],gone=same.slice(1,3),src=same.map(u=>originMap.get(u.uid)||tokenSnapshot(u.uid)||slotSnapshot(u.slot)),dest=src[0]||slotSnapshot(keep.slot)||src.find(Boolean);let all=[...keep.items,...gone.flatMap(u=>u.items)];keep.items=mergeGear(all);keep.training=Math.max(...same.map(u=>u.training||0));keep.star++;s.units=s.units.filter(u=>!gone.some(x=>x.uid===u.uid));if(gone.some(x=>x.uid===s.selected))s.selected=keep.uid;if(gone.some(x=>x.uid===s.inspect))s.inspect=keep.uid;if(gone.some(x=>x.uid===detailUid))detailUid=keep.uid;events.push({id,from:src.map(x=>x||dest),dest,uid:keep.uid,star:keep.star});originMap.set(keep.uid,dest);log(byId[id].name+' '+keep.star+'성 합성 완료!','good')}}return events}
function buy(i,destination=null){if(!prepAllowed())return false;let id=s.shop[i],p=byId[id];if(!p)return false;let blocked=purchaseBlock(id,destination);if(blocked){toast(blocked);return false}let upgrading=upgradeAfterBuy(id)>0,origins=new Map();if(upgrading)for(let u of s.units.filter(u=>u.id===id)){let r=tokenSnapshot(u.uid)||slotSnapshot(u.slot);if(r)origins.set(u.uid,r)}let shopOrigin=upgrading?rectSnapshot(document.querySelector('[data-buy="'+i+'"] .portrait')||document.querySelector('[data-buy="'+i+'"]')):null;let slot=destination||getEmptyBench()||'bench:temp';s.gold-=costPay(p);let fresh=newUnit(p,slot);s.units.push(fresh);if(shopOrigin)origins.set(fresh.uid,shopOrigin);s.shop[i]=null;getImg(p);let merges=unitMerge(id,origins);if(!scoutPinned)scoutId=null;beep('buy');for(let e of merges)if(s.units.some(u=>u.uid===e.uid))fusionHidden.add(e.uid);render();if(merges.length)playFusion(merges);return true}
function move(uid,slot){if(!prepAllowed()||!BOARD.validSlot(slot))return;clearScout();let u=s.units.find(x=>x.uid===uid);if(!u)return;if(u.slot===slot){s.selected=null;render();return}let other=at(slot);let fromBoard=u.slot.startsWith('board:'),toBoard=slot.startsWith('board:');if(toBoard&&!fromBoard&&!other&&active().length>=deploymentCap())return toast('출전 가능 인원을 초과했습니다. 경험치를 올리세요.');let old=u.slot;u.slot=slot;if(other)other.slot=old;s.selected=null;s.inspect=u.uid;beep('click');render()}
function clickSlot(slot){if(!prepAllowed())return;clearScout();let u=at(slot);if(s.selected){if(u?.uid===s.selected){s.selected=null;render();return}move(s.selected,slot);return}if(u){s.selected=u.uid;s.inspect=u.uid;beep('click');render()}else if(detailUid!==null)closeInspector()}
function sell(){if(!prepAllowed()||!s.selected)return;clearScout();let u=s.units.find(x=>x.uid===s.selected);if(!u)return;s.gold+=sellVal(u);s.inventory.push(...u.items);s.units=s.units.filter(x=>x.uid!==u.uid);s.selected=null;s.inspect=null;beep('buy');render()}
function reroll(){if(!prepAllowed())return;clearScout();if(s.freeRoll>0)s.freeRoll--;else if(s.gold>=2)s.gold-=2;else return toast('골드가 부족합니다.');rollShop();beep('click');render()}
function buyXP(){if(!prepAllowed()||s.level>=MAX_LEVEL)return;if(s.gold<4)return toast('골드가 부족합니다.');s.gold-=4;gainXP(5);beep('buy');render()}
function counts(units,side=0){let unique=[...new Set(units.map(u=>u.id))],d={};for(let id of unique){let p=byId[id];for(let t of p.traits)d[t]=(d[t]||0)+1}
 if(!side&&perkValue('club')){const club=Object.keys(TEAMS).filter(k=>d[k]).sort((a,b)=>d[b]-d[a]||a.localeCompare(b))[0];if(club)d[club]++}
 return d}
function thresholds(k){return TEAMS[k]?[2,4,6]:ROLES[k]?[2,3,5]:[2,4]}
function tier(k,n){return thresholds(k).filter(x=>n>=x).length}
function traitName(k){return TEAMS[k]?.name||ROLES[k]?.name||STYLES[k]?.name||k}
function traitDesc(k){return TEAMS[k]?.desc||ROLES[k]?.desc||STYLES[k]?.desc||''}
function stats(u,group,side){let p=byId[u.id];if(p.neutral){const m=u.neutralStats;return {hp:m.hp,atk:m.atk,armor:m.armor,as:m.as,ms:1.55,crit:.06,energy:m.energy||0,regen:0,skill:1,heal:1,fin:0,range:m.range}}let r=essential(p),c=p.cost,star=u.star,mult=[0,1,1.65,2.67][star]||1;let hp=(360+p.ovr*4.5+r.stamina*2.3+c*43)*mult,atk=(20+r.pow*.55+p.ovr*.35+c*7)*mult,armor=14+r.def*.58,as=.63+r.acc*.008,ms=1.25+r.speed*.009,crit=.04+r.eye*.0014,energy=0,regen=0,skill=1,heal=1,fin=0;let d=counts(group,side);let me=tier(p.team,d[p.team]||0),rr=tier(p.role,d[p.role]||0),ss=tier(p.style,d[p.style]||0);if(p.role==='C'||p.role==='IF'){hp*=1.2;armor+=12;atk*=.91}if(p.role==='SP'){as*=.92;atk*=1.1}if(p.role==='OF'){hp*=.9;crit+=.04}if(p.role==='CP'){hp*=.92;atk*=1.12}if(p.team==='DOO')hp*=1+.13*me;if(p.team==='HAN'||p.team==='KIA')atk*=1+.12*me;if(p.team==='LG'||p.team==='SAM')as*=1+.12*me;if(p.team==='LOT')armor+=12*me;if(p.team==='NC')energy+=18*me;if(p.team==='SSG')crit+=.10*me;
if(p.role==='SP')skill+=.18*rr;if(p.role==='RP')regen+=.15*rr;if(p.role==='CP')fin+=.14*rr;if(p.role==='C')heal+=.2*rr;if(p.role==='IF'){armor+=10*rr;hp*=1+.08*rr}if(p.role==='OF')crit+=.08*rr;if(p.role==='DH')atk*=1+.14*rr;
if(p.style==='POWER')atk*=1+.1*ss;if(p.style==='CONTACT')as*=1+.1*ss;if(p.style==='SPEED'){ms*=1+.14*ss;crit+=.05*ss}if(p.style==='DEFENSE')armor+=9*ss;if(p.style==='CONTROL')skill+=.16*ss;if(p.style==='STAMINA')hp*=1+.1*ss;
if(side===0){for(let c of s.coaches){if(c==='rookie'&&p.cost<=2){hp*=1.15;atk*=1.15}if(c==='def'){hp*=1.08;armor+=9}if(c==='mana')energy+=25;if(c==='attack')atk*=1.12}}
let shield=0,drain=0,reduce=0,stack=0,revive=0,refund=0,execute=0;
for(const b of [...u.items.map(id=>ITEMBY[id].buff),...(side?[]:teamBuffs(u,p,group))]){
 shield+=b.shield||0;drain+=b.drain||0;reduce+=b.reduce||0;stack+=b.stack||0;revive=Math.min(.8,revive+(b.revive||0));refund+=b.refund||0;execute+=b.fin||0;skill*=1+(b.skill||0);heal*=1+(b.heal||0);if(b.hp)hp*=1+b.hp;if(b.atk)atk*=1+b.atk;if(b.armor)armor+=b.armor;if(b.as)as*=1+b.as;if(b.ms)ms*=1+b.ms;if(b.crit)crit+=b.crit;if(b.energy)energy+=b.energy;if(b.regen)regen+=b.regen}
return {shield,drain,reduce,stack,revive,refund,execute,hp:Math.round(hp),atk:Math.round(atk),armor:Math.round(armor),as:+as.toFixed(2),ms:+ms.toFixed(2),crit:clamp(crit,0,.76),energy:clamp(energy,0,99),regen,skill,heal,fin,range:ABILITIES.RANGES[p.role]}}
function power(units,side=0){return Math.round(units.reduce((n,u)=>{let d=stats(u,units,side);return n+d.hp/8+d.atk*d.as*1.2+d.armor*.9+d.crit*100},0))}
function botRoster(bot){
 const progress=roundInfo().combatNo,lv=clamp(2+Math.floor(progress/3),2,MAX_LEVEL),n=clamp(2+Math.floor((progress+1)/3)+Math.floor(progress/10),2,deploymentCap(lv)),out=[],used=new Set();bot.level=lv;
 for(let i=0;i<n;i++){
  const draft=(bot.draftPicks||[]).slice(-2).reverse()[i];let p=draft&&!used.has(draft.id)?byId[draft.id]:null;
  if(!p){const cost=weightedCost(lv);let list=COSTPOOL[cost].filter(p=>!used.has(p.id));if(i<Math.ceil(n*.55)){const pref=list.filter(p=>p.team===bot.club);if(pref.length)list=pref}if(!list.length)list=PLAYERS.filter(p=>!used.has(p.id));p=rnd(list)}
  used.add(p.id);let star=Math.random()<Math.min(.85,Math.max(0,(progress-3)*.055))?2:1;if(star===2&&progress>=18&&Math.random()<.22)star=3;
  const u=newUnit(p,'board:'+i,star);if(draft&&draft.id===p.id)u.items.push(draft.item);
  if(progress>=6&&u.items.length<3&&Math.random()<Math.min(.7,progress*.036))u.items=gearPlan(u.items,rnd(ITEMS).id).next;
  if(progress>=17&&u.items.length<3&&Math.random()<.33)u.items=gearPlan(u.items,rnd(ITEMS).id).next;out.push(u)
 }return out
}
function selectOpponent(){
 const info=roundInfo();s.opp=null;
 if(info.kind==='draft')return;
 if(info.kind==='neutral'){
  const wave=LEAGUE.wave(info);s.opp={neutral:true,name:wave.name,roster:wave.units.map((m,i)=>({...newUnit(byId['neutral-'+m.type],'board:'+i),neutralStats:m,loot:m.loot}))};
 }else{
  const live=s.bots.filter(b=>b.hp>0);for(const b of live)b.roster=botRoster(b);
  s.opp=live[(info.pvpNo-1)%live.length]||null;
 }
 if(s.opp)for(const u of s.opp.roster)getImg(byId[u.id])
}
function botPositions(roster){
 const occupied=new Set();return roster.map(u=>{
  const p=byId[u.id],front=(p.neutral?u.neutralStats.range:ABILITIES.RANGES[p.role])<=1,idx=BOARD.enemyCandidates(front).find(x=>!occupied.has(x));
  if(idx===undefined)throw new Error('Opponent board capacity exceeded');
  occupied.add(idx);return {u,idx};
 });
}
function interestFor(gold){return clamp(Math.floor(gold/10),0,interestLimit())}
// Standard auto-battler income: payout before the next combat preparation.
function baseIncome(info){if(!info||info.kind==='draft')return 0;if(info.stage===1)return info.step===4?3:2;return info.stage===2&&info.step===1?4:5}
function streakIncome(streak){let n=Math.abs(streak);return n>=6?3:n===5?2:n>=2?1:0}
function nextCombatInfo(){return LEAGUE.rounds.slice(s.round).find(r=>r.kind!=='draft')}
function roundIncome(){
 if(s.pendingIncome)return s.pendingIncome;
 const next=nextCombatInfo();
 if(!next||s.hp<=0||s.bots.every(b=>b.hp<=0))return {base:0,save:0,streak:0};
 return {base:baseIncome(next),save:interestFor(s.gold),streak:streakIncome(s.streak)}
}
function incomeAmount(i){return i.base+i.save+i.streak}
function totalIncome(){return incomeAmount(roundIncome())}
function payRoundIncome(i){const amount=incomeAmount(i);s.gold+=amount;gainXP(2);s.pendingIncome=null;log(`${roundLabel()} · +${amount}G (기본 ${i.base} · 이자 ${i.save} · 연속 ${i.streak})`,'good')}
function awardLeagueWin(){const amount=1+(s.coaches.includes('win')?2:0);s.gold+=amount;log('감독전 승리 보너스 +1G'+(amount>1?' · 성과급 계약 +2G':''),'good');return amount}
function tokenHTML(u,enemy=false){let p=byId[u.id];if(p.neutral)return `<div class="token enemy-token neutral-token ${p.boss?'neutral-boss':''}" data-unit="${u.uid}" data-player-id="${esc(p.id)}" style="--unit:${p.color}" title="${esc(p.name)} · 체력 ${u.neutralStats.hp} · 사거리 ${u.neutralStats.range}칸 · ${esc(p.skill.name)}">${photoHTML(p)}<span class="star">${p.boss?'BOSS':'◆'}</span><span class="tlabel">${esc(p.name)}</span></div>`;let o=enemy?null:ownership(u.id),ready=!enemy&&s.shop.includes(u.id)&&upgradeAfterBuy(u.id),copy=o?.stars[u.star]||0;let pulse=!enemy&&promoted.get(u.uid)>performance.now(),hidden=!enemy&&fusionHidden.has(u.uid);return `<div class="token ${enemy?'enemy-token':''} ${s.selected===u.uid?'sel':''} ${!enemy&&detailUid===u.uid?'inspected':''} ${ready?'merge-hint':''} ${pulse?'promoted':''} ${hidden?'fusion-hidden':''}" ${enemy?'':'draggable="false" tabindex="0" aria-label="선수 상세: 우클릭 또는 Shift+F10"'} data-unit="${u.uid}" data-player-id="${esc(p.id)}" style="--unit:${TEAMS[p.team].color}" title="${esc(p.name)} · ${p.teamLabel} · ${p.pos} · ${p.ovr} OVR · 사거리 ${ABILITIES.RANGES[p.role]}칸${o?' · '+esc(ownedText(o)):''}">${photoHTML(p)}<span class="star">${'★'.repeat(u.star)}</span><span class="tpos">${esc(p.pos)}</span><span class="tlabel">${esc(p.name)}</span>${!enemy&&copy>1&&u.star<3?`<span class="copy-pip ${copy>=2?'two':''}">${copy}/3</span>`:''}${u.items.length?'<span class="itemmark">'+ITEMBY[u.items[0]].icon+'</span>':''}</div>`}
function renderGrid(){
 const selected=s.phase==='prep'?s.units.find(u=>u.uid===s.selected&&u.slot.startsWith('board:')):null;
 const origin=selected?Number(selected.slot.split(':')[1])+BOARD.SIDE_CELLS:-1;
 const reach=selected?ABILITIES.RANGES[byId[selected.id].role]:0,rangeSet=new Set(selected?BOARD.rangeCells(origin,reach):[]);
 const enemies=Object.fromEntries(s.opp&&(s.opp.neutral||['battle','result'].includes(s.phase))?botPositions(s.opp.roster).map(({u,idx})=>[idx,u]):[]),cells=[];
 for(let i=0;i<BOARD.TOTAL;i++){
  const own=i>=BOARD.SIDE_CELLS,slot='board:'+(i-BOARD.SIDE_CELLS),u=own?at(slot):enemies[i],c=BOARD.center(i);
  const left=(c.x-.5)/BOARD.X_SPAN*100,top=(c.y-.5)/BOARD.Y_SPAN*100;
  cells.push(`<div class="cell hex-cell ${own?'own':'enemy'} ${u?.uid===s.selected?'selected':''} ${i===origin?'range-origin':rangeSet.has(i)?'in-range':''}" style="--hex-left:${left}%;--hex-top:${top}%" ${own?`data-slot="${slot}" aria-label="내 전장 ${c.row-BOARD.SIDE_ROWS+1}행 ${c.col+1}열"`:''}><span class="hex-hit" aria-hidden="true"></span>${u?tokenHTML(u,!own):''}</div>`);
 }
 $('grid').innerHTML=cells.join('');$('arena').classList.toggle('battle',s.phase==='battle'||s.phase==='result');$('battleCanvas').classList.toggle('show',s.phase==='battle'||s.phase==='result');
}
function renderBench(){$('benchGrid').innerHTML=Array.from({length:MAXBENCH},(_,i)=>{let slot='bench:'+i,u=at(slot);return `<div class="bench-slot ${u?.uid===s.selected?'selected':''}" data-slot="${slot}">${u?tokenHTML(u):`<span class="slotnum">${i+1}</span>`}</div>`}).join('');$('benchCount').textContent=bench().length+'/'+MAXBENCH}
let lastOffers=[];
function renderShop(){
 const shop=$('shop'),offers=s.shop.map((id,i)=>{
  if(!id)return '<div class="offer-shell"><div class="offer bought">영입 완료</div></div>';
  const p=byId[id],o=ownership(id),up=upgradeAfterBuy(id),prog=progression(o),owned=o.total>0,maxed=prog.complete,blocked=purchaseBlock(id);
  const canDrag=!blocked||(blocked==='벤치 만석'&&active().length<deploymentCap());
  const cls=up?'ready':maxed?'maxed':owned?'owned':'unowned',status=up?(`영입 시 ${up}성`):maxed?'3성 보유':`보유 ${o.units.length}명`;
  const dots=owned&&!maxed?`<span class="copy-dots" aria-hidden="true" title="${prog.goal}성 진행 ${prog.progress}/${prog.max}">${Array.from({length:3},(_,i)=>{const n=prog.max/3;return `<i class="${prog.progress>=(i+1)*n?'filled':up&&prog.progress<(i+1)*n&&prog.progress+1>=(i+1)*n?'next':''}"></i>`}).join('')}</span>`:'';
  const traits=p.traits.map((k,j)=>{const data=TEAMS[k]||ROLES[k]||STYLES[k];return `<span class="offer-trait ${j===0?'team-trait':''}" title="${esc(data.desc)}"><span class="offer-trait-icon" aria-hidden="true" style="--trait-color:${TEAMS[k]?.color||'#91abb6'}">${esc(data.icon)}</span><span class="offer-trait-label">${esc(data.name)}</span></span>`}).join('');
  const tip=`${p.name} · ${p.grade} · ${p.cost}G · OVR ${p.ovr} · 사거리 ${ABILITIES.RANGES[p.role]}칸 · ${ABILITIES.get(p).name} · ${ownedText(o)}${up?' · 영입 시 '+up+'성 자동 합성':''}${blocked?' · '+blocked:''}${blocked&&canDrag?' · 빈 전장으로 끌어서 영입 가능':''}`;
  return `<div class="offer-shell" data-offer-id="${esc(id)}"><button class="offer ${cls}" data-buy="${i}" style="--cost:${p.color}" ${canDrag?'draggable="false"':'disabled'} title="${esc(tip)}" aria-label="${esc(tip)}">
   <div class="offer-middle"><div class="portrait offer-portrait">${photoHTML(p,true)}</div><div class="offer-traits">${traits}</div>${owned?`<div class="offer-ownership ${cls}"><span>${up?'↑ ':maxed?'◆ ':'● '}${esc(status)}</span>${dots}</div>`:''}</div>
   <div class="offer-footer"><div class="offer-name">${id===favoriteId?'<span class="favorite-mark" title="내 선수">★</span>':''}${esc(p.name)}</div><div class="offer-price" aria-label="${p.cost}골드"><span class="offer-coin" aria-hidden="true">G</span><b>${p.cost}</b></div></div>
  </button><button class="offer-info ${scoutId===id&&scoutPinned?'active':''}" data-scout="${esc(id)}" title="${esc(p.name)} 상세 정보" aria-label="${esc(p.name)} 상세 정보">i</button></div>`;
 });
 // Preserve decoded images and in-flight requests across routine HUD changes.
 if(shop.children.length!==offers.length){
  shop.innerHTML=offers.join('');
 }else{
  offers.forEach((markup,i)=>{
   if(lastOffers[i]===markup)return;
   const old=shop.children[i],template=document.createElement('template');
   template.innerHTML=markup;
   const next=template.content.firstElementChild;
   const img=old.querySelector('img'),candidate=next.querySelector('img');
   if(!img||!candidate||old.dataset.offerId!==next.dataset.offerId||img.getAttribute('src')!==candidate.getAttribute('src')){
    old.replaceWith(next);return;
   }
   const button=old.querySelector('[data-buy]'),fresh=next.querySelector('[data-buy]');
   button.className=fresh.className;button.disabled=fresh.disabled;
   button.title=fresh.title;button.setAttribute('aria-label',fresh.title);
   button.querySelector('.offer-ownership')?.remove();
   const badge=fresh.querySelector('.offer-ownership');
   if(badge)button.querySelector('.offer-middle').append(badge);
   button.querySelector('.offer-footer').replaceWith(fresh.querySelector('.offer-footer'));
  });
 }
 lastOffers=offers;
}
function renderTraits(){
 const d=counts(active()),keys=Object.keys(d).sort((a,b)=>tier(b,d[b])-tier(a,d[a])||d[b]-d[a]||traitName(a).localeCompare(traitName(b),'ko'));
 const activeNum=keys.filter(k=>tier(k,d[k])>0).length;
 $('traitCount').textContent=activeNum+' 활성';
 $('traits').innerHTML=keys.length?keys.map(k=>{
  const x=TEAMS[k]||ROLES[k]||STYLES[k],th=thresholds(k),n=d[k],t=tier(k,n),next=th.find(y=>y>n)||th.at(-1);
  const detail=traitName(k)+' · '+n+'명 · '+(t?t+'단계 활성':'미활성')+(n<next?' · 다음 단계 '+next+'명':'')+'\n'+x.desc;
  return `<div class="trait ${t?'on':''}" data-trait="${esc(k)}" data-tier="${t}" title="${esc(detail)}" aria-label="${esc(detail)}"><div class="ticon" style="--trait:${TEAMS[k]?.color||'#8aa0a8'}">${esc(x.icon)}</div><div><div class="tname">${esc(traitName(k))}</div><div class="trait-ladder">${th.map(y=>`<span class="trait-step ${n>=y?'met':y===next?'next':''}">${y}</span>`).join('<span class="trait-divider">›</span>')}</div></div><div class="trait-live-count">${n}<small>/${next}</small></div></div>`;
 }).join(''):'<div class="emptyhint">선수를 전장에 배치하면 시너지가 표시됩니다.</div>';
}
function renderStandings(){let list=[{name:'나 · 감독',hp:s.hp,wins:s.wins,me:true},...s.bots].sort((a,b)=>b.hp-a.hp||b.wins-a.wins);$('standings').innerHTML=list.map((b,i)=>`<div class="rankrow ${b.me?'me':''} ${b.hp<=0?'out':''} ${b.hp<35?'low':''}"><span class="ranknum">${String(i+1).padStart(2,'0')}</span><div><div class="ranklabel rankname"><span class="club-mark" style="--club:${b.me?'#d9bd82':TEAMS[b.club]?.color||'#7fa9b3'}">${b.me?'MY':esc(TEAMS[b.club]?.name||'AI')}</span><span>${b.me?'나':esc(b.name)}</span></div><div class="rankline"><i style="width:${Math.max(0,b.hp)}%"></i></div></div><span class="rhp">${Math.max(0,b.hp)}<span style="font-size:9px;color:#8ca3aa"> ♥</span></span>${s.opp===b?'<span class="rank-opp" title="이번 라운드 상대"></span>':''}</div>`).join('')}
function skillPanel(p){
 const a=ABILITIES.get(p);
 return `<div class="skill-panel ${a.signature?'signature':''}" style="--skill-color:${p.color}"><span class="skill-tag">${a.signature?'고유 스킬':'스킬'}</span><strong>${esc(a.name)}</strong><div class="skill-desc">${esc(a.desc)}</div><span class="skill-energy">에너지 100 · 능력치 및 시너지 적용</span></div>`;
}
function rangeRow(a){return `<div class="statrow range-stat"><span>기본 공격 사거리</span><b>${a.range}칸</b></div>`}
function renderScout(){let p=byId[scoutId];if(!p)return false;let o=ownership(p.id),up=upgradeAfterBuy(p.id),prog=progression(o),a=stats({id:p.id,star:1,items:[]},[...active(),{id:p.id,star:1,items:[]}],0),st=p.stats||{},actual=p.type==='투수'?`ERA ${st.ERA??'—'} · K ${st.K??'—'} · IP ${st.IP??'—'}`:`AVG ${st.Avg??'—'} · HR ${st.Hr??'—'} · RBI ${st.Rbi??'—'}`;let d=counts(active()),already=active().some(u=>u.id===p.id),preview=p.traits.map(k=>{let now=d[k]||0,next=now+(already?0:1),t=tier(k,now),n=tier(k,next);return `<div class="scout-trait ${n>t?'next':''}"><b>${esc(traitName(k))}</b><span>${now}${!already?' → '+next:''}${n>t?' · 발동 ↑':''}</span></div>`}).join('');let dots=Array.from({length:prog.max},(_,i)=>`<span class="${i<prog.progress?'done':i===prog.progress?'next':''}"></span>`).join('');$('detail').innerHTML=`<div class="scout-badge">${scoutPinned?'고정 선수 정보 · 다시 클릭해 해제':'상점 선수 미리보기'}</div><div class="detailtop"><div class="portrait" style="--cost:${p.color}">${photoHTML(p)}</div><div><div class="detname">${esc(p.name)}</div><div class="muted">${esc(p.teamLabel)} · ${p.pos} · OVR ${p.ovr}</div><div style="color:${p.color};font-size:11px;font-weight:850">${p.cost}G · ${p.grade}</div></div></div><div class="scout-box ${up?'ready':''}"><strong>${up?`↑ 영입 즉시 ${up}성 합성`:prog.complete?'3성 보유':`보유 ${o.units.length}명 · ${prog.goal}성 진행 ${prog.progress}/${prog.max}`}</strong><div>${ownedText(o)} · 전장 ${o.board} / 벤치 ${o.bench}</div><div class="scout-progress">${dots}</div>${up?'구입 후 자동으로 합성합니다.':prog.complete?'최고 등급 달성':`다음 승급까지 ${Math.max(0,prog.max-prog.progress)}장`}</div>${rangeRow(a)}${skillPanel(p)}<div class="statrow"><span>1성 전투 체력</span><b>${a.hp}</b></div><div class="statrow"><span>공격 / 방어</span><b>${a.atk} / ${a.armor}</b></div><div class="statrow"><span>60차 실제 기록</span></div><div class="muted" style="margin:5px 0">${esc(actual)}</div><div class="scout-preview" style="margin-top:8px">전장 투입 시 시너지 변화</div><div class="scout-traits">${preview}</div>${purchaseBlock(p.id)?`<div class="muted">영입 불가: ${esc(purchaseBlock(p.id))}</div>`:''}`;return true}
function showRightView(detail,heading='선수 상세'){
 $('rankPanel').hidden=detail;$('detailPanel').hidden=!detail;$('rightSidebar').dataset.view=detail?'detail':'rank';$('inspectHeading').textContent=heading;
}
function closeInspector(){detailUid=null;clearScout();renderDetail();applyHighlights();syncInspectMarker()}
function syncInspectMarker(){document.querySelectorAll('.token[data-unit]:not(.enemy-token)').forEach(el=>el.classList.toggle('inspected',Number(el.dataset.unit)===detailUid))}
function inspectUnit(uid){
 if(!s?.units.some(u=>u.uid===uid))return false;
 if(detailUid===uid){closeInspector();return true}
 clearScout();detailUid=uid;renderDetail();applyHighlights();syncInspectMarker();return true
}
function inspectTraits(p){return p.traits.map(k=>{let d=TEAMS[k]||ROLES[k]||STYLES[k];return '<span title="'+esc(d.desc)+'"><i>'+esc(d.icon)+'</i>'+esc(d.name)+'</span>'}).join('')}
function liveFighter(uid){return combat&&['battle','result'].includes(s.phase)?combat.fighters.find(f=>f.side===0&&f.uid===uid):null}
function updateInspectorVitals(){
 if(detailUid===null||$('detailPanel').hidden)return;
 const f=liveFighter(detailUid);if(!f||!$('inspectHp'))return;
 $('inspectHp').textContent=Math.max(0,Math.ceil(f.hp))+' / '+f.maxHP;$('inspectHpFill').style.width=clamp(f.hp/f.maxHP*100,0,100)+'%';
 $('inspectEnergy').textContent=Math.floor(clamp(f.mana,0,100))+' / 100';$('inspectEnergyFill').style.width=clamp(f.mana,0,100)+'%';
}
function renderDetail(){
 if(scoutPinned&&scoutId&&renderScout()){showRightView(true,'상점 선수 정보');syncInspectMarker();return}
 const u=s?.units.find(u=>u.uid===detailUid);
 if(!u){detailUid=null;showRightView(false);$('detail').innerHTML='';return}
 showRightView(true);
 const p=byId[u.id],group=u.slot.startsWith('board:')?active():[...active(),u],f=liveFighter(u.uid),a=f?.st||stats(u,group,0),st=p.stats||{},actual=p.type==='투수'?'ERA '+(st.ERA??'—')+' · K '+(st.K??'—')+' · IP '+(st.IP??'—'):'AVG '+(st.Avg??'—')+' · HR '+(st.Hr??'—')+' · RBI '+(st.Rbi??'—'),health=f?Math.max(0,Math.ceil(f.hp)):a.hp,max=f?.maxHP||a.hp,energy=f?clamp(f.mana,0,100):a.energy;
 const gear=Array.from({length:3},(_,i)=>{let item=ITEMBY[u.items[i]];return item?'<div class="inspect-item" title="'+esc(item.desc)+'"><b>'+item.icon+'</b><small>'+esc(item.name)+'</small></div>':'<div class="inspect-item empty">빈 슬롯</div>'}).join('');
 const grid=[['⚔','공격력',a.atk],['◈','방어력',a.armor],['↗','공격속도',a.as.toFixed(2)],['✦','치명타',Math.round(a.crit*100)+'%'],['➜','이동속도',a.ms.toFixed(2)],['⚡','에너지 획득','+'+Math.round(a.regen*100)+'%']].map(([icon,label,value])=>'<div class="inspect-stat" title="'+label+'"><span class="stat-symbol" aria-hidden="true">'+icon+'</span><small>'+label+'</small><b>'+value+'</b></div>').join('');
 $('detail').innerHTML='<div class="inspect-hero" style="--club:'+TEAMS[p.team].color+'"><div class="inspect-photo">'+photoHTML(p)+'</div><div class="inspect-star">'+'★'.repeat(u.star)+'</div><div class="inspect-traits">'+inspectTraits(p)+'</div></div><div class="inspect-id" style="--cost:'+p.color+'"><div><strong>'+esc(p.name)+'</strong><small>'+esc(p.teamLabel)+' · '+esc(p.pos)+' · OVR '+p.ovr+'</small></div><span class="inspect-price">'+p.cost+'G</span></div><div class="inspect-vital"><i id="inspectHpFill" style="width:'+clamp(health/max*100,0,100)+'%"></i><span aria-label="체력" id="inspectHp">'+health+' / '+max+'</span></div><div class="inspect-vital energy"><i id="inspectEnergyFill" style="width:'+energy+'%"></i><span aria-label="에너지" id="inspectEnergy">'+Math.floor(energy)+' / 100</span></div><div class="inspect-content">'+rangeRow(a)+skillPanel(p)+'<div class="inspect-section-label">장착 장비</div><div class="inspect-gear">'+gear+'</div><div class="inspect-section-label">전투 능력치</div><div class="inspect-stats">'+grid+'</div><div class="inspect-record"><div class="inspect-section-label">60차 실제 기록</div>'+esc(actual)+'<div class="unit-owned">'+esc(ownedText(ownership(u.id)))+' · 환산 '+ownership(u.id).total+'장'+(upgradeAfterBuy(u.id)?' · 영입 시 '+upgradeAfterBuy(u.id)+'성':'')+'</div></div></div>';
}
function renderLogs(){$('logs').innerHTML=logs.slice(0,12).map(l=>`<div class="logline ${l.type}">${esc(l.msg)}</div>`).join('')}
function renderItems(){
 const groups=new Map();
 s.inventory.forEach((id,index)=>{const g=groups.get(id);if(g)g.count++;else groups.set(id,{id,index,count:1})});
 const slots=[...groups.values()].map(({id,index,count})=>{
  const item=ITEMBY[id],tip=item.name+' · '+item.desc+(count>1?' · '+count+'개 보유':'')+' · 선수에게 끌어서 장착';
  return `<button class="item" data-item="${index}" data-gear-id="${esc(id)}" draggable="false" title="${esc(tip)}" aria-label="${esc(tip)}" ${s.phase!=='prep'?'disabled':''}><span class="ic" aria-hidden="true">${item.icon}</span>${count>1?`<span class="gear-stack">${count}</span>`:''}</button>`;
 });
 // Display ten positions, grouping identical gear without limiting the actual inventory.
 while(slots.length<10)slots.push('<span class="gear-empty" aria-hidden="true"></span>');
 $('inventory').innerHTML=slots.join('');
 $('gearCount').textContent=s.inventory.length;
 $('coachRail').hidden=!s.coaches.length;
 $('coachList').innerHTML=s.coaches.map(id=>{let c=COACHES.find(x=>x.id===id);return `<div class="coach-active" data-grade="${c.grade}" title="${esc(c.desc)}"><b>${c.icon} ${esc(c.name)}</b><div>${esc(c.desc)}</div></div>`}).join('');
}
function render(){renderGrid();updateBattleHUD();renderBench();renderShop();renderTraits();renderStandings();renderItems();renderDetail();renderLogs();$('gold').textContent=s.gold;$('levelText').textContent='Lv. '+s.level;$('xpText').textContent=s.level>=MAX_LEVEL?'MAX':s.xp+'/'+XP[s.level];$('xpBar').style.width=(s.level>=MAX_LEVEL?100:s.xp/XP[s.level]*100)+'%';$('stageID').textContent='ROUND '+roundLabel();$('phaseBadge').textContent=({prep:s.opp?.neutral?'중립전 준비':'배치 단계',battle:s.opp?.neutral?'중립 전투':'감독 전투',result:'결과',choice:roundInfo().kind==='draft'?'드래프트':'전술 선택',end:'종료'})[s.phase];$('phaseBadge').classList.toggle('battle',s.phase==='battle');paintPhaseClock();renderTimeline();$('ownCount').textContent=`${active().length}/${deploymentCap()}`;$('boardWatermark').hidden=s.phase!=='prep';$('boardWatermark').setAttribute('aria-label','현재 '+active().length+'명, 최대 '+deploymentCap()+'명 출전');$('ownPower').textContent='전력 '+power(active());$('enemyLabel').textContent=s.opp?.neutral?'중립전 · '+s.opp.name:roundInfo().kind==='draft'?'스카우트 드래프트':s.phase==='prep'?'상대 진영 · 전투 시작 시 공개':s.opp?`상대 · ${s.opp.name} · ${TEAMS[s.opp.club].name}`:'상대 없음';$('enemyStrength').textContent=s.opp&&(s.opp.neutral||s.phase!=='prep')?'전력 '+power(s.opp.roster,1):'';$('arena').classList.toggle('neutral-arena',!!s.opp?.neutral);$('income').textContent='다음 수입 +'+totalIncome()+'G';$('poolText').textContent=`60차 · ${PLAYERS.length}명`;$('rollBtn').disabled=s.phase!=='prep'||(s.gold<2&&!s.freeRoll);$('rollBtn').textContent=s.freeRoll?`↻ 새로고침 · 무료 ${s.freeRoll}`:'↻ 새로고침 · 2G';$('xpBtn').disabled=s.phase!=='prep'||s.gold<4||s.level>=MAX_LEVEL;$('lockBtn').disabled=s.phase!=='prep';$('lockBtn').classList.toggle('locked',s.lock);$('lockBtn').textContent=s.lock?'고정 중':'상점 고정';$('sellBtn').disabled=s.phase!=='prep'||!s.selected;$('sellBtn').textContent=s.selected?`판매 · ${sellVal(s.units.find(u=>u.uid===s.selected)||{id:PLAYERS[0].id,star:1})}G`:'선택 선수 판매';$('boardHint').textContent=s.phase==='prep'?(s.selected?(s.units.find(u=>u.uid===s.selected)?.slot.startsWith('board:')?'강조된 칸: 기본 공격 사거리 · 빈 칸 클릭으로 이동':'빈 칸 클릭 또는 드래그하여 배치'):(autoDeploymentCount()>0?'시간 종료 시 벤치 '+autoDeploymentCount()+'명 자동 출전':active().length?'선수 선택 후 배치':'상점 카드를 끌어 직접 배치')):s.phase==='result'?'전투 종료':'자동 전투 진행';for(let btn of $('speedButtons').children)btn.classList.toggle('on',Number(btn.dataset.speed)===s.speed);renderEconomy();fitTokens();applyHighlights();syncFusionHidden()}
// === RKBO promotion: collect, converge, burst and reveal ===
const fusionCanvas=$('fusionCanvas'),fusionCtx=fusionCanvas.getContext('2d');
function rectSnapshot(el){if(!el)return null;let r=el.getBoundingClientRect();if(!r.width||!r.height)return null;return{x:r.left+r.width/2+scrollX,y:r.top+r.height/2+scrollY,r:Math.max(12,Math.min(r.width,r.height)*.49)}}
function tokenSnapshot(uid){return rectSnapshot(document.querySelector('.token[data-unit="'+uid+'"]:not(.enemy-token)'))}
function slotSnapshot(slot){let r=rectSnapshot(document.querySelector('[data-slot="'+slot+'"]'));return r?{...r,r:Math.min(27,r.r*.72)}:null}
function syncFusionHidden(){document.querySelectorAll('.token[data-unit]').forEach(el=>el.classList.toggle('fusion-hidden',fusionHidden.has(Number(el.dataset.unit))))}
function clearFusion(){cancelAnimationFrame(fusionRaf);fusionRaf=0;fusionRuns=[];fusionHidden.clear();fusionCanvas.classList.remove('show');fusionCtx.clearRect(0,0,fusionCanvas.width,fusionCanvas.height);syncFusionHidden()}
function resizeFusionCanvas(){let dpr=Math.min(2,devicePixelRatio||1),w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);if(fusionCanvas.width!==w||fusionCanvas.height!==h){fusionCanvas.width=w;fusionCanvas.height=h}fusionCtx.setTransform(dpr,0,0,dpr,0,0)}
function promotionAudio(star){if(!soundOn)return;try{if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume();let t=audioCtx.currentTime;let notes=star===3?[392,587,784,1175]:[440,660,880];notes.forEach((f,i)=>{let o=audioCtx.createOscillator(),g=audioCtx.createGain(),a=t+i*.095;o.type='sine';o.frequency.setValueAtTime(f,a);g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.045,a+.025);g.gain.exponentialRampToValueAtTime(.0001,a+.26);o.connect(g);g.connect(audioCtx.destination);o.start(a);o.stop(a+.29)});let o=audioCtx.createOscillator(),g=audioCtx.createGain(),a=t+.49;o.type='triangle';o.frequency.setValueAtTime(star===3?1160:880,a);o.frequency.exponentialRampToValueAtTime(star===3?510:370,a+.23);g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(.065,a+.018);g.gain.exponentialRampToValueAtTime(.0001,a+.3);o.connect(g);g.connect(audioCtx.destination);o.start(a);o.stop(a+.33)}catch{}}
const fuseClamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),fuseEase=x=>x*x*(3-2*x),fuseOut=x=>1-Math.pow(1-x,3);
function fxy(o){return{x:o.x-scrollX,y:o.y-scrollY,r:o.r}}
function fuseDestination(event){return fxy(tokenSnapshot(event.uid)||event.dest||event.from.find(Boolean)||{x:innerWidth/2+scrollX,y:innerHeight/2+scrollY,r:23})}
function glowDot(x,y,r,color,a){let c=fusionCtx;c.save();c.globalAlpha=fuseClamp(a);c.fillStyle=color;c.shadowColor=color;c.shadowBlur=r*2;c.beginPath();c.arc(x,y,Math.max(.2,r),0,2*Math.PI);c.fill();c.restore()}
function fuseCircle(x,y,r,stroke,alpha=1,width=2){let c=fusionCtx;c.save();c.strokeStyle=stroke;c.globalAlpha=fuseClamp(alpha);c.lineWidth=width;c.shadowColor=stroke;c.shadowBlur=13;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.stroke();c.restore()}
function fuseToken(p,x,y,r,star,color,alpha=1,flash=0){let c=fusionCtx;if(!Number.isFinite(x+y+r)||r<2)return;c.save();c.globalAlpha=alpha;c.shadowColor=color;c.shadowBlur=13+flash*20;c.fillStyle='#172b2b';c.strokeStyle=color;c.lineWidth=3+flash*2;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();c.stroke();c.shadowBlur=0;c.save();c.beginPath();c.arc(x,y,r-2,0,Math.PI*2);c.clip();c.fillStyle='#2b4442';c.fillRect(x-r,y-r,r*2,r*2);let im=getImg(p);if(im&&im.complete&&im.naturalWidth){let k=Math.max(r*2/im.naturalWidth,r*2/im.naturalHeight),w=im.naturalWidth*k,h=im.naturalHeight*k;c.drawImage(im,x-w/2,y-r-(h-r*2)*.18,w,h)}else{c.fillStyle='#ecfff5';c.textAlign='center';c.textBaseline='middle';c.font='800 '+Math.max(10,r*.47)+'px system-ui';c.fillText(p.name.slice(0,4),x,y)}if(flash>0){c.fillStyle='rgba(255,247,212,'+Math.min(.55,flash*.45)+')';c.fillRect(x-r,y-r,r*2,r*2)}c.restore();c.textAlign='center';c.textBaseline='middle';c.fillStyle=star===3?'#eff5ff':'#ffe8a3';c.font='900 '+Math.max(11,r*.55)+'px system-ui';c.shadowColor='#10191a';c.shadowBlur=5;c.fillText('★'.repeat(star),x,y-r-9);c.restore()}
function drawFusionStage(e,elapsed){let c=fusionCtx,p=byId[e.id],dest=fuseDestination(e),color=e.star===3?'#9cefff':'#ffd679',color2=e.star===3?'#f7bbff':'#fff4c1',impact=e.star===3?620:540,duration=e.star===3?1320:1100,reduced=matchMedia('(prefers-reduced-motion:reduce)').matches,phase=fuseClamp(elapsed/impact);if(elapsed<impact){let travel=fuseEase(fuseClamp((phase-.19)/.81));for(let i=0;i<3;i++){let f=fxy(e.from[i]||e.dest||{x:dest.x+scrollX,y:dest.y+scrollY,r:dest.r}),dx=dest.x-f.x,dy=dest.y-f.y,len=Math.hypot(dx,dy),lane=(i===1?-1:1)*Math.min(65,len*.18),nx=len?-dy/len:0,ny=len?dx/len:0;let arc=Math.sin(Math.PI*travel)*(i===0?0:lane),x=f.x+dx*travel+nx*arc,y=f.y+dy*travel+ny*arc;let rr=f.r*(.98+.21*Math.sin(Math.PI*phase))*(1-.12*travel);if(reduced){x=dest.x;y=dest.y;rr=dest.r}let trailAlpha=fuseClamp((phase-.15)*1.8);if(!reduced&&len>4){for(let j=1;j<=8;j++){let t=fuseClamp(travel-j*.035),z=Math.sin(Math.PI*t)*(i===0?0:lane),tx=f.x+dx*t+nx*z,ty=f.y+dy*t+ny*z;glowDot(tx,ty,3.4-j*.29,color,trailAlpha*(1-j/9)*.68)}c.save();c.globalAlpha=trailAlpha*.76;c.strokeStyle=color;c.lineWidth=2.5;c.shadowColor=color;c.shadowBlur=12;c.beginPath();c.moveTo(f.x,f.y);c.quadraticCurveTo(f.x+dx*.5+nx*lane,f.y+dy*.5+ny*lane,x,y);c.stroke();c.restore()}let pre=Math.sin(Math.PI*fuseClamp(phase/.35));fuseCircle(x,y,rr+5+4*pre,color,.34+.45*phase,2.3);fuseToken(p,x,y,rr,e.star-1,color,1,.20+phase*.45);for(let k=0;k<4;k++){let angle=k*Math.PI/2+elapsed*.009+i;glowDot(x+Math.cos(angle)*(rr+6),y+Math.sin(angle)*(rr+6),1.8,color2,.65)}}return}
let q=fuseClamp((elapsed-impact)/(duration-impact)),r0=dest.r,burst=fuseOut(q),a=1-q,rr=r0*(1+.29*Math.exp(-7*q)*Math.sin(q*10+.8));c.save();let grd=c.createRadialGradient(dest.x,dest.y,0,dest.x,dest.y,r0*3.6+18);grd.addColorStop(0,'rgba(255,250,222,'+Math.max(0,.86*(1-q*2.6))+')');grd.addColorStop(.24,'rgba('+(e.star===3?'154,229,255':'255,210,113')+','+.46*a+')');grd.addColorStop(1,'rgba(255,221,130,0)');c.fillStyle=grd;c.beginPath();c.arc(dest.x,dest.y,r0*3.6+18,0,Math.PI*2);c.fill();c.restore();
for(let j=0;j<3;j++)if(q>j*.055){let v=fuseClamp((q-j*.055)/(.9-j*.08));fuseCircle(dest.x,dest.y,r0*(1.04+fuseOut(v)*(2.65-j*.38)),j===1?color2:color,(1-v)*(.92-j*.17),j===0?3.4:1.7)}
if(!reduced){let n=e.star===3?38:24;for(let k=0;k<n;k++){let theta=(k/n)*Math.PI*2+k*.39,rad=r0*(.6+burst*(2.15+((k*13)%9)*.18)),x=dest.x+Math.cos(theta)*rad,y=dest.y+Math.sin(theta)*rad,sparkle=.64+.36*Math.sin(k*9.1+q*12),aa=Math.max(0,a*1.25)*sparkle;glowDot(x,y,(k%4===0?3:1.5)*(1-q*.45),k%3?color:color2,aa);if(k%4===0){c.save();c.globalAlpha=fuseClamp(aa);c.strokeStyle=color2;c.lineWidth=1.4;c.beginPath();c.moveTo(x-5*a,y);c.lineTo(x+5*a,y);c.moveTo(x,y-5*a);c.lineTo(x,y+5*a);c.stroke();c.restore()}}}
fuseToken(p,dest.x,dest.y,rr,e.star,color,1,Math.max(0,1-q*3));c.save();c.globalAlpha=Math.min(1,(1-q)*2.7);c.textAlign='center';c.textBaseline='middle';c.font='1000 '+(e.star===3?22:19)+'px system-ui';c.lineWidth=4;c.strokeStyle='#17262a';let label=e.star+'성 승급!',yy=dest.y-r0-27-9*q;c.strokeText(label,dest.x,yy);c.fillStyle=color2;c.shadowColor=color;c.shadowBlur=9;c.fillText(label,dest.x,yy);c.restore()}
function playFusion(events){const triple=events?.find(e=>e.star===3);if(triple)playSpotlight(byId[triple.id],'★ ★ ★','3성 승급');let now=performance.now();if(!events?.length)return;let seq=events.map(e=>({...e,duration:e.star===3?1320:1100,started:false}));let end=seq.reduce((n,e)=>n+e.duration,0);fusionRuns.push({serial:++fusionSerial,events:seq,start:now,end});for(let e of seq)if(s.units.some(u=>u.uid===e.uid))fusionHidden.add(e.uid);syncFusionHidden();fusionCanvas.classList.add('show');if(!fusionRaf)fusionRaf=requestAnimationFrame(fusionLoop)}
function fusionLoop(ts){resizeFusionCanvas();fusionCtx.clearRect(0,0,innerWidth,innerHeight);let done=[];for(let run of fusionRuns){let t=ts-run.start,offset=0,stage=null;for(let e of run.events){if(t<offset+e.duration){stage=e;break}offset+=e.duration}if(!stage){done.push(run);continue}if(!stage.started){stage.started=true;promotionAudio(stage.star)}drawFusionStage(stage,Math.max(0,t-offset))}
for(let run of done){fusionRuns=fusionRuns.filter(x=>x!==run);for(let e of run.events){if(!fusionRuns.some(r=>r.events.some(k=>k.uid===e.uid)))fusionHidden.delete(e.uid);let el=document.querySelector('.token[data-unit="'+e.uid+'"]:not(.enemy-token)');if(el&&!fusionHidden.has(e.uid)){el.classList.remove('fusion-hidden');el.classList.add('fusion-reveal');setTimeout(()=>el.classList.remove('fusion-reveal'),500)}}let last=run.events.at(-1);toast(byId[last.id].name+' '+'★'.repeat(last.star)+' 합성!')}
if(fusionRuns.length){fusionRaf=requestAnimationFrame(fusionLoop)}else{fusionCanvas.classList.remove('show');fusionRaf=0}syncFusionHidden()}

// === Original RKBO rink / combat presentation ===
// Simulation advances in game time; visual effects run in wall-clock time.
const cvs=$('battleCanvas'),ctx=cvs.getContext('2d');
let W=960,H=420,CW=1,CH=1,BX=0,BY=0,DPR=1;
const boardX=x=>BX+x*CW,boardY=y=>BY+y*CH;
const reduceFX=matchMedia('(prefers-reduced-motion: reduce)');
const TEAMFX=['#72eacb','#ff927b'];
const nowFX=()=>performance.now();
function sizeCanvas(){
 const a=$('arena');W=Math.max(1,a.clientWidth);H=Math.max(1,a.clientHeight);const l=BOARD.layout(W,H);CW=l.tileW;CH=l.tileH;BX=l.left;BY=l.top;
 DPR=Math.min(2,devicePixelRatio||1);cvs.width=Math.round(W*DPR);cvs.height=Math.round(H*DPR);
 ctx.setTransform(DPR,0,0,DPR,0,0);
}
function makeFighter(u,side,idx){
 let p=byId[u.id],group=side===0?active():s.opp.roster,st=stats(u,group,side),{x,y}=BOARD.center(idx);
 return {...u,p,side,x,y,hp:st.hp,maxHP:st.hp,damageTaken:0,swings:0,shield:Math.round(st.hp*(st.shield||0)),st,mana:st.energy,cool:.3+Math.random()*.6,alive:true,damageDone:0,
  hpShown:st.hp,hitAt:-9999,castAt:-9999,attackAt:-9999,deadAt:-9999,dirX:0,dirY:0,recoilX:0,recoilY:0,healingDone:0,conditions:{},stunUntil:0}
}
function startFight(){
 if(s.phase!=='prep')return;
 if($('dugout').open)$('dugout').close();phaseClock.clear();clearDrag();clearFusion();clearScout();$('overlay').classList.remove('show');if(!s.opp){finishGame();return}const deployed=autoDeploy();if(deployed.length){log('자동 출전 '+deployed.length+'명 · '+deployed.map(unitName).join(', '),'good');toast('벤치 선수 '+deployed.length+'명 자동 출전')}if(!active().length)log('보유 선수가 없어 빈 전장으로 전투합니다.','bad');if(audioCtx?.state==='suspended')audioCtx.resume();
 s.selected=null;s.phase='battle';
 let fighters=[...active().map(u=>makeFighter(u,0,Number(u.slot.split(':')[1])+BOARD.SIDE_CELLS)),...botPositions(s.opp.roster).map(({u,idx})=>makeFighter(u,1,idx))];
 for(let f of fighters)getImg(f.p);
 let now=nowFX();combat={fighters,time:0,vfx:[],texts:[],shake:0,shakeAt:0,freeze:0,lastSound:0,lastSkillSound:0,ended:false,begin:now+(reduceFX.matches?120:760),created:now,endAt:0,paintAt:now,frame:0};
 lastTs=0;cancelAnimationFrame(frameId);$('resultbox').classList.remove('show');render();sizeCanvas();updateBattleHUD();drawBattle();frameId=requestAnimationFrame(loop);log(`${roundLabel()} · ${s.opp.name} 전투 시작`);combatSfx('start');
}
function distance(a,b){return BOARD.hexDistance(a,b)}
function chooseTarget(f){let enemies=combat.fighters.filter(x=>x.alive&&x.side!==f.side);return enemies.sort((a,b)=>distance(f,a)-distance(f,b)||a.uid-b.uid)[0]||null}
function addFX(e){if(!combat)return;combat.vfx.push({...e,born:e.born??nowFX()});if(combat.vfx.length>140)combat.vfx.splice(0,combat.vfx.length-140)}
function shakeFX(amount){if(reduceFX.matches)return;combat.shake=Math.max(amount,combat.shake*.7);combat.shakeAt=nowFX()}
function strikeMode(f,skill){
 if(!skill)return ['C','IF','DH'].includes(f.p.role)?'swing':'ball';
 return {SP:'pitch',RP:'barrage',CP:'finish',IF:'sweep',OF:'drive',DH:'homer',C:'heal'}[f.p.role]||'swing';
}
function fxLine(f,t,color,skill=false){
 const dx=(t.x-f.x)*CW,dy=(t.y-f.y)*CH,len=Math.hypot(dx,dy)||1,kind=strikeMode(f,skill),now=nowFX();
 f.attackAt=now;f.dirX=dx/len;f.dirY=dy/len;if(skill)f.castAt=now;
 addFX({kind:'strike',mode:kind,role:f.p.role,x:f.x,y:f.y,bx:t.x,by:t.y,color:skill?({SP:'#82ddff',RP:'#9db8ff',CP:'#ff8f78',IF:'#ffce78',OF:'#8de5ff',DH:'#ffbd5e'}[f.p.role]||color):color,skill,dur:skill?430:220});
}
function impactFX(f,t,skill,crit){
 const now=nowFX(),dx=(t.x-f.x)*CW,dy=(t.y-f.y)*CH,l=Math.hypot(dx,dy)||1;
 const color=skill?({SP:'#8fdfff',RP:'#a5c2ff',CP:'#ff947b',IF:'#ffd185',OF:'#90e7ff',DH:'#ffbd64'}[f.p.role]||'#ffe0a0'):crit?'#ffe5a0':TEAMFX[f.side];
 t.hitAt=now+42;t.recoilX=dx/l;t.recoilY=dy/l;t.heavyHit=skill||crit;
 const heavy=skill||crit,seed=Math.random()*6.28;
 addFX({kind:'impact',x:t.x,y:t.y,color,heavy,skill,dur:skill?490:crit?370:240,seed,born:now+42});
 if(heavy)shakeFX(skill?5.6:3.6);
}
function floatText(f,txt,color,big=false,kind='damage'){
 if(!combat)return;
 let now=nowFX(),near=combat.texts.filter(e=>e.uid===f.uid&&e.side===f.side&&now-e.born<210&&e.kind===kind).length;
 combat.texts.push({uid:f.uid,side:f.side,x:f.x,y:f.y,text:txt,color,big,kind,slot:near%3,born:now+(kind==='damage'?45:0),dur:kind==='skill'?900:big?760:590});
 if(combat.texts.length>88)combat.texts.splice(0,combat.texts.length-88);
}
function healFX(f,t){
 f.castAt=nowFX();addFX({kind:'heal',x:t.x,y:t.y,bx:f.x,by:f.y,color:'#89f6b5',dur:720});
}
function deathFX(f){
 f.deadAt=nowFX()+45;addFX({kind:'out',x:f.x,y:f.y,color:TEAMFX[f.side],dur:650,born:f.deadAt,seed:Math.random()*6.28});shakeFX(3.6);
}
// Layered original synthesized sounds, no outside audio asset.
let fxNoise=null;
function combatSfx(kind,role='IF'){
 if(!soundOn)return;try{
  if(!audioCtx)audioCtx=new(window.AudioContext||window.webkitAudioContext)();
  if(audioCtx.state==='suspended')audioCtx.resume();
  const a=audioCtx,t=a.currentTime;
  if(!fxNoise||fxNoise.sampleRate!==a.sampleRate){fxNoise=a.createBuffer(1,Math.floor(a.sampleRate*.32),a.sampleRate);let d=fxNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  function tone(f1,f2,delay,dur,amp,wave='sine'){
   let o=a.createOscillator(),g=a.createGain(),st=t+delay;o.type=wave;o.frequency.setValueAtTime(f1,st);o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),st+dur);g.gain.setValueAtTime(.0001,st);g.gain.exponentialRampToValueAtTime(Math.max(.0002,amp),st+.009);g.gain.exponentialRampToValueAtTime(.0001,st+dur);o.connect(g);g.connect(a.destination);o.start(st);o.stop(st+dur+.015)
  }
  function noise(freq,dur,amp,delay=0){
   let o=a.createBufferSource(),g=a.createGain(),b=a.createBiquadFilter(),st=t+delay;o.buffer=fxNoise;b.type='bandpass';b.frequency.setValueAtTime(freq,st);b.frequency.exponentialRampToValueAtTime(freq*.55,st+dur);b.Q.value=.85;g.gain.setValueAtTime(.0001,st);g.gain.exponentialRampToValueAtTime(amp,st+.009);g.gain.exponentialRampToValueAtTime(.0001,st+dur);o.connect(b);b.connect(g);g.connect(a.destination);o.start(st);o.stop(st+dur+.012)
  }
  if(kind==='start'){tone(311,311,0,.14,.045,'triangle');tone(466,466,.13,.17,.045,'triangle');tone(622,622,.27,.20,.06,'triangle');return}
  if(kind==='win'){[392,494,587,784].forEach((f,i)=>tone(f,f,i*.09,.36,.045,'triangle'));return}
  if(kind==='loss'){tone(293,220,0,.28,.045,'triangle');tone(196,147,.14,.45,.04);return}
  if(kind==='heal'){tone(660,880,0,.24,.038);tone(880,1174,.10,.26,.034);return}
  if(kind==='skill'){noise(1050,.16,.08);tone(184,53,.018,.23,.095,'triangle');tone(role==='SP'||role==='OF'?950:390,150,0,.15,.054,'triangle');noise(2700,.10,.05,.04);return}
  if(kind==='crit'){noise(2400,.12,.09);tone(168,48,0,.16,.08,'triangle');return}
  const ranged=['SP','RP','CP','OF'].includes(role);
  noise(ranged?1800:850,ranged?.065:.09,.046);tone(ranged?270:125,ranged?100:55,0,.085,.034,'triangle');
 }catch{}
}
// Drawing helpers: all coordinates are actual CSS pixels, scaled to DPR.
function ring(x,y,r,color,alpha,width=1,start=0,end=Math.PI*2){
 if(r<=0||alpha<=0)return;ctx.save();ctx.globalAlpha=clamp(alpha,0,1);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke();ctx.restore();
}
function halo(x,y,r,color,a){
 if(r<=0||a<=0)return;ctx.save();ctx.globalAlpha=clamp(a,0,1);let g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
}
function line(ax,ay,bx,by,color,width,a=1){
 ctx.save();ctx.globalAlpha=clamp(a,0,1);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.restore();
}
function fighterRadius(f){return Math.max(9,Math.min(51+f.star*2,CH*.43,CW*.40))}
function drawGroundFX(e,p){
 let x=boardX(e.x),y=boardY(e.y),fade=1-p,sc=Math.max(.62,Math.min(1.5,CH/70)),col=e.color;
 if(e.kind==='signature'){
  const n=4+e.seed%5,r=sc*(20+58*(e.support?fade:1-fade*fade)),turn=(e.seed%360)*Math.PI/180+(e.seed&1?1:-1)*p;
  for(let i=0;i<n;i++){
   const a=turn+i*2*Math.PI/n,dx=Math.cos(a)*r,dy=.64*Math.sin(a)*r;
   line(x+dx*.45,y+dy*.45,x+dx,y+dy,col,4*sc,fade);
   line(x+dx*.7,y+dy*.7,x+dx,y+dy,'#fff4ce',1.5*sc,fade);
   ring(x+dx,y+dy,3*sc,'#fff4ce',fade,2);
  }
 }
 if(e.kind==='heal'){
  halo(x,y,55*sc,col,.16*fade);ring(x,y,(15+35*p)*sc,col,.85*fade,2.5);ring(x,y,(21+39*p)*sc,'#dcffdd',.5*fade,1.2);
  for(let i=0;i<6;i++){let a=i*Math.PI/3+p*1.3,xx=x+Math.cos(a)*24*sc,yy=y+Math.sin(a)*14*sc-34*p*sc;line(xx-3,yy,xx+3,yy,col,1.6,fade);line(xx,yy-3,xx,yy+3,col,1.6,fade)}
  if(e.bx!==e.x||e.by!==e.y)line(boardX(e.bx),boardY(e.by),x,y,col,2,fade*.36);
 }
 if(e.kind==='impact'&&e.heavy){
  halo(x,y,(e.skill?62:42)*sc,col,.23*fade);ring(x,y,(8+(e.skill?53:36)*p)*sc,col,.72*fade,2.5*sc);
  ring(x,y,(12+55*p)*sc,'#fff3cf',.35*fade,1.1);
 }
 if(e.kind==='out'){halo(x,y,43*sc,col,.18*fade);ring(x,y,(16+38*p)*sc,col,.7*fade,2);ring(x,y,(10+22*p)*sc,'#c5d7d1',.45*fade,1)}
}
function baseball(x,y,r,color,opacity){
 ctx.save();ctx.globalAlpha=opacity;ctx.fillStyle='#fff8e5';ctx.shadowColor=color;ctx.shadowBlur=r*2;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
 if(r>2.4){ctx.strokeStyle='#b9584b';ctx.lineWidth=Math.max(.7,r*.24);for(let d of [-1,1]){ctx.beginPath();ctx.arc(x+d*r*.84,y,r*.67,d===1?1.92:-1.2,d===1?4.35:1.2);ctx.stroke()}}
 ctx.restore();
}
function drawStrike(e,p){
 const ax=boardX(e.x),ay=boardY(e.y),bx=boardX(e.bx),by=boardY(e.by),dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1,ang=Math.atan2(dy,dx),fade=1-p,col=e.color;
 const sc=Math.max(.65,Math.min(1.55,CH/70)),swift=Math.min(1,p*(e.skill?3.2:3.8));
 if(['swing','sweep','homer'].includes(e.mode)){
  const rr=(e.mode==='sweep'?46:e.mode==='homer'?43:27)*sc,xx=bx-dx/len*rr*.2,yy=by-dy/len*rr*.2;
  ctx.save();ctx.translate(xx,yy);ctx.rotate(ang);ctx.globalAlpha=fade;let start=-1.0+p*.9,end=start+(e.skill?2.2:1.35);
  ctx.strokeStyle=col;ctx.shadowColor=col;ctx.shadowBlur=e.skill?11:4;ctx.lineWidth=(e.skill?8:3.3)*sc*(.5+fade*.5);ctx.beginPath();ctx.ellipse(-rr*.42,0,rr,rr*.78,0,start,end);ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle='#fff6d6';ctx.lineWidth=(e.skill?2.3:1.1)*sc;ctx.stroke();ctx.restore();
  if(e.mode==='homer'){line(bx-dx/len*30*sc,by-dy/len*30*sc,bx+dx/len*30*sc,by+dy/len*30*sc,col,7*sc,fade*.6)}
  return;
 }
 const n=e.mode==='barrage'?3:1;
 for(let k=0;k<n;k++){
  let v=clamp(swift-k*.19,0,1),back=Math.max(0,v-(e.skill?.58:.38)),offset=(k-(n-1)/2)*5*sc,qx=ax+dx*v+Math.cos(ang+Math.PI/2)*offset,qy=ay+dy*v+Math.sin(ang+Math.PI/2)*offset;
  const bend=reduceFX.matches?0:Math.min(CH*.29,len*.1)*(k%2?-1:1);
  qy-=Math.sin(v*Math.PI)*bend;
  let sx=ax+dx*back,sy=ay+dy*back-Math.sin(back*Math.PI)*bend;line(sx,sy,qx,qy,col,(e.skill?8:3.5)*sc,fade*.27);line(sx,sy,qx,qy,col,(e.skill?3.5:1.9)*sc,fade*.9);
  if(v>0)baseball(qx,qy,(e.skill?4.6:3)*sc,col,fade);
 }
 if(e.mode==='finish'||e.mode==='drive'){line(ax,ay,bx,by,col,11*sc,fade*.14);line(ax,ay,bx,by,'#fff4d2',2*sc,fade*.58)}
}
function drawUnit(f,now,paintDt){
 const r0=fighterRadius(f)*(f.p.boss?1.18:1),age=now-f.deadAt,dying=!f.alive;
 if(dying&&age>620)return;
 const out=dying?clamp(age/620,0,1):0,atk=clamp((now-f.attackAt)/235,0,1),hit=clamp((now-f.hitAt)/225,0,1);
 const l=(now>=f.attackAt&&atk<1?Math.sin(atk*Math.PI)*r0*.33:0),recoil=(now>=f.hitAt&&hit<1?Math.sin(hit*Math.PI)*r0*(f.heavyHit?.26:.13):0);
 const x=boardX(f.x)+f.dirX*l+f.recoilX*recoil,y=boardY(f.y)+f.dirY*l+f.recoilY*recoil,r=r0*(1-out*.35)*(1+(now-f.castAt<240?Math.sin(clamp((now-f.castAt)/240,0,1)*Math.PI)*.08:0)),col=TEAMFX[f.side],isMobile=W<440;
 if(f.side===0&&f.uid===detailUid){ctx.save();ctx.strokeStyle='#ffe9a7';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(x,y,r+6,0,Math.PI*2);ctx.stroke();ctx.restore()}
 const alpha=1-out,flash=now>=f.hitAt&&now-f.hitAt<110?(1-(now-f.hitAt)/110)*.45:0;
 f.hpShown+=(f.hp-f.hpShown)*Math.min(1,paintDt*13);
 ctx.save();ctx.globalAlpha=alpha;
 // Elliptical contact shadow and beveled side wall ground the photo chip.
 ctx.fillStyle='#031219a8';ctx.beginPath();ctx.ellipse(x+2,y+r*.78,r*1.12,r*.34,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#0a1720';ctx.beginPath();ctx.arc(x,y+3,r+2,0,Math.PI*2);ctx.fill();
 let metallic=ctx.createLinearGradient(x-r,y-r,x+r,y+r);metallic.addColorStop(0,'#d5e8df');metallic.addColorStop(.25,col);metallic.addColorStop(.63,'#283f47');metallic.addColorStop(1,col);
 ctx.fillStyle=metallic;ctx.beginPath();ctx.arc(x,y,r+2,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.beginPath();ctx.arc(x,y,Math.max(1,r-.7),0,Math.PI*2);ctx.clip();
 ctx.fillStyle=f.p.neutral?f.p.color:TEAMS[f.p.team].color;ctx.fillRect(x-r,y-r,r*2,r*2);const im=getImg(f.p);
 if(im&&im.complete&&im.naturalWidth){let sc=Math.max(r*2/im.naturalWidth,r*2/im.naturalHeight),iw=im.naturalWidth*sc,ih=im.naturalHeight*sc;ctx.drawImage(im,x-iw/2,y-r-(ih-r*2)*.18,iw,ih)}
 else{ctx.fillStyle='#dceae6';ctx.font='800 '+Math.max(8,r*.54)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(f.p.name.slice(0,5),x,y)}
 let vignette=ctx.createRadialGradient(x,y-r*.2,r*.2,x,y,r);vignette.addColorStop(0,'transparent');vignette.addColorStop(1,'#06161f60');ctx.fillStyle=vignette;ctx.fillRect(x-r,y-r,r*2,r*2);
 if(flash){ctx.fillStyle='rgba(255,246,211,'+flash+')';ctx.fillRect(x-r,y-r,2*r,2*r)}
 if(dying){ctx.fillStyle='rgba(11,18,24,'+out*.65+')';ctx.fillRect(x-r,y-r,2*r,2*r)}
 ctx.restore();
 if(flash)ring(x,y,r+2,'#fff8cc',flash*2,2.5);
 if(!dying){
  const energy=f.mana/100,cast=now-f.castAt;
  if(energy>=.99){ring(x,y,r+4,'#aeeeff',.95,2.5);halo(x,y,r*1.65,'#75d4fb',.12)}
  else if(cast>=0&&cast<500){ring(x,y,r+4+cast/22,'#d9f8ff',.8*(1-cast/500),2)}
  if(f.shield>0)ring(x,y,r+5,'#b6f4ff',.8,2,0.2,Math.PI*1.75);
  const ww=r*2.12,flip=y-r<21,hpY=flip?y+r+5:y-r-8,bh=isMobile?3:4.8;
  ctx.fillStyle='#07131b';ctx.fillRect(x-ww/2-1,hpY-1,ww+2,bh+2);
  ctx.fillStyle='#5b3f36';ctx.fillRect(x-ww/2,hpY,ww*clamp(f.hpShown/f.maxHP,0,1),bh);
  let hg=ctx.createLinearGradient(x,hpY,x,hpY+bh);hg.addColorStop(0,f.side===0?'#b2ffcf':'#ffc6a7');hg.addColorStop(1,f.side===0?'#42b98f':'#d85854');ctx.fillStyle=hg;ctx.fillRect(x-ww/2,hpY,ww*clamp(f.hp/f.maxHP,0,1),bh);
  ctx.fillStyle='#203542';ctx.fillRect(x-ww/2,hpY+bh+1,ww,2.5);ctx.fillStyle=energy>=1?'#d0f7ff':'#68c5ef';ctx.fillRect(x-ww/2,hpY+bh+1,ww*energy,2.5);
  if(f.shield>0){ctx.fillStyle='#aeebef';ctx.fillRect(x-ww/2,hpY-3,ww*clamp(f.shield/f.maxHP,0,1),2)}
  ctx.textAlign='center';ctx.textBaseline='bottom';ctx.font='900 '+(isMobile?9:Math.max(10,Math.min(13,r*.48)))+'px system-ui';ctx.fillStyle=f.star===3?'#d0ecff':'#ffe19c';ctx.shadowColor='#0a131a';ctx.shadowBlur=3;ctx.fillText(f.p.neutral?(f.p.boss?'BOSS':'◆'):'★'.repeat(f.star),x,flip?Math.max(13,y-r+10):hpY-2);ctx.shadowBlur=0;
  ctx.font='750 '+(isMobile?8:Math.max(9,Math.min(12,r*.47)))+'px system-ui';ctx.textBaseline='top';ctx.lineWidth=2.5;ctx.strokeStyle='#06131a';const nameY=flip?y+r+bh+10:y+r+4;ctx.strokeText(f.p.name.slice(0,9),x,nameY);ctx.fillStyle='#eef4e9';ctx.fillText(f.p.name.slice(0,9),x,nameY);
 }
 ctx.restore();
}
function drawImpactSparks(e,p){
 if(!['impact','out'].includes(e.kind))return;
 const x=boardX(e.x),y=boardY(e.y),col=e.color,fade=1-p,sc=Math.max(.6,Math.min(1.45,CH/70)),n=reduceFX.matches?4:e.kind==='out'?13:e.skill?12:e.heavy?9:5,reach=(e.skill?58:e.kind==='out'?55:e.heavy?40:23)*sc;
 if(p<.28)halo(x,y,(e.heavy?25:14)*sc,col,fade*.38);
 for(let i=0;i<n;i++){
  let a=(e.seed||0)+i*Math.PI*2/n,spread=reach*(.66+(i%4)*.13),d=(.15+Math.sin(p*Math.PI/2)*.85)*spread,xx=x+Math.cos(a)*d,yy=y+Math.sin(a)*d+p*p*8*sc,tail=(6+5*(i%3))*sc*fade;
  line(xx,yy,xx-Math.cos(a)*tail,yy-Math.sin(a)*tail,i%3===0?'#fff9e3':col,(e.heavy?2:1.4)*sc,fade*.85);
 }
 if(e.kind==='impact'&&p<.18){let d=(1-p/.18)*9*sc;line(x-d,y,x+d,y,'#fff8ce',1.5,fade);line(x,y-d,x,y+d,'#fff8ce',1.5,fade)}
}
function drawFloating(e,now,placed){
 const p=clamp((now-e.born)/e.dur,0,1),fade=Math.min(1,(1-p)*3),sc=W<450?.71:Math.max(.82,Math.min(1.21,CH/70)),r=Math.min(CH*.43,CW*.40,55);
 const px=boardX(e.x),py=boardY(e.y),top=py-r<36;
 ctx.save();ctx.globalAlpha=fade;ctx.textAlign='center';ctx.textBaseline='middle';let fs=(e.kind==='skill'?13:e.kind==='critical'?24:e.big?19:14)*sc*(p<.15?1+.18*(1-p/.15):1);ctx.font=(e.kind==='skill'?'850 ':e.kind==='critical'?'italic 1000 ':'950 ')+fs+'px system-ui';ctx.lineJoin='round';ctx.strokeStyle='#071018';ctx.lineWidth=Math.max(2,2.8*sc);
 const tw=ctx.measureText(e.text).width+(e.kind==='skill'?16:7),th=fs*1.55,baseX=px+(top?(px<W/2?1:-1)*(r+tw*.5+4):0),baseY=top?py-8-p*19:py-r-14-p*29-e.slot*5;
 let loc=null;
 const candidates=[[0,0],[0,-th-3],[tw*.7+5,0],[-tw*.7-5,0],[0,th+4],[tw*.8,-th-4],[-tw*.8,-th-4],[tw*.85,th+4],[-tw*.85,th+4],[0,-2*th-6],[0,2*th+6]];
 for(let [dx,dy] of candidates){
  let x=clamp(baseX+dx,tw/2+3,W-tw/2-3),y=clamp(baseY+dy,th/2+3,H-th/2-3),bx=x-tw/2,by=y-th/2;
  if(placed.some(o=>bx<o.x+o.w+3&&bx+tw+3>o.x&&by<o.y+o.h+2&&by+th+2>o.y))continue;
  loc={x,y,bx,by};break;
 }
 if(!loc){ctx.restore();return}
 placed.push({x:loc.bx,y:loc.by,w:tw,h:th});
 if(e.kind==='skill'){ctx.fillStyle='#10232beb';ctx.fillRect(loc.bx,loc.by,tw,th);ctx.fillStyle=e.color;ctx.fillRect(loc.bx,loc.by,2,th);ctx.fillText(e.text,loc.x,loc.y);ctx.restore();return}
 ctx.strokeText(e.text,loc.x,loc.y);ctx.fillStyle=e.color;ctx.fillText(e.text,loc.x,loc.y);ctx.restore();
}
function drawOpening(now){
 if(now>=combat.begin)return;const p=clamp((now-combat.created)/(combat.begin-combat.created),0,1),alpha=Math.min(1,p*8,(1-p)*6),cy=H*.5,fs=Math.max(26,Math.min(50,W*.075,H*.17));
 ctx.save();ctx.globalAlpha=alpha;let g=ctx.createLinearGradient(0,0,W,0);g.addColorStop(0,'transparent');g.addColorStop(.26,'#0a1b23ed');g.addColorStop(.74,'#0a1b23ed');g.addColorStop(1,'transparent');ctx.fillStyle=g;ctx.fillRect(0,cy-32-fs*.35,W,fs+40);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#a1c3bc';ctx.font='800 '+Math.max(10,fs*.31)+'px system-ui';ctx.fillText('ROUND '+roundLabel(),W/2,cy-fs*.68);ctx.font='italic 1000 '+fs+'px system-ui';ctx.fillStyle='#f7e4b0';ctx.fillText(s.opp?.neutral?(roundInfo().stage===1?'TRAINING BATTLE':roundInfo().stage>=5?'BOSS BATTLE':'SUPPLY BATTLE'):'PLAY BALL',W/2,cy+fs*.12);ctx.restore();
}
function drawBattle(){
 if(!combat)return;const now=nowFX(),paintDt=clamp((now-combat.paintAt)/1000,0,.1);combat.paintAt=now;
 ctx.clearRect(0,0,W,H);ctx.save();
 const sh=reduceFX.matches?0:combat.shake*Math.max(0,1-(now-combat.shakeAt)/160);if(sh>0)ctx.translate(Math.sin(now*.29)*sh,Math.cos(now*.21)*sh*.55);
 combat.vfx=combat.vfx.filter(e=>now-e.born<e.dur);combat.texts=combat.texts.filter(e=>now-e.born<e.dur);
 let fx=combat.vfx.filter(e=>now>=e.born);
 for(let e of fx)drawGroundFX(e,clamp((now-e.born)/e.dur,0,1));
 for(let f of [...combat.fighters].sort((a,b)=>a.y-b.y))drawUnit(f,now,paintDt);
 for(let e of fx){let p=clamp((now-e.born)/e.dur,0,1);if(e.kind==='strike')drawStrike(e,p);else if(e.kind==='loot'){const x=boardX(e.x),y=boardY(e.y)-Math.sin(p*Math.PI)*CH*.42,r=Math.max(6,Math.min(13,CH*.17));halo(x,y,r*2,e.color,(1-p)*.65);ctx.save();ctx.globalAlpha=1-p;ctx.fillStyle=e.color;ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();ctx.fill();ctx.restore()}else drawImpactSparks(e,p)}
 let placed=[];let texts=combat.texts.filter(e=>now>=e.born).sort((a,b)=>(b.kind==='skill')-(a.kind==='skill')||Number(b.big)-Number(a.big)||a.born-b.born);for(let e of texts.slice(0,25))drawFloating(e,now,placed);
 ctx.restore();drawOpening(now);
}
function updateBattleHUD(){
 const a=$('arena'),meter=$('battleMeter');if(!combat||!['battle','result'].includes(s.phase)){meter.hidden=true;return}
 meter.hidden=false;updateInspectorVitals();
 const us=combat.fighters.filter(f=>f.side===0),them=combat.fighters.filter(f=>f.side===1),sum=(list,k)=>list.reduce((n,f)=>n+f[k],0);
 $('mineMeter').style.width=100*sum(us,'hp')/Math.max(1,sum(us,'maxHP'))+'%';
 $('rivalMeter').style.width=100*sum(them,'hp')/Math.max(1,sum(them,'maxHP'))+'%';
 $('battleAlive').textContent=us.filter(f=>f.alive).length+' : '+them.filter(f=>f.alive).length;
 $('battleClock').textContent=s.phase==='result'?'END':String(Math.max(0,Math.ceil(32-combat.time))).padStart(2,'0');
}
function loop(ts){
 if(!combat||s.phase!=='battle')return;if(!lastTs)lastTs=ts;let dt=Math.min(.05,(ts-lastTs)/1000);lastTs=ts;
 if(ts>=combat.begin&&ts>=combat.freeze&&!combat.ended){let remaining=dt*s.speed*(ts < combat.slowUntil ? .42 : 1);while(remaining>0&&!combat.ended){let step=Math.min(.05,remaining);tick(step);remaining-=step;}}
 drawBattle();updateBattleHUD();paintPhaseClock();
 if(combat.ended){if(!combat.endAt)combat.endAt=ts+(reduceFX.matches?100:510);if(ts>=combat.endAt){endCombat();return}}
 frameId=requestAnimationFrame(loop);
}

function conditionValue(f,key){
 const entry=f.conditions?.[key];
 return entry&&entry.until>combat.time?entry.amount:0;
}
function applyCondition(f,key,spec){
 if(!f.alive||!spec)return;
 const old=f.conditions[key],amount=old&&old.until>combat.time?Math.max(old.amount,spec.amount):spec.amount;
 const until=Math.max(old?.until||0,combat.time+spec.seconds);
 f.conditions[key]={amount,until};
}
function currentAttackSpeed(f){return f.st.as*(1+(f.st.stack||0)*Math.min(10,f.swings||0))*(1+conditionValue(f,'haste'))*(1-conditionValue(f,'slow'))}
function doDamage(f,t,n,skill=false,critOverride=false){if(!t?.alive)return 0;let crit=critOverride||Math.random()<f.st.crit;let raw=n*(crit?1.5:1)*(0.89+Math.random()*.22);if(f.p.role==='CP'&&t.hp/t.maxHP<.35)raw*=1+f.st.fin;let dmg=Math.max(1,Math.round(raw*(100/(100+t.st.armor*(1-conditionValue(t,"break"))*.8))));if(t.hp/t.maxHP<.35)dmg*=1+(f.st.execute||0);
 dmg=Math.max(1,Math.round(dmg*(1-Math.min(.65,t.st.reduce||0))));
 let shield=Math.min(t.shield,dmg);t.shield-=shield;let actual=Math.min(t.hp,dmg-shield);t.hp=Math.max(0,t.hp-(dmg-shield));f.damageDone+=actual;t.damageTaken=(t.damageTaken||0)+actual;
 if(!skill)f.swings=(f.swings||0)+1;
 if(f.st.drain&&actual){const restored=Math.min(f.maxHP-f.hp,Math.round(actual*f.st.drain));f.hp+=restored;f.healingDone+=restored}
 t.mana=Math.min(100,t.mana+7);floatText(t,(crit?'✦ ':'')+dmg,skill?'#ffdc8f':crit?'#fff1a4':'#edf3eb',crit||skill,crit?'critical':'damage');impactFX(f,t,skill,crit);if(!reduceFX.matches&&(skill||crit)){combat.freeze=Math.max(combat.freeze,performance.now()+(skill?42:22))}if(!t.hp&&t.st.revive&&!t.revived){t.revived=true;t.hp=Math.max(1,Math.round(t.maxHP*t.st.revive));t.healingDone+=t.hp;floatText(t,'부활','#96ffc3',true,'heal');healFX(t,t)}
 if(!t.hp){t.alive=false;deathFX(t);floatText(t,'OUT','#aebec3',false,'out');if(t.p.neutral&&t.loot){addFX({kind:'loot',x:t.x,y:t.y,color:t.loot.kind==='gear'?'#85ddf2':'#ffdb87',dur:1550});floatText(t,'보급품 획득','#ffe4a0',true,'heal')}}return dmg}
function castSkill(f,t){
 if(!f.alive||!t?.alive)return;
 const a=f.p.neutral?f.p.skill:ABILITIES.get(f.p),d=a.damage,support=a.support,scale=f.st.skill,color=f.side===0?'#b6ffdb':'#ffb5a6';
 if(a.signature&&!reduceFX.matches){
  const point=d?t:f,seed=Array.from(a.name).reduce((v,c)=>(31*v+c.codePointAt(0))>>>0,0);
  addFX({kind:'signature',x:point.x,y:point.y,color:TEAMS[f.p.team]?.color||color,dur:620,seed,support:!d});
 }
 if(!f.side&&f.p.cost===5&&nowFX()-(combat.lastIntro??-5000)>2000){combat.lastIntro=nowFX();playSpotlight(f.p,a.name,'DIAMOND')}
 f.mana=0;f.castAt=nowFX();floatText(f,a.name,color,true,'skill');
 if(nowFX()-combat.lastSkillSound>100){combatSfx(support&&!d?'heal':'skill',f.p.role);combat.lastSkillSound=nowFX()}
 const allies=()=>combat.fighters.filter(x=>x.alive&&x.side===f.side).sort((a,b)=>a.hp/a.maxHP-b.hp/b.maxHP||a.uid-b.uid);
 const enemies=()=>combat.fighters.filter(x=>x.alive&&x.side!==f.side);
 if(d){
  if(d.target==='weak'){t=enemies().filter(x=>distance(f,x)<=f.st.range+1e-6).sort((a,b)=>a.hp/a.maxHP-b.hp/b.maxHP||distance(f,a)-distance(f,b))[0]||t}
  const hit=(e,power,crit=false)=>{if(e.alive&&power>0)doDamage(f,e,f.st.atk*power*scale,true,crit)};
  const marked=new Set([t]);fxLine(f,t,color,true);
  const bonus=d.execute&&t.hp/t.maxHP<d.execute.below?d.execute.bonus:0;
  if(d.hits){for(const p of d.hits)hit(t,p,!!d.crit);if(bonus)hit(t,bonus,!!d.crit)}
  else hit(t,d.power+bonus,!!d.crit);
  if(d.splash)for(const e of enemies().filter(e=>e!==t&&distance(e,t)<=d.radius+1e-6).sort((a,b)=>distance(a,t)-distance(b,t)).slice(0,d.maxSplash)){marked.add(e);hit(e,d.splash)}
  if(d.chain)for(const e of enemies().filter(e=>e!==t&&distance(e,t)<=2+1e-6).sort((a,b)=>distance(a,t)-distance(b,t)).slice(0,d.chain)){marked.add(e);fxLine(f,e,color,true);hit(e,d.chainPower)}
  for(const e of marked)if(e.alive){
   if(d.break){applyCondition(e,'break',d.break);floatText(e,'방어력 ↓','#f0b78b',false,'status')}
   if(d.slow){applyCondition(e,'slow',d.slow);floatText(e,'공속 ↓','#a7c8fa',false,'status')}
   if(d.stun){e.stunUntil=Math.max(e.stunUntil,combat.time+d.stun);floatText(e,'기절','#f4d98d',false,'status')}
  }
 }
 if(support){
  const team=allies(),weak=team[0]||f,targets=support.target==='team'?team:support.target==='selfWeak'?[...new Set([f,weak])]:support.target==='weak'?[weak]:[f];
  for(const u of targets){
   const bonus=a.conditional&&u.hp/u.maxHP<a.conditional.below?a.conditional.shield:0;
   const amount=Math.min(u.maxHP-u.hp,Math.round(u.maxHP*support.heal*f.st.heal));
   if(amount>0){u.hp+=amount;f.healingDone+=amount;floatText(u,'+'+amount,'#8bf5b5',true,'heal')}
   const shield=Math.max(0,Math.min(Math.round(u.maxHP*(support.shield+bonus)*f.st.heal),Math.round(u.maxHP*.55)-u.shield));
   if(shield>0){u.shield+=shield;floatText(u,'보호막 +'+shield,'#a7e6f9',false,'heal')}
   healFX(f,u);
  }
 }
 if(a.haste){applyCondition(f,'haste',a.haste);floatText(f,'공속 ↑','#9ce2c7',false,'status')}
 f.mana=Math.min(95,(a.refund||0)+(f.st.refund||0));
}
function tick(dt){combat.time+=dt;for(let f of combat.fighters){if(!f.alive||f.stunUntil>combat.time)continue;let t=chooseTarget(f);if(!t)continue;f.cool-=dt;let d=distance(f,t);if(d>f.st.range+1e-6){let dx=t.x-f.x,dy=t.y-f.y,len=d||1,move=Math.min(f.st.ms*dt,Math.max(0,d-f.st.range+.03)),p=BOARD.clampPoint(f.x+dx/len*move,f.y+dy/len*move);f.x=p.x;f.y=p.y}else if(f.cool<=0){f.cool=1/currentAttackSpeed(f);if(f.mana>=100)castSkill(f,t);else{f.mana=Math.min(100,f.mana+Math.round(18*(1+f.st.regen)));fxLine(f,t,f.side===0?'#cbffe2':'#ffc1bc');let hitCrit=Math.random()<f.st.crit;doDamage(f,t,f.st.atk,false,hitCrit);if(performance.now()-combat.lastSound>65){combatSfx(hitCrit?'crit':'hit',f.p.role);combat.lastSound=performance.now()}}}}
// Keep tokens separated without tile teleports.
let live=combat.fighters.filter(f=>f.alive);for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){let a=live[i],b=live[j],dx=b.x-a.x,dy=b.y-a.y,d=BOARD.distance(a,b);if(d<.67){if(d<.0001){dx=.01;dy=0;d=.01}const push=(.67-d)*.5,pa=BOARD.clampPoint(a.x-dx/d*push,a.y-dy/d*push),pb=BOARD.clampPoint(b.x+dx/d*push,b.y+dy/d*push);a.x=pa.x;a.y=pa.y;b.x=pb.x;b.y=pb.y}}
let ours=live.filter(f=>f.side===0),theirs=live.filter(f=>f.side===1);if(!reduceFX.matches&&!combat.slowUntil&&ours.length===1&&theirs.length===1){combat.slowUntil=nowFX()+1250;floatText(ours[0],'1 vs 1','#ffdf9c',true,'skill')}
 if(!ours.length||!theirs.length||combat.time>=32){let a=ours.reduce((k,f)=>k+f.hp,0),b=theirs.reduce((k,f)=>k+f.hp,0);combat.result={won:ours.length>0&&(!theirs.length||(!s.opp?.neutral&&a>=b)),ours:ours.length,theirs:theirs.length};combat.ended=true}}
function otherMatches(){let list=s.bots.filter(b=>b.hp>0&&b!==s.opp);for(let i=0;i+1<list.length;i+=2){let a=list[i],b=list[i+1],pa=power(a.roster,1)*(.84+Math.random()*.32),pb=power(b.roster,1)*(.84+Math.random()*.32),win=pa>=pb?a:b,lose=win===a?b:a;win.wins++;lose.losses++;lose.hp=clamp(lose.hp-(4+Math.floor(roundInfo().pvpNo/4)+Math.floor(2+Math.random()*4)),0,100)}}
function grantRecruit(id,item=null){
 const p=byId[id];if(!p||p.neutral)return '';
 const slot=getEmptyBench();if(poolCost(id)<=0||(!slot&&!upgradeAfterBuy(id))){s.gold+=p.cost;if(item)s.inventory.push(item);return p.name+' → '+p.cost+'G'+(item?' + 장비':'')}
 const unit=newUnit(p,slot||'bench:temp');if(item)unit.items.push(item);s.units.push(unit);unitMerge(id);getImg(p);return p.name+(item?' + '+ITEMBY[item].name:'')
}
function grantLoot(loot){
 if(loot.kind==='gold'){s.gold+=loot.amount;return '+'+loot.amount+'G'}
 if(loot.kind==='gear'){let item=rnd(ITEMS);s.inventory.push(item.id);return item.name}
 const candidates=COSTPOOL[loot.cost].filter(p=>poolCost(p.id)>0);
 if(!candidates.length){s.gold+=loot.cost;return '+'+loot.cost+'G'}
 return grantRecruit(rnd(candidates).id)
}
function collectNeutralLoot(){
 const mobs=combat.fighters.filter(f=>f.side===1&&f.p.neutral&&f.loot),dead=mobs.filter(f=>!f.alive).map(f=>f.loot),remain=mobs.filter(f=>f.alive).map(f=>f.loot);
 let collected=dead.length?[...s.deferredLoot,...dead]:[];
 s.deferredLoot=dead.length?remain:[...s.deferredLoot,...remain];
 return collected.map(grantLoot)
}
function endCombat(){
 if(!combat||s.phase!=='battle')return;
 $('overlay').classList.remove('show');const r=combat.result,won=r.won,neutral=!!s.opp.neutral;
 let damage=0,lootSummary=[],winGold=0;
 if(neutral){
  if(won)s.pveWins++;else s.pveLosses++;
  lootSummary=collectNeutralLoot();if(lootSummary.length)log('중립전 보급품: '+lootSummary.join(' · '),'good');
  log(won?'중립전 클리어!':'중립전 종료 · 리그 체력과 연승·연패는 유지됩니다.',won?'good':'');
  if(s.deferredLoot.length)log('미획득 보급품 '+s.deferredLoot.length+'개 다음 중립전으로 이월');
 }else{
  damage=4+Math.floor(roundInfo().pvpNo/4)+2*(won?r.ours:r.theirs);
  if(won){s.wins++;s.streak=Math.max(1,s.streak+1);s.opp.hp=clamp(s.opp.hp-damage,0,100);s.opp.losses++;winGold=awardLeagueWin();log(`승리! ${s.opp.name}에게 ${damage} 피해`,'good')}
  else{s.gold+=perkValue('loss');s.losses++;s.streak=Math.min(-1,s.streak-1);s.hp=clamp(s.hp-damage,0,100);s.opp.wins++;log(`패배… 내 체력 ${damage} 감소`,'bad')}
  otherMatches()
 }
 combatSfx(won?'win':'loss');s.lastResult={kind:neutral?'neutral':'league',won,damage,winGold,opp:s.opp.name};s.phase='result';s.selected=null;
 s.report=battleStats(combat.fighters);const mvp=[...combat.fighters].filter(f=>f.side===0).sort((a,b)=>b.damageDone-a.damageDone)[0];render();
 const gameOver=s.hp<=0||s.bots.every(b=>b.hp<=0)||s.round>=LEAGUE.rounds.length;
 combat.vfx=[];combat.texts=[];drawBattle();const ranked=[...combat.fighters].filter(f=>f.side===0).sort((a,b)=>b.damageDone-a.damageDone),maxDmg=Math.max(1,ranked[0]?.damageDone||0);
$('resultbox').innerHTML=`<div class="resultcard v05 ${won?'':'loss'}"><div class="rc-kicker"><span>ROUND ${roundLabel()} · ${neutral?'중립전':'감독전'}</span><b>${combat.time.toFixed(1)}초</b></div><h2>${neutral?(won?'CLEAR':'TRAINING END'):(won?'VICTORY':'DEFEAT')}</h2><div class="rc-resultline"><strong>${neutral?(won?'중립 유닛 전멸':'미획득 보상은 다음 중립전으로 이월'):(won?esc(s.opp.name)+' −'+damage:'내 체력 −'+damage)}</strong><span class="rc-score">생존 선수 ${r.ours} : ${r.theirs}</span></div><div class="rc-stats"><div class="rc-mvp">${mvp?`<div class="portrait">${photoHTML(mvp.p)}</div><div><small>팀 MVP · 피해 기준</small><b>${esc(mvp.p.name)} ${'★'.repeat(mvp.star)}</b><span>${Math.round(mvp.damageDone).toLocaleString()} 피해</span></div>`:'<div><small>팀 MVP</small><b>출전 선수 없음</b><span>배치 시간 초과</span></div>'}</div><div class="rc-ranks">${graphPanel()}</div></div><div class="rc-actions"><div class="rc-rewards">${winGold?'<span class="pill gold">승리 +'+winGold+'G</span>':''}${gameOver?'':'<span class="pill gold">다음 수입 + '+totalIncome()+'G</span>'}${lootSummary.length?lootSummary.slice(0,4).map(v=>'<span class="pill loot-pill">'+esc(v)+'</span>').join('')+(lootSummary.length>4?'<span class="pill loot-pill">외 '+(lootSummary.length-4)+'개</span>':''):''}<span class="pill">${s.hp} ♥</span></div><span class="auto-next" id="nextAuto" data-final="${gameOver?'yes':'no'}">${gameOver?'최종 결과':'다음 라운드'} · 5초</span></div></div>`;bindGraph($('resultbox'));$('resultbox').classList.add('show');armPhase('result',PHASE_SECONDS.result,()=>gameOver?finishGame():nextRound())}
function openCombatRound(){
 for(const id of s.coaches)applyReward(coachBy[id],false);
 s.phase='prep';
 if(!s.lock)rollShop();else{s.lock=false;for(let j=0;j<s.shop.length;j++)if(!s.shop[j]){let p=rnd(COSTPOOL[weightedCost(s.level)].filter(p=>poolCost(p.id)>0));s.shop[j]=p?.id||rnd(PLAYERS).id}}
 selectOpponent();render();if(roundInfo().coach)offerReward('coach');else armPreparation()
}
function nextRound(){
 if(s.phase!=='result')return;
 phaseClock.clear();$('overlay').classList.remove('show');clearScout();const i=roundIncome();
 if(!nextCombatInfo()){finishGame();return}
 s.round++;combat=null;$('resultbox').classList.remove('show');ctx.clearRect(0,0,W,H);
 if(roundInfo().kind==='draft'){s.pendingIncome=i;s.opp=null;offerDraft()}else{payRoundIncome(i);openCombatRound()}
}
function finishDraftRound(){s.round++;if(s.pendingIncome)payRoundIncome(s.pendingIncome);openCombatRound()}
function offerDraft(){
 phaseClock.clear();if($('dugout').open)$('dugout').close();s.phase='choice';s.selected=null;
 const info=roundInfo(),live=s.bots.filter(b=>b.hp>0),options=[],used=new Set();
 for(let i=0;i<live.length+2;i++){
  const cost=LEAGUE.draftCost(info.stage,i),available=COSTPOOL[cost].filter(p=>!used.has(p.id)&&poolCost(p.id)>0);
  const list=available.length?available:PLAYERS.filter(p=>!used.has(p.id)&&poolCost(p.id)>0);
  if(!list.length)break;const p=rnd(list);used.add(p.id);options.push({id:p.id,item:rnd(ITEMS).id,taken:null})
 }
 const queue=[...live.map(bot=>({bot,hp:bot.hp,wins:bot.wins,lot:Math.random()})),{bot:null,hp:s.hp,wins:s.wins,lot:Math.random()}].sort((a,b)=>a.hp-b.hp||a.wins-b.wins||a.lot-b.lot),myTurn=queue.findIndex(x=>!x.bot),prioritized=queue.filter(x=>x.bot).map(x=>x.bot),worse=queue.slice(0,myTurn).map(x=>x.bot);
 function botPick(bot){const choices=options.filter(x=>!x.taken);if(!choices.length)return;const preferred=choices.filter(x=>byId[x.id].team===bot.club),pick=rnd(preferred.length?preferred:choices);pick.taken=bot.name;bot.draftPicks.push({id:pick.id,item:pick.item})}
 worse.forEach(botPick);
 function finish(index,automatic=false){
  if(s.phase!=='choice'||roundInfo().kind!=='draft')return;
  if(!automatic){phaseClock.poll();if(s.phase!=='choice'||roundInfo().kind!=='draft')return}
  const choice=options[index];if(!choice||choice.taken)return;
  phaseClock.clear();choice.taken='나';const received=grantRecruit(choice.id,choice.item);log('스카우트 드래프트 · '+received,'good');
  prioritized.filter(b=>!worse.includes(b)).forEach(botPick);
  if(automatic)log('선택 시간 종료 · 자동 영입','good');
  $('overlay').classList.remove('show');finishDraftRound()
 }
 const pickable=options.map((x,i)=>x.taken?-1:i).filter(i=>i>=0);
 if(!pickable.length){s.inventory.push(rnd(ITEMS).id);finishDraftRound();return}
 render();$('modal').innerHTML=`<div class="reward-head"><h2>스카우트 드래프트 · ${info.label}</h2><b id="rewardClock">20초</b></div><p>체력이 낮은 감독부터 선수를 선택합니다. 장비가 부착된 선수 한 명을 무료 영입하세요. 벤치가 가득 차고 합성할 수 없다면 선수는 골드로, 장비는 보관함으로 지급됩니다.</p><div class="draft-grid">${options.map((x,i)=>{const p=byId[x.id],item=ITEMBY[x.item];return `<button type="button" class="draft-card ${x.taken?'taken':''}" data-draft="${i}" style="--cost:${p.color}" ${x.taken?'disabled':''}><div class="portrait">${photoHTML(p)}</div><b>${esc(p.name)}</b><small>${p.cost}코 · ${esc(p.teamLabel)}</small><span>${item.icon} ${esc(item.name)}</span>${x.taken?'<em>'+esc(x.taken)+' 선택</em>':''}</button>`}).join('')}</div>`;
 $('overlay').classList.add('show');$('modal').querySelectorAll('[data-draft]').forEach(b=>b.onclick=()=>finish(Number(b.dataset.draft)));armPhase('choice',PHASE_SECONDS.choice,()=>finish(rnd(pickable),true))
}
function randomChoices(list,n=3){let a=[...list],out=[];while(a.length&&out.length<n){out.push(a.splice(Math.floor(Math.random()*a.length),1)[0])}return out}
function offerReward(kind){
 phaseClock.clear();if($('dugout').open)$('dugout').close();s.phase='choice';const grade=rnd(roundInfo().stage===2?[0,0,1]:roundInfo().stage===3?[1,1,2]:[1,2,2]);const list=kind==='coach'?randomChoices(COACHES.filter(c=>c.grade===grade&&!s.coaches.includes(c.id))):randomChoices(ITEMS);
 if(!list.length){s.phase='prep';armPreparation();render();return}
 function pick(index,automatic=false){
  if(s.phase!=='choice')return;
  if(!automatic){phaseClock.poll();if(s.phase!=='choice')return}
  phaseClock.clear();const x=list[index];if(!x)return;
  if(kind==='gear'){s.inventory.push(x.id);log(`${x.name} 보급`,'good')}else{s.coaches.push(x.id);applyReward(x,true);if(x.id==='scrap'){s.gold+=7;s.freeRoll+=2}if(x.id==='veteran')gainXP(7);if(x.id==='equip')s.inventory.push(rnd(ITEMS).id,rnd(ITEMS).id);log(`감독 전술: ${x.name}`,'good')}
  if(automatic)log('선택 시간이 끝나 보상을 자동 선택했습니다.','good');
  s.phase='prep';$('overlay').classList.remove('show');beep('buy');armPreparation();render();
 }
 render();$('modal').innerHTML=`<div class="reward-head"><h2>${kind==='coach'?grades[grade]+' 증강체 선택':'장비 보급'}</h2><b id="rewardClock">20초</b></div><p>제한 시간 내에 한 가지를 선택하세요. 시간이 끝나면 무작위로 선택됩니다.</p><div class="choices">${list.map((x,i)=>`<button class="choice" data-grade="${grade}" data-choice="${i}"><div class="emoji">${x.icon}</div><strong>${esc(x.name)}</strong><span>${esc(x.desc)}</span></button>`).join('')}</div>`;
 $('overlay').classList.add('show');$('modal').querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>pick(Number(b.dataset.choice)));armPhase('choice',PHASE_SECONDS.choice,()=>pick(Math.floor(Math.random()*list.length),true));
}
function finishGame(){if($('dugout').open)$('dugout').close();phaseClock.clear();s.phase='end';let list=[{name:'나',hp:s.hp,wins:s.wins,me:true},...s.bots].sort((a,b)=>b.hp-a.hp||b.wins-a.wins);let rank=list.findIndex(x=>x.me)+1;let prev=null;try{prev=JSON.parse(localStorage.getItem('rkbo-auto-chess-best')||'null');if(!prev||rank<prev.rank||(rank===prev.rank&&s.wins>prev.wins))localStorage.setItem('rkbo-auto-chess-best',JSON.stringify({rank,wins:s.wins,round:s.round}))}catch{}$('resultbox').classList.remove('show');$('modal').innerHTML=`<h2>${rank===1?'🏆 시즌 우승!':`${rank}위로 시즌 종료`}</h2><p>${roundLabel()} 종료 · 감독전 ${s.wins}승 ${s.losses}패 · 중립전 ${s.pveWins}회 클리어 · 체력 ${s.hp}</p><div class="standings">${list.map((b,i)=>`<div class="rankrow ${b.me?'me':''}"><span>${i+1}</span><span>${esc(b.name)} · ${b.wins}승</span><b>${b.hp}♥</b></div>`).join('')}</div><div class="modalfoot"><button id="newGame" class="btn primary">새 게임 시작</button></div>`;$('overlay').classList.add('show');$('newGame').onclick=()=>startNew(true);render()}
function showHelp(){if(s.phase==='choice'||s.phase==='end')return;$('modal').innerHTML=`<h2>RKBO AUTO CHESS</h2><p>RTM 60차 시즌 선수 181명 중 내 선수 1명과 조건에 맞춘 79명이 매 경기 출전합니다.</p><div class="helpgrid"><div><b>1. 영입과 배치</b><span>상점 카드를 눌러 영입하거나 벤치·전장의 빈 칸으로 끌어서 영입할 수 있습니다. 선수를 내 진영 7열×4행 육각 전장에 배치합니다. 감독 레벨당 최대 1명, 10레벨에서 최대 10명까지 출전합니다. 전장의 선수를 선택하면 기본 공격 사거리가 강조됩니다.</span></div><div><b>2. 합성</b><span>동일 1성 선수 3명을 모으면 자동 2성, 동일 2성 3명은 3성. 장비는 유지됩니다.</span></div><div><b>3. 시너지</b><span>전장에 서로 다른 선수들을 배치하면 구단·포지션·기량 시너지가 활성화됩니다. 동일 선수 복제는 시너지 인원에 중복 계산되지 않습니다.</span></div><div><b>4. 경제</b><span>시작 2G · 1-3 2G · 1-4 3G · 2-1 4G · 2-2부터 기본 5G, 보유 골드 10G당 이자 +1G(50G 이상 최대 +5G), 연속 승·패 2~4회 +1G, 5회 +2G, 6회 이상 +3G. 감독전 승리 즉시 +1G. 상점 갱신 2G, 경험치 5 구매 4G.</span></div><div><b>5. 자동전투</b><span>첫 준비 35초, 이후 30초 뒤 자동 전투를 시작합니다. 출전 정원(감독 레벨과 동일, 최대 10명)이 비어 있으면 준비 종료 시 벤치 왼쪽부터 빈 전장 중앙에 자동 배치합니다. 보유 선수가 없으면 패배합니다. 결과 5초 뒤 자동 진행합니다. 전투 중 선수는 이동, 공격, 에너지 축적과 특수 기술을 자동 수행. ×1/×2/×4 속도와 화면 오른쪽 순위를 확인하세요.</span></div><div><b>6. 전술과 장비</b><span>2-1·3-2·4-2에 감독 전술을 선택합니다. 첫 3회와 각 스테이지 마지막은 중립전으로 보급품을 획득하며, 체력과 연승·연패에는 영향이 없습니다. 매 단계 4라운드에는 스카우트 드래프트가 열립니다. 장비는 3칸이며 기본 장비 두 개가 만나면 자동 조합됩니다. 장비 제목을 누르면 조합표와 지난 경기 기록을 확인합니다. 장비를 전장·벤치의 선수 위에 끌어 놓거나 선수를 선택하고 장비를 클릭하세요.</span></div></div><p style="margin-top:12px">상점에서 보유 장수, 합성 가능 여부, 레벨별 등장 확률을 확인할 수 있습니다. 내 선수 토큰을 우클릭(모바일은 길게 누르기)하면 상세 정보가 순위표를 대체합니다. 상점의 i 버튼은 영입 후보 상세 정보를 표시합니다. 단축키: D 또는 R 상점 갱신 · F 경험치 · E 판매 · Esc 선택 취소. 선수 스탯과 기록은 RTM 60차 원본이며, 전투 수치는 별도 변환한 게임용 수치입니다. 사진은 RTM 등록 이미지이며 미등록 또는 네트워크 실패 시 이름 토큰이 표시됩니다.</p><div class="modalfoot"><button class="btn primary" id="closeHelp">닫기</button></div>`;$('overlay').classList.add('show');$('closeHelp').onclick=()=>$('overlay').classList.remove('show')}
function unitAtPointer(e){
 const token=e.target.closest?.('.token[data-unit]:not(.enemy-token)');
 if(token&&(!token.closest('#grid')||s.phase==='prep'))return Number(token.dataset.unit);
 if(!combat||!['battle','result'].includes(s.phase)||!$('arena').contains(e.target))return null;
 const rect=$('arena').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top,targets=combat.fighters.filter(f=>f.side===0&&(f.alive||s.phase==='result')).map(f=>({f,d:Math.hypot(boardX(f.x)-x,boardY(f.y)-y)})).sort((a,b)=>a.d-b.d);
 return targets[0]&&targets[0].d<=fighterRadius(targets[0].f)*1.45?targets[0].f.uid:null;
}
$('closeDetail').onclick=closeInspector;
document.addEventListener('contextmenu',e=>{if(!s||starting)return;const id=unitAtPointer(e);if(id!==null){e.preventDefault();cancelLongPress();if(suppressDragClickUntil<performance.now())inspectUnit(id)}else if(e.target.closest?.('#arena,#benchGrid')){e.preventDefault();closeInspector()}});
document.addEventListener('keydown',e=>{if((e.key==='ContextMenu'||(e.shiftKey&&e.key==='F10'))&&s&&!starting){const token=e.target.closest?.('.token[data-unit]:not(.enemy-token)');if(token){e.preventDefault();inspectUnit(Number(token.dataset.unit))}}});
let longPress=null;
function cancelLongPress(){if(longPress){clearTimeout(longPress.timer);longPress=null}}
document.addEventListener('pointerdown',e=>{cancelLongPress();if(e.pointerType!=='touch'||!s||starting)return;const id=unitAtPointer(e);if(id===null)return;
 const p={x:e.clientX,y:e.clientY};p.timer=setTimeout(()=>{clearDrag();suppressDragClickUntil=performance.now()+1000;inspectUnit(id);longPress=null},520);longPress=p;
});
document.addEventListener('pointermove',e=>{if(longPress&&Math.hypot(e.clientX-longPress.x,e.clientY-longPress.y)>7)cancelLongPress()});
document.addEventListener('pointerup',cancelLongPress);document.addEventListener('pointercancel',cancelLongPress);

function playSpotlight(p,title,tag){
 if(reduceFX.matches)return;
 const el=$('spotlight');if(!el)return;
 el.innerHTML='<div>'+photoHTML(p)+'</div><section><small>'+esc(tag)+' · '+esc(p.name)+'</small><b>'+esc(title)+'</b></section>';
 el.style.setProperty('--accent',TEAMS[p.team].color);
 el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')
}
function battleStats(list){
 return list.filter(f=>!f.side).map(f=>({name:f.p.name,star:f.star,damageDone:f.damageDone,damageTaken:f.damageTaken,healingDone:f.healingDone}))
}
function statGraph(list,key){
 const sorted=[...list].sort((a,b)=>b[key]-a[key]),max=Math.max(1,sorted[0]?.[key]||0);
 return sorted.map(f=>'<div class="rc-rank"><span>'+esc(f.name)+' '+'★'.repeat(f.star)+'</span><i style="--pct:'+Math.round(f[key]/max*100)+'%"></i><b>'+Math.round(f[key]).toLocaleString()+'</b></div>').join('')||'출전 선수 없음'
}
const metrics={damageDone:'가한 피해',damageTaken:'받은 피해',healingDone:'회복량'};
function graphPanel(){return '<div class="metric-tabs">'+Object.entries(metrics).map(([key,label])=>'<button data-metric="'+key+'">'+label+'</button>').join('')+'</div><div class="metrics"></div>'}
function bindGraph(el){
 const box=el.querySelector('.metrics');if(!box)return;
 const tabs=el.querySelectorAll('[data-metric]');
 function select(key){box.innerHTML=statGraph(s.report,key);box.dataset.metric=key;tabs.forEach(t=>t.classList.toggle('chosen',key===t.dataset.metric))}
 tabs.forEach(t=>t.onclick=()=>select(t.dataset.metric));select('damageDone')
}
function guide(tab='gear',filter=''){
 const el=$('dugout'),body=$('guideBody');
 if(!el.open)el.showModal();
 el.querySelectorAll('[data-guide]').forEach(b=>b.classList.toggle('chosen',b.dataset.guide===tab));
 if(tab==='report'){
  body.innerHTML=s.report?graphPanel():'전투가 끝나면 선수별 기록이 표시됩니다.';if(s.report)bindGraph(body)
 }else if(tab==='perks'){
  body.innerHTML=COACHES.slice().sort((a,b)=>Number(s.coaches.includes(b.id))-Number(s.coaches.includes(a.id))||a.grade-b.grade).map(c=>'<article data-grade="'+c.grade+'"><b>'+grades[c.grade]+' · '+c.name+(s.coaches.includes(c.id)?' ✓':'')+'</b><div>'+c.desc+'</div></article>').join('')
 }else{
  body.innerHTML='<div class="gear-filter"><button data-filter="" class="'+(!filter?'chosen':'')+'">전체</button>'+ITEMS.map(i=>'<button class="'+(i.id===filter?'chosen':'')+'" data-filter="'+i.id+'">'+i.icon+' '+i.name+'</button>').join('')+'</div>'+completed.filter(i=>!filter||i.parts.some(p=>p.id===filter)).map(i=>'<article><small>'+i.parts.map(p=>p.icon+' '+p.name).join(' + ')+'</small><b>'+i.name+'</b><div>'+i.desc+'</div></article>').join('');
  body.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>guide('gear',b.dataset.filter))
 }
 body.scrollTop=0
}
$('openGuide').onclick=()=>guide();
$('guideClose').onclick=()=>$('dugout').close();
$('dugout').querySelectorAll('[data-guide]').forEach(b=>b.onclick=()=>guide(b.dataset.guide));

function slotClick(e){let slot=e.target.closest('[data-slot]')?.dataset.slot;if(slot)clickSlot(slot)}
for(const el of [$('grid'),$('benchGrid')])el.addEventListener('click',slotClick);
document.addEventListener('pointerdown',dragDown);
document.addEventListener('pointermove',dragMove,{passive:false});
document.addEventListener('pointerup',dragUp,{passive:false});
document.addEventListener('pointercancel',e=>{if(dragState?.pointerId===e.pointerId)clearDrag()});
document.addEventListener('lostpointercapture',e=>{if(dragState?.active&&dragState.pointerId===e.pointerId)clearDrag()});
document.addEventListener('dragstart',e=>{if(e.target.closest?.('[data-buy],[data-item],.token'))e.preventDefault()});
document.addEventListener('click',e=>{if(suppressDragClickUntil>performance.now()&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}},true);
$('shop').onclick=e=>{let info=e.target.closest('[data-scout]');if(info){let id=info.dataset.scout;if(scoutPinned&&scoutId===id){clearScout();renderDetail();applyHighlights()}else{setScout(id,true);if(innerWidth<=850)$('detailPanel').scrollTop=0}return}let b=e.target.closest('[data-buy]');if(b)buy(Number(b.dataset.buy))};
$('shop').addEventListener('pointerover',e=>{let shell=e.target.closest('[data-offer-id]');if(!shell||e.pointerType==='touch'||scoutPinned||shell.contains(e.relatedTarget))return;setScout(shell.dataset.offerId)});
$('shop').addEventListener('pointerout',e=>{let shell=e.target.closest('[data-offer-id]');if(!shell||scoutPinned||shell.contains(e.relatedTarget))return;scoutId=null;applyHighlights()});
$('shop').addEventListener('focusin',e=>{let shell=e.target.closest('[data-offer-id]');if(shell&&!scoutPinned)setScout(shell.dataset.offerId)});
$('shop').addEventListener('focusout',e=>{if(!scoutPinned&&!$('shop').contains(e.relatedTarget)){scoutId=null;applyHighlights()}});
$('traits').addEventListener('pointerover',e=>{let t=e.target.closest('[data-trait]');if(t&&!t.contains(e.relatedTarget)){hoverTrait=t.dataset.trait;applyHighlights()}});
$('traits').addEventListener('pointerout',e=>{let t=e.target.closest('[data-trait]');if(t&&!t.contains(e.relatedTarget)){hoverTrait=null;applyHighlights()}});
$('inventory').onclick=e=>{let b=e.target.closest('[data-item]');if(b)equip(Number(b.dataset.item))};$('rollBtn').onclick=reroll;$('xpBtn').onclick=buyXP;$('sellBtn').onclick=sell;$('lockBtn').onclick=()=>{if(prepAllowed()){s.lock=!s.lock;render()}};$('speedButtons').onclick=e=>{if(e.target.dataset.speed){s.speed=Number(e.target.dataset.speed);for(let b of $('speedButtons').children)b.classList.toggle('on',Number(b.dataset.speed)===s.speed)}};$('helpBtn').onclick=showHelp;$('restartBtn').onclick=()=>startNew();$('soundBtn').onclick=()=>{soundOn=!soundOn;$('soundBtn').textContent=soundOn?'소리 켬':'소리 끔';if(soundOn)beep('click')};window.addEventListener('keydown',e=>{if(starting||!s||$('dugout').open||$('overlay').classList.contains('show'))return;if(dragState?.active){if(e.code==='Escape')clearDrag();return}if(e.target.tagName==='INPUT')return;if(e.code==='KeyR'||e.code==='KeyD'){e.preventDefault();reroll()}if(e.code==='KeyF'){e.preventDefault();buyXP()}if(e.code==='KeyE'){e.preventDefault();sell()}if(e.code==='Escape'){closeInspector();s.selected=null;render()}});window.addEventListener('resize',()=>{fitTokens();if(combat&&(s.phase==='battle'||s.phase==='result')){sizeCanvas();drawBattle()}});window.addEventListener('blur',()=>{clearDrag();if(audioCtx&&audioCtx.state==='running')audioCtx.suspend()});
setInterval(pollPhase,125);document.addEventListener('visibilitychange',pollPhase);
startNew(true);
