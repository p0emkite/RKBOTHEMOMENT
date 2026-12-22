const assert=require('node:assert/strict');
const G=require('../autochess/board-geometry.js');
assert.equal(G.SIDE_CELLS,28);assert.equal(G.TOTAL,56);assert.equal(G.BENCH,9);
const cells=Array.from({length:G.TOTAL},(_,i)=>G.center(i));
assert.equal(new Set(cells.map(c=>[c.x,c.y].join(','))).size,56);
for(let r=0;r<G.ROWS;r++)assert.equal(cells.filter(c=>c.row===r).length,7);
const mid=G.center(24);
assert.equal(cells.filter(c=>Math.abs(G.distance(c,mid)-1)<1e-9).length,6);
for(const [w,h] of [[300,230],[580,195],[960,480],[1800,720],[400,800]]){
 const l=G.layout(w,h);
 assert(l.left>=0&&l.top>=0&&l.left+l.boardW<=w+1e-6&&l.top+l.boardH<=h+1e-6);
 for(const c of cells){
  const x=l.left+c.x*l.tileW,y=l.top+c.y*l.tileH;
  assert(x-l.tileW/2>=-1e-6&&x+l.tileW/2<=w+1e-6);
  assert(y-l.tileH/2>=-1e-6&&y+l.tileH/2<=h+1e-6);
 }
}
for(const front of [true,false]){
 const a=G.enemyCandidates(front);
 assert.equal(a.length,28);assert.equal(new Set(a).size,28);
 assert(a.every(i=>i>=0&&i<28));assert.equal(G.center(a[0]).row,front?3:0);
}
assert(G.validSlot('board:27'));assert(!G.validSlot('board:28'));assert(G.validSlot('bench:8'));assert(!G.validSlot('bench:9'));
console.log('PASS: 56 distinct cells, 28/side, six equidistant neighbors, responsive bounds, unique opponent placements, 9 bench slots');

// Game uses fractional axial distance; circles must follow hex rings exactly.
assert.equal(G.rangeCells(24,1).length,6);
assert.equal(G.rangeCells(24,2).length,18);
assert.equal(G.rangeCells(24,3).length,36);
for(let i=0;i<G.TOTAL;i++)for(let j=0;j<G.TOTAL;j++){
 const d=G.hexDistance(G.center(i),G.center(j));assert(Math.abs(d-Math.round(d))<1e-8);
 assert.equal(d,G.hexDistance(G.center(j),G.center(i)));
}
assert.deepEqual(G.rangeCells(0,1),[1,7]);
console.log('PASS: exact 1/2/3-hex rings, integer distances, edge clipping');

// Close-up stadium projection: fill the grass between the floating side HUDs.
for(const [w,h] of [[1920,680],[1365,690],[1280,500],[900,300]]){
 const l=G.layout(w,h);
 assert(l.boardW/w>=.70, 'board width '+w+' '+l.boardW);
 assert(l.boardH/h>=.70, 'board height '+h+' '+l.boardH);
 for(const c of cells){assert(l.left+c.x*l.tileW>=0&&l.top+c.y*l.tileH<=h)}
}
const compact=G.layout(390,330);assert(compact.boardW/390>=.90);
console.log('PASS: close-up desktop pitch occupancy and compact responsive board');
