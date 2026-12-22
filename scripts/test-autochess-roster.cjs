const assert=require('node:assert/strict');
global.window={};require('../autochess/players.js');
const P=window.RKBOAutoPlayers,R=require('../autochess/roster.js');
assert.equal(P.length,181);
let seed=20261222;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
for(let i=0;i<500;i++){
 const ids=R.complete(P,[],rng);assert(R.report(P,ids).valid);
 const pinned=ids.slice(0,Math.floor(rng()*80));
 const filled=R.complete(P,pinned,rng);assert(filled&&R.report(P,filled).valid&&pinned.every(id=>filled.includes(id)));
 assert(R.normalizeConfig(P,{version:1,season:60,mode:'fixed',selectedIds:ids}));
}
const excess=P.filter(p=>p.team==='DOO'&&p.grade==='브론즈').slice(0,5).map(p=>p.id);
assert.equal(R.complete(P,excess),null);
assert.equal(R.complete(P,['not-a-player']),null);
assert.equal(R.normalizeConfig(P,{version:1,season:60,mode:'fixed',selectedIds:excess}),null);
console.log('Auto Chess roster: 500 valid runs, pinned selections and invalid input verified');
