const assert=require('node:assert/strict'),P=require('../autochess/portrait-frame.js');
const samples=[[739,1400],[602,1400],[1272,1400],[1060,1400],[1600,800],[1200,862],[1400,1400]];
const frames=[[57,58],[110,83],[180,120],[40,55],[43,66]];
function checked(sw,sh,fw,fh,b=null){
 const a=P.layout(sw,sh,fw,fh,b),bounds=b||{left:0,top:0,right:1,bottom:1};
 assert(a&&Math.abs(a.width/a.height-sw/sh)<1e-10);
 const top=a.top+bounds.top*a.height,bottom=a.top+bounds.bottom*a.height;
 assert(top>=-1e-8&&top<fh*.08);
 assert(bottom>=fh-1e-8,'subject must reach card bottom');
 const head=b?.upperBand(.27)||bounds,headWidth=(head.right-head.left)*a.width;
 if(headWidth<=fw-2*Math.min(2,fw*.035)){
   assert(a.left+head.left*a.width>=-1e-8);
   assert(a.left+head.right*a.width<=fw+1e-8);
 }
 assert(a.scale>0);return a;
}
for(const [sw,sh] of samples)for(const [fw,fh] of frames)checked(sw,sh,fw,fh);
assert(P.upperFraction(.45)<P.upperFraction(.95));
function silhouette(w,h,paint){
 const rgba=new Uint8ClampedArray(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(paint(x,y))rgba[(y*w+x)*4+3]=255;
 return P.analyzeAlpha(rgba,w,h);
}
const a=silhouette(100,100,(x,y)=>y>=10&&y<90&&x>=55&&x<(y<55?80:95));
assert(a&&a.top>=.09&&a.top<=.11);
assert(a.upperBand(.58).left>.5);
assert(checked(100,100,64,60,a).left<0);
// Short, wide, offset portrait: a narrow head with broad shoulders.
const wide=silhouette(140,100,(x,y)=>y>=12&&y<92&&(y<35?x>=95&&x<112:x>=12&&x<128));
assert(wide);
for(const [fw,fh] of frames)checked(1400,1000,fw,fh,wide);
assert.equal(P.analyzeAlpha(new Uint8ClampedArray(400).fill(255),10,10),null);
assert.equal(P.layout(0,100,50,50),null);
console.log('PASS: height fill, head framing, aspect ratio, wide/short/off-center cutouts, opaque fallback');
