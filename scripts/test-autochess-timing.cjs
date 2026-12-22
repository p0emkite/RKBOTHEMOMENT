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
let t=0;const elements=new Map(),store=new Map();
const noop=()=>{};const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),measureText:()=>({width:20})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
function elem(id){
 const cls=new Set();let markup='';
 const e={id,dataset:{},style:{setProperty:noop},clientWidth:960,clientHeight:480,children:[],classList:{add:(...a)=>a.forEach(x=>cls.add(x)),remove:(...a)=>a.forEach(x=>cls.delete(x)),contains:x=>cls.has(x),toggle:(x,v)=>{if(v??!cls.has(x))cls.add(x);else cls.delete(x)}},addEventListener:noop,querySelectorAll:()=>[],querySelector:()=>null,getContext:()=>ctx,contains:()=>false,hasAttribute:()=>false,setAttribute:noop};
 Object.defineProperty(e,'innerHTML',{get:()=>markup,set:v=>{markup=v;for(const m of v.matchAll(/id="([^"]+)"/g)){if(!elements.has(m[1]))elements.set(m[1],elem(m[1]))}}});
 return e;
}
for(const m of html.matchAll(/id="([^"]+)"/g))elements.set(m[1],elem(m[1]));
elements.get('speedButtons').children=[1,2,4].map(v=>Object.assign(elem('speed'+v),{dataset:{speed:String(v)}}));
const context=vm.createContext({console,performance:{now:()=>t},document:{getElementById:id=>elements.get(id)||null,querySelectorAll:()=>[],querySelector:()=>null,addEventListener:noop},Image:class{},matchMedia:()=>({matches:true}),requestAnimationFrame:()=>1,cancelAnimationFrame:noop,setInterval:noop,setTimeout:noop,clearTimeout:noop,devicePixelRatio:1,localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v)},location:{origin:'https://rtm.test'},parent:{postMessage:noop},addEventListener:noop,alert:noop,confirm:()=>true});
context.window=context;
for(const file of ['roster.js','players.js','phase-clock.js','board-geometry.js','skills.js'])vm.runInContext(read(file),context,{filename:file});
const source=read('game.js').replace(/setInterval\(pollPhase,125\);document\.addEventListener\('visibilitychange',pollPhase\);\s*startNew\(true\);\s*$/,'');
vm.runInContext(source,context,{filename:'game.js'});
const run=x=>vm.runInContext(x,context);
run("soundOn=false;drawBattle=()=>{};combatSfx=()=>{};clearFusion=()=>{};clearDrag=()=>{};PLAYERS=ROSTER.complete(ALL_PLAYERS,[ALL_PLAYERS[0].id]).map(id=>byId[id]);COSTPOOL=Array.from({length:6},(_,i)=>PLAYERS.filter(p=>p.cost===i));favoriteId=ALL_PLAYERS[0].id;beginGame()");
assert.equal(run('s.units.length'),0);assert.equal(run('s.inventory.length'),0);assert.equal(run('s.gold'),12);assert.equal(run('s.shop.filter(Boolean).length'),5);assert.equal(run('s.phase'),'prep');
assert(!elements.get('grid').innerHTML.includes('data-unit='));
assert.equal((elements.get('grid').innerHTML.match(/class="cell hex-cell /g)||[]).length,56);
assert.equal((elements.get('grid').innerHTML.match(/data-slot="board:/g)||[]).length,28);
assert.equal((elements.get('benchGrid').innerHTML.match(/data-slot="bench:/g)||[]).length,9);
assert(!elements.get('benchGrid').innerHTML.includes('data-unit='));
assert.equal(run('phaseClock.read().seconds'),35);
t=34999;run('pollPhase()');assert.equal(run('s.phase'),'prep');
t=35000;run('pollPhase()');assert.equal(run('s.phase'),'battle');assert.equal(run('combat.fighters.filter(f=>f.side===0).length'),0);
run('tick(.05)');assert.equal(run('combat.result.won'),false);run('endCombat()');
assert.equal(run('s.phase'),'result');assert(run('s.hp<100'));assert.equal(run('phaseClock.read().seconds'),5);
t+=4999;run('pollPhase()');assert.equal(run('s.phase'),'result');
t+=1;run('pollPhase()');assert.equal(run('s.round'),2);assert.equal(run('s.phase'),'prep');assert.equal(run('phaseClock.read().seconds'),30);
run('buy(0);move(s.units[0].uid,"board:27");move(s.units[0].uid,"board:28")');assert.equal(run('active().length'),1);assert.equal(run('s.units[0].slot'),'board:27');
run('s.selected=s.units[0].uid;render()');
assert.equal((elements.get('grid').innerHTML.match(/range-origin/g)||[]).length,1);
assert.equal((elements.get('grid').innerHTML.match(/in-range/g)||[]).length,run('BOARD.rangeCells(55,ABILITIES.RANGES[byId[s.units[0].id].role]).length'));
assert(elements.get('detail').innerHTML.includes('기본 공격 사거리'));assert(elements.get('detail').innerHTML.includes('skill-panel'));

t+=30000;run('pollPhase()');assert.equal(run('s.phase'),'battle');assert.equal(run('combat.fighters.filter(f=>f.side===0).length'),1);assert(run('combat.fighters.some(f=>f.side===0&&f.x===BOARD.center(55).x&&f.y===BOARD.center(55).y)'));
// Resolve a legitimate battle simulation to the next reward phase.
for(let i=0;i<700&&!run('combat.ended');i++){t+=50;run('tick(.05)')}
assert(run('combat.ended'));run('endCombat()');t+=5000;run('pollPhase()');
assert.equal(run('s.round'),3);assert.equal(run('s.phase'),'choice');assert.equal(run('phaseClock.read().seconds'),20);
t+=20000;run('pollPhase()');assert.equal(run('s.phase'),'prep');assert.equal(run('s.coaches.length'),1);assert.equal(run('phaseClock.read().seconds'),30);
run('beginGame()');assert.equal(run('s.round'),1);assert.equal(run('s.units.length'),0);assert.equal(run('s.inventory.length'),0);assert.equal(run('phaseClock.read().seconds'),35);
console.log('PASS: empty first board/bench/gear, 5 unbought offers, automatic loss with no deployed units, automatic next round, timed battle with recruited unit, auto reward and clean restart.');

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
// Run complete mixed high-cost 8-v-8 matches (not just isolated casts).
const matches=run(`(()=>{
 const high=ALL_PLAYERS.filter(p=>p.cost>=4);let totalCasts=0;
 for(let match=0;match<24;match++){
  const roster=Array.from({length:16},(_,i)=>high[(match*7+i*3)%high.length]);
  s.units=roster.slice(0,8).map((p,i)=>newUnit(p,'board:'+i,(match%3)+1));
  s.opp={roster:roster.slice(8).map((p,i)=>newUnit(p,'board:'+i,(match%3)+1))};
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
console.log('PASS: 24 complete eight-v-eight signature-skill matches, '+matches+' skill casts.');
