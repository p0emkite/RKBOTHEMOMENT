/* Shared, deterministic validation + randomized feasible completion for RKBO Auto Chess. */
(function(root){
'use strict';
const TEAMS=['DOO','LG','LOT','SAM','SSG','NC','HAN','KIA'], GRADES=['브론즈','실버','골드','코랄','다이아몬드'];
const TARGET=[17,17,17,17,12], CAPS=[5,5,5,5,5], TEAM_TARGET=10, TOTAL=80;
const cost=p=>GRADES.indexOf(p.grade);
const matrix=()=>TEAMS.map(()=>Array(5).fill(0));
const shuffled=(items,rng=Math.random)=>{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function report(players,ids){
 const available=matrix(), counts=matrix(), lookup=new Map(players.map(p=>[p.id,p])), seen=new Set(), invalid=[];
 for(const p of players){const t=TEAMS.indexOf(p.team),c=cost(p);if(t>=0&&c>=0)available[t][c]++}
 for(const id of ids){const p=lookup.get(id);if(!p||seen.has(id)||!TEAMS.includes(p.team)||cost(p)<0){invalid.push(id);continue}seen.add(id);counts[TEAMS.indexOf(p.team)][cost(p)]++}
 const teams=counts.map(r=>r.reduce((a,b)=>a+b,0)), costs=TARGET.map((_,c)=>counts.reduce((s,r)=>s+r[c],0));
 const violations=[];
 counts.forEach((row,t)=>row.forEach((n,c)=>{if(n>CAPS[c])violations.push({team:TEAMS[t],cost:c+1,type:'over',amount:n-CAPS[c]});else if(available[t][c]>0&&!n)violations.push({team:TEAMS[t],cost:c+1,type:'missing',amount:1})}));
 const valid=!invalid.length&&seen.size===TOTAL&&teams.every(n=>n===TEAM_TARGET)&&costs.every((n,c)=>n===TARGET[c])&&!violations.length;
 return {available,counts,teams,costs,violations,invalid,total:seen.size,valid};
}
function complete(players,ids=[],rng=Math.random){
 const r=report(players,ids);if(r.invalid.length)return null;
 const base=r.counts.map((row,t)=>row.map((n,c)=>Math.max(n,Number(r.available[t][c]>0))));
 const caps=r.available.map(row=>row.map((n,c)=>Math.min(n,CAPS[c])));
 if(base.some((row,t)=>row.some((n,c)=>n>caps[t][c])))return null;
 const tr=base.map(row=>TEAM_TARGET-row.reduce((a,b)=>a+b,0)), cr=TARGET.map((n,c)=>n-base.reduce((a,row)=>a+row[c],0));
 if(tr.some(n=>n<0)||cr.some(n=>n<0))return null;
 // Bipartite residual network: source -> teams -> costs -> sink.
 const S=0,T=14,graph=Array.from({length:15},()=>[]),edges=matrix();
 function add(u,v,cap){const a={to:v,cap,rev:graph[v].length,original:cap};const b={to:u,cap:0,rev:graph[u].length,original:0};graph[u].push(a);graph[v].push(b);return a}
 for(const t of shuffled(TEAMS.map((_,i)=>i),rng)){add(S,1+t,tr[t]);for(const c of shuffled([0,1,2,3,4],rng))edges[t][c]=add(1+t,9+c,caps[t][c]-base[t][c])}
 for(const c of shuffled([0,1,2,3,4],rng))add(9+c,T,cr[c]);
 let flow=0;while(true){const prev=Array(15).fill(null),q=[S];prev[S]=[-1,-1];for(let i=0;i<q.length&&!prev[T];i++){let u=q[i];for(let j=0;j<graph[u].length;j++){let e=graph[u][j];if(e.cap>0&&!prev[e.to]){prev[e.to]=[u,j];q.push(e.to)}}}if(!prev[T])break;
 let d=Infinity;for(let v=T;v!==S;){let [u,j]=prev[v];d=Math.min(d,graph[u][j].cap);v=u}for(let v=T;v!==S;){let [u,j]=prev[v],e=graph[u][j];e.cap-=d;graph[v][e.rev].cap+=d;v=u}flow+=d;
 }
 if(flow!==tr.reduce((a,b)=>a+b,0))return null;
 const chosen=new Set(ids);
 TEAMS.forEach((team,t)=>GRADES.forEach((grade,c)=>{const e=edges[t][c],n=base[t][c]+e.original-e.cap-r.counts[t][c];for(const p of shuffled(players.filter(p=>p.team===team&&p.grade===grade&&!chosen.has(p.id)),rng).slice(0,n))chosen.add(p.id)}));
 const result=[...chosen];return report(players,result).valid?result:null;
}
function normalizeConfig(players,cfg){if(cfg?.season!==60||cfg?.version!==1)return null;if(cfg.mode==='random')return {version:1,season:60,mode:'random',selectedIds:[]};if(cfg.mode==='fixed'&&Array.isArray(cfg.selectedIds)&&report(players,cfg.selectedIds).valid)return {version:1,season:60,mode:'fixed',selectedIds:[...cfg.selectedIds]};return null}
const api={TEAMS,GRADES,TARGET,CAPS,TEAM_TARGET,TOTAL,cost,report,complete,normalizeConfig,shuffled};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RKBOAutoRoster=api;
})(typeof window!=='undefined'?window:globalThis);
