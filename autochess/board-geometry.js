/* Staggered tactical hex board, independent of screen dimensions.
   Coordinates are logical tile units; rendered projection is calculated once per size. */
(function(root){
'use strict';
const COLS=7,SIDE_ROWS=4,ROWS=SIDE_ROWS*2,SIDE_CELLS=COLS*SIDE_ROWS,TOTAL=COLS*ROWS;
const STEP=.75,X_SPAN=COLS+.5,Y_SPAN=1+(ROWS-1)*STEP,Y_SCALE=Math.sqrt(3)/2/STEP,BENCH=9;
function center(index){
 if(!Number.isInteger(index)||index<0||index>=TOTAL)throw new RangeError('Invalid board cell');
 const row=Math.floor(index/COLS),col=index%COLS;
 return {row,col,x:col+.5+(row%2)*.5,y:.5+row*STEP};
}
function layout(width,height){
 const w=Math.max(1,width),h=Math.max(1,height);
 // Stadium camera: use the full available width AND height, with room for floating HUDs.
 // The projected hex shape widens on ultrawide desktops; logical distance remains unchanged.
 const desk=w>=851,topReserve=desk?Math.min(86,h*.18):h*.055,bottomReserve=desk?Math.min(26,h*.07):h*.075;
 const maxW=w*(desk?.765:.94),maxH=Math.max(.01,h-topReserve-bottomReserve);
 const projection=Math.max(.92,Math.min(2.65,(maxW/X_SPAN)/(maxH/Y_SPAN)));
 const tileH=Math.max(.01,Math.min(maxH/Y_SPAN,maxW/(X_SPAN*projection))),tileW=tileH*projection;
 const boardW=tileW*X_SPAN,boardH=tileH*Y_SPAN;
 return {tileW,tileH,boardW,boardH,left:(w-boardW)/2,top:topReserve+(maxH-boardH)/2};
}
function distance(a,b){return Math.hypot(a.x-b.x,(a.y-b.y)*Y_SCALE)}
// Fractional axial distance: integer on cell centers, continuous during movement.
function hexDistance(a,b){
 const dr=(a.y-b.y)/STEP,dq=(a.x-b.x)-dr/2;
 return Math.max(Math.abs(dq),Math.abs(dr),Math.abs(dq+dr));
}
function rangeCells(index,range){
 const start=center(index);
 return Array.from({length:TOTAL},(_,i)=>i).filter(i=>i!==index&&hexDistance(start,center(i))<=range+1e-8);
}
function clampPoint(x,y,margin=.30){
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 y=clamp(y,margin,Y_SPAN-margin);
 const row=clamp((y-.5)/STEP,0,ROWS-1),base=Math.floor(row),fraction=row-base;
 const offset=.5*(base%2?1-fraction:fraction);
 return {x:clamp(x,margin+offset,COLS-margin+offset),y};
}
function validSlot(slot){
 const m=/^(board|bench):(\d+)$/.exec(String(slot));if(!m)return false;
 const n=Number(m[2]);return n>=0&&n<(m[1]==='board'?SIDE_CELLS:BENCH);
}
function enemyCandidates(front){
 const rows=Array.from({length:SIDE_ROWS},(_,i)=>front?SIDE_ROWS-1-i:i);
 const cols=Array.from({length:COLS},(_,i)=>i).sort((a,b)=>Math.abs(a-(COLS-1)/2)-Math.abs(b-(COLS-1)/2)||a-b);
 return rows.flatMap(r=>cols.map(c=>r*COLS+c));
}
const api={COLS,SIDE_ROWS,ROWS,SIDE_CELLS,TOTAL,STEP,X_SPAN,Y_SPAN,Y_SCALE,BENCH,center,layout,distance,hexDistance,rangeCells,clampPoint,validSlot,enemyCandidates};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RKBOBoard=api;
})(typeof window!=='undefined'?window:globalThis);
