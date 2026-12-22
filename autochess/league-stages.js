/* RKBO league calendar and original neutral training squads.
   Round numbers are display labels; index is one-based and stable. */
(function(root){
'use strict';
const rounds=[];
let combatNo=0,pvpNo=0;
function add(stage,step,kind,coach=false){
 if(kind!=='draft')combatNo++;
 if(kind==='league')pvpNo++;
 rounds.push(Object.freeze({index:rounds.length+1,stage,step,label:stage+'-'+step,kind,coach,combatNo,pvpNo}));
}
for(let step=2;step<=4;step++)add(1,step,'neutral');
for(let stage=2;stage<=8;stage++)for(let step=1;step<=7;step++)
 add(stage,step,step===4?'draft':step===7?'neutral':'league',(stage===2&&step===1)||((stage===3||stage===4)&&step===2));
const NEUTRALS={
 training:{name:'훈련 로봇',role:'IF',color:'#7ecab6',skill:{name:'기초 타격',damage:{power:1.4}}},
 pitching:{name:'피칭 머신',role:'SP',color:'#79cdec',skill:{name:'고속 연속 투구',damage:{power:0,hits:[1.0,.85]}}},
 batting:{name:'배팅 머신',role:'DH',color:'#e9ad70',skill:{name:'강철 풀스윙',damage:{power:2.1,splash:.75,radius:1,maxSplash:2}}},
 defense:{name:'수비 로봇',role:'C',color:'#a2b9d3',skill:{name:'수비 포메이션',support:{target:'team',heal:0,shield:.09}}},
 umpire:{name:'심판 로봇',role:'IF',color:'#e1c27e',boss:true,skill:{name:'아웃 판정',damage:{power:2.25,splash:1.1,radius:2,maxSplash:4,stun:.75}}},
 guardian:{name:'스타디움 가디언',role:'IF',color:'#c2a2f4',boss:true,skill:{name:'스타디움 봉쇄',damage:{power:2.6,splash:1.25,radius:2,maxSplash:5,slow:{amount:.22,seconds:3}},support:{target:'self',heal:0,shield:.06}}}
};
const get=index=>rounds[index-1]||null;
function wave(round){
 if(!round||round.kind!=='neutral')return null;
 const stage=round.stage,step=round.step;
 const unit=(type,hp,atk,armor,as,range,loot,energy=0)=>({type,hp,atk,armor,as,range,loot,energy});
 const gold=n=>({kind:'gold',amount:n}),gear={kind:'gear'},recruit=cost=>({kind:'recruit',cost});
 if(stage===1){
  if(step===2)return {name:'훈련 로봇 · 기초 훈련',units:[unit('training',340,30,12,.8,1,gold(2)),unit('training',340,30,12,.8,1,gear)]};
  if(step===3)return {name:'훈련 로봇 · 실전 훈련',units:[unit('training',470,40,18,.85,1,gold(2)),unit('training',470,40,18,.85,1,null),unit('training',500,43,18,.85,1,recruit(1))]};
  return {name:'훈련 로봇 · 최종 훈련',units:[unit('training',620,52,22,.9,1,gold(3)),unit('training',620,52,22,.9,1,null),unit('training',700,56,24,.9,1,gear)]};
 }
 if(stage===2)return {name:'피칭 머신',units:[unit('pitching',1450,99,32,1.0,4,gear),unit('pitching',1450,99,32,1.0,4,gold(4)),unit('pitching',1150,89,27,1.0,3,recruit(2))]};
 if(stage===3)return {name:'배팅 머신',units:[unit('batting',1900,140,43,1.0,1,gear),unit('batting',1900,140,43,1.0,1,gold(5)),unit('batting',1600,125,38,1.1,1,recruit(3))]};
 if(stage===4)return {name:'수비 로봇 군단',units:[unit('defense',2450,115,72,.85,1,gear),unit('defense',2450,115,72,.85,1,null),unit('defense',2100,105,65,.9,1,gold(6)),unit('pitching',1850,145,35,1.1,4,recruit(3))]};
 if(stage===5)return {name:'심판 로봇 · 보스',units:[unit('umpire',15200,275,75,.92,1,gear,40),unit('defense',2400,130,68,.9,1,gold(8)),unit('pitching',2200,155,42,1,4,gear)]};
 const mult=1+(stage-6)*.36;
 return {name:'스타디움 가디언 · 보스',units:[unit('guardian',Math.round(19500*mult),Math.round(325*mult),88+(stage-6)*8,.95,1,gear,55),unit('batting',Math.round(3100*mult),Math.round(175*mult),55,1.05,1,gold(8+stage-6)),unit('pitching',Math.round(3000*mult),Math.round(190*mult),45,1.05,4,recruit(Math.min(5,stage-2))),unit('defense',Math.round(3000*mult),Math.round(150*mult),80,.9,1,gear)]};
}
function draftCost(stage,pick){return stage===2?2:stage===3?2+(pick%2):stage===4?3+(pick%2):Math.min(5,3+(pick%3))}
const api={rounds:Object.freeze(rounds),get,wave,NEUTRALS,draftCost};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RKBOLeague=api;
})(typeof window!=='undefined'?window:globalThis);
