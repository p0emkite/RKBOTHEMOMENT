const assert=require('node:assert/strict');
const {tracks,shuffleBag}=require('../rkbo-bgm.js');
assert.equal(tracks.length,9);
for(let n=0,last=-1;n<500;n++){
 const bag=shuffleBag(tracks.length,last);
 assert.equal(new Set(bag).size,tracks.length);
 assert.notEqual(bag[0],last);
 last=bag.at(-1);
}
console.log('PASS: 9-track shuffle bag, every track once per cycle, no adjacent repeats over 500 cycles');
