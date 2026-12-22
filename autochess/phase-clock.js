/* Monotonic deadline clock. Expiry is consumed before the callback runs, so
   re-entrant ticks, hidden tabs and rapid input cannot advance a phase twice. */
(function(root){
'use strict';
function create(now=()=>performance.now()){
 let state=null;
 function clear(){state=null}
 function arm(phase,seconds,onExpire){
  if(!phase||!Number.isFinite(seconds)||seconds<=0||typeof onExpire!=='function')throw new TypeError('Invalid phase clock');
  const duration=seconds*1000;
  state={phase,duration,deadline:now()+duration,onExpire};
  return read();
 }
 function read(){
  if(!state)return null;
  const remaining=Math.max(0,state.deadline-now());
  return {phase:state.phase,remaining,seconds:Math.ceil(remaining/1000),ratio:Math.min(1,remaining/state.duration),duration:state.duration};
 }
 function poll(){
  if(!state||now()<state.deadline)return false;
  const expired=state;state=null;expired.onExpire();return true;
 }
 return {arm,clear,read,poll};
}
const api={create};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RKBOPhaseClock=api;
})(typeof window!=='undefined'?window:globalThis);
