const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..','autochess',name),'utf8');
const html=read('index.html');
const {create}=require('../autochess/phase-clock.js');
let now=0,events=[];const clock=create(()=>now);
clock.arm('prep',35,()=>{events.push('fight');clock.arm('result',5,()=>events.push('next'))});
now=34999;assert.equal(clock.read().seconds,1);assert.equal(clock.poll(),false);
now=35000;assert(clock.poll());assert.deepEqual(events,['fight']);assert.equal(clock.read().seconds,5);
assert.equal(clock.poll(),false);now=90000;assert(clock.poll());assert.deepEqual(events,['fight','next']);assert.equal(clock.poll(),false);
clock.arm('choice',20,()=>events.push('choice'));clock.clear();now+=40000;assert(!clock.poll());assert.deepEqual(events,['fight','next']);
console.log('PASS: monotonic deadlines, late tick, phase rearm, one-shot expiry, cancellation');

// Execute the actual game JS in a lightweight DOM fixture with a controlled clock.
// Rendering HTML/state is exercised; canvas drawing and audio are stubbed.
let t=0,hit=null;const elements=new Map(),store=new Map();
const noop=()=>{};const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),measureText:()=>({width:20})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
function elem(id){
 const cls=new Set();let markup='';
 const e={id,dataset:{},style:{setProperty:noop},clientWidth:960,clientHeight:480,children:[],classList:{add:(...a)=>a.forEach(x=>cls.add(x)),remove:(...a)=>a.forEach(x=>cls.delete(x)),contains:x=>cls.has(x),toggle:(x,v)=>{if(v??!cls.has(x))cls.add(x);else cls.delete(x)}},addEventListener:noop,querySelectorAll:()=>[],querySelector:()=>null,remove:noop,appendChild:noop,setPointerCapture:noop,hasPointerCapture:()=>false,releasePointerCapture:noop,getContext:()=>ctx,contains:()=>false,hasAttribute:()=>false,setAttribute:noop};
 Object.defineProperty(e,'innerHTML',{get:()=>markup,set:v=>{markup=v;for(const m of v.matchAll(/id="([^"]+)"/g)){if(!elements.has(m[1]))elements.set(m[1],elem(m[1]))}}});
 return e;
}
for(const m of html.matchAll(/id="([^"]+)"/g))elements.set(m[1],elem(m[1]));
elements.get('speedButtons').children=[1,2,4].map(v=>Object.assign(elem('speed'+v),{dataset:{speed:String(v)}}));
const context=vm.createContext({console,performance:{now:()=>t},document:{getElementById:id=>elements.get(id)||null,querySelectorAll:()=>[],querySelector:()=>null,addEventListener:noop,elementFromPoint:()=>hit,createElement:tag=>elem(tag),body:elem('body')},Image:class{},matchMedia:()=>({matches:true}),requestAnimationFrame:()=>1,cancelAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,devicePixelRatio:1,innerWidth:390,innerHeight:844,scrollBy:noop,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},location:{origin:'https://rtm.test'},parent:{postMessage:noop},addEventListener:noop,alert:noop,confirm:()=>true});
context.window=context;
for(const file of ['roster.js','players.js','phase-clock.js','board-geometry.js','skills.js','league-stages.js'])vm.runInContext(read(file),context,{filename:file});
const source=read('game.js').replace(/setInterval\(pollPhase,125\);document\.addEventListener\('visibilitychange',pollPhase\);\s*startNew\(true\);\s*$/,'');
vm.runInContext(source,context,{filename:'game.js'});
const run=x=>vm.runInContext(x,context);
run("soundOn=false;drawBattle=()=>{};combatSfx=()=>{};clearFusion=()=>{};PLAYERS=ROSTER.complete(ALL_PLAYERS,[ALL_PLAYERS[0].id]).map(id=>byId[id]);COSTPOOL=Array.from({length:6},(_,i)=>PLAYERS.filter(p=>p.cost===i));favoriteId=ALL_PLAYERS[0].id;beginGame()");
assert.equal(elements.get('ownCount').textContent,'0/1');assert(!elements.get('ownCount').classList.contains('capacity-full'));assert(!elements.get('boardWatermark').hidden);
assert.equal(run('s.units.length'),0);assert.equal(run('s.inventory.length'),0);assert.equal(run('s.gold'),2);assert.equal(run('s.level'),1);assert.equal(run('s.shop.filter(Boolean).length'),5);assert.equal(run('s.phase'),'prep');
assert.equal((elements.get('grid').innerHTML.match(/neutral-token/g)||[]).length,2);assert.equal(run('active().length'),0);assert.equal(run('roundLabel()'),'1-2');assert(run('s.opp.neutral'));
assert.equal((elements.get('grid').innerHTML.match(/class="cell hex-cell /g)||[]).length,56);
assert.equal((elements.get('grid').innerHTML.match(/data-slot="board:/g)||[]).length,28);
assert.equal((elements.get('benchGrid').innerHTML.match(/data-slot="bench:/g)||[]).length,9);
assert(!elements.get('benchGrid').innerHTML.includes('data-unit='));
assert.equal(run('phaseClock.read().seconds'),35);
t=34999;run('pollPhase()');assert.equal(run('s.phase'),'prep');
t=35000;run('pollPhase()');assert.equal(run('s.phase'),'battle');assert.equal(run('combat.fighters.filter(f=>f.side===0).length'),0);assert(elements.get('boardWatermark').hidden);
run('tick(.05)');assert.equal(run('combat.result.won'),false);run('endCombat()');
assert.equal(run('s.phase'),'result');assert.equal(run('s.hp'),100);assert.equal(run('s.losses'),0);assert.equal(run('s.pveLosses'),1);assert.equal(run('s.deferredLoot.length'),2);assert(run('s.bots.every(b=>b.hp===100&&b.wins===0&&b.losses===0)'));assert.equal(run('phaseClock.read().seconds'),5);
t+=4999;run('pollPhase()');assert.equal(run('s.phase'),'result');
t+=1;run('pollPhase()');assert.equal(run('s.round'),2);assert.equal(run('s.gold'),4);assert.equal(run('s.level'),2);assert.equal(run('s.phase'),'prep');assert.equal(run('phaseClock.read().seconds'),30);
run('buy(0);move(s.units[0].uid,"board:27");move(s.units[0].uid,"board:28")');assert.equal(run('active().length'),1);assert.equal(run('s.units[0].slot'),'board:27');
run('s.selected=s.units[0].uid;render()');
assert.equal((elements.get('grid').innerHTML.match(/range-origin/g)||[]).length,1);
assert.equal((elements.get('grid').innerHTML.match(/in-range/g)||[]).length,run('BOARD.rangeCells(55,ABILITIES.RANGES[byId[s.units[0].id].role]).length'));
assert(elements.get('detailPanel').hidden);assert(!elements.get('rankPanel').hidden);
run('setScout(s.shop.find(Boolean),false)');assert(elements.get('detailPanel').hidden);
run('inspectUnit(s.units[0].uid)');assert(!elements.get('detailPanel').hidden);assert(elements.get('rankPanel').hidden);
assert(elements.get('detail').innerHTML.includes('기본 공격 사거리'));assert(elements.get('detail').innerHTML.includes('skill-panel'));assert(elements.get('detail').innerHTML.includes('inspectHp'));assert(elements.get('detail').innerHTML.includes('inspect-gear'));
run('closeInspector()');assert(elements.get('detailPanel').hidden);assert(!elements.get('rankPanel').hidden);
run('setScout(s.shop.find(Boolean),true)');assert(!elements.get('detailPanel').hidden);assert(elements.get('detail').innerHTML.includes('scout-traits'));
run('closeInspector();inspectUnit(s.units[0].uid)');

t+=30000;run('pollPhase()');assert.equal(run('s.phase'),'battle');assert.equal(run('combat.fighters.filter(f=>f.side===0).length'),1);assert(run('combat.fighters.some(f=>f.side===0&&f.x===BOARD.center(55).x&&f.y===BOARD.center(55).y)'));
run('combat.fighters.find(f=>f.side===0).hp=123;combat.fighters.find(f=>f.side===0).mana=47;updateBattleHUD()');
assert(elements.get('inspectHp').textContent.startsWith('123 /'));assert.equal(elements.get('inspectEnergy').textContent,'47 / 100');
run('closeInspector()');
console.log('PASS: rank-only default including hover, explicit inspection, shop preview, live combat vitals and close');
 // Resolve the next real neutral battle and continue into the third training fight.
for(let i=0;i<700&&!run('combat.ended');i++){t+=50;run('tick(.05)')}
assert(run('combat.ended'));run('endCombat()');t+=5000;run('pollPhase()');
assert.equal(run('roundLabel()'),'1-4');assert.equal(run('s.level'),3);assert.equal(run('s.phase'),'prep');assert.equal(run('s.coaches.length'),0);
assert.equal(run('s.hp'),100);assert.equal(run('s.wins+s.losses'),0);
// Give a valid lineup, defeat the third wave, check prize delivery and deferred loot.
run('s.units=[...COSTPOOL[3].slice(0,3)].map((p,i)=>newUnit(p,"board:"+i,2));s.streak=2');
t+=30000;run('pollPhase()');
for(let i=0;i<700&&!run('combat.ended');i++){t+=50;run('tick(.05)')}
assert(run('combat.ended'));assert(run('combat.result.won'));const hpBefore=run('s.hp');
run('endCombat()');assert.equal(run('s.hp'),hpBefore);assert.equal(run('s.streak'),2);assert.equal(run('s.deferredLoot.length'),0);
assert(run('s.inventory.length>0'));assert(elements.get('resultbox').innerHTML.includes('loot-pill'));
t+=5000;run('pollPhase()');
assert.equal(run('roundLabel()'),'2-1');assert.equal(run('s.phase'),'choice');assert.equal(run('phaseClock.read().seconds'),20);
t+=20000;run('pollPhase()');assert.equal(run('s.phase'),'prep');assert.equal(run('s.coaches.length'),1);assert.equal(run('phaseClock.read().seconds'),30);assert(!run('s.opp.neutral'));
assert(!elements.get('grid').innerHTML.includes('neutral-token'));
// Empty board loses its first real PvP match; the 8-person standings now change.
run('s.units=[];s.streak=0');t+=30000;run('pollPhase()');run('tick(.05);endCombat()');
assert(run('s.hp<100'));assert.equal(run('s.losses'),1);assert.equal(run('s.streak'),-1);assert(run('s.bots.some(b=>b.hp<100)'));
// Draft: no combat, no extra income/XP; AI lower-health picks and awarded player+item.
run('s.round=LEAGUE.rounds.find(r=>r.label==="2-3").index;s.phase="result";s.lastResult={kind:"league",won:false};s.hp=100;s.bots[0].hp=5;s.units=[];let draftBeforeGold=s.gold,draftBeforeXP=s.xp,draftBeforeLevel=s.level;nextRound()');
assert.equal(run('roundLabel()'),'2-4');assert.equal(run('s.phase'),'choice');assert.equal(run('s.opp'),null);
assert(elements.get('modal').innerHTML.includes('스카우트 드래프트'));assert(elements.get('modal').innerHTML.includes('taken'));assert(run('s.bots[0].draftPicks.length')>=1);const draftGold=run('s.gold'),draftXP=run('s.xp'),draftLevel=run('s.level'),draftIncome=run('totalIncome()');assert.equal(draftGold,run('draftBeforeGold'));assert.equal(draftXP,run('draftBeforeXP'));assert.equal(draftLevel,run('draftBeforeLevel'));
t+=20000;run('pollPhase()');assert.equal(run('roundLabel()'),'2-5');assert.equal(run('s.phase'),'prep');assert.equal(run('s.gold'),draftGold+draftIncome);assert.equal(run('s.pendingIncome'),null);assert.equal(run('s.level')===draftLevel?run('s.xp'):run('s.xp+XP['+draftLevel+']'),draftXP+2);assert.equal(run('s.units.length'),1);assert.equal(run('s.units[0].items.length'),1);
assert.equal(run('s.units.filter(u=>u.slot==="bench:temp").length'),0);
// The calendar covers all expected rounds and every robot uses the shared actual battle engine.
assert.equal(run('LEAGUE.rounds.length'),52);
assert.deepEqual(Array.from(run('LEAGUE.rounds.filter(r=>r.stage===1).map(r=>r.label)')),['1-2','1-3','1-4']);
for(let stage=2;stage<=8;stage++){assert.equal(run('LEAGUE.rounds.filter(r=>r.stage==='+stage+'&&r.kind==="league").length'),5);assert.equal(run('LEAGUE.rounds.filter(r=>r.stage==='+stage+'&&r.kind==="draft").length'),1);assert.equal(run('LEAGUE.rounds.filter(r=>r.stage==='+stage+'&&r.kind==="neutral").length'),1)}
assert.deepEqual(Array.from(run('LEAGUE.rounds.filter(r=>r.coach).map(r=>r.label)')),['2-1','3-2','4-2']);
assert.equal(run('ALL_PLAYERS.length'),181);assert.equal(run('PLAYERS.length'),80);
const neutralTests=run(`(()=>{
 const result=[];
 for(const info of LEAGUE.rounds.filter(r=>r.kind==='neutral')){
  s.round=info.index;s.phase='prep';s.units=PLAYERS.slice(0,Math.min(8,info.stage+2)).map((p,i)=>newUnit(p,'board:'+i,info.stage>=3?2:1));
  selectOpponent();startFight();
  for(let step=0;step<650&&!combat.ended;step++)tick(.05);
  if(!combat.ended||!combat.fighters.every(f=>[f.hp,f.st.range,f.st.atk,f.mana].every(Number.isFinite)))throw Error('neutral fight failed: '+info.label);
  result.push({label:info.label,name:s.opp.name,won:combat.result.won});s.phase='prep';
 }return result
})()`);
assert.equal(neutralTests.length,10);console.log('PASS: neutral battles',neutralTests.map(x=>x.label+':'+x.name).join(' | '));
run('beginGame()');assert.equal(run('s.round'),1);assert.equal(run('s.units.length'),0);assert.equal(run('s.inventory.length'),0);assert.equal(run('phaseClock.read().seconds'),35);
console.log('PASS: timed training rounds, partial/rolled loot, no PvP damage or streak change, first coach and league combat, shared draft AI priority, draft reward, clean restart.');

// Leftmost bench auto-fill on deadline, no replacement of manually placed units.
const priorityTest=run(`(()=>{
 beginGame();
 const manual=newUnit(PLAYERS[0],'board:27'),left=newUnit(PLAYERS[1],'bench:0'),middle=newUnit(PLAYERS[2],'bench:3'),right=newUnit(PLAYERS[3],'bench:6');
 s.units=[right,middle,manual,left];s.level=3;render();
 return {manual:manual.uid,left:left.uid,middle:middle.uid,right:right.uid}
})()`);
assert(elements.get('boardHint').textContent.includes('2명 자동 출전'));
assert.equal(run('active().length'),1);
t+=34999;run('pollPhase()');assert.equal(run('active().length'),1);
t+=1;run('pollPhase()');assert.equal(run('s.phase'),'battle');assert.equal(run('active().length'),3);
assert.equal(run('s.units.find(u=>u.uid==='+priorityTest.manual+').slot'),'board:27');
assert(run('active().some(u=>u.uid==='+priorityTest.left+')'));assert(run('active().some(u=>u.uid==='+priorityTest.middle+')'));
assert.equal(run('s.units.find(u=>u.uid==='+priorityTest.right+').slot'),'bench:6');
assert.equal(run('combat.fighters.filter(f=>f.side===0).length'),3);
assert(elements.get('logs').innerHTML.includes('자동 출전 2명'));
// At every level the same cap controls automatic deploy, click/drag and XP.
const caps=run(`(()=>{
 let checked=[];
 for(let level=1;level<=10;level++){
  beginGame();s.level=level;
  const manual=newUnit(PLAYERS[0],'board:27');s.units=[manual,...Array.from({length:9},(_,i)=>newUnit(PLAYERS[i+1],'bench:'+i)).reverse()];
  const placed=autoDeploy();if(placed.length!==level-1||active().length!==level||manual.slot!=='board:27')throw Error('capacity '+level);
  if(new Set(s.units.map(u=>u.slot)).size!==s.units.length)throw Error('duplicate slot');
  for(let i=0;i<placed.length;i++)if(placed[i].id!==PLAYERS[i+1].id)throw Error('bench order');
  const extra=bench()[0];if(extra){const before=extra.slot;move(extra.uid,'board:0');if(extra.slot!==before)throw Error('manual cap bypass')}
  checked.push(level)
 }
 beginGame();s.level=9;s.xp=XP[9]-1;gainXP(1);if(s.level!==10||s.xp!==0)throw Error('level 10');
 gainXP(1000);render();if(s.level!==10||s.xp!==0||!$('xpBtn').disabled)throw Error('max level');
 for(const info of LEAGUE.rounds.filter(r=>r.kind==='league')){s.round=info.index;selectOpponent();if(s.bots.some(b=>b.roster.length>b.level||b.level>10))throw Error('AI cap')}
 if(!s.bots.some(b=>b.level===10&&b.roster.length===10))throw Error('AI level 10 missing');
 return checked
})()`);
assert.deepEqual(Array.from(caps),[1,2,3,4,5,6,7,8,9,10]);
run('beginGame();s.level=3;s.units=PLAYERS.slice(0,5).map((p,i)=>newUnit(p,"bench:"+i))');t+=35000;run('pollPhase()');
assert.equal(run('active().length'),3);assert.equal(run('bench().length'),2);assert.equal(run('combat.fighters.filter(f=>f.side===0).length'),3);
run('beginGame()');
console.log('PASS: timed leftmost bench auto-fill, original slot preservation, empty board rescue, all 10 level caps, XP, AI capacity.');

// Pointer events share the same validated actions on mouse and touch.
function pointerSource(kind,index,sourceId){
 const e=elem('source');e.dataset[kind==='buy'?'buy':kind==='item'?'item':'unit']=String(index);e.closest=sel=>{
  if(sel==='#shop,#inventory,#grid,#benchGrid')return elements.get(sourceId);
  if(kind==='buy'&&sel==='[data-buy]'||kind==='item'&&sel==='[data-item]'||kind==='unit'&&sel==='.token[data-unit]:not(.enemy-token)')return e;
  return null
 };return e
}
function targetSlot(slot){const e=elem('target');e.dataset.slot=slot;e.closest=sel=>sel==='[data-slot]'?e:null;return e}
function pointer(kind,source,index,dest,sourceId,pointerType='mouse'){
 const origin=pointerSource(kind,index,sourceId),evt={button:0,isPrimary:true,pointerId:1,pointerType,target:origin,clientX:100,clientY:500,preventDefault:noop};
 context.evt=evt;run('dragDown(evt)');assert(run('!!dragState&&!dragState.active'));
 hit=dest;context.evt={...evt,clientX:190,clientY:280};run('dragMove(evt)');assert(run('dragState.active'));assert(run('!!dragGhost'));
 run('dragUp(evt)');assert.equal(run('dragState'),null);assert.equal(run('dragGhost'),null)
}
run('beginGame();s.shop=Array(5).fill(COSTPOOL[1][0].id);s.gold=50;s.level=3;render()');
pointer('buy',null,0,targetSlot('board:9'),'shop');
assert.equal(run('s.gold'),49);assert.equal(run('active()[0].slot'),'board:9');assert.equal(run('s.shop[0]'),null);
pointer('buy',null,1,targetSlot('bench:6'),'shop','touch');
assert.equal(run('s.gold'),48);assert.equal(run('bench()[0].slot'),'bench:6');
pointer('buy',null,2,targetSlot('board:9'),'shop');
assert.equal(run('s.gold'),48);assert(run('s.shop[2]!==null'));
pointer('buy',null,2,targetSlot('board:10'),'shop');
assert.equal(run('s.gold'),47);assert.equal(run('s.units.length'),1);assert.equal(run('s.units[0].star'),2);assert.equal(run('s.units[0].slot'),'board:9');
// Drag equipment without selecting a player, then to a benched player; auto-combine then fill next slot.
run('s.inventory=[ITEMS[0].id,ITEMS[1].id,ITEMS[2].id,ITEMS[3].id,ITEMS[4].id];s.selected=null;s.units.push(newUnit(PLAYERS[2],"bench:2"));render()');
pointer('item',null,0,targetSlot('board:9'),'inventory','touch');
pointer('item',null,0,targetSlot('board:9'),'inventory');
assert.equal(run('at("board:9").items.length'),1);assert.equal(run('s.inventory.length'),3);
pointer('item',null,0,targetSlot('board:9'),'inventory');
assert.equal(run('s.inventory.length'),2);
pointer('item',null,0,targetSlot('bench:2'),'inventory');
assert.equal(run('at("bench:2").items.length'),1);assert.equal(run('s.inventory.length'),1);
pointer('item',null,0,targetSlot('board:0'),'inventory');assert.equal(run('s.inventory.length'),1);
// Drag previously owned units, including a swap; empty or invalid drops do not destroy inventory.
const moving=run('at("bench:2").uid');pointer('unit',null,moving,targetSlot('board:12'),'benchGrid');assert.equal(run('at("board:12").uid'),moving);assert.equal(run('at("board:12").items.length'),1);
run('s.gold=50;s.level=3;s.units=Array.from({length:9},(_,i)=>newUnit(PLAYERS[i+10],"bench:"+i));s.shop=[COSTPOOL[1][0].id,...s.shop.slice(1)];render()');
assert.equal(run('purchaseBlock(s.shop[0])'),'벤치 만석');
pointer('buy',null,0,targetSlot('board:4'),'shop');assert.equal(run('active().length'),1);assert.equal(run('bench().length'),9);
run('s.level=1;s.shop[0]=COSTPOOL[1][0].id;render()');
assert.equal(run('purchaseBlock(s.shop[0],"board:5")'),'출전 정원 초과');
run('s.level=2;s.gold=0;render()');assert.equal(run('purchaseBlock(s.shop[0],"board:5")'),'골드 부족');
// A stale drag cannot spend gold after a reroll/round transition.
run('s.gold=50;let beforeDrag={kind:"buy",index:0,id:s.shop[0],game:s,round:s.round};s.shop[0]=COSTPOOL[1][1].id');
assert.equal(run('completeDrag(beforeDrag,"board:5")'),false);assert.equal(run('s.gold'),50);
// Verify interest at every threshold and that each combat pays based on pre-income gold only.
for(const [g,expected] of [[0,0],[9,0],[10,1],[19,1],[20,2],[29,2],[30,3],[39,3],[40,4],[49,4],[50,5],[100,5]]){assert.equal(run('interestFor('+g+')'),expected)}
assert.deepEqual(Array.from(run('LEAGUE.rounds.slice(0,8).map(baseIncome)')),[2,2,3,4,5,5,0,5]);
for(const [n,expected] of [[0,0],[1,0],[2,1],[3,1],[4,1],[5,2],[6,3],[20,3]]){assert.equal(run('streakIncome('+n+')'),expected);assert.equal(run('streakIncome('+(-n)+')'),expected)}
run('beginGame();s.round=4;s.gold=49;s.streak=5;s.coaches=[]');assert.equal(run('awardLeagueWin()'),1);assert.equal(run('s.gold'),50);assert.equal(run('roundIncome().save'),5);assert.equal(run('roundIncome().base'),5);assert.equal(run('roundIncome().streak'),2);
run('s.coaches=["win"];s.gold=0');assert.equal(run('awardLeagueWin()'),3);assert.equal(run('s.gold'),3);
run('beginGame();s.gold=49;render()');assert.equal(elements.get('interestValue').textContent,'+4');assert.equal((elements.get('interestPips').innerHTML.match(/class="on"/g)||[]).length,4);
run('s.phase="result";s.lastResult={kind:"neutral",won:true};s.gold=49;let expectedIncome=roundIncome().base+4+roundIncome().streak;nextRound()');assert.equal(run('s.gold'),49+run('expectedIncome'));assert.equal(run('roundIncome().save'),5);
run('beginGame()');
console.log('PASS: mouse/touch drag buy, exact board/bench slots, merge, blocked/occupied drops, direct buy with full bench, item drag, move, stale source and all interest thresholds.');

// Verify the shop UI still exposes all actionable state after the visual redesign.
const shop=elements.get('shop');
assert.equal((shop.innerHTML.match(/class="offer-trait /g)||[]).length,15);
assert.equal((shop.innerHTML.match(/class="portrait offer-portrait"/g)||[]).length,5);
assert.equal((shop.innerHTML.match(/data-card-portrait/g)||[]).length,(shop.innerHTML.match(/<img /g)||[]).length);
assert.equal((shop.innerHTML.match(/class="offer-footer"/g)||[]).length,5);
assert.equal((shop.innerHTML.match(/class="offer-price"/g)||[]).length,5);
assert(!shop.innerHTML.includes('class="offer-ownership'));
run('s.shop=Array(5).fill(COSTPOOL[1][0].id);renderShop();buy(0)');
assert(shop.innerHTML.includes('class="offer-ownership owned"'));
run('buy(1)');
assert(shop.innerHTML.includes('class="offer-ownership ready"'));
assert(shop.innerHTML.includes('영입 시 2성'));
assert(shop.innerHTML.includes('data-scout='));
assert.equal((html.match(/id="gold"/g)||[]).length,1);
assert(html.includes('grid-template-areas:"odds money tools"'));
assert(html.includes('grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)'));
console.log('PASS: five photo/right cards, three left traits each, name & price footer, owned and immediate merge highlights, centered gold grid and scouting access.');

// Execute every real roster candidate and star through the actual battle ability engine.
// Ally states expose heals/conditionals and front-row enemies expose AoE/chain mechanics.
const exercised=run(`(()=>{
 let n=0,signatures=0,effectKinds=new Set(),seen=new Set();
 for(const p of ALL_PLAYERS){
  const def=ABILITIES.get(p);if(def.signature){signatures++;seen.add(def.name)}
  for(const star of [1,2,3]){
   const unit=newUnit(p,'board:3',star),other=newUnit(ALL_PLAYERS[0],'board:4',star);
   s.units=[unit,other];s.opp={roster:[1,2,3,4].map((i)=>newUnit(ALL_PLAYERS[i],'board:'+i,star))};
   const f=makeFighter(unit,0,31),ally=makeFighter(other,0,32),enemies=s.opp.roster.map((u,i)=>makeFighter(u,1,[24,23,25,17][i]));
   f.hp=Math.round(f.maxHP*.38);ally.hp=Math.round(ally.maxHP*.32);
   for(const e of enemies)e.hp=Math.round(e.maxHP*.38);
   combat={fighters:[f,ally,...enemies],time:1,vfx:[],texts:[],freeze:0,lastSkillSound:0,shake:0,shakeAt:0};
   f.mana=100;castSkill(f,enemies[0]);
   if(!combat.texts.some(x=>x.kind==='skill'&&x.text===def.name))throw Error('Missing cast: '+p.name);
   if(def.damage&&f.damageDone<=0)throw Error('Missing damage: '+p.name);
   if(def.support&&f.healingDone+f.shield+ally.shield<=0)throw Error('Missing support: '+p.name);
   if(f.mana!==(def.refund||0))throw Error('Incorrect energy '+p.name);
   if(def.damage?.break)effectKinds.add('break');if(def.damage?.slow)effectKinds.add('slow');
   if(def.damage?.stun)effectKinds.add('stun');if(def.haste)effectKinds.add('haste');if(def.support)effectKinds.add('support');
   for(const e of combat.fighters){if(![e.hp,e.mana,e.shield,e.x,e.y,currentAttackSpeed(e)].every(Number.isFinite)||e.hp<0||e.hp>e.maxHP||e.shield<0||e.mana>100)throw Error('Invalid fighter '+p.name)}
   n++;
  }
 }
 return {n,signatures,unique:seen.size,effects:effectKinds.size};
})()`);
assert.equal(exercised.n,543);assert.equal(exercised.signatures,49);assert.equal(exercised.unique,49);assert.equal(exercised.effects,5);
console.log('PASS: all 181 players × three stars cast through actual battle engine; 49 unique signature names, damage/support/mana and finite fighter states.');
// Targeted, deterministic tests of status durations and attack range.
run(`(()=>{
 const p=byId['60-SAM-투-009'],u=newUnit(p,'board:3'),v=newUnit(ALL_PLAYERS[1],'board:0');
 s.units=[u];s.opp={roster:[v]};const f=makeFighter(u,0,31),e=makeFighter(v,1,24);
 combat={fighters:[f,e],time:10,vfx:[],texts:[],freeze:0,lastSkillSound:0,shake:0,shakeAt:0};
 e.hp=e.maxHP; e.maxHP=e.hp=100000;castSkill(f,e);
 if(e.stunUntil!==11.4||conditionValue(e,'break')!==.28)throw Error('debuff was not applied');
 combat.time=15;if(conditionValue(e,'break')!==0)throw Error('debuff did not expire');
 if(distance(f,e)!==1||f.st.range!==4)throw Error('hex combat range mismatch');
})()`);
console.log('PASS: real stun/armor break, expiry and exact attack distance.');
// Run complete mixed high-cost 10-v-10 matches (not just isolated casts).
const matches=run(`(()=>{
 const high=ALL_PLAYERS.filter(p=>p.cost>=4);let totalCasts=0;
 for(let match=0;match<24;match++){
  const roster=Array.from({length:20},(_,i)=>high[(match*7+i*3)%high.length]);
  s.units=roster.slice(0,10).map((p,i)=>newUnit(p,'board:'+i,(match%3)+1));
  s.opp={roster:roster.slice(10).map((p,i)=>newUnit(p,'board:'+i,(match%3)+1))};
  const fighters=[...active().map(u=>makeFighter(u,0,Number(u.slot.split(':')[1])+BOARD.SIDE_CELLS)),...botPositions(s.opp.roster).map(({u,idx})=>makeFighter(u,1,idx))];
  combat={fighters,time:0,vfx:[],texts:[],freeze:0,lastSkillSound:0,shake:0,shakeAt:0,ended:false};
  let casts=0,oldFloat=floatText;floatText=(f,txt,col,big,kind)=>{if(kind==='skill')casts++;oldFloat(f,txt,col,big,kind)};
  try{for(let step=0;step<650&&!combat.ended;step++)tick(.05)}finally{floatText=oldFloat}
  if(!combat.ended||!combat.result)throw Error('match did not resolve');
  if(!fighters.every(f=>[f.hp,f.shield,f.mana,f.x,f.y].every(Number.isFinite)&&f.hp>=0&&f.mana>=0&&f.mana<=100))throw Error('invalid simulation');
  totalCasts+=casts;
 }
 return totalCasts;
})()`);
assert(matches>0);
console.log('PASS: 24 complete ten-v-ten signature-skill matches, '+matches+' skill casts.');

// Field-watermark capacity and compact trait rows are live; bench and duplicates
// must not activate a synergy or falsely inflate its count.
run('beginGame();s.level=1;let hudP=PLAYERS[0];s.units=[newUnit(hudP,"board:27"),newUnit(hudP,"bench:0")];render()');
assert.equal(elements.get('ownCount').textContent,'1/1');
assert(elements.get('ownCount').classList.contains('capacity-full'));
assert.equal((elements.get('traits').innerHTML.match(/data-trait=/g)||[]).length,3);
assert.equal(elements.get('traitCount').textContent,'0 활성');
assert.equal((elements.get('traits').innerHTML.match(/trait-live-count">1<small>/g)||[]).length,3);
run('s.level=3;let hudQ=PLAYERS.find(p=>p.id!==hudP.id&&p.team===hudP.team);s.units.push(newUnit(hudQ,"board:26"));render()');
assert.equal(elements.get('ownCount').textContent,'2/3');
assert(!elements.get('ownCount').classList.contains('capacity-full'));
assert.match(elements.get('traits').innerHTML,/^<div class="trait on"/);
assert(elements.get('traits').innerHTML.includes('trait-step met'));
assert(run('counts(active())[hudP.team]===2'));
run('move(s.units.find(u=>u.id===hudQ.id).uid,"bench:1")');
assert.equal(elements.get('ownCount').textContent,'1/3');
assert.equal(elements.get('traitCount').textContent,'0 활성');
console.log('PASS: field capacity open/full, phase visibility, distinct on-field synergy counts, active-first sorting, bench transfer.');

// Gear rail is ten visual positions, not a gameplay limit; duplicate stacks
// dereference the original inventory index and retain the existing equip rules.
run('beginGame();s.inventory=["bat","glove","bat","spike","bat"];s.units=[newUnit(PLAYERS[0],"board:0")];render()');
assert.equal(elements.get('gearCount').textContent,5);
assert.equal((elements.get('inventory').innerHTML.match(/class="item"/g)||[]).length,3);
assert.equal((elements.get('inventory').innerHTML.match(/class="gear-empty"/g)||[]).length,7);
assert.match(elements.get('inventory').innerHTML,/data-item="0" data-gear-id="bat"[\s\S]*?<span class="gear-stack">3<\/span>/);
assert(elements.get('coachRail').hidden);
run('s.selected=s.units[0].uid;equip(0)');
assert.equal(run('s.inventory.length'),4);
assert.equal(run('s.units[0].items[0]'),'bat');
assert.match(elements.get('inventory').innerHTML,/data-item="1" data-gear-id="bat"[\s\S]*?<span class="gear-stack">2<\/span>/);
run('s.inventory=Array(14).fill("bat");s.coaches=["def"];render()');
assert.equal(elements.get('gearCount').textContent,14);
assert.match(elements.get('inventory').innerHTML,/class="gear-stack">14<\/span>/);
assert.equal((elements.get('inventory').innerHTML.match(/class="gear-empty"/g)||[]).length,9);
assert(!elements.get('coachRail').hidden);
console.log('PASS: vertical gear rail, 10 slots, stacked quantities, correct equip indices, unlimited inventory, coach rail visibility.');
run('beginGame()');
assert.equal(run('ITEMS.length'),8);
assert.equal(run('new Set(completed.map(i=>i.id)).size'),36);
assert.equal(run('new Set(COACHES.map(i=>i.name)).size'),60);
for(let i=0;i<3;i++)assert.equal(run('COACHES.filter(c=>c.grade==='+i+').length'),20);
run(`for(const a of ITEMS)for(const b of ITEMS){
 const u=newUnit(PLAYERS[0],'board:1');s.units=[u];s.inventory=[a.id,b.id];
 equip(0,u.uid);equip(0,u.uid);
 if(u.items.length!==1||u.items[0]!==recipeKey(b.id,a.id)||s.inventory.length)throw Error('combine');
 const st=stats(u,[u],0);if(!Object.values(st).every(Number.isFinite))throw Error('stat');
}`);
run('s.units[0].items=["bat+bat","glove+glove","helmet"];s.inventory=["helmet","bat"]');
assert(run('equip(0,s.units[0].uid)'));assert(!run('equip(0,s.units[0].uid)'));assert.equal(run('s.inventory.length'),1);
run(`for(const c of COACHES){
 s.coaches=[c.id];s.units=[newUnit(PLAYERS[0],'bench:0')];applyReward(c,true);applyReward(c,false);
 const st=stats(s.units[0],s.units,0);if(!Object.values(st).every(Number.isFinite))throw Error(c.name);
}`);
run('s.coaches=[COACHES.find(c=>c.reward?.rich).id]');assert.equal(run('interestFor(115)'),10);
run(`beginGame();s.units=[newUnit(PLAYERS[0],'board:2'),newUnit(PLAYERS[1],'board:3')];
 s.units[0].items=['helmet+helmet'];s.units[1].items=['bat+glove','bat+spike','rosin+rosin'];startFight();
 {const [a,b]=combat.fighters;b.hp=1;doDamage(b,a,100000);
 if(!a.alive||!a.revived||b.hp<=1||a.damageTaken!==b.damageDone||currentAttackSpeed(b)<=b.st.as)throw Error('combat procs');
 doDamage(b,a,100000);if(a.alive)throw Error('second revive')}
`);
console.log('PASS: 64 component orders, 36 recipes, full-slot combine, 60 perks, revival, lifesteal, stacking and damage metrics');
