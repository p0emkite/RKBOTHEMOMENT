const assert=require('node:assert/strict'),P=require('../autochess/portrait-frame.js');
const samples=[[739,1400],[602,1400],[1272,1400],[1060,1400],[1600,800]];
for(const [sw,sh] of samples)for(const [fw,fh] of [[57,58],[110,83],[180,120],[40,55]]){
 const a=P.layout(sw,sh,fw,fh);
 assert(a&&Math.abs(a.width/a.height-sw/sh)<1e-10);
 assert(a.top>=0&&a.top<fh*.08);
 assert(a.left>=0&&a.left+a.width<=fw+1e-8);
 assert(a.scale>0);
}
assert(P.upperFraction(.45)<P.upperFraction(.95));
const w=100,h=100,rgba=new Uint8ClampedArray(w*h*4);
for(let y=10;y<90;y++)for(let x=55;x<(y<55?80:95);x++)rgba[(y*w+x)*4+3]=255;
const a=P.analyzeAlpha(rgba,w,h),l=P.layout(100,100,64,60,a);
assert(a&&a.top>=.09&&a.top<=.11);
assert(a.upperBand(.58).left>.5);
assert(Math.abs(l.top+a.top*l.height-2.1)<1e-8);
assert(l.left<0); // off-center subject must be centered in the visible frame
assert.equal(P.analyzeAlpha(new Uint8ClampedArray(400).fill(255),10,10),null);
assert.equal(P.layout(0,100,50,50),null);
console.log('PASS: top-first crop, original aspect ratios, narrow/tall/wide and small cards, off-center cutout, opaque/fallback images');
