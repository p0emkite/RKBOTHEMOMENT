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
for(const file of ['roster.js','players.js','phase-clock.js','board-geometry.js'])vm.runInContext(read(file),context,{filename:file});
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
