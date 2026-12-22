/* RKBO original baseball abilities. All multipliers use the game's attack stat.
   Costs 1–3 share position templates; every 60th-season 4/5-cost candidate is hand authored. */
(function(root){
'use strict';
const RANGES=Object.freeze({SP:4,RP:3,CP:2,C:1,IF:1,OF:4,DH:1});
const ROLES=['SP','RP','CP','C','IF','OF','DH'];
const D=(power,extra={})=>({power,...extra});
const H=(target,heal=0,shield=0)=>({target,heal,shield});
const make=(name,effect)=>({name,...effect});
const BASE={
 1:{
 SP:make('직구',{damage:D(2.25)}),RP:make('릴리프 피치',{damage:D(1.8),refund:12}),CP:make('마지막 공',{damage:D(2.35)}),
 C:make('안정된 사인',{support:H('selfWeak',.15,.05)}),IF:make('정면 스윙',{damage:D(2.15)}),OF:make('외야 송구',{damage:D(2.3)}),DH:make('장타 스윙',{damage:D(2.45)})},
 2:{
 SP:make('낙차 커브',{damage:D(2.3,{splash:.65,radius:1,maxSplash:2})}),RP:make('투구 릴레이',{damage:D(0,{hits:[1.35,1.05]}),refund:14}),CP:make('클로징 피치',{damage:D(2.3,{execute:{below:.4,bonus:.7}})}),
 C:make('수비 지휘',{support:H('selfWeak',.18,.08)}),IF:make('더블 플레이',{damage:D(1.9,{splash:1.05,radius:1,maxSplash:2})}),OF:make('레이저 송구',{damage:D(2.3,{crit:true})}),DH:make('대형 아치',{damage:D(2.8)})},
 3:{
 SP:make('승부구',{damage:D(2.6,{splash:.85,radius:1,maxSplash:2,slow:{amount:.15,seconds:2}})}),RP:make('불펜의 열기',{damage:D(0,{hits:[1.35,1.05,.55]}),refund:20}),CP:make('삼진 선언',{damage:D(2.5,{execute:{below:.45,bonus:1.05}})}),
 C:make('위기 관리',{support:H('selfWeak',.22,.10),conditional:{below:.4,shield:.10}}),IF:make('병살의 순간',{damage:D(2.2,{splash:1.15,radius:1,maxSplash:2,break:{amount:.18,seconds:3}})}),OF:make('정밀 장타',{damage:D(2.65,{crit:true,execute:{below:.45,bonus:.4}})}),DH:make('만루의 기회',{damage:D(3.0,{execute:{below:.5,bonus:.65}})})}
};
// [Name, tactical recipe]. Recipes deliberately vary by recorded player strengths;
// titles are original in-game names, not claims about real players.
const SIGNATURE={
 '60-DOO-타-001':make('잠실을 가르는 36호',{damage:D(3.05,{crit:true,splash:1.15,radius:2,maxSplash:2})}),
 '60-HAN-타-006':make('불꽃 아치',{damage:D(2.75,{splash:1.45,radius:1,maxSplash:2})}),
 '60-HAN-타-008':make('선구안의 지배자',{damage:D(2.7,{target:'weak',execute:{below:.5,bonus:1.4},break:{amount:.25,seconds:4}})}),
 '60-HAN-타-012':make('설원의 정밀타',{damage:D(0,{hits:[1.65,1.4],target:'weak',slow:{amount:.27,seconds:3}})}),
 '60-HAN-투-001':make('불꽃 불펜',{damage:D(2.6,{splash:.95,radius:1,maxSplash:2}),refund:20}),
 '60-HAN-투-005':make('정교한 릴리스',{damage:D(2.3,{break:{amount:.24,seconds:4}}),refund:28}),
 '60-HAN-투-006':make('완벽한 제구',{damage:D(2.4,{stun:1.15}),support:H('self',0,.13)}),
 '60-HAN-투-007':make('철벽 마운드',{damage:D(2.4,{splash:.9,radius:1,maxSplash:3}),support:H('selfWeak',0,.24)}),
 '60-HAN-투-008':make('고대의 역투',{damage:D(2.45,{execute:{below:.45,bonus:.8}}),support:H('self',.10,.10)}),
 '60-HAN-투-009':make('버티는 원석',{damage:D(2.25,{splash:.8,radius:1,maxSplash:2}),support:H('self',.2,.17)}),
 '60-KIA-타-003':make('백호의 글러브',{damage:D(2.0,{splash:.85,radius:1,maxSplash:2}),support:H('selfWeak',0,.23)}),
 '60-KIA-타-006':make('72개의 질주',{damage:D(2.6,{target:'weak',crit:true}),haste:{amount:.38,seconds:5},refund:22}),
 '60-KIA-타-007':make('39개의 번개',{damage:D(0,{hits:[1.4,1.25],target:'weak'}),haste:{amount:.28,seconds:4}}),
 '60-KIA-타-008':make('호랑이의 전광석화',{damage:D(2.65,{crit:true,splash:1.15,radius:1,maxSplash:3}),haste:{amount:.24,seconds:4}}),
 '60-KIA-타-010':make('59번의 질주',{damage:D(2.35,{crit:true,slow:{amount:.22,seconds:3}}),haste:{amount:.32,seconds:4}}),
 '60-KIA-타-011':make('승리의 사인',{support:H('team',.18,.12),conditional:{below:.5,shield:.13},refund:18}),
 '60-KIA-투-003':make('고라니의 폭풍 연투',{damage:D(0,{hits:[1.5,1.25,1.0],break:{amount:.2,seconds:4}}),refund:30}),
 '60-KIA-투-006':make('정밀한 여왕의 투구',{damage:D(2.75,{splash:1.0,radius:2,maxSplash:3,stun:.95}),support:H('self',0,.15)}),
 '60-KIA-투-007':make('위기 탈출 45',{damage:D(2.45,{slow:{amount:.24,seconds:3}}),support:H('weak',0,.24)}),
 '60-KIA-투-010':make('무실점의 방벽',{damage:D(2.25,{break:{amount:.3,seconds:4}}),support:H('selfWeak',.10,.20)}),
 '60-KIA-투-011':make('평균자책 1.74의 철벽',{damage:D(2.9,{splash:1.15,radius:2,maxSplash:3}),support:H('self',.19,.25)}),
 '60-KIA-투-012':make('리코의 제구 폭풍',{damage:D(2.8,{chain:2,chainPower:1.15,stun:1.1}),refund:18}),
 '60-LG-투-003':make('160K 볼난사',{damage:D(0,{hits:[1.35,1.25,1.15,.85],splash:.8,radius:1,maxSplash:2}),refund:20}),
 '60-LOT-타-008':make('예스! 34호 역전포',{damage:D(3.15,{execute:{below:.5,bonus:1.35},splash:1.0,radius:1,maxSplash:2})}),
 '60-LOT-타-009':make('부산의 수비벽',{damage:D(2.0,{slow:{amount:.2,seconds:3}}),support:H('selfWeak',.13,.19)}),
 '60-LOT-투-002':make('체리빛 불펜',{damage:D(2.6,{chain:2,chainPower:1.15}),support:H('self',.17,.18),refund:20}),
 '60-LOT-투-007':make('강철의 이닝이터',{damage:D(2.85,{splash:1.0,radius:1,maxSplash:3}),support:H('selfWeak',0,.24)}),
 '60-LOT-투-010':make('191K 폭풍 삼진',{damage:D(3.15,{chain:3,chainPower:1.15,break:{amount:.23,seconds:4}}),refund:15}),
 '60-NC-타-005':make('다이노스의 철옹성',{damage:D(2.25,{splash:1.2,radius:1,maxSplash:3}),support:H('team',0,.12)}),
 '60-NC-타-006':make('마코토의 정밀 병살',{damage:D(2.4,{splash:1.3,radius:1,maxSplash:2,break:{amount:.21,seconds:3}})}),
 '60-NC-타-013':make('수린의 작전 타임',{support:H('selfWeak',.24,.16),conditional:{below:.4,shield:.12},refund:10}),
 '60-NC-투-003':make('공룡의 강속구',{damage:D(2.7,{splash:.9,radius:1,maxSplash:2,slow:{amount:.2,seconds:3}})}),
 '60-NC-투-005':make('127K 결전구',{damage:D(2.8,{chain:2,chainPower:.9}),refund:14}),
 '60-SAM-타-002':make('사자의 선구안',{damage:D(2.55,{target:'weak',execute:{below:.45,bonus:.75}}),refund:16}),
 '60-SAM-타-004':make('푸른 25호 아치',{damage:D(3.05,{crit:true,splash:1.2,radius:2,maxSplash:3})}),
 '60-SAM-타-008':make('3할 4푼의 정교함',{damage:D(0,{hits:[1.45,1.25],break:{amount:.17,seconds:3}}),haste:{amount:.25,seconds:4}}),
 '60-SAM-타-009':make('내야의 수호 사인',{damage:D(1.85,{stun:.85}),support:H('selfWeak',.14,.23)}),
 '60-SAM-타-011':make('35호 청색 충격파',{damage:D(2.9,{splash:1.55,radius:1,maxSplash:3,break:{amount:.2,seconds:3}}),support:H('self',0,.17)}),
 '60-SAM-타-013':make('43호 홈런 폭발',{damage:D(3.1,{crit:true,splash:1.05,radius:1,maxSplash:2})}),
 '60-SAM-투-001':make('130K 푸른 폭풍',{damage:D(2.95,{chain:3,chainPower:1.0,slow:{amount:.25,seconds:3}})}),
 '60-SAM-투-002':make('단테의 제구 연타',{damage:D(0,{hits:[1.4,1.15,.65],break:{amount:.22,seconds:3}}),refund:22}),
 '60-SAM-투-004':make('달빛 변화구',{damage:D(2.3,{splash:.65,radius:1,maxSplash:2,stun:1.3}),refund:14}),
 '60-SAM-투-006':make('2.06의 마운드 봉쇄',{damage:D(2.35,{slow:{amount:.31,seconds:3}}),support:H('self',.15,.22)}),
 '60-SAM-투-007':make('마운드의 가면',{damage:D(2.5,{chain:2,chainPower:.85}),support:H('self',0,.16)}),
 '60-SAM-투-009':make('Jr. 핀포인트',{damage:D(3.0,{target:'weak',stun:1.4,break:{amount:.28,seconds:4}}),refund:15}),
 '60-SAM-투-011':make('98점의 정밀구',{damage:D(2.9,{chain:2,chainPower:1.35,break:{amount:.33,seconds:4}}),refund:20}),
 '60-SAM-투-012':make('아마나이의 세이브',{damage:D(2.65,{execute:{below:.5,bonus:1.2}}),support:H('weak',0,.13)}),
 '60-SAM-투-013':make('정밀 방어 진형',{damage:D(2.15,{break:{amount:.26,seconds:3}}),support:H('selfWeak',.09,.18)}),
 '60-SSG-투-010':make('123K 밤의 투구',{damage:D(2.7,{splash:1.0,radius:1,maxSplash:2,slow:{amount:.2,seconds:3}}),refund:12})
};
const pct=n=>Math.round(n*100)+'%';
const sec=n=>n+'초';
function describe(a){
 const out=[],d=a.damage,s=a.support;
 if(d){const hit=d.hits?d.hits.map(x=>pct(x)).join(' + '):pct(d.power);out.push((d.target==='weak'?'사거리 내 체력 비율이 가장 낮은 적':'공격 대상')+'에게 공격력 '+hit+' 피해'+(d.crit?' (확정 치명타)':''));
  if(d.splash)out.push('대상 주변 '+d.radius+'칸 최대 '+d.maxSplash+'명에게 '+pct(d.splash)+' 추가 피해');
  if(d.chain)out.push('대상 주변 2칸의 추가 적 최대 '+d.chain+'명에게 '+pct(d.chainPower)+' 연쇄 피해');
  if(d.execute)out.push('대상 체력 '+pct(d.execute.below)+' 미만이면 공격력 '+pct(d.execute.bonus)+' 추가 피해');
  if(d.break)out.push('피격 적의 방어력 '+pct(d.break.amount)+' 감소 ('+sec(d.break.seconds)+')');
  if(d.slow)out.push('피격 적의 공격 속도 '+pct(d.slow.amount)+' 감소 ('+sec(d.slow.seconds)+')');
  if(d.stun)out.push('피격 적 기절 '+sec(d.stun));
 }
 if(s){const label={self:'자신',weak:'체력 비율이 가장 낮은 아군',selfWeak:'자신과 체력 비율 최저 아군',team:'생존 아군 전체'}[s.target];out.push(label+' 최대 체력 기준 '+[s.heal?'회복 '+pct(s.heal):'',s.shield?'보호막 '+pct(s.shield):''].filter(Boolean).join(' · '))}
 if(a.conditional)out.push('지원 대상 체력 '+pct(a.conditional.below)+' 미만일 때 최대 체력 '+pct(a.conditional.shield)+' 추가 보호막');
 if(a.haste)out.push('자신의 공격 속도 +'+pct(a.haste.amount)+' ('+sec(a.haste.seconds)+')');
 if(a.refund)out.push('시전 직후 에너지 '+a.refund+' 회복');
 return out.join(' · ')+'.';
}
function get(p){
 const cost=p.cost||({브론즈:1,실버:2,골드:3,코랄:4,다이아몬드:5}[p.grade]||1);
 const role=p.role||(['SP','RP','CP','C','DH'].includes(p.pos)?p.pos:['1B','2B','3B','SS'].includes(p.pos)?'IF':'OF');
 const raw=SIGNATURE[p.id]||BASE[Math.min(cost,3)][role]||BASE[1].IF;
 return {...raw,signature:!!SIGNATURE[p.id],cost,desc:describe(raw)};
}
const api={RANGES,ROLES,BASE,SIGNATURE,get,describe};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RKBOSkills=api;
})(typeof window!=='undefined'?window:globalThis);
