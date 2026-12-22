/* Frame the upper body on a shop card without modifying the original asset.
   Transparent cutouts use their silhouette, opaque/cross-origin images use geometry. */
(function(root){
'use strict';
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const whole={left:0,top:0,right:1,bottom:1};
const cache=new Map();
function span(hist,trim=.003){
 const sum=hist.reduce((a,b)=>a+b,0);if(!sum)return null;
 const cutoff=sum*trim;let lo=0,hi=hist.length-1,n=0;
 while(lo<hi&&n+hist[lo]<=cutoff){n+=hist[lo++];}
 n=0;while(hi>lo&&n+hist[hi]<=cutoff){n+=hist[hi--];}
 return [lo,hi+1];
}
function upperFraction(ratio){
 // Narrow full-body photos need more zoom than broad illustrations/group photos.
 return clamp(.58+.34*Math.max(0,ratio-.42),.58,.91);
}
function analyzeAlpha(rgba,w,h){
 if(!rgba||w<1||h<1||rgba.length<w*h*4)return null;
 let solid=0;const rows=Array(h).fill(0),cols=Array(w).fill(0);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  if(rgba[(y*w+x)*4+3]>=48){rows[y]++;cols[x]++;solid++}
 }
 if(solid<w*h*.02||solid>w*h*.98)return null;
 const xx=span(cols),yy=span(rows);if(!xx||!yy)return null;
 // Keep the top of the silhouette (hat/hair), trimming only insignificant pixels.
 const [top,bottom]=span(rows,.0002),[left,right]=xx;
 return {left:left/w,top:top/h,right:right/w,bottom:bottom/h,
  upperBand(fraction){
   const coverage=Array(w).fill(0),end=Math.min(h,Math.max(top+1,Math.ceil(top+(bottom-top)*fraction)));
   for(let y=top;y<end;y++)for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>=48)coverage[x]++;
   const bounds=span(coverage,.002)||xx;
   return {left:bounds[0]/w,right:bounds[1]/w};
  }};
}
function layout(sw,sh,fw,fh,subject=null){
 if(![sw,sh,fw,fh].every(v=>Number.isFinite(v)&&v>0))return null;
 const b=subject||whole;
 const bw=Math.max(1,(b.right-b.left)*sw),bh=Math.max(1,(b.bottom-b.top)*sh);
 const ratio=bw/bh,frac=upperFraction(ratio);
 const band=subject?.upperBand?subject.upperBand(frac):b;
 const bandWidth=Math.max(1,(band.right-band.left)*sw);
 const topPad=Math.min(3,fh*.035),horizontalPad=Math.min(2,fw*.035);
 // Fill the full card height even for wide/short cutouts. Shoulder/body edges
 // may leave the frame; prefer keeping the upper (head) region visible.
 const head=subject?.upperBand?subject.upperBand(.27):b;
 const headWidth=Math.max(1,(head.right-head.left)*sw);
 const fillScale=(fh-topPad+1)/bh;
 const upperScale=(fh-topPad)/(bh*frac);
 const scale=Math.max(fillScale,Math.min(upperScale,(fw*1.22)/bandWidth,(fw-horizontalPad*2)/headWidth));
 const width=sw*scale,height=sh*scale;
 const headCenter=(head.left+head.right)/2,bodyCenter=(band.left+band.right)/2;
 let cx=headCenter*.75+bodyCenter*.25;
 // Keep the detected upper region on screen whenever it fits at the fill scale.
 const half=(fw/2-horizontalPad)/width;
 cx=head.right-head.left<=2*half?clamp(cx,head.right-half,head.left+half):headCenter;
 return {width,height,left:fw/2-cx*width,top:topPad-b.top*height,scale,upperFraction:frac};
}
function subjectFor(img){
 const key=img.currentSrc||img.src;
 if(cache.has(key))return cache.get(key);
 let subject=null;
 try{
  const canvas=root.document.createElement('canvas'),s=128/Math.max(img.naturalWidth,img.naturalHeight);
  canvas.width=Math.max(1,Math.round(img.naturalWidth*s));canvas.height=Math.max(1,Math.round(img.naturalHeight*s));
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(ctx){ctx.drawImage(img,0,0,canvas.width,canvas.height);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);subject=analyzeAlpha(pixels.data,canvas.width,canvas.height)}
 }catch(_){/* Image is cross-origin or cannot be sampled: keep a top-aligned ratio fit. */}
 // Bound retained sample data even if the player's assets are replaced repeatedly.
 if(cache.size>=256)cache.delete(cache.keys().next().value);
 cache.set(key,subject);return subject;
}
function fit(img){
 if(!img?.naturalWidth||!img.naturalHeight||!img.parentElement)return false;
 const frame=img.parentElement,w=frame.clientWidth,h=frame.clientHeight;
 if(!w||!h)return false;
 const l=layout(img.naturalWidth,img.naturalHeight,w,h,subjectFor(img));
 if(!l)return false;
 img.style.setProperty('--portrait-width',l.width.toFixed(2)+'px');
 img.style.setProperty('--portrait-height',l.height.toFixed(2)+'px');
 img.style.setProperty('--portrait-left',l.left.toFixed(2)+'px');
 img.style.setProperty('--portrait-top',l.top.toFixed(2)+'px');
 img.classList.add('portrait-fitted');
 frame.classList.add('portrait-loaded');
 return true;
}
function refresh(){
 root.document?.querySelectorAll('[data-card-portrait]').forEach(fit);
}
const api={layout,upperFraction,analyzeAlpha,fit,refresh};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else{
 root.RKBOPortrait=api;
 let raf=0;const schedule=()=>{if(!raf)raf=root.requestAnimationFrame(()=>{raf=0;refresh()})};
 root.addEventListener('resize',schedule,{passive:true});
 if(root.ResizeObserver&&root.document?.getElementById('shop')){
  const observer=new root.ResizeObserver(schedule);observer.observe(root.document.getElementById('shop'));
 }
}
})(typeof window!=='undefined'?window:globalThis);
