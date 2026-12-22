const assert=require('node:assert/strict');
global.window={};require('../autochess/players.js');
const P=window.RKBOAutoPlayers,R=require('../autochess/roster.js');
assert.equal(P.length,181);assert.deepEqual(R.CAPS,[5,5,5,5,5]);
let seed=20261222;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
let signatures=new Set();
function verify(ids,pins=[]){
 assert(ids&&ids.length===80);const r=R.report(P,ids);assert(r.valid);
 assert.equal(new Set(ids).size,80);assert.deepEqual(r.teams,Array(8).fill(10));assert.deepEqual(r.costs,[17,17,17,17,12]);
 assert(r.counts.every((row,t)=>row.every((n,c)=>r.available[t][c]===0?n===0:n>=1&&n<=5)));
 assert(pins.every(id=>ids.includes(id)));signatures.add([...ids].sort().join('|'));
}
for(let i=0;i<1000;i++){
 const ids=R.complete(P,[],rng);verify(ids);
 const pinned=ids.slice(0,Math.floor(rng()*80));verify(R.complete(P,pinned,rng),pinned);
}
for(const p of P)for(let i=0;i<10;i++)verify(R.complete(P,[p.id],rng),[p.id]);
const six=P.filter(p=>p.team==='DOO'&&p.grade==='브론즈').slice(0,6).map(p=>p.id);
assert.equal(six.length,6);assert.equal(R.complete(P,six),null);
assert(R.report(P,six).violations.some(v=>v.team==='DOO'&&v.cost===1&&v.type==='over'));
const five=six.slice(0,5);verify(R.complete(P,five,rng),five);
assert(!R.report(P,five).violations.some(v=>v.team==='DOO'&&v.cost===1&&v.type==='over'));
assert.equal(R.complete(P,['not-a-player']),null);
assert.equal(R.complete(P,[P[0].id,P[0].id]),null);
assert(signatures.size>3000);
console.log('PASS: 3,810 feasible rosters; 181/181 favorite candidates x 10; 5 allowed, 6 rejected, all quotas satisfied; '+signatures.size+' distinct lineups.');
