"use strict";
const $=id=>document.getElementById(id);const marks=["","◎","○","▲","△","消"];const userPredictionMarks=["","◎","○","▲","△"];const requiredPredictionMarks=["◎","○","▲"];const MODEL_VERSION="6.0 条件付きロジット";const EXPERT_VERSION="6.0 専門家A〜D";
const sampleNames=["グランアステル","ミッドナイトベル","オーシャンリーフ","サクラヴァンガード","ノーブルクレスト","フェアリーステップ","キングスパーク","ルミナスゲート","アーバンレジェンド","ブルーロータス","カームブレイカー","ヴィクトワール"];
let horses=[],activeTab="win",history=[],raceResults=[],horseRecords=[],entryRaceInfo=null,resultDraft=[],resultDraftMeta={},entryDraft=[],entryDraftMeta=null,entryDraftDiagnostics={},selectedImageUrl=null,lastBackupAt=null;
let graded=[],lastCounts=null;
const keyOf=r=>[r.date,r.course,r.raceNumber].join('/');
let embeddedGraded=[],embeddedKeys=new Map(),embeddedMeta=null;
let opens60=[];
let archive60=[];

// Inputs are available before the start. Store outcomes only after producing all fields for a date.
function identity60(h,d){return h.name.normalize('NFKC').replace(/\s/g,'')+'|'+(+d.slice(0,4)-h.age)}
function class60(g){return ({'GⅠ':4,'GⅡ':3,'GⅢ':2,L:1,OP:0})[g]??0}
function observe60(index,r){
 const size=r.runners.filter(h=>!['取消','除外'].includes(h.status)).length;
 for(const h of r.runners){
  if(!(h.rank>0&&h.age&&h.name&&size>1))continue;
  const k=identity60(h,r.date),list=index.get(k)||[];
  list.unshift({d:r.date,rank:h.rank,n:size,q:(size-h.rank)/(size-1)-.5,g:class60(r.grade),dist:r.distance,s:r.surface,v:r.course,sex:h.sex,wt:+h.weight});
  index.set(k,list.slice(0,20));
 }
}
function input60(index,r,h){
 const age=+h.age,known=age>=2&&!!h.sex,all=known?(index.get(identity60(h,r.date))||[]):[];
 const a=all.filter(x=>x.d<r.date&&(x.sex===h.sex||['騙','せ','セ','騸'].includes(h.sex)&&['牡','騙','せ','セ','騸'].includes(x.sex))).slice(0,8);
 const form=a.slice(0,3),recent=a[0],days=recent?(Date.parse(r.date)-Date.parse(recent.d))/86400000:0;
 const mean=(q,f)=>q.reduce((s,x)=>s+f(x),0)/(q.length||1);
 const level=x=>x.q+.115*x.g,fit=x=>x.s===r.surface&&Math.abs(x.dist-r.distance)<=250;
 const matches=a.filter(fit),grade=class60(r.grade);
 const best=a.length?Math.max(...a.map(level)):0;
 const wt=h.weight>0?+h.weight-55:0,prime=age>0?Math.min(5,age)-4:0,older=age>0?Math.max(0,age-5):0;
 const lastQ=recent?.q||0,lastG=recent?recent.g-grade:0;
 return [wt,wt*wt/10,prime,older,+(h.sex==='牝'),h.gate>0?(+h.gate-4.5)/4:0,Math.log1p(a.length),+(!!recent),lastQ,lastG,
  mean(form,x=>x.q),mean(form,x=>x.g-grade),best,mean(a,x=>x.q),mean(matches,level),Math.log1p(matches.length),
  mean(a.filter(x=>x.v===r.course),level),mean(form,x=>+(x.rank===1)),mean(form,x=>+(x.rank<=3)),
  +(days>90),+(days>180),+(days>0&&days<=21),recent?+fit(recent):0,recent&&h.weight>0&&recent.wt>0?+h.weight-recent.wt:0,
  grade*lastQ,grade*best,grade*wt,+(r.surface==='ダート')*best,+(r.surface==='ダート')*older,older*best,
  +(!known),Math.log1p(a.filter(x=>x.g>=grade).length)];
}

const isOpen60=g=>g==='L'||g==='OP';
const all60=()=>graded.concat(opens60);
const scope60=(s,g)=>s==='all'||(s==='G'?['GⅠ','GⅡ','GⅢ'].includes(g):s===g);
function classify60(m){
 const header=normalizePdfText(m.rawHeader||m.name||'').split(/過去4走|馬名\s*\/|前走|性齢/)[0];
 const compact=header.replace(/\s/g,'');
 const names=Array.from(header.matchAll(/(?:札幌|函館|福島|新潟|東京|中山|中京|京都|阪神|小倉)\s*(?:\d+\s*日\s*)?\d{1,2}\s*R\s*(?:第\s*\d+\s*回\s*)?([^\n]*?)(?=本賞金|付加賞|コース\s*\d|サラ系|[234]歳(?:以上)?\s*(?:オープン|新馬|未勝利|\d勝)|発走|$)/g),a=>a[1]);
 let name=(names.find(a=>a.trim()&&!/^\s*20\d\d年/.test(a))||m.name||'').replace(/\s+/g,'').replace(/(?:札幌|函館|福島|新潟|東京|中山|中京|京都|阪神|小倉)\d{1,2}R.*$/,'').replace(/^第\d+回/,'').replace(/\(?(リステッド|L|OP|G(?:I{1,3}|[123]))\)?$/i,'');
 if(/障害|J[.・･]?G(?:I|\d)|未勝利|新馬|[123]勝(?:クラス|特別)|(?:500|1000|1600)万下|[0-9]+万円以下|Jpn[123I]/i.test(compact))return {...m,name,grade:'',unsupported:true};
 const alias=s=>normalizePdfText(s||'').replace(/\s|[・‧]/g,'').replace(/ステークス/g,'S').replace(/カップ/g,'C').replace(/ハンデキャップ/g,'H').toUpperCase();
 const matches=t=>{let a=alias(t),b=alias(name);return a&&b&&(a===b||Math.min(a.length,b.length)>=3&&(a.endsWith(b)||b.endsWith(a)))};
 const actual=all60().find(r=>r.date===m.date&&r.course===m.course&&r.raceNumber===m.raceNumber&&(!m.distance||r.distance===m.distance)&&(!m.surface||r.surface===m.surface)&&(matches(r.name)||matches(r.fullName)));
 const plan=planned60.find(([d,g,n,c,dist,rn,s])=>d===m.date&&c===m.course&&rn===m.raceNumber&&(!m.distance||dist===m.distance)&&(!m.surface||s===m.surface)&&matches(n));
 const gradeDate=races156.find(([d,g,n,c])=>d===m.date&&c===m.course&&matches(n));
 const listed=/\(L\)|リステッド|\bListed\b/i.test(compact)||/\sL(?:\s|$)/.test(header);
 const op=/\(OP\)|オープン特別|\sOP(?:\s|$)/i.test(header);
 const explicit=compact.match(/G(III|II|I|[123])(?=\)|本賞金|付加賞|[234]歳|$)/);
 const tag=explicit?({I:'GⅠ',II:'GⅡ',III:'GⅢ',1:'GⅠ',2:'GⅡ',3:'GⅢ'})[explicit[1]]:listed?'L':op?'OP':'';
 const fixed=actual?.grade||plan?.[1]||(gradeDate?'G'+gradeDate[1]:'');
 const guess=resolveJraGrade(name,m.date);
 const grade=tag&&fixed&&tag!==fixed?'':fixed||tag||(/第\d+回/.test(compact)?guess:'');
 const allowOpen=/オープン/.test(compact)||listed||op;
 return {...m,name,grade,locked60:!!fixed&&!!grade,allowOpen,unsupported:!grade&&!allowOpen&&!tag&&!fixed};
}
function preview60(m){
 if(m.unsupported)return;
 const opts=['GⅠ','GⅡ','GⅢ',...(m.allowOpen||isOpen60(m.grade)?['L','OP']:[])];
 $('entryPreview').querySelector('h3').insertAdjacentHTML('afterend','<label class="select60">競走区分<select id="entryClass60" '+(m.locked60?'disabled':'')+'><option value="">区分を確認してください</option>'+opts.map(v=>'<option value="'+v+'">'+(v==='L'?'L（リステッド）':v==='OP'?'OP（オープン特別）':v)+'</option>').join('')+'</select></label>'+(m.locked60?'':'<p class="hint">公式出馬表の区分を確認してください。オープン表記は重賞・Lにも共通します。</p>'));
 $('entryClass60').value=m.grade||'';
 $('entryClass60').onchange=e=>{entryDraftMeta.grade=e.target.value;renderEntryPreview()};
}
// Historical results and validated PDF recent runs share the same feature builder.
function class601(raw){
 const s=String(raw||'').normalize('NFKC').replace(/\s/g,'');
 const match=s.match(/(?:^|[^A-Za-z])G(III|II|I|[123])(?=$|[^A-Za-z])/i);
 if(match)return ({I:4,II:3,III:2,1:4,2:3,3:2})[match[1].toUpperCase()]??null;
 if(/リステッド|\(L\)|Listed|(?:^|[^A-Za-z])L$/i.test(s))return 1;
 if(/オープン|\(OP\)|OP$/i.test(s))return 0;
 if(/3勝|1600万下/.test(s))return -1;if(/2勝|1000万下/.test(s))return -2;if(/1勝|500万下/.test(s))return -3;if(/未勝利|新馬/.test(s))return -4;
 return null;
}
function number601(x){return x===null||x===undefined||x===''||!Number.isFinite(+x)?null:+x}
function recent601(r,h,input){
 const seen=new Set(),a=(input||[]).filter(x=>{
  const k=x.date+'|'+x.course+'|'+x.distance;
  if(!/^20\d{2}-\d{2}-\d{2}$/.test(x.date||'')||x.date>=r.date||!(x.rank>0&&x.fieldSize>=x.rank&&x.fieldSize>=2)||seen.has(k))return false;seen.add(k);return true
 }).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4);
 const mean=(arr,fn)=>arr.length?arr.reduce((z,x)=>z+fn(x),0)/arr.length:0;
 const q=x=>(x.fieldSize-x.rank)/(x.fieldSize-1)-.5,fit=x=>r.surface===x.surface&&Math.abs(x.distance-r.distance)<=250;
 const l=a[0],lv=a.filter(x=>number601(x.level)!==null),m=a.filter(x=>number601(x.margin)!==null&&x.margin>=0&&x.margin<=25);
 const t=l?(Date.parse(r.date)-Date.parse(l.date))/86400000:0;
 const ag=a.filter(x=>number601(x.agari)!==null&&x.agari>=28&&x.agari<=50&&x.surface===r.surface);
 const co=a.filter(x=>Array.isArray(x.corners)&&x.corners.length&&x.corners.every(c=>c>=1&&c<=x.fieldSize));
 return [Math.log1p(a.length),+!!l,l?q(l):0,mean(a,q),a.length?Math.max(...a.map(q)):0,mean(a,x=>+(x.rank===1)),mean(a,x=>+(x.rank<=3)),a.length>1?q(l)-q(a[1]):0,
  Math.log1p(lv.length),mean(lv,x=>x.level-class60(r.grade)),lv.length?Math.max(...lv.map(x=>q(x)+.115*x.level)):0,l&&number601(l.level)!==null?l.level-class60(r.grade):0,
  mean(m,x=>Math.log1p(x.margin)),Math.log1p(m.length),l&&number601(l.margin)!==null?Math.log1p(Math.max(0,Math.min(25,l.margin))):0,
  mean(a,x=>+fit(x)),mean(a.filter(fit),q),mean(a,x=>+(x.course===r.course)),+(t>90),+(t>180),+(t>0&&t<=21),
  l&&h.weight>0&&l.weight>0?+h.weight-l.weight:0,mean(ag,x=>Math.max(-5,Math.min(5,35-x.agari))),Math.log1p(ag.length),
  mean(co,x=>(x.fieldSize-x.corners.at(-1))/(x.fieldSize-1)-.5),Math.log1p(co.length)];
}


function openRecent601(h,r,idx){
 const stored=records57(idx,r,h),pdf=Array.isArray(h.entryPastRuns)?usable157(h,r,idx):[];
 const valid=pdf.filter(x=>Number(x.fieldSize)>=2&&Number(x.rank)<=Number(x.fieldSize)&&knownRaceDate(x.date)&&x.date<r.date);
 const fromPDF=valid.length;
 const byDate=new Map();
 for(const x of stored){
  if(!(x.rank>0&&x.fieldSize>=2&&x.rank<=x.fieldSize))continue;
  byDate.set(x.date,{...x,level:class601(x.grade),margin:x.rank===1?0:number601(x.margin),corners:Array.isArray(x.corners)?x.corners:String(x.pass||'').split('-').filter(Boolean).map(Number)});
 }
 for(const x of valid){
  const match=byDate.get(x.date);
  // One record per date. Official field values win where available; retain valid PDF-only detail.
  const m={...x,level:class601(x.raceLabelRaw||x.raceName),margin:x.rank===1?0:number601(x.margin),corners:String(x.pass||'').split('-').filter(Boolean).map(Number)};
  if(match)for(const [k,v] of Object.entries(match))if(v!==null&&v!==undefined&&v!==''&&(!Array.isArray(v)||v.length))m[k]=v;
  byDate.set(x.date,m);
 }
 return {runs:[...byDate.values()].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,4),fromPDF};
}
function probabilities601(X,m){
 const means=m.b.map((_,j)=>sum57(X.map(x=>x[j]))/X.length);
 return soft157(X.map(x=>dot58(m.b,x.map((a,i)=>clamp((a-means[i])/m.scale[i],-5,5)))));
}
// Shared between the training export and the browser. No outcome data, odds, or prices enter these features.
function robust602(base,r,h,runs){
 const v=recent601(r,h,runs).slice(0,22);
 const young=+h.age>0&&+h.age<=3, dirt=r.surface==='ダート', short=r.distance<=1400, long=r.distance>=2200;
 return base.concat(v,[+young*v[3],+young*v[9],+dirt*v[3],+short*v[15],+long*v[16],class60(r.grade)*v[3],v[3]*v[9]]);
}
function quality602(counts){
 return counts.length?(counts.filter(x=>x>0).length/counts.length+counts.reduce((n,x)=>n+Math.min(4,x),0)/(4*counts.length))/2:0
}
function context602(r,hs){
 return [+(r.grade==='L'),+(r.surface==='ダート'),+(r.distance<=1400),+(r.distance>=2200),hs.filter(h=>+h.age>0&&+h.age<=3).length/Math.max(1,hs.length)]
}
function gate602(c,p,quality,context,fit){
 if(!quality||!fit)return {p:c.slice(),alpha:0,temperature:1};
 const d=c.reduce((s,v,i)=>s+Math.abs(v-p[i]),0)/2,z=[1,quality-.5,...context,d-.15];
 const alpha=quality/(1+Math.exp(-z.reduce((s,x,i)=>s+x*fit.b[i],0)));
 const temperature=Math.exp(quality*fit.t);
 const w=c.map((v,i)=>Math.pow(Math.max(1e-15,(1-alpha)*v+alpha*p[i]),1/temperature)),s=w.reduce((a,b)=>a+b,0);
 return {p:w.map(x=>x/s),alpha,temperature}
}


function integrate602(rows,r,idx,through,old){
 const oldModel=recentFit601.models[through],fit=fit602.models[through];if(!oldModel||!fit)return old;
 const inputs=rows.map(h=>openRecent601(h,r,idx));
 const count=inputs.filter(x=>x.fromPDF>0).length,counts=inputs.map(x=>x.fromPDF),quality=quality602(counts);
 const base=rows.map(h=>input60(memo60.ix[2],r,h));
 const prior=probabilities601(rows.map((h,i)=>base[i].concat(recent601(r,h,inputs[i].runs))),oldModel);
 const robust=probabilities601(rows.map((h,i)=>robust602(base[i],r,h,inputs[i].runs)),fit.recent);
 const adopted=count>=Math.ceil(rows.length*.75),blend=gate602(old,robust,quality,context602(r,rows),fit.gate);
 rows.recent601={count,adopted,dated:counts.reduce((a,b)=>a+b,0)};
 rows.recent602={count,dated:rows.recent601.dated,quality,alpha:blend.alpha,temperature:blend.temperature,through,gateN:fit.gate.n};
 rows.forEach((h,i)=>{
  h.factors.recent601={probability:prior[i]*100,fromPDF:counts[i],adopted};
  h.factors.recent602={probability:blend.p[i]*100,robust:robust[i]*100,previous:(adopted?prior[i]:old[i])*100,fromPDF:counts[i]};
 });
 return blend.p
}
const retroNames602=['内蔵成績','近走連携（単独）','近走切替','共通特徴','動的統合'];
function historical602(){
 const root=$('histBody602');if(!$('hist602').open)return;
 const year=$('retroYear602').value,typ=$('retroType602').value,profile=+$('profile602').value;
 const rows=fit602.rows.filter(r=>r[2]===profile&&(!year||+year===r[0])&&(!typ||+typ===r[1]));
 const lines=retroNames602.map((name,i)=>{
  const a=rows.filter(r=>r[3]===i),sum=j=>sum57(a.map(r=>r[j])),n=sum(4);
  return [name,n,n?percent57(sum(5),n):'—',n?percent57(sum(9),n):'—',n?pct(sum(6)/n):'—',n?(sum(7)/n).toFixed(4):'—',n?(sum(8)/n).toFixed(4):'—'];
 });
 root.innerHTML=grid57(['方式','対象戦数','勝率1位的中','3着内','単勝回収率','Brier','対数損失'],lines);
 const ci=$('histCI602');ci.hidden=!!year||!!typ||profile!==0;
 if(!ci.hidden){const interval=fit602.partial.find(r=>r[0]===2)?.[1];ci.textContent=interval?'動的統合 − 近走切替の回収率差：レース単位の再抽出（3,000回）による参考95%区間 '+interval.map(x=>(x>=0?'+':'')+x.toFixed(1)+'pt').join(' 〜 ')+'。0を含む場合は改善を断定できません。':''}

}
function segments602(){
 if(!$('seg602').open)return;
 const axis=$('segAxis602').value,rows=fit602.segments.filter(r=>r[0]===axis);
 const labels=[...new Set(rows.map(r=>r[1]))];
 const lines=labels.map(label=>{
  const a=[0,2,4].map(mode=>rows.find(r=>r[1]===label&&r[2]===mode)),n=a[0]?.[3]||0;
  return [label,n,...a.map(r=>r&&r[3]?percent57(r[4],r[3]):'—'),...a.map(r=>r&&r[3]?pct(r[5]/r[3]):'—'),n<30?'少数':''];
 });
 $('segmentBody602').innerHTML=grid57(['条件','戦数','内蔵 勝率','切替 勝率','統合 勝率','内蔵 回収','切替 回収','統合 回収','注意'],lines);
}
function calibration602(){
 if(!$('cal602').open)return;
 const mode=+$('calMode602').value,rows=fit602.calibration.filter(r=>r[0]===mode);
 $('calBody602').innerHTML=grid57(['予想勝率帯','馬数','平均予想','実績率','差'],rows.map(r=>{
  const n=r[3],p=n?100*r[4]/n:0,a=n?100*r[5]/n:0;
  return [Math.round(r[1]*100)+'〜'+Math.min(100,Math.round(r[2]*100))+'%',n,n?pct(p):'—',n?pct(a):'—',n?(a-p).toFixed(1)+'pt':'—']
 }))
}
// Freeze comparable model outputs on a 2027 pre-start PDF snapshot; no later recomputation.
const forwardNames602={open:['動的統合','内蔵成績','近走連携（単独）','近走切替','共通特徴'],graded:['GRaSim AI予想','勾配ブースティング','統合']};
function freeze602(record,data){
 if(!record.race.date?.startsWith('2027-')||!game515.official(record)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(record.game.postTime)||record.predictions.length<5)return null;
 const open=isOpen60(record.race.grade),group=open?'open':'graded';
 if(open?data.recent602?.through!==2026:data.some(h=>h.factors.ml?.through!==2026))return null;
 const vals=data.map(h=>open?[h.win,h.factors.open60[2],h.factors.recent601.probability,h.factors.recent602.previous,h.factors.recent602.robust]:
 [h.win,h.factors.ml.comparison[1][1],h.factors.ml.comparison[2][1]]);
 const bundle={edition:'F602',through:2026,group,values:data.map((h,i)=>[+h.number,...vals[i]])};
 return validForward602({...record,forward602:bundle})?bundle:null;
}
function validForward602(h){
 const f=h.forward602;if(f==null)return true;
 if(f.edition!=='F602'||f.through!==2026||!h.race?.date?.startsWith('2027-')||!game515.official(h)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game.postTime)||f.group!==(isOpen60(h.race.grade)?'open':'graded')||!Array.isArray(f.values)||f.values.length!==h.predictions.length||f.values.length<5)return false;
 const n=forwardNames602[f.group].length,nums=new Set();
 for(const v of f.values){
  if(!Array.isArray(v)||v.length!==n+1||nums.has(v[0])||!v.slice(1).every(x=>Number.isFinite(x)&&x>=0&&x<=100.000001))return false;
  nums.add(v[0]);const p=h.predictions.find(x=>+x.number===v[0]);if(!p||Math.abs(p.win-v[1])>1e-5)return false;
 }
 return [...Array(n)].every((_,i)=>Math.abs(f.values.reduce((s,v)=>s+v[i+1],0)-100)<1e-4);
}
function forwardRecords602(){
 const first=new Map();
 for(const h of history){
  if(!h.forward602||!validForward602(h))continue;
  const key=game515.key(h.race),old=first.get(key);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(key,h);
 }
 return [...first.values()];
}
function result602(h,rr){
 if(!rr)return null;
 const ps=h.predictions,nums=new Map(ps.map(p=>[+p.number,norm(p.name)]));
 if(rr.partialField||!Array.isArray(rr.field)||rr.field.length!==nums.size||rr.field.some(x=>nums.get(+x.number)!==norm(x.name))||new Set(rr.field.map(x=>+x.number)).size!==nums.size)return {excluded:true};
 if(!Number.isFinite(Date.parse(rr.registeredAt||rr.recordedAt))||Date.parse(rr.registeredAt||rr.recordedAt)<game515.start(h.race,h.game.postTime))return {excluded:true};
 const rs=rr.results,w=rs.filter(x=>+x.rank===1);
 if(new Set(rs.map(x=>+x.number)).size!==rs.length||rs.some(x=>nums.get(+x.number)!==norm(x.name)||/取消|除外/.test(x.status||''))||w.length!==1||![1,2,3,4,5].every(rank=>rs.filter(x=>+x.rank===rank).length===1))return {excluded:true};
 const win=Array.isArray(rr.payouts?.win)?rr.payouts.win:rr.payouts?.win?[rr.payouts.win]:[];
 if(win.length!==1||String(win[0].combination)!==String(w[0].number)||!Number.isSafeInteger(win[0].amount)||win[0].amount<=0)return {excluded:true};
 const top3=new Set(rs.filter(x=>+x.rank>0&&+x.rank<=3).map(x=>+x.number));
 if(top3.size!==3)return {excluded:true};
 return {winner:+w[0].number,top3,payout:win[0].amount}
}
function drawForward602(){
 const records=forwardRecords602(),scope=$('forwardScope602').value;
 const selected=records.filter(h=>scope60(scope,h.race.grade)),groups={open:[],graded:[]};let pending=0,excluded=0;
 for(const h of selected){
  const rr=raceResults.find(r=>r.raceKey===h.raceKey)||raceResults.find(r=>sameRaceInfo(r.race,h.race));
  const res=result602(h,rr);if(!res){pending++;continue}if(res.excluded){excluded++;continue}
  groups[h.forward602.group].push({h,res});
 }
 $('forwardBadge602').textContent=selected.length+'戦';
 if(!$('future602').open)return;
 const n=groups.open.length+groups.graded.length;
 $('futureStatus602').textContent='固定予想 '+selected.length+'戦 ／ 検証済み '+n+'戦 ／ 結果待ち '+pending+'戦 ／ 比較対象外 '+excluded+'戦';
 if(!n){$('futureBody602').innerHTML='<p class="hint">2027年の出馬表から発走前に予想を固定保存し、確定結果を登録すると比較が始まります。</p>';return}
 const blocks=[];
 for(const [group,list] of Object.entries(groups)){
  if(!list.length)continue;
  const lines=forwardNames602[group].map((name,i)=>{
   let wins=0,place=0,ret=0,b=0,loss=0;
   for(const {h,res} of list){
    const v=h.forward602.values,top=v.slice().sort((a,b)=>b[i+1]-a[i+1]||a[0]-b[0])[0][0],p=v.find(x=>x[0]===res.winner)[i+1]/100;
    wins+=+(top===res.winner);place+=+res.top3.has(top);ret+=top===res.winner?res.payout:0;
    b+=v.reduce((s,x)=>s+(x[i+1]/100-+(x[0]===res.winner))**2,0);loss-=Math.log(Math.max(1e-15,p))
   }
   const n=list.length;return [name,n,percent57(wins,n),percent57(place,n),pct(ret/n),(b/n).toFixed(4),(loss/n).toFixed(4)];
  });
  blocks.push('<h4>'+ (group==='open'?'L・OP':'重賞')+'</h4>'+grid57(['方式','戦数','勝率1位的中','3着内','単勝回収率','Brier','対数損失'],lines))
 }
 $('futureBody602').innerHTML=blocks.join('')+(n<50?'<p class="hint">少数レースの途中集計です。高配当1件で大きく動くため、優劣はまだ判断できません。</p>':'')
}
// Opponent strength: all state is computed from completed races strictly before the target date.
// Same-date races share a frozen pre-race state. Missing or ambiguous identities are not rated.
function identity603(h,date){
 const year=+String(date).slice(0,4),age=+h.age,name=String(h.name||'').normalize('NFKC').replace(/\s/g,'');
 const sex=String(h.sex||'').normalize('NFKC'),sexGroup=sex==='牝'?'F':/^(牡|騙|せ|セ|騸)$/.test(sex)?'M':'';
 return year>=1900&&Number.isInteger(age)&&age>=2&&age<=20&&name&&sexGroup?name+'|'+(year-age)+'|'+sexGroup:null
}
const day603=d=>Date.parse(d)/86400000;
const shrink603=n=>n/(n+2);
function decay603(item,day,half){
 if(!item)return {mu:0,n:0};
 const k=2**(-Math.max(0,day-item.day)/half);
 return {mu:item.mu*k,n:item.n*k}
}
function read603(index,r,h){
 const k=identity603(h,r.date),x=k?index.get(k):null,day=day603(r.date),half=+h.age<=3?180:300;
 const all=decay603(x?.all,day,half),surface=decay603(x?.surfaces?.[r.surface],day,half),global=all.mu*shrink603(all.n),specific=surface.mu*shrink603(surface.n);
 const v=x?.runs||[];let w=0,opp=0,perf=0,near=0,nearPerf=0,nearW=0,peak=-Infinity;
 for(const p of v){
  if(p.day>=day)continue;
  const s=2**(-(day-p.day)/half);w+=s;opp+=s*p.opp;perf+=s*p.perf;peak=Math.max(peak,p.perf*s);
  if(p.surface===r.surface){const a=s*Math.exp(-Math.abs(r.distance-p.distance)/450);nearW+=a;nearPerf+=a*p.perf;near+=a*p.opp}
 }
 const avg=perf/(w+2),oppMean=opp/(w+2),distPerf=nearPerf/(nearW+2),distOpp=near/(nearW+2);
 return {features:[global,specific,avg,oppMean,distPerf,distOpp,Math.max(0,peak===-Infinity?0:peak)*shrink603(all.n),Math.log1p(all.n),Math.log1p(surface.n),Math.log1p(nearW),global*(+h.age<=3),specific*(r.surface==='ダート'),global*class60(r.grade)/4],rating:global,surface:specific,opp:oppMean,n:all.n,starts:x?.starts||0};
}
function update603(index,batch){
 const pending=new Map(),duplicate=new Set();
 for(const r of batch){
  const day=day603(r.date);
  if(!Number.isFinite(day)||!['芝','ダート'].includes(r.surface))continue;
  // DNF and cancellations are not used in the pairwise comparisons.
  const hs=r.runners.filter(h=>Number.isInteger(h.rank)&&h.rank>0&&!/取消|除外|中止|失格/.test(h.status||'')).map(h=>({h,k:identity603(h,r.date)})).filter(x=>x.k);
  if(hs.length<2||new Set(hs.map(x=>x.k)).size!==hs.length)continue;
  const before=hs.map(({h,k})=>{
   const x=index.get(k),half=+h.age<=3?180:300,all=decay603(x?.all,day,half),surf=decay603(x?.surfaces?.[r.surface],day,half);
   // Partial pooling between global and surface-specific estimates.
   return {x,all,surf,mu:all.mu*.65+surf.mu*.35*shrink603(surf.n)}
  });
  for(let i=0;i<hs.length;i++){
   const {k,h}=hs[i],b=before[i];let residual=0,opp=0,actual=0;
   for(let j=0;j<hs.length;j++)if(i!==j){const y=before[j],a=h.rank===hs[j].h.rank?.5:+(h.rank<hs[j].h.rank);actual+=a;opp+=y.mu;residual+=a-1/(1+Math.exp(y.mu-b.mu))}
   const n=hs.length-1;residual/=n;opp/=n;actual/=n;
   const step=.8/Math.sqrt(1+b.all.n/4),surfStep=.75/Math.sqrt(1+b.surf.n/4);
   const next={all:{mu:b.all.mu+step*residual,n:b.all.n+1,day},surfaces:{...b.x?.surfaces,[r.surface]:{mu:b.surf.mu+surfStep*residual,n:b.surf.n+1,day}},starts:(b.x?.starts||0)+1,runs:[{day,opp,perf:opp+2*(actual-.5),surface:r.surface,distance:r.distance},...(b.x?.runs||[])].slice(0,16)};
   if(pending.has(k))duplicate.add(k);pending.set(k,next);
  }
 }
 for(const [k,x] of pending)if(!duplicate.has(k))index.set(k,x)
}
function correction603(p,X,m){
 if(!m||X.length!==p.length)return null;
 const means=m.b.map((_,j)=>X.reduce((s,x)=>s+x[j],0)/X.length);
 const delta=X.map(x=>x.reduce((s,v,i)=>s+m.b[i]*Math.max(-5,Math.min(5,(v-means[i])/m.scale[i])),0));
 // Fixed conservative bound: never allow the rating component to multiply odds by more than e^0.6.
 const a=p.map((v,i)=>Math.max(1e-15,v)*Math.exp(Math.max(-.6,Math.min(.6,delta[i])))),sum=a.reduce((s,v)=>s+v,0);
 return a.map(v=>v/sum)
}


let memo603;
function power603(rows,r){
 const through=Math.min(2026,+String(r.date).slice(0,4)-1),m=fit603.models[through];
 if(!m||rows.length<5||!/^\d{4}-\d{2}-\d{2}$/.test(r.date)||!['芝','ダート'].includes(r.surface)||!['GⅠ','GⅡ','GⅢ','L','OP'].includes(r.grade))return rows;
 if(memo603?.date!==r.date||memo603?.archive!==archive60){
  const index=new Map();
  for(let i=0;i<archive60.length&&archive60[i].date<r.date;){
   let j=i+1;while(j<archive60.length&&archive60[j].date===archive60[i].date)j++;
   update603(index,archive60.slice(i,j));i=j;
  }
  memo603={date:r.date,archive:archive60,index};
 }
 const raw=rows.map(h=>read603(memo603.index,r,h)),base=rows.map(h=>h.win/100);
 if(base.some(p=>!Number.isFinite(p)||p<0)||Math.abs(base.reduce((s,p)=>s+p,0)-1)>1e-6)return rows;
 const p=correction603(base,raw.map(v=>v.features),m);if(!p)return rows;
 // Relative rating index is descriptive, not a calibrated ahead probability.
 const index=(z,field)=>field.length?100*field.reduce((s,o)=>s+1/(1+Math.exp(o-z)),0)/field.length:null;
 const known=raw.filter(x=>x.starts>0).length;
 rows.power603={through,known,n:rows.length,training:m.n};
 rows.forEach((h,i)=>{
  const x=raw[i],others=raw.filter((q,j)=>j!==i&&q.starts>0);
  h.factors.power603={through,prob:p[i]*100,force:x.starts?index(x.rating,others.map(o=>o.rating)):null,
   surface:x.features[8]>0?index(x.surface,others.filter(o=>o.features[8]>0).map(o=>o.surface)):null,
   opponent:x.starts?100/(1+Math.exp(-x.opp)):null,starts:x.starts,effective:x.n};
 });
 return rows
}
const f603Num=x=>Number.isFinite(x)?x.toFixed(1):'—';
function ratingTable603(rows){
 const valid=rows.filter(h=>h.factors?.power603);
 if(!valid.length)return '<p class="hint">評価候補の対象となるデータがありません。</p>';
 const a=valid.slice().sort((x,y)=>(y.factors.power603.force??-1)-(x.factors.power603.force??-1)||+x.number-+y.number);
 return '<div class="table-wrap grid57 powerGrid603"><table><thead><tr>'+['馬番・馬名','対戦地力','芝・ダ指数','相手水準','履歴','有効走数','本予想 勝率','補正候補 勝率'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+a.map(h=>{
  const f=h.factors.power603;
  return '<tr><td><span class="gate-bib '+(JRA_FRAME_CLASS[+h.gate]||'frame-none')+'">'+esc(String(h.number))+'</span> '+esc(h.name)+'</td>'+[f603Num(f.force),f603Num(f.surface),f603Num(f.opponent),f.starts+'走',f603Num(f.effective),pct(h.win),pct(f.prob)].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>'
 }).join('')+'</tbody></table></div>'
}
function drawPower603(data=scores()){
 const e=$('power603Panel');e.hidden=!data.power603;
 if(e.hidden||!e.open)return;
 const {known,n}=data.power603;
 $('powerCoverage603').textContent='対戦履歴を照合できた馬：'+known+' / '+n+'頭。'+(known<Math.ceil(n/2)?'照合できない馬が多く、評価は参考程度にしてください。':'履歴の少ない馬・長期休養馬は評価を中立に近づけます。');
 $('powerBody603').innerHTML=ratingTable603(data)
}
function saved603(h){
 if(!h.predictions.some(p=>p.factors?.power603))return '';
 return fold154('保存時の対戦地力・勝率補正候補',ratingTable603(h.predictions))
}
function freeze603(record,data){
 if(!data.power603||data.power603.through!==2026||!record.race.date?.startsWith('2027-')||!game515.official(record)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(record.game?.postTime||''))return null;
 const f={edition:'P603',through:2026,group:isOpen60(record.race.grade)?'open':'graded',values:data.map(h=>[+h.number,h.win,h.factors.power603.prob])};
 return validForward603({...record,forward603:f})?f:null
}
function validForward603(h){
 const f=h.forward603;if(f==null)return true;
 if(f.edition!=='P603'||f.through!==2026||!h.race?.date?.startsWith('2027-')||!game515.official(h)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||f.group!==(isOpen60(h.race.grade)?'open':'graded')||!Array.isArray(h.predictions)||!Array.isArray(f.values)||f.values.length!==h.predictions.length||f.values.length<5)return false;
 const nums=new Set();
 for(const v of f.values){
  if(!Array.isArray(v)||v.length!==3||!Number.isInteger(v[0])||nums.has(v[0])||!v.slice(1).every(x=>Number.isFinite(x)&&x>=0&&x<=100.000001))return false;
  nums.add(v[0]);const p=h.predictions.find(x=>+x.number===v[0]),q=p?.factors?.power603;
  if(!q||q.through!==2026||!Number.isFinite(p.win)||!Number.isFinite(q.prob)||Math.abs(p.win-v[1])>1e-5||Math.abs(q.prob-v[2])>1e-5)return false
 }
 return [1,2].every(j=>Math.abs(f.values.reduce((s,v)=>s+v[j],0)-100)<1e-4);
}
function records603(){
 const first=new Map();
 for(const h of history){
  if(!h.forward603||!validForward603(h))continue;
  const key=game515.key(h.race),prev=first.get(key);
  if(!prev||Date.parse(h.recordedAt)<Date.parse(prev.recordedAt))first.set(key,h)
 }
 return [...first.values()]
}
function comparable603(v,res,i){
 const top=v.slice().sort((a,b)=>b[i]-a[i]||a[0]-b[0])[0][0],p=v.find(x=>x[0]===res.winner)[i]/100;
 return [1,+(top===res.winner),top===res.winner?res.payout:0,v.reduce((s,x)=>s+(x[i]/100-+(x[0]===res.winner))**2,0),-Math.log(Math.max(1e-15,p)),+res.top3.has(top)]
}
function metricLine603(name,a){
 const total=Array.from({length:6},(_,i)=>a.reduce((s,x)=>s+x[i],0)),[n,win,ret,b,loss,pl]=total;
 return [name,n,n?percent57(win,n):'—',n?percent57(pl,n):'—',n?pct(ret/n):'—',n?(b/n).toFixed(5):'—',n?(loss/n).toFixed(5):'—']
}
const headers603=['方式','戦数','1位的中','3着内','単勝回収率','Brier','対数損失'];
function drawForward603(){
 const scope=$('scope603').value,a=records603().filter(h=>scope60(scope,h.race.grade)),groups={open:[],graded:[]};let pending=0,excluded=0;
 for(const h of a){
  const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);
  if(!r){pending++;continue}if(r.excluded){excluded++;continue}
  groups[h.forward603.group].push({h,r})
 }
 $('badge603').textContent=a.length+'戦';
 if(!$('future603').open)return;
 const n=a.length-pending-excluded;
 $('status603').textContent='固定予想 '+a.length+'戦 ／ 検証済み '+n+'戦 ／ 結果待ち '+pending+'戦 ／ 比較対象外 '+excluded+'戦';
 $('futureBody603').innerHTML=Object.entries(groups).filter(([k,items])=>items.length).map(([k,items])=>'<h4>'+(k==='open'?'L・OP':'重賞')+'</h4>'+grid57(headers603,['本予想','対戦地力補正候補'].map((name,i)=>metricLine603(name,items.map(({h,r})=>comparable603(h.forward603.values,r,i+1)))))).join('')||'<p class="hint">2027年の出馬表で発走前に固定保存し、結果を登録すると比較できます。</p>';
}
function drawBack603(){
 if(!$('back603').open)return;
 const k=+$('profile603').value,scope=$('type603').value,year=$('year603').value;
 const list=fit603.rows.filter(r=>r[2]===k&&(!year||+year===r[0]));
 const groups=scope==='G'?[[0]]:scope==='L'?[[1]]:scope==='OP'?[[2]]:scope==='open'?[[1,2]]:[[0],[1,2]];
 const labels603=g=>g.includes(0)?'重賞（内蔵成績モデルを基準にした参考検証）':g.length===2?'L・OP':g[0]===1?'L':'OP';
 $('backBody603').innerHTML=groups.map(g=>'<h4>'+labels603(g)+'</h4>'+grid57(headers603,[0,1].map(i=>metricLine603(i?'対戦地力補正候補':g.includes(0)?'内蔵成績（参考基準）':'本予想（再構成）',list.filter(r=>g.includes(r[1])&&r[3]===i).map(r=>r.slice(4)))))).join('');
 const pairs=fit603.pairs.filter(r=>r[2]===k&&(!year||+year===r[0]));
 $('pairBody603').innerHTML=grid57(['区分','戦数','比較組数','地力指数','基準勝率順','補正勝率順'],groups.map(g=>{
  const rr=pairs.filter(r=>g.includes(r[1])),sum=j=>rr.reduce((s,r)=>s+r[j],0),n=sum(4);
  return [g.includes(0)?'重賞（参考）':labels603(g),sum(3),n.toLocaleString('ja-JP'),...[5,6,7].map(j=>n?pct(100*sum(j)/n):'—')];
 }));
 const interval=fit603.intervals.find(x=>x[0]===({G:0,L:1,OP:2,open:3}[scope])&&x[1]===k);
 const signed=(x,p)=> (x>=0?'+':'')+x.toFixed(p);
 $('backInterval603').textContent=!year&&interval?'候補 − 基準の差（参考95%区間・レース単位3,000回再抽出）：単勝回収率 '+interval[2].map(x=>signed(x,1)+'pt').join(' ～ ')+'、対数損失 '+interval[3].map(x=>signed(x,4)).join(' ～ ')+'。0を含む場合は改善を断定できません。':'';
}
function init603(){
 $('power603Panel').addEventListener('toggle',()=>{if($('power603Panel').open)drawPower603()});
 $('future603').addEventListener('toggle',drawForward603);$('scope603').onchange=drawForward603;
 $('back603').addEventListener('toggle',drawBack603);for(const id of ['profile603','type603','year603'])$(id).onchange=drawBack603;
}

function init602(){
 $('hist602').addEventListener('toggle',historical602);
 for(const id of ['retroYear602','retroType602','profile602'])$(id).onchange=historical602;
 $('seg602').addEventListener('toggle',segments602);$('segAxis602').onchange=segments602;
 $('cal602').addEventListener('toggle',calibration602);$('calMode602').onchange=calibration602;
 $('future602').addEventListener('toggle',drawForward602);$('forwardScope602').onchange=drawForward602;
}


let memo60;
function scores60(rows,r,idx){
 const through=Math.min(2026,+r.date.slice(0,4)-1),models=fit60.models[through];
 if(!models||rows.length<5)return rows;
 if(memo60?.date!==r.date){
  const ix=[new Map(),new Map(),new Map()];
  for(const t of archive60){if(t.date>=r.date)break;const group=t.grade==='OP'?2:t.grade==='L'?1:0;for(let i=group;i<3;i++)observe60(ix[i],t)}
  memo60={date:r.date,ix};
 }
 const probs=models.map((m,k)=>{
  const X=rows.map(h=>input60(memo60.ix[k],r,h)),means=m.b.map((_,j)=>sum57(X.map(x=>x[j]))/rows.length);
  return soft157(X.map(x=>dot58(m.b,x.map((a,i)=>clamp((a-means[i])/m.scale[i],-5,5)))));
 });
 rows.forEach((h,i)=>h.factors.open60=probs.map(p=>p[i]*100));
 rows.open60=through;rows.cover60=rows.filter(h=>input60(memo60.ix[2],r,h)[7]>0).length;
 const selected=integrate602(rows,r,idx,through,probs[2]);
 finish58(rows,selected,selected);rows.flow155=forecast155(rows,r,idx);
 return rows;
}
function compare60(){
 const rows=[...fit60.test,...recentFit601.test.filter(x=>x[2]===3)].filter(a=>(!$('btYear60').value||+a[0]===+$('btYear60').value)&&($('btType60').value===''||+a[1]===+$('btType60').value));
 const lines=['重賞のみ','重賞＋L','内蔵全区分','近走連携'].map((name,k)=>{
  const a=rows.filter(x=>x[2]===k),total=j=>sum57(a.map(x=>x[j])),n=total(3);
  return [name,n+'戦',total(4)+'勝',pct(total(4)*100/n),pct(total(9)*100/n),pct(total(5)/n),(total(6)/n).toFixed(4),(total(7)/n).toFixed(4)];
 });
 $('btBody60').innerHTML=grid57(['学習範囲','対象','的中','勝率','3着内率','単勝回収率','ブライア','対数損失'],lines);
}

function bytes601(payload){const src=atob(payload),out=new Uint8Array(src.length);for(let i=0;i<src.length;i++)out[i]=src.charCodeAt(i);return out}
async function packs601(){
 const read=async(url,cache='default')=>{const res=await fetch(new URL(url,document.baseURI),{cache});if(!res.ok)throw Error('必要なファイルが見つかりません：'+url+'（'+res.status+'）');return res};
 typeof startup790!=='undefined'&&startup790.stage(25,'内蔵レースの一覧を確認しています…');
 const manifest=await (await read('data/archive-6.0.9.json','no-cache')).json();
 if(manifest.version!=='6.0.9'||manifest.gradedCount!==1908||manifest.openCount!==1847||manifest.gradedRunners!==28807||manifest.openRunners!==25129||manifest.files.length!==15||new Set(manifest.files.map(x=>x.year)).size!==15)throw Error('データのバージョンまたは件数が一致しません');
 let verified=0;
 if(typeof startup790!=='undefined')startup790.stage(30,'内蔵データを読み込み中（0 / 15 年分）');
 const results=await Promise.all(manifest.files.map(async f=>{
  if(!/^data\/races\/20\d\d-[a-f0-9]{12}\.json\.gz$/.test(f.url))throw Error('データパスが不正です');
  const bytes=new Uint8Array(await (await read(f.url,'force-cache')).arrayBuffer());
  if(bytes.length!==f.bytes)throw Error(f.year+'年のデータ容量が一致しません');
  if(globalThis.crypto?.subtle){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');if(hash!==f.sha256)throw Error(f.year+'年のデータ整合性を確認できません')}
  let text;try{if(typeof DecompressionStream!=='function')throw Error('native');text=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}catch(e){await loadFflate609();text=new TextDecoder('utf-8',{fatal:true}).decode(fflate.gunzipSync(bytes))}
  const d=JSON.parse(text);if(d.year!==f.year||d.graded.length!==f.graded||d.open.length!==f.open||d.graded.concat(d.open).some(r=>!r.date.startsWith(String(f.year))))throw Error(f.year+'年データに不整合があります');verified++;if(typeof startup790!=='undefined')startup790.stage(30+40*verified/manifest.files.length,'内蔵データを読み込み中（'+verified+' / '+manifest.files.length+' 年分・検証済み）');return d;
 }));
 const graded=results.flatMap(x=>x.graded),open=results.flatMap(x=>x.open);
 if(graded.length!==manifest.gradedCount||open.length!==manifest.openCount)throw Error('履歴の件数が一致しません');
 return [{...manifest.gradedMeta,races:graded},open];
}
let fflatePromise609;
function loadFflate609(){return fflatePromise609||=(loadScript(new URL('js/vendor/fflate-0.8.2.js',document.baseURI).href))}
function readEmbeddedGraded(pack){
 const node=$('embeddedGradedPack');
 if(pack.format!=='GRaSim.graded.v1'||!Number.isInteger(pack.count)||pack.count<1||pack.races.length!==pack.count||starts(pack.races)!==Number(node.dataset.runnerCount)||!/^20\d\d\.\d+$/.test(node.dataset.version||'')||!/^20\d\d-\d\d-\d\d$/.test(pack.asOf||''))throw Error('内蔵重賞の件数が一致しません。');
 checkArchive(pack.races);
 embeddedGraded=pack.races;
 const years=embeddedGraded.map(r=>Number(r.date.slice(0,4)));
 embeddedMeta={version:node.dataset.version,asOf:pack.asOf,firstYear:Math.min(...years),lastYear:Math.max(...years),count:pack.count,runners:starts(embeddedGraded)};

 embeddedKeys=new Map(embeddedGraded.map(r=>[keyOf(r),r]));
}
// Preserve registered records, including corrections and extra years. Fill only missing keys.
function mergeEmbedded(list){
 const map=new Map(list.map(r=>[keyOf(r),r]));
 let changed=false;
 for(const r of embeddedGraded){
  const k=keyOf(r),local=map.get(k);
  if(!local){map.set(k,r);changed=true;continue}
  if(local.winner!==r.winner)continue;
  let payouts=local.payouts;
  const oldFrame=payouts?.['枠連'];
  if(!r.payouts['枠連']&&oldFrame?.length===1&&!oldFrame[0]?.numbers&&oldFrame[0]?.yen==null){
   payouts={...payouts};delete payouts['枠連'];
  }
  for(const type of ['複勝','ワイド']){
   const stored=payouts?.[type],base=r.payouts[type];
   if(!Array.isArray(stored)||stored.length>=base.length||!stored.every(x=>base.some(z=>z.numbers===x.numbers&&z.yen===x.yen)))continue;
   payouts={...payouts,[type]:base};
  }
  if(payouts!==local.payouts){map.set(k,{...local,payouts});changed=true}
  if(!r.sectionSource)continue;
  let patched=false;
  const runners=local.runners.map(h=>{
   if(String(h.agari??'').trim())return h;
   const original=r.runners.find(x=>x.number===h.number&&x.name===h.name&&x.rank===h.rank);
   if(!original?.agari)return h;
   patched=true;return {...h,agari:original.agari};
  });
  if(patched){map.set(k,{...local,payouts,runners,sectionSource:r.sectionSource});changed=true}
 }
 return changed?[...map.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.raceNumber-b.raceNumber):list;
}
function browserAddedRaces(list){
 return list.filter(r=>{
  const base=embeddedKeys.get(keyOf(r));
  return !base||(base!==r&&JSON.stringify(base)!==JSON.stringify(r));
 });
}

function checkArchive(list){
 if(!Array.isArray(list))throw Error('重賞データ形式が不正です。');
 const ids=new Set();
 for(const r of list){
  const id=keyOf(r);
  if(ids.has(id))throw Error('レース重複 '+id);
  ids.add(id);
  if(!/^20\d\d-\d\d-\d\d$/.test(r.date)||!Number.isFinite(Date.parse(r.date))||new Date(r.date).toISOString().slice(0,10)!==r.date||!JRA_VENUES.includes(r.course)||!Number.isInteger(r.raceNumber)||r.raceNumber<1||r.raceNumber>12||!['GⅠ','GⅡ','GⅢ'].includes(r.grade)||!['芝','ダート'].includes(r.surface)||!Number.isInteger(r.distance)||r.distance<800||r.distance>4000||!r.name||typeof r.name!=='string'||typeof r.winner!=='string'||!/^https:\/\/www\.jra\.go\.jp\/datafile\/seiseki\//.test(r.source)||!Array.isArray(r.runners)||!r.runners.length)throw Error('レース情報を確認してください '+id);
  const nums=new Set();
  for(const h of r.runners){
   if(!h.name||typeof h.name!=='string'||!Number.isInteger(h.number)||h.number<1||h.number>18||nums.has(h.number)||!(h.rank===null&&h.status||Number.isInteger(h.rank)&&h.rank>0&&h.rank<=r.runners.length))throw Error('出走記録を確認してください '+id);
   nums.add(h.number);
  }
  if(r.runners.filter(h=>h.rank===1).map(h=>h.name).join('・')!==r.winner)throw Error('優勝馬不一致 '+id);
 }
}
const starts=rs=>rs.reduce((n,r)=>n+r.runners.length,0);
function refreshArchive(){
 audit161();
 const selected=$('btYear').value;
 $('btYear').innerHTML='<option value="ml">AI対象期間（2023年以降）</option><option value="recent">2025〜2026年</option><option value="early162">2015〜2022年（ルール評価）</option><option value="all">全収録期間</option>'+[...new Set(graded.map(r=>r.date.slice(0,4)))].sort().reverse().map(y=>'<option value="'+y+'">'+y+'年</option>').join('');
 if([...$('btYear').options].some(o=>o.value===selected))$('btYear').value=selected;
 $('btOutput').textContent='';memoIndex57=null;memo161=null;cached162=null;
 $('archiveBadge').textContent=all60().length.toLocaleString()+'件';
 const extra=graded.filter(r=>!embeddedKeys.has(keyOf(r))).length;
 if(embeddedMeta){
  const m=embeddedMeta;
  $('embeddedPeriod').textContent=m.firstYear+'年 ～ '+m.lastYear+'年';
  $('embeddedRaceCount').textContent=m.count.toLocaleString()+'件';
  $('embeddedRunnerCount').textContent=m.runners.toLocaleString()+'件';
  $('embeddedVersion').textContent=m.version;
  $('embeddedUpdated').textContent=m.asOf.replace(/-/g,'/');
  $('embeddedNextUpdate').textContent=(m.lastYear+1)+'年末';
  $('activeModelVersion').textContent='条件付きロジット（勝ち切り・着順別）';
  $('activeExpertVersion').textContent='A〜D（地力・適性・展開・穴狙い）';
 }
 $('embeddedInfo').textContent=extra?'追加したレース：'+extra.toLocaleString()+'件。内蔵分と併せて保持しています。':'標準重賞は起動時に自動登録されます。';

 $('archiveReport').textContent=all60().length?'登録済み '+all60().length.toLocaleString()+'レース ／ 出走馬記録 '+starts(all60()).toLocaleString()+'件（取消・除外を含む）':'未登録';
 $('archiveBrowse').hidden=!all60().length;
 if(all60().length)$('archiveReport').textContent+='　'+['GⅠ','GⅡ','GⅢ','L','OP'].map(g=>g+' '+all60().filter(r=>r.grade===g).length+'件').join(' ／ ');
 const years=[...new Set(all60().map(r=>r.date.slice(0,4)))].sort().reverse(),sel=$('archiveYear'),prev=sel.value;
 sel.innerHTML='<optgroup label="直近の暦年（収録最新年を含む）">'+[1,3,5,10,15].map(n=>'<option value="period:'+n+'">直近'+n+'年</option>').join('')+'<option value="all">全収録期間</option></optgroup><optgroup label="開催年を指定">'+years.map(y=>'<option value="'+y+'">'+y+'年（'+all60().filter(r=>r.date.startsWith(y)).length+'件）</option>').join('')+'</optgroup>';
 if([...sel.options].some(o=>o.value===prev))sel.value=prev;
 else sel.value='period:1';
 if($('archiveBox').open)browseArchive();else archivePending601=true;matchPastEntries();
}
let archivePending601=true;
function browseArchive(){
 archivePending601=false;
 const q=norm($('archiveQuery').value),scope=$('archiveYear').value;
 const years=all60().map(r=>Number(r.date.slice(0,4))),latest=years.length?Math.max(...years):embeddedMeta?.lastYear||new Date().getFullYear(),earliest=years.length?Math.min(...years):latest;
 const n=scope.startsWith('period:')?Number(scope.split(':')[1]):0;
 const first=scope==='all'?earliest:n?Math.max(earliest,latest-n+1):Number(scope)||latest,last=scope==='all'||n?latest:first;
 const full=all60(),period=full.filter(r=>{const y=Number(r.date.slice(0,4));return scope60($('archiveClass60').value,r.grade)&&y>=first&&y<=last});
 const rows=period.filter(r=>!q||norm([r.name,r.fullName,r.course,...r.runners.map(h=>h.name+' '+h.jockey)].join(' ')).includes(q)).sort((a,b)=>b.date.localeCompare(a.date)||(b.raceNumber-a.raceNumber));
 const all=rows.flatMap(r=>r.runners).filter(h=>h.rank);
 const pct=k=>all.length?(100*all.filter(h=>h[k]).length/all.length).toFixed(2)+'%':'—';
 const countBy=(key,value)=>rows.filter(r=>r[key]===value).length.toLocaleString();
 $('archiveRangeSummary').textContent=(first===last?first+'年':first+'〜'+last+'年')+'（開催年基準） ／ '+rows.length.toLocaleString()+'レース'+(q?'（検索結果 / 対象期間 '+period.length.toLocaleString()+'件）':'');
 $('archiveQuality').textContent='GⅠ '+countBy('grade','GⅠ')+'件 ／ GⅡ '+countBy('grade','GⅡ')+'件 ／ GⅢ '+countBy('grade','GⅢ')+'件 ／ L '+countBy('grade','L')+'件 ／ OP '+countBy('grade','OP')+'件 ／ 芝 '+countBy('surface','芝')+'件・ダート '+countBy('surface','ダート')+'件　｜ 出走馬記録 '+starts(rows).toLocaleString()+'件 ／ 着順確定 '+all.length.toLocaleString()+'頭　｜ 取得率 騎手 '+pct('jockey')+'・上がり3F '+pct('agari');
 $('archiveList').innerHTML=rows.length?'<table><thead><tr><th>開催日</th><th>レース</th><th>競馬場</th><th>優勝馬</th></tr></thead><tbody>'+rows.map(r=>'<tr><td>'+esc(r.date)+'</td><td><button class="secondary" data-record="'+full.indexOf(r)+'">'+esc(r.name)+' '+r.grade+'</button></td><td>'+r.course+'</td><td>'+esc(r.winner)+'</td></tr>').join('')+'</tbody></table>':'該当なし';
 $('archiveDetail').innerHTML='';
}
$('dataManagement').addEventListener('click',e=>{
 const btn=e.target.closest('[data-record]');if(!btn)return;
 const r=all60()[Number(btn.dataset.record)],out=$('archiveDetail');
 if(!r)return;
 if(archivePending601)browseArchive();$('archiveBox').open=true;
 out.innerHTML='<h3>'+esc(r.fullName||r.name)+' '+r.grade+'</h3><p>'+esc([r.date,r.course,r.raceNumber+'R',r.surface+r.distance+'m',r.going,r.weather].join('　'))+'　<a target="_blank" rel="noopener noreferrer" href="'+esc((/^https:\/\/(?:www\.)?jra\.go\.jp\//.test(r.source||'')?r.source:'#'))+'">JRA公式成績</a></p><div class="table-wrap"><table><thead><tr><th>着順</th><th>馬番</th><th>馬名</th><th>騎手</th><th>タイム</th><th>着差</th><th>上がり</th><th>通過順位</th></tr></thead><tbody>'+r.runners.map(h=>'<tr>'+[h.rank||h.status,h.number,h.name,h.jockey,h.time,h.margin,h.agari,(h.corners||[]).join('-')].map(x=>'<td>'+esc(String(x||'—'))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 if(r.laps)out.insertAdjacentHTML('beforeend','<p><b>ハロンタイム</b>　'+esc(r.laps)+'</p>');
 if(r.cornerOrder)out.insertAdjacentHTML('beforeend','<p><b>コーナー通過順（公式公報のグループ表記）</b>　'+esc(r.cornerOrder)+'</p>');
 if(r.detailHtml601)out.insertAdjacentHTML('beforeend','<p><a target="_blank" rel="noopener noreferrer" href="'+esc(r.detailHtml601)+'">JRA公式個別成績（詳細項目）</a></p>');
 const refs=embeddedKeys.get(keyOf(r));
 for(const [url,label] of [[refs?.sectionSource,'上がりの出典'],[refs?.resultSource,'レース結果の出典']])if(url)out.insertAdjacentHTML('beforeend','<p><a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">JRA '+label+'</a></p>');
 const pay=['単勝','馬連','3連単'].flatMap(k=>Array.isArray(r.payouts?.[k])?r.payouts[k].filter(x=>x&&Number.isFinite(x.yen)).map(x=>'<div>'+k.replace('3連単','三連単')+'　'+esc(x.numbers)+'　<b>'+x.yen.toLocaleString()+'円</b></div>'):[]);
 if(pay.length)out.insertAdjacentHTML('beforeend','<p><b>払戻金（100円あたり）</b></p>'+pay.join(''));
 out.scrollIntoView({block:'start'});
});
$('archiveBox').addEventListener('toggle',()=>{if($('archiveBox').open&&archivePending601)browseArchive()});
$('archiveYear').onchange=browseArchive;$('archiveQuery').oninput=browseArchive;
$('archiveClass60').onchange=browseArchive;
function counts(){return '登録出馬表 '+entryArchive621.length+'件 ／ 予想 '+history.length+'件 ／ 結果 '+raceResults.length+'件 ／ 結果下書き '+resultDrafts163.length+'件 ／ 利用者ノート '+noteState604.days.length+'日 ／ 過去レース '+all60().length+'件（出走馬記録 '+starts(all60())+'件）'}
function checkBackup(d){
 if(!d||d.app!=='GRaSim'||!Array.isArray(d.horses)||!Array.isArray(d.history)||!Array.isArray(d.raceResults)||d.dataSchemaVersion>11||d.horses.some(h=>!h||!h.name)||d.history.some(h=>!h?.race||!Array.isArray(h.predictions))||d.raceResults.some(r=>!r?.race||!Array.isArray(r.results)))throw Error('保存データ形式が不正です。');
 checkDrafts163(d);
 checkEntries621(d);
 if(d.userNotes604!==undefined)validateNoteState604(d.userNotes604);
 if(d.dataSchemaVersion>=4||d.graded!==undefined)checkArchive(d.graded);
 if(!d.history.every(h=>validateLab154(h)&&validForward602(h)&&validForward603(h)&&validForward605(h)&&validForward608(h)&&validForward609(h)&&validForward612(h)&&validForward613(h)&&validForward614(h)&&validForward615(h)&&(typeof validForward701!=='function'||validForward701(h))&&(typeof validForward730!=='function'||validForward730(h))&&(typeof validForward740!=='function'||validForward740(h))&&(typeof validForward760!=='function'||validForward760(h))&&(typeof validForward770!=='function'||validForward770(h))&&(typeof validForward780!=='function'||validForward780(h))&&(typeof validForward790!=='function'||validForward790(h))&&(typeof validForward800!=='function'||validForward800(h))))throw Error('固定保存した予想の比較データに不備があります。別のバックアップを確認してください。');
 if(d.history.some(h=>h.game&&!game515.validate(h.game,h.predictions)))throw Error('仮想馬券の買い目または軍資金が不正です。');
}
function validateLab154(h){
 if(!valid162(h)||!valid161(h)||!valid155(h)||!valid157(h)||!valid158(h)||!valid159(h)||!valid160(h))return false;
 const l=h.lab154;if(!l)return true;
 if(l.edition!=='R1'||!Object.hasOwn(confNames154,l.confidence?.level)||!Number.isInteger(l.through)||l.through>=Number(h.race.date.slice(0,4)))return false;
 if(!panelists.every(([id])=>l.marks?.[id]&&game515.ticket(h.predictions.map(p=>({number:p.number,expertMarks:{[id]:l.marks[id][p.number]}})),id)))return false;
 return h.predictions.every(p=>{
  const ml=p.factors?.ml;
  return ml?.through===l.through&&Array.isArray(ml.inputs154)&&ml.inputs154.length===84&&ml.inputs154.every(Number.isFinite)&&Array.isArray(ml.comparison)&&ml.comparison.length===5&&ml.comparison.every(v=>Array.isArray(v)&&Number.isFinite(v[1])&&Number.isFinite(v[2]));
 });
}
async function installBackup(d,old){
 try{await flushNote604();applySnapshot(d);await dbSave(snapshot(),false,d.userNotes604!==undefined)}catch(err){applySnapshot(old);throw err}
}
function knownRaceDate(value){
 const x=String(value||'');
 return /^20\d\d-\d\d-\d\d$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
}
function archiveSex(v){const x=normalizeSex(v);return x==='せ'?'騙':(['牡','牝','騙'].includes(x)?x:'')}
function birthYear(date,age){const a=Number(age);return knownRaceDate(date)&&Number.isInteger(a)&&a>=2&&a<=25?Number(date.slice(0,4))-a:null}
function archiveIdentity(h,cutoff,a,date){
 const cb=birthYear(cutoff,h.age),ab=birthYear(date,a.age),cs=archiveSex(h.sex),as=archiveSex(a.sex);
 if(cb===null||ab===null||!cs||!as)return 'unknown';
 return cb===ab&&(cs===as||cs==='騙'&&as==='牡')?'match':'different';
}
function wasStarted(a){return Number(a.rank)>0||/^(?:中止|競走中止|失格)$/.test(String(a.status||''))}
function officialRunButton(h,item,slotLabel=''){
 const {i,r,a}=item,rank=a.rank>0?a.rank+'着':a.status||'着順不明';
 return '<button type="button" class="past-match-run" data-record="'+i+'" aria-label="'+esc(h.name+' '+r.date+' '+r.name+' '+rank+'の成績を確認')+'"><span class="past-match-race"><b>'+esc((slotLabel?slotLabel+'　':'')+r.name)+'　'+esc(r.grade)+'</b><small>'+esc(r.date+' '+r.course+' '+r.surface+r.distance+'m')+'</small></span><span class="past-match-rank">'+esc(rank)+'</span><span class="past-match-chevron" aria-hidden="true">›</span></button>';
}
function archiveHorseName(h){
 return '<span class="horse-number-bib '+(JRA_FRAME_CLASS[Number(h.gate)]||'frame-none')+'">'+esc(String(h.number))+'</span><b>'+esc(h.name)+'</b>';
}
let horseIndex601=null;
function collectHorseArchive(cutoff){
 const recent=[],all=[];
 if(!knownRaceDate(cutoff))return {recent,all};
 if(horseIndex601?.source!==graded||horseIndex601.cutoff!==cutoff){
 const byDate=new Map(),byName=new Map(),records60=all60();records60.forEach((r,i)=>{
  if(!knownRaceDate(r.date)||r.date>=cutoff)return;
  const key=r.date+'|'+r.course;if(!byDate.has(key))byDate.set(key,[]);byDate.get(key).push(i);
  for(const a of r.runners){const n=norm(a.name);if(!byName.has(n))byName.set(n,[]);byName.get(n).push({i,r,a});}
 });
 horseIndex601={source:graded,cutoff,byDate,byName,records60};
 }
 const {byDate,byName,records60}=horseIndex601;
 for(const h of [...horses].sort((a,b)=>a.number-b.number)){
  const fromPDF=Array.isArray(h.entryPastRuns),runs=(fromPDF?h.entryPastRuns:(h.pastRuns||[]).slice(0,4)),hits=[],seen=new Set();
  for(const [j,run] of runs.entries()){
   if(!run||!knownRaceDate(run.date)||run.date>=cutoff||!run.course||!Number(run.distance)||!Number(run.horseNumber))continue;
   const candidates=[];
   for(const i of byDate.get(run.date+'|'+run.course)||[]){
    const r=records60[i];if(r.distance!==Number(run.distance)||run.surface&&run.surface!==r.surface)continue;
    const a=r.runners.find(a=>a.number===Number(run.horseNumber)&&norm(a.name)===norm(h.name)&&(!run.rank||a.rank===Number(run.rank)));
    if(a&&archiveIdentity(h,cutoff,a,r.date)!=='different')candidates.push({i,r,a});
   }
   if(candidates.length!==1)continue;
   const m=candidates[0],key=keyOf(m.r)+'/'+m.a.number;if(seen.has(key))continue;seen.add(key);
   hits.push({...m,slot:fromPDF?Number(run.entrySlot)||j+1:j+1});
  }
  recent.push({h,fromPDF,hits:hits.sort((a,b)=>a.slot-b.slot)});
  const rows=[],uncertain=[],sameName=byName.get(norm(h.name))||[];
  const identityReady=birthYear(cutoff,h.age)!==null&&!!archiveSex(h.sex);
  for(const item of sameName){
   const state=archiveIdentity(h,cutoff,item.a,item.r.date);
   if(state==='match'&&wasStarted(item.a))rows.push(item);
   else if(state==='unknown'&&wasStarted(item.a))uncertain.push(item);
  }
  rows.sort((x,y)=>y.r.date.localeCompare(x.r.date)||y.r.raceNumber-x.r.raceNumber);
  all.push({h,rows,uncertain:uncertain.length,identityReady});
 }
 return {recent,all};
}
function matchPastEntries(){
 const target=$('archiveMatches'),jump=$('pastMatchJump'),info=raceInfo();
 const ready=graded.length&&horses.length&&info.name&&knownRaceDate(info.date);
 target.hidden=jump.hidden=!ready;
 if(!ready){target.replaceChildren();delete target.dataset.signature;return}
 const {recent,all}=collectHorseArchive(info.date),recentHits=recent.filter(x=>x.hits.length),allHits=all.filter(x=>x.rows.length);
 const recentN=recentHits.reduce((n,x)=>n+x.hits.length,0),allN=allHits.reduce((n,x)=>n+x.rows.length,0);
 const rc=recentHits.length+'頭・'+recentN+'件',ac=allHits.length+'頭・'+allN+'戦';
 $('pastMatchJumpCount').textContent=rc;$('allGradeJumpCount').textContent=ac;
 $('recentMatchJump').classList.toggle('has-match',!!recentN);$('allGradeJump').classList.toggle('has-match',!!allN);
 const old=recent.some(x=>!x.fromPDF);
 const body=recentHits.map(({h,hits,fromPDF})=>'<div class="past-match-horse"><div class="past-match-name">'+archiveHorseName(h)+'</div>'+hits.map(m=>officialRunButton(h,m,fromPDF?(m.slot===1?'前走':m.slot+'走前'):'保存記録')).join('')+'</div>').join('');
 const a='<details id="recentMatchCard" class="past-match-card '+(recentN?'has-match':'no-match')+'"><summary><span>直近4走の照合</span><strong class="past-match-count">'+rc+'</strong></summary><p class="hint">出馬表の前走〜4走前と内蔵レースを照合。今回より前の開催日・競馬場・距離・馬番・馬名等が一致した記録だけを表示。5走前以前は対象外です。</p>'+(old?'<p class="archive-notice">出馬表の掲載順が不明な記録を含みます。PDFの前走〜4走前を正確に確定するには出馬表を再取込みしてください。</p>':'')+(recentN?'<div class="past-match-grid">'+body+'</div>':'<p class="hint">一致したレースはありません（照合項目の不足を含む）。</p>')+'</details>';
 const allBody=all.map(({h,rows,uncertain,identityReady})=>{
  const n=rows.length,w=rows.filter(x=>x.a.rank===1).length,p=rows.filter(x=>x.a.rank>0&&x.a.rank<=3).length,rate=v=>n?(100*v/n).toFixed(1)+'%':'—';
  const stats='<span class="history-stat"><b>'+n+'</b>戦</span><span class="history-stat"><b>'+w+'</b>勝</span><span class="history-stat">勝率 <b>'+rate(w)+'</b></span><span class="history-stat">3着内率 <b>'+rate(p)+'</b></span>';
  const breakdown=['GⅠ','GⅡ','GⅢ','L','OP'].map(g=>{const rs=rows.filter(x=>x.r.grade===g);return '<span><b>'+g+'</b> '+rs.length+'戦 '+rs.filter(x=>x.a.rank===1).length+'勝</span>'}).join('');
  const warning=!identityReady?'性齢・開催日が不足しているため集計できません。':uncertain?'性齢を確認できない同名記録 '+uncertain+'件は集計対象外。':'';
  const head='<span class="past-match-name">'+archiveHorseName(h)+'</span><span class="history-statline">'+(identityReady?stats:'<span class="hint">照合不可</span>')+'</span>';
  if(!rows.length)return '<div class="history-horse empty-history">'+head+'<p class="hint">'+esc(warning||'収録期間に一致する出走記録なし')+'</p></div>';
  return '<details class="history-horse"><summary>'+head+'</summary><div class="history-breakdown">'+breakdown+'</div>'+(warning?'<p class="hint">'+esc(warning)+'</p>':'')+rows.map(m=>officialRunButton(h,m)).join('')+'</details>';
 }).join('');
 const b='<details id="allGradeCard" class="past-match-card all-grade-card '+(allN?'has-match':'no-match')+'"><summary><span>重賞・L・OPの出走履歴（全収録期間）</span><strong class="past-match-count">'+ac+'</strong></summary><p class="hint">全収録期間のうち今回の開催日より前の平地重賞・L・OPを検索。馬名・開催年と馬齢から求めた生年・性別（牡から騙への変化を許容）で照合します。馬IDがないため同一馬の完全な保証はできません。取消・除外を除き、中止等の実際に出走した記録を含みます。勝率・3着内率は収録レースの出走数を母数とします。</p><div class="history-horse-list">'+allBody+'</div></details>';
 const html=a+b;
 if(target.dataset.signature!==html){
  const open=Object.fromEntries([...target.querySelectorAll('details[id]')].map(d=>[d.id,d.open]));
  const oldRace=target.dataset.raceKey,nowRace=raceKey(info);
  target.innerHTML=html;target.dataset.signature=html;target.dataset.raceKey=nowRace;
  if(oldRace===nowRace)for(const d of target.querySelectorAll('details[id]'))if(d.id in open)d.open=open[d.id];
 }
}
function jumpHorseArchive(id){const d=$(id);if(!d)return;expandData512(true);d.open=true;jump59(id)}
$('recentMatchJump').onclick=()=>jumpHorseArchive('recentMatchCard');
$('allGradeJump').onclick=()=>jumpHorseArchive('allGradeCard');
const today=new Date();$("raceDate").value=new Date(today.getTime()-today.getTimezoneOffset()*60000).toISOString().slice(0,10);
function uid(){return Date.now()+Math.floor(Math.random()*100000)}function num(v,def=0){if(v===null||v===undefined||String(v).trim()==="")return def;const x=Number(String(v).replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0)).replace(/,/g,"").replace(/[^\d.+-]/g,""));return Number.isFinite(x)?x:def}function clamp(x,a,b){return Math.max(a,Math.min(b,x))}function sigmoid(x){return 1/(1+Math.exp(-x))}function pct(v){return `${Number(v||0).toFixed(1)}%`}function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}function norm(s){return String(s??"").normalize("NFKC").replace(/[\s　\uFEFF]/g,"").toLowerCase()}function fmt(v,d=1){return Number.isFinite(Number(v))?Number(v).toFixed(d):"—"}
function displayRace(){
 const r=raceInfo();
 const fields={Date:r.date?.replace(/(\d+)-(\d+)-(\d+)/,'$1年$2月$3日'),Number:r.raceNumber?r.raceNumber+'R':'— R',Name:r.name||(horses.length?'サンプルレース':'出馬表を取り込んでください'),Grade:r.grade?'（'+r.grade+'）':'',Course:r.course?r.course+'競馬場':'',Surface:r.surface,Distance:r.distance?r.distance.toLocaleString()+'m':'',Count:horses.length+'頭'};
 for(const [k,value] of Object.entries(fields))$('card'+k).textContent=value||'';
}
function raceInfo(){return {name:$('raceName').value.trim(),date:$('raceDate').value,raceNumber:num($('raceNumber').value,null),grade:$('grade').value,surface:$('surface').value,course:$('course').value,distance:num($('distance').value),going:$('going').value}}
function raceKey(r){const base=[r.date||"",norm(r.name),r.course||"",r.distance||"",r.grade||""].join("|");return r.raceNumber?base+'|'+r.raceNumber:base}
function sameRaceInfo(a,b){return !!(a&&b&&a.date&&b.date&&a.date===b.date&&a.course&&b.course&&norm(a.course)===norm(b.course)&&Number(a.raceNumber)>0&&Number(a.raceNumber)===Number(b.raceNumber)&&Number(a.distance)>0&&Number(a.distance)===Number(b.distance)&&(!a.grade||!b.grade||a.grade===b.grade));}
function sameRaceCore(a,b){return !!(a&&b&&a.date&&b.date&&a.date===b.date&&a.course&&b.course&&norm(a.course)===norm(b.course)&&Number(a.raceNumber)>0&&Number(a.raceNumber)===Number(b.raceNumber)&&Number(a.distance)>0&&Number(a.distance)===Number(b.distance));}
function setStatus(id,msg,kind=""){const el=$(id);el.className="status"+(kind?" "+kind:"");el.textContent=msg}
function clearDraft57(){resetView163();
 for(const id of ['resultPreview','manualResultEditor','resultRegisteredStatus','predictionStatus','resultStatus','markResetStatus'])if($(id))$(id).replaceChildren();
 resultDraft=[];resultDraftMeta={};
}
function seed(){activeEntry621=null;clearDraft57();$('raceDate').value='';const pops=[2,1,4,3,6,5,8,7,10,9,12,11],last=[1,3,2,5,1,4,7,2,6,3,8,5],second=[3,2,5,1,4,6,3,8,2,7,5,4],third=[2,5,4,3,7,2,6,4,9,1,3,8];
 horses=sampleNames.map((name,i)=>({id:i+1,gate:Math.floor(i/2)+1,number:i+1,name,sex:i%3===0?"牡":i%3===1?"牝":"",age:i%3===2?"":"3",jockey:"",weight:56,bodyWeight:null,bodyWeightChange:'',style:"",pop:pops[i],last:last[i],second:second[i],third:third[i],fourth:8,margin:[.2,.1,.4,.6,.3,.5,1.1,.2,.8,.4,1.5,.7][i],agari:[34.1,33.8,34.5,35.0,34.2,34.8,35.6,34.0,35.2,34.6,36.1,35.1][i],odds:[4.8,3.2,8.5,6.4,12,10,22,15,35,28,65,48][i],mark:"",pastRuns:[last[i],second[i],third[i]].map((rank,j)=>({rank,margin:[.2,.4,.6][j],agari:34.2+j*.3,distance:2000,surface:"芝",course:"東京",going:"良",weight:56, jockey:""}))}));
 $('raceName').value="";$('raceNumber').value='';$('grade').value="GⅡ";$('surface').value="芝";$('course').value="東京";$('distance').value=2000;$('going').value="良";render();entryRaceInfo=raceInfo();}
// All predictors see the same pre-race observations. Marks and prices never enter this layer.

function add153(h,r,index){
 const hist=records57(index,r,h),fresh=hist.filter(v=>Date.parse(r.date)-Date.parse(v.date)<=365*86400000);
 const peak=(a,f)=>a.reduce((p,x)=>Math.max(p,f(x)),0);
 const level=x=>({GⅠ:2,GⅡ:1,GⅢ:0}[x.grade]||0),win=x=>+(x.rank===1),high=x=>+(x.rank<=3);
 const value=x=>(.48*(x.fieldSize-x.rank)/(x.fieldSize-1)+.52*(x.margin==null?.5:Math.exp(-x.margin*1600/x.distance)))*(1+.32*level(x));
 const best=peak(fresh,value),same=fresh.filter(x=>x.surface===r.surface&&Math.abs(r.distance-x.distance)<=.15*r.distance);
 const form=fresh.slice(0,3),front=hist.slice(0,4).filter(x=>+x.corners?.[0]>0).map(x=>(+x.corners[0]-1)/(x.fieldSize-1));
 const a=+h.age||0,dy=a>0?Math.max(0,a-3):0;
 const rate=f=>sum57(fresh.map(f))/(fresh.length+1);
 const z=index.stats.get('j'+norm(h.jockey));
 return [best,peak(same,value),peak(hist.slice(0,8),value),rate(x=>high(x)*level(x)),rate(x=>win(x)*level(x)),rate(x=>high(x)),rate(win),sum57(form.map(value))/(1+form.length),peak(form,value),Math.log1p(fresh.length),best*dy,+(!hist.length&&a>=4),+(!fresh.length&&a>=4),+(a===3&&r.date.slice(5,7)>='06'),h.weight>0?+h.weight+(h.sex==='牝'?2:0):56,peak(fresh,x=>x.section/100),rate(x=>x.section==null?0:Math.max(0,x.section/100-.65)),front.length?Math.max(...front)-Math.min(...front):0,peak(fresh,x=>high(x)&&x.jockey58===norm(h.jockey)?value(x):0),z?Math.log((z.p+4)/(z.base+4)):0,peak(same,x=>x.course===r.course?value(x):0),peak(fresh,x=>x.rank===1?value(x):0),rate(x=>x.rank<=5?1:0)];
}

// Feature definitions are shared by the training export and the browser.
function fieldLevel58(index,r,field){
 const s=field.map(a=>records57(index,r,a).slice(0,4)).map(xs=>sum57(xs.map(x=>((x.fieldSize-x.rank)/(x.fieldSize-1)-.5)+({GⅠ:.24,GⅡ:.10,GⅢ:0}[x.grade]||0)))/(2+xs.length));
 return sum57(s)/s.length;
}
function features58(h,r,index){
 const past=records57(index,r,h),n=past.length,age=+h.age||0;
 const z=index.stats.get('j'+norm(h.jockey)),gender=archiveSex(h.sex),t=Date.parse(r.date);
 const xs=past.slice(0,12).map((x,i)=>{
  const d=Math.max(0,(t-Date.parse(x.date))/86400000),wt=Math.pow(.5,d/270),level=({GⅠ:2,GⅡ:1,GⅢ:0})[x.grade]||0;
  const rs=(x.fieldSize-x.rank)/(x.fieldSize-1)-.5,sec=x.section==null?0:x.section/100-.5;
  const gap=x.margin==null?0:Math.exp(-x.margin*1600/x.distance)-.5;
  const strength=rs*.55+gap*.45+level*.14+x.opponent*.7;
  const dist=Math.exp(-Math.abs(x.distance-r.distance)/350),surface=+(x.surface===r.surface);
  const sim=surface*(.48*dist+.25*(x.course===r.course)+.15*(direction57(x)===direction57(r))+.12*(r.going&&r.going===x.going?1:0));
  const pos=+x.corners?.[0];
  return {d,wt,rs,sec,gap,level,strength,sim,dist,surface,op:x.opponent,win:+(x.rank===1),top:+(x.rank<=3),front:pos>0&&pos<=x.fieldSize?.5-(pos-1)/(x.fieldSize-1):0,course:+(r.course===x.course),going:+(r.going&&x.going===r.going),same:+(x.jockey58===norm(h.jockey))};
 });
 const first=xs[0],mass=sum57(xs.map(x=>x.wt)),avg=(f,k=.8)=>sum57(xs.map(x=>x.wt*f(x)))/(mass+k);
 const match=(f)=>sum57(xs.map(x=>x.wt*f(x)*x.strength))/(.8+sum57(xs.map(x=>x.wt*f(x))));
 const recent=avg(x=>x.strength),peak=Math.max(0,...xs.map(x=>x.strength*Math.sqrt(x.wt))),style=style57(past),key=statsKeys57(r,h,style);
 const group=i=>{const g=index.stats.get(key[i]);return g?(g.p-g.base)/(g.n+50):0};
 const wt=+h.weight;
 return [age?Math.min(age,9)-4:0,age?Math.max(0,age-5):0,+(gender==='牝'),wt>0?clamp(wt-56,-7,6):0,wt&&+past[0]?.weight?clamp(wt-past[0].weight,-7,7):0,(+h.gate||4.5)-4.5,
 z?(z.w-z.bw)/(z.n+40):0,z?(z.p-z.base)/(z.n+50):0,z?Math.log1p(z.n):0,
 group(1),group(2),group(3),Math.log1p(n),+(n===0),mass,first?Math.log1p(first.d/60):0,
 first?.rs||0,first?.level||0,first?.gap||0,first?.sec||0,first?.op||0,first?.same||0,first?.sim||0,
 avg(x=>x.rs),avg(x=>x.sec),avg(x=>x.gap),avg(x=>x.level),avg(x=>x.op),avg(x=>x.win),avg(x=>x.top),avg(x=>x.front),
 recent,peak,peak-recent,match(x=>x.sim),match(x=>x.surface),match(x=>x.dist*x.surface),match(x=>x.course*x.surface),match(x=>x.going*x.surface),avg(x=>x.sim),avg(x=>x.surface),avg(x=>x.rs*x.rs),first?first.strength-recent:0,
 first&&first.d<100?first.strength:0,avg(x=>x.level*x.top),avg(x=>x.strength*x.same),avg(x=>x.sec*x.front)];
}

const panelists=[['ability','専門家A','能力評価'],['suitability','専門家B','適性・条件分析'],['pace','専門家C','展開・安定性分析'],['upside','専門家D','潜在能力・激走分析']];
const bounded=x=>clamp(x,0,100), sum57=a=>a.reduce((s,x)=>s+x,0);
function mean57(pairs){
 let n=0,t=0;for(const [v,w] of pairs)if(Number.isFinite(v)&&w>0){n+=w;t+=v*w}return n?t/n:null;
}
function seconds57(t){const m=String(t||'').match(/^(?:(\d+):)?(\d{1,2}\.\d+)$/);return m?60*Number(m[1]||0)+Number(m[2]):null}
function direction57(r){
 const d=String(r.layout||'').match(/左|右|直/);if(d)return d[0];
 if(r.course==='新潟'&&+r.distance===1000&&r.surface==='芝')return '直';
 return JRA_VENUES.includes(r.course)?(['東京','新潟','中京'].includes(r.course)?'左':'右'):'';
}
function running57(x){
 const pos=Number(x.corners?.[0]||String(x.pass||'').split('-')[0]);
 return pos>0&&pos<=x.fieldSize?(pos===1?'逃げ':pos/x.fieldSize<=.35?'先行':pos/x.fieldSize<=.72?'差し':'追込'):'';
}
function style57(xs){
 const s=xs.map(running57).filter(Boolean).slice(0,4);
 const front=s.filter(x=>x==='逃げ'||x==='先行').length;
 if(s.length>=3&&front&&front<s.length&&(front===s.length-front||new Set(s).size>=3))return '自在';
 return s.slice().sort((a,b)=>s.filter(t=>t===b).length-s.filter(t=>t===a).length)[0]||'';
}




function statsKeys57(r,h,style){
 const track=[r.course,r.surface,Math.round(r.distance/400)].join('/');
 return [h.jockey?'j'+norm(h.jockey):'',h.sex&&+h.age?'a'+[r.surface,archiveSex(h.sex),Math.min(7,+h.age)].join('/'):'',+h.gate>0?'g'+track+'/'+h.gate:'',style?'s'+track+'/'+style:''];
}
function index57(){return {horses:new Map(),stats:new Map(),days:new Set(),count:0}}
function runnerKey57(h,date){return norm(h.name)+'/'+birthYear(date,h.age)}
function records57(index,r,h){return (index.horses.get(runnerKey57(h,r.date))||[]).filter(x=>x.date<r.date&&archiveIdentity(h,r.date,x,x.date)==='match')}
const tracks155=['札幌','函館','福島','新潟','東京','中山','中京','京都','阪神','小倉'];
const paces155=['スロー','平均','ハイ'],roles155=['逃げ','先行','差し','追込'];
const mean155=a=>sum57(a)/a.length;
const straight155=r=>r.course==='新潟'&&+r.distance===1000;
const lapCache155=new WeakMap();
function decode155(r){
 if(lapCache155.has(r))return lapCache155.get(r);
 const field=r.runners.filter(wasStarted),ids=new Set(field.map(a=>+a.number)),n=ids.size;
 const laps=(String(r.laps||'').match(/\d+\.\d+/g)||[]).map(Number);
 const win=seconds57(field.find(h=>+h.rank===1)?.time);
 const odd=r.distance%200!==0,cut=odd?4:3;
 let lap=null,order=null,bad=ids.size!==field.length;
 if(!bad&&laps.length===Math.ceil(r.distance/200)&&laps.every((v,i)=>v>=(i===0&&odd?4:8)&&v<20)&&win!=null&&Math.abs(sum57(laps)-win)<.16){
  const early=sum57(laps.slice(0,cut))*(odd?6/7:1),late=sum57(laps.slice(-3)),gap=early-late;
  const middle=laps.slice(cut,-3),gains=laps.map((v,i)=>i>=2?laps[i-1]-v:-Infinity);
  const delta=Math.max(...gains),accel=delta>0?(laps.length-gains.indexOf(delta))*200:null;
  const mid=middle.length?mean155(middle):null;
  const shape=mid==null?'':mid-late/3>=.4-1e-6?'瞬発力戦':late/3-mid>=.4-1e-6?'消耗戦':'持続力戦';
  lap={early,late,gap,mid,shape,accel,k:gap>.80001?0:gap<-.80001?2:1};
 }
 if(!bad&&r.cornerOrder&&r.cornerDetail601!=='official-groups'&&!straight155(r)){
  const parts=r.cornerOrder.normalize('NFKC').split(/[1-4]コーナー(?:\(\d周目\))?/).slice(1);
  const map=new Map([...ids].map(k=>[k,[]]));
  if(parts.length<2||parts.length>4)bad=true;
  for(const line of parts){
   const seen=new Set();
   for(const token of line.match(/\([^()]*\)|\d+/g)||[]){
    const nums=(token.match(/\d+/g)||[]).map(Number),p=seen.size+1;
    const first=token.match(/\*\s*(\d+)/);
    for(const num of nums){
     if(!ids.has(num)||seen.has(num)){bad=true;continue}
     seen.add(num);
     map.get(num).push(first&&+first[1]===num?p:p+(nums.length-1+(first?1:0))/2);
    }
   }
   if(field.some(h=>h.rank>0&&!seen.has(+h.number)))bad=true;
  }
  if(!bad)order=map;
 }
 const out={lap,order,bad};lapCache155.set(r,out);return out;
}
function profile155(r,h,idx,replay){
 const pdf=replay?[]:usable157(h,r,idx);
 const old=records57(idx,r,h).map(a=>({...a,corners:a.turn155||a.corners}));
 const seen=new Set(old.map(a=>a.date));
 for(const a of pdf){
  if(!knownRaceDate(a.date)||a.date>=r.date||seen.has(a.date)||!(a.rank>0))continue;
  seen.add(a.date);old.push(a);
 }
 old.sort((x,y)=>y.date.localeCompare(x.date));
 const counts=[0,0,0,0],runs=[],fin=[],splits=[];
 for(const a of old.slice(0,8)){
  if(a.fieldSize>1&&a.rank>0&&a.rank<=a.fieldSize)fin.push((a.fieldSize-a.rank)/(a.fieldSize-1));
  const l=a.lap155;
  if(l)splits.push({...l,date:a.date});
  if(straight155(a)||runs.length===4)continue;
  const pos=+a.corners?.[0]||Number(String(a.pass||'').match(/\d+/)?.[0]);
  if(!(pos>0&&pos<=a.fieldSize&&a.fieldSize>=2))continue;
  const role=pos===1?0:pos/a.fieldSize<=.35?1:pos/a.fieldSize<=.72?2:3;
  const weight=.78**runs.length*(a.surface===r.surface?1:.65)*Math.exp(-Math.abs((+a.distance||r.distance)-r.distance)/1400);
  counts[role]+=weight;runs.push({date:a.date,pos,n:+a.fieldSize,role});
 }
 const total=sum57(counts),prob=total?counts.map(x=>x/total):null;
 const top=prob?Math.max(...prob):0,lead=prob?prob.indexOf(top):-1;
 const role=prob?(runs.length>=3&&top<.60?'自在':roles155[lead]):'不明';
 const rel=fin.length?mean155(fin):.5,sd=fin.length>=2?Math.sqrt(mean155(fin.map(x=>(x-rel)**2))):null;
 const q=prob?Math.min(1,runs.length/3):0;
 const style=prob?prob.map((v,i)=>(v-[.08,.27,.37,.28][i])*q):[0,0,0,0];
 const late=splits.length?mean155(splits.map(l=>l.gap)):0;
 const kick=splits.filter(a=>a.mid!==null);
 const change=kick.length?mean155(kick.map(l=>l.mid-l.late/3)):0;
 const matches=[0,1,2].map(k=>{
  const a=old.slice(0,8).filter(v=>v.lap155?.k===k&&v.fieldSize>1&&v.rank>0);
  return sum57(a.map(v=>(v.fieldSize-v.rank)/(v.fieldSize-1)-rel))/(a.length+2);
 });
 return {role,prob,runs,style,rel,sd,late,change,matches,lap:splits[0]||null,gate:(+h.gate||4.5)-4.5};
}
function setup155(rows,r,idx,replay){
 const profiles=rows.map(h=>profile155(r,h,idx,replay));
 const known=profiles.filter(x=>x.prob),n=rows.length;
 const lead=sum57(known.map(x=>x.prob[0])),front=sum57(known.map(x=>x.prob[0]+x.prob[1]));
 const d=+r.distance,gate=sum57(known.map(x=>x.gate*x.prob[0]));
 const x=[n,d,Math.log(d),+(d<=1400),+(d>=2200),+(r.surface==='ダート'),+(r.grade==='GⅠ'),+['重','不良','稍重'].includes(r.going),+(r.going==='稍重'),lead,front,known.length/n,gate,lead*lead,front/n,...tracks155.map(t=>+(r.course===t))];
 const vectors=profiles.map((a,i)=>{
  const s=a.style,front=s[0]+s[1],f=rows[i].factors;
  const pressure=front*(lead-(a.prob?.[0]||0));
  const shared=[...s,pressure,a.gate*front,a.late,a.change,a.sd==null?0:a.sd-.23];
  const base=[a.rel-.5,...shared,(f.experts.pace??50)-50];
  return [0,1,2].map(k=>{
   const t=k-1;
   const v=[...shared,...s.map(y=>y*t),t*pressure,t*a.change,t*a.late,a.matches[k]];
   return {shift:v,c:[...base,...v.slice(shared.length)]};
  });
 });
 return {x,profiles,vectors,lead,front,known:known.length};
}

// Elo is updated simultaneously from classified finishers only. A same-day result is never a prior.
const days158=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
const rating158=(a,date)=>a?.elo158?1500+(a.elo158.post-1500)*Math.pow(.5,days158(date,a.date)/540):1500;
function duel158(idx,r,rows){
 const finish=rows.filter(x=>x.rank>0&&birthYear(r.date,x.age)&&archiveSex(x.sex));
 const state=new Map();if(finish.length<2)return state;
 const old=finish.map(x=>rating158(records57(idx,r,x)[0],r.date));
 finish.forEach((x,i)=>{
  let net=0,others=0;const peers=[];
  finish.forEach((y,j)=>{
   if(i===j)return;
   const actual=x.rank===y.rank?.5:x.rank<y.rank?1:0;
   net+=actual-1/(1+10**((old[j]-old[i])/400));others+=old[j];
   peers.push([runnerKey57(y,r.date),archiveSex(y.sex)]);
  });
  state.set(+x.number,{post:old[i]+84*net/peers.length,opp:others/peers.length,peers});
 });
 return state;
}
function strength158(h,r,idx,replay){
 const history=records57(idx,r,h),hist=history.slice(0,12),age=+h.age,young=age===2||age===3;
 const half=young?100:180,year=r.date,first=hist[0];
 const official=hist.find(x=>x.elo158);
 const rating=official?rating158(official,year):null;
 const gradedGap=first?days158(year,first.date):null;
 const grade=g=>({'GⅠ':2,'GⅡ':1,'GⅢ':0})[g]??0;
 const revised=a=>{
  if(!a.elo158)return null;
  const values=a.elo158.peers.map(([key,s])=>{
   const q=(idx.horses.get(key)||[]).find(t=>t.date<year&&t.date>a.date&&t.elo158&&(s===archiveSex(t.sex)||s==='牡'&&archiveSex(t.sex)==='騙'));
   return q?rating158(q,year)-1500:null;
  }).filter(Number.isFinite);
  return values.length?sum57(values)/(values.length+3):null;
 };
 const desc=hist.map((a,i)=>{
  const d=days158(year,a.date),time=Math.pow(.5,d/half),size=a.fieldSize-1;
  const rel=(a.fieldSize-a.rank)/size,late=a.section==null?null:a.section/100;
  const gap=a.margin==null?null:Math.exp(-a.margin*1600/a.distance);
  const pos=+((a.turn155||a.corners)?.at(-1));
  const rise=pos>0&&pos<=a.fieldSize?(pos-a.rank)/size:null;
  const gradeBoost=.065*grade(a.grade);
  const opp=a.elo158?(a.elo158.opp-1500)/100:null;
  const next=i<4?revised(a):null;
  const difficulty=opp==null?0:clamp(opp*.09,-.12,.12);
  const run=mean57([[rel,.46],[gap,.32],[late,.16],[rise==null?null:.5+rise*.5,.06]])+gradeBoost+difficulty;
  const sim=(r.surface===a.surface?1:.3)*Math.exp(-Math.abs(+r.distance-a.distance)/750);
  return {d,time,rel,late,gap,rise,opp,next,run,sim,level:grade(a.grade),age:a.age};
 });
 const weighted=(key,flt=()=>1,prior=.5,slow=false)=>{
  let sum=0,mass=0;
  for(const a of desc)if(Number.isFinite(a[key])){
   const w=(slow?Math.pow(.5,a.d/450):a.time)*flt(a);sum+=(a[key]-prior)*w;mass+=w;
  }
  return sum/(mass+.8);
 };
 const recent=weighted('run'),long=weighted('run',()=>1,.5,true);
 const change=desc.length>=2?desc[0].run-mean155(desc.slice(1,4).map(t=>t.run)):null;
 const peak=desc.length?Math.max(0,...desc.map(x=>(x.run-.5)*Math.sqrt(x.time))):0;
 const k=gradedGap!=null?Math.log1p(Math.min(gradedGap,720)/60):0;
 const ability=(h.abilityScore-50)/50;
 const vector=[ability,rating==null?0:(rating-1500)/100,weighted('opp',()=>1,0),weighted('next',()=>1,0),weighted('rel'),weighted('gap'),weighted('late'),weighted('rise',()=>1,0),recent,long,peak,weighted('run',t=>t.sim),change==null?0:change*desc[0].time,weighted('level',()=>1,0),Math.log1p(history.length),Number(!history.length),age>0?Math.min(9,age)-4:0,age>=6?age-5:0,young?recent:0,young?recent-long:0,k,+(gradedGap>=90&&gradedGap<180),+(gradedGap>=180),k*long,+(gradedGap!==null&&gradedGap<=28),age===3?Number(year.slice(5,7))/12:0];
 // Gaps in graded-only records are never treated as evidence of rest.
 const pdf=!replay&&Array.isArray(h.entryPastRuns)?usable157(h,r,idx):[];
 const slots=[1,2,3,4].map(k=>pdf.find(x=>+x.entrySlot===k));
 for(let j=1;j<slots.length;j++)if(!slots[j-1]||slots[j]?.date>=slots[j-1].date)slots[j]=undefined;
 const gap=slots[0]?days158(year,slots[0].date):null;
 let phase=null;
 if(gap!=null){
  if(gap>=90)phase=1;
  else if(slots[1]&&days158(slots[0].date,slots[1].date)>=90)phase=2;
  else if(slots[1]&&slots[2]&&days158(slots[0].date,slots[1].date)>0&&days158(slots[1].date,slots[2].date)>=90)phase=3;
 }
 const pdfTrend=slots.slice(0,3).map(a=>a&&a.fieldSize>1?(a.fieldSize-a.rank)/(a.fieldSize-1):null);
 const swing=pdfTrend[0]!=null&&pdfTrend[1]!=null?(pdfTrend[0]-pdfTrend[1])*100:null;
 return {vector,summary:{n:history.length,rating,opp:official?.elo158.opp??null,change:change==null?null:100*change,half,gradedGap,gap,phase,swing,latest:desc.length?100*desc[0].run:null,revised:desc.filter(v=>v.next!=null).length}};
}

// Only immutable pre-race inputs. The archive index is advanced one completed calendar day at a time.
const grade159=g=>({'GⅠ':3,'GⅡ':2,'GⅢ':1})[g]||0;
function winLead159(rows,first){
 const winners=rows.filter(x=>+x.rank===1);
 if(winners.length>1)return 0;
 const second=seconds57(rows.find(x=>+x.rank===2)?.time);
 return first==null||second==null||second<first?null:second-first;
}
function evidence159(h,r,idx){
 const runs=records57(idx,r,h).slice(0,12);
 const hist=runs.map(x=>{
  const turn=+(x.turn155||x.corners)?.at(-1);
  const win=+(x.rank===1),n=x.fieldSize-1;
  return {w:2**(-days158(r.date,x.date)/365),win,rank:x.rank,top:x.rank<=3,
   close:x.rank>1&&x.margin!=null&&x.margin<=.2,known:x.margin!=null,
   gain:turn>0&&turn<=n+1?(turn-x.rank)/n:null,back:turn>1&&turn<=n+1,
   turnKnown:turn>0&&turn<=n+1,strong:grade159(x.grade)>=grade159(r.grade)&&grade159(r.grade)>0,
   same:r.surface===x.surface&&Math.abs(r.distance-x.distance)<=.15*r.distance,
   margin:win&&x.lead159!=null?Math.min(1,x.lead159*1600/x.distance):null,
   late:x.section==null?null:x.section/100-.5,level:x.elo158?(x.elo158.opp-1500)/100:null,
   front:turn>0&&turn<=n+1?.5-(turn-1)/n:null,
   short:days158(r.date,x.date)<=180};
 });
 const avg=(f,accept=()=>true)=>{let a=0,b=0;for(const t of hist)if(accept(t)){const v=f(t);if(Number.isFinite(v)){a+=v*t.w;b+=t.w}}return a/(b+2)};
 const wins=x=>x.win,convert=avg(x=>x.win-1/3,x=>x.top);
 const last=runs[0],rating=last?.elo158?rating158(last,r.date):null;
 const f=[convert,avg(x=>+x.close,x=>x.known),avg(x=>+(x.rank===2||x.rank===3)),avg(x=>x.margin),
  avg(wins,x=>x.back),avg(x=>x.gain),avg(wins,x=>x.strong),avg(wins,x=>x.same),avg(x=>x.level,x=>x.win),
  avg(wins,x=>x.short),avg(x=>x.late,x=>x.top),avg(x=>x.win-.33,x=>x.gain!=null&&x.gain>0),
  rating==null?0:(rating-1500)/100,avg(x=>x.front),avg(x=>x.late),avg(wins)];
 return {f,rating,stats:[hist.length,hist.filter(x=>x.top).length,hist.filter(x=>x.win).length,hist.filter(x=>x.close).length,hist.filter(x=>x.win&&x.back).length,hist.filter(x=>x.strong&&x.win).length,hist.filter(x=>x.known).length,hist.filter(x=>x.win&&x.turnKnown).length]};
}
function design159(rows,r,index){
 const q=rows.map(h=>evidence159(h,r,index)),n=q.length;
 const ages=rows.map(x=>+x.age),two=ages.every(x=>x===2),three=ages.every(x=>x===3);
 const weights=rows.map(x=>+x.weight).filter(x=>x>0),meanW=weights.length?mean155(weights):0;
 const d=+r.distance,band=!d?'距離不明':d<=1400?'短距離':d<=1800?'マイル':d<=2200?'中距離':'長距離';
 const context=[band,r.surface||'芝・ダート不明',r.grade||'格付け不明',two?'2歳限定':three?'3歳限定':ages.every(x=>x>=4)?'4歳以上':'年齢混合・不明'];
 const X=q.map(({f,rating},i)=>{
  const rivals=q.filter((v,j)=>i!==j&&v.rating!=null);
  const edge=rating==null?0:sum57(rivals.map(t=>Math.tanh((rating-t.rating)/100)))/(2+rivals.length);
  const common=[...f,edge];
  const weight=+rows[i].weight>0?(+rows[i].weight-meanW)/3:0;
  const end=[f[0],f[13],f[14],f[7]],ctx=[];
  for(const target of ['短距離','マイル','中距離','長距離'])ctx.push(...end.map(v=>band===target?v:0));
  ctx.push(...[f[7],f[13],weight].map(v=>r.surface==='ダート'?v:0),
    ...[f[6],f[8],edge].map(v=>r.grade==='GⅠ'?v:0),
    ...[+two,+three].flatMap(flag=>[flag*f[9],flag*f[14]]),
    weight,weight*f[15],weight*edge);
  return common.concat(ctx);
 });
 return {X,stats:q.map(x=>x.stats),context};
}

function turns160(x){
 if(straight155(x)||!(x.fieldSize>1))return [];
 const a=x.turn155?.length?x.turn155:x.corners?.length?x.corners:String(x.pass||'').split('-');
 return a.length&&a.every(v=>+v>=1&&+v<=+x.fieldSize)?a.map(Number):[];
}
const track160=r=>[r.course,r.surface,+r.distance<=1400?1:+r.distance<=1800?2:+r.distance<=2200?3:4].join('/');
const zone160=h=>+h.gate>=1&&+h.gate<=8?(+h.gate<=3?'内枠':+h.gate<=5?'中枠':'外枠'):'';
const sd160=a=>a.length>1?Math.sqrt(mean155(a.map(x=>(x-mean155(a))**2))):null;
const mean160=a=>a.length?mean155(a):null;
const style160=runs=>style57(runs.filter(x=>turns160(x).length).slice(0,4).map(x=>({fieldSize:x.fieldSize,corners:turns160(x)})));
function rider160(h){return norm(h.jockey||'').replace(/[.・]/g,'')}
function keys160(r,h,role,size){
 const j=rider160(h),g=zone160(h),track=track160(r),surface=r.surface;
 return [j&&'j'+j,j&&'v'+j+':'+r.course,j&&'d'+j+':'+track.split('/').slice(1).join('/'),j&&role&&'s'+j+':'+role,g&&'t'+track+g,g&&role&&'g'+surface+g+role,g&&'n'+surface+g+(size<=10?1:size<=14?2:3),r.going&&role&&'w'+surface+r.going+role,role&&direction57(r)&&'c'+surface+direction57(r)+role];
}
// Expected wins use only ratings available before the race, with no rider term.
function add160(idx,r,rows){
 const book=idx.book160??=new Map(),past=rows.map(h=>records57(idx,r,h)),wins=rows.filter(t=>+t.rank===1).length;
 if(!wins)return;
 const chances=soft157(past.map(xs=>(rating158(xs[0],r.date)-1500)/85));
 for(const [i,h] of rows.entries()){
  const role=style160(past[i].slice(0,8));
  for(const key of keys160(r,h,role,rows.length))if(key){
   const a=book.get(key)||[0,0,0,0];a[0]++;a[1]+=+(+h.rank===1)/wins;a[2]+=chances[i];a[3]+=+(h.rank>0&&h.rank<=3);book.set(key,a);
  }
 }
}
function history160(h,r,idx,replay){
 const past=records57(idx,r,h),combined=past.slice();
 if(!replay)for(const p of usable157(h,r,idx)){
  if(!(p.rank>0&&knownRaceDate(p.date)&&p.date<r.date))continue;
  const old=combined.findIndex(x=>x.date===p.date);
  if(old<0)combined.push(p);
  else if(!turns160(combined[old]).length&&turns160(p).length)combined[old]={...combined[old],corners:turns160(p)};
 }
 combined.sort((a,b)=>b.date.localeCompare(a.date));
 const hist=combined.slice(0,8),role=style160(hist),pos=[];
 for(const x of hist){
  const t=turns160(x),n=x.fieldSize;
  if(!t.length||!(x.rank>0&&x.rank<=n))continue;
  const v=(t[0]-1)/(n-1);
  pos.push({v,lead:t[0]===1,front:t[0]/n<=.35,end:(x.rank-1)/(n-1),gain:t.length>=2?(t.at(-1)-x.rank)/(n-1):null,dist:+x.distance,top:x.rank<=3});
 }
 const known=pos.slice(0,4),n=known.length;
 const avg=mean160(known.map(x=>x.v)),delta=+r.distance>0&&known[0]?.dist>0?clamp((r.distance-known[0].dist)/600,-1,1):null;
 const early=n?(1-avg):null,dev=sd160(known.map(x=>x.v));
 const lead=n?known.filter(x=>x.lead).length/n:null,forward=n?known.filter(x=>x.front).length/n:null;
 const fronts=pos.filter(x=>x.front);
 const kick=hist.map(x=>x.section).filter(Number.isFinite);
 const gains=pos.map(x=>x.gain).filter(Number.isFinite);
 const multi=pos.length<3?null:pos.some(x=>x.front&&x.top)&&pos.some(x=>!x.front&&x.top);
 return {past,combined,role,n,early,dev,lead,forward,delta,gain:mean160(gains),hold:mean160(fronts.map(x=>+(x.end<=.35))),multi,kick:mean160(kick),counts:[gains.length,fronts.length,pos.length,kick.length]};
}
function flowX160(rows,r,idx,replay,inputs){
 const u=setup155(rows,r,idx,replay),v=inputs.filter(x=>x.n),n=rows.length;
 const sum=f=>sum57(v.map(f)),w=v.map(x=>x.lead).sort((a,b)=>b-a),rate=sum(x=>x.forward)/n;
 const x=[...u.x,w[0]||0,w[1]||0,w.filter(x=>x>=.5).length,rate*rate,sum(x=>x.forward*(x.delta||0)),sum(x=>(x.delta||0)<0?x.forward:0),sum(x=>x.early)/n,sum(x=>x.dev||0)/n,sum(x=>x.forward*(x.hold??.5)),sum(x=>x.forward*x.early)/n,rate*(r.distance-1600)/1000,sum(x=>x.n)/n];
 return {x,known:v.length,leaders:inputs.flatMap((x,i)=>x.n&&x.lead>=.5?[+rows[i].number]:[]),front:sum(x=>x.forward)};
}
function label160(r){
 if(straight155(r))return null;
 const rows=r.runners.filter(wasStarted),t=decode155(r);
 const ps=rows.map(h=>({rank:+h.rank,turns:turns160({fieldSize:rows.length,corners:t.order?.get(+h.number)||h.corners})}));
 const a=ps.filter(x=>x.turns.length>=2),first=a.filter(x=>x.turns[0]===1),front=a.filter(x=>x.turns[0]<=rows.length*.35);
 const ok=a.length===ps.length;
 return [t.lap?.k??null,ok&&first.length===1?+first[0].turns.every(v=>v===1):null,ok&&front.length>=2?+front.every(x=>!(x.rank>0&&x.rank<=3)):null];
}

function insert57(index,r,manual=false,light601=false){
 const rows=r.runners.filter(wasStarted),fieldSize=rows.length;
 if(fieldSize<2||index.days.has(keyOf(r)))return;
 index.days.add(keyOf(r));index.count++;
 if(!manual&&!light601)add160(index,r,rows);
 const opponent=manual||light601?0:fieldLevel58(index,r,rows),duel=manual||light601?null:duel158(index,r,rows);
 const times=rows.map(a=>+a.agari).filter(x=>x>0&&Number.isFinite(x)),first=seconds57(rows.find(a=>a.rank==1)?.time);
 for(const a of rows){
  const key=runnerKey57(a,r.date),prior=index.horses.get(key)||[],style=style57(prior.filter(x=>x.date<r.date&&archiveSex(x.sex)===archiveSex(a.sex)).slice(0,4));
  for(const k of statsKeys57(r,a,style))if(k){
   const z=index.stats.get(k)||{n:0,w:0,p:0,base:0,bw:0};z.n++;z.w+=+(a.rank==1);z.p+=+(a.rank>0&&a.rank<=3);z.base+=Math.min(1,3/fieldSize);z.bw+=1/fieldSize;index.stats.set(k,z);
  }
  if(manual||!(a.rank>0))continue;
  const t=seconds57(a.time),section=a.agari>0&&times.length>=3?100*(1-times.filter(x=>x<+a.agari).length/(times.length-1)):null;
  const info155=manual?null:decode155(r);const row={rider160:rider160(a),lead159:!light601&&+a.rank===1?winLead159(rows,first):null,elo158:duel?.get(+a.number),turn155:info155?.order?.get(+a.number),lap155:info155?.lap,opponent,jockey58:norm(a.jockey),date:r.date,course:r.course,surface:r.surface,distance:r.distance,going:r.going,grade:r.grade,layout:r.layout,fieldSize,horseNumber:a.number,rank:+a.rank,sex:a.sex,age:a.age,weight:a.weight,corners:a.corners,agari:+a.agari||null,section,margin:t!==null&&first!==null&&t>=first?+(t-first).toFixed(2):null,key:keyOf(r)};
  if(!prior.some(x=>x.date===r.date))prior.unshift(row);index.horses.set(key,prior);
 }
}
let memoIndex57;

const labels161=['直近3年','直近5年','直近10年','最長15年','近年を重視'];
const factors161=['標準のB','全補正','騎手を除く','コンビを除く','枠を除く','馬場を除く','コースを除く'];
let memo161;
function index161(date){
 if(memo161?.date===date&&memo161.source===graded)return memo161.idx;
 const idx=index57();
 const all=graded.filter(r=>r.date>='2012'&&r.date<date).sort((a,b)=>a.date.localeCompare(b.date)||a.raceNumber-b.raceNumber);
 for(const r of all)insert57(idx,r);
 memo161={source:graded,date,idx};return idx;
}
function candidate161(rows,r,idx){
 if(!knownRaceDate(r.date)||r.date<'2023'||rows.length<5)return null;
 const year=Math.min(+r.date.slice(0,4)-1,2026),set=models161[year];
 if(!set||year>=+r.date.slice(0,4))return null;
 idx=idx||index161(r.date);
 const X=rows.map(h=>features58(h,r,idx).concat(add153(h,r,idx)));
 if(X.some(x=>x.length!==set[0].s.length||!x.every(Number.isFinite)))return null;
 const means=X[0].map((_,j)=>sum57(X.map(x=>x[j]))/X.length);
 const ps=set.map(m=>soft157(X.map(x=>dot58(m.b,x.map((a,i)=>clamp((a-means[i])/m.s[i],-5,5))))));
 return {edition:'W1',year,nums:rows.map(x=>+x.number),ps};
}
function valid161(h){
 const a=h.lab161;if(a==null)return true;
 const m=h.predictions;
 return a.edition==='W1'&&knownRaceDate(h.race.date)&&Number.isInteger(a.year)&&!!models161[a.year]&&a.year===Math.min(+h.race.date.slice(0,4)-1,2026)&&
 Array.isArray(a.nums)&&a.nums.length===m.length&&m.length>=5&&new Set(a.nums).size===m.length&&a.nums.every(n=>Number.isInteger(n)&&m.some(x=>+x.number===n))&&
 Array.isArray(a.ps)&&a.ps.length===5&&a.ps.every(p=>Array.isArray(p)&&p.length===m.length&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&Math.abs(sum57(p)-1)<1e-6);
}
function tip161(a,p){
 const i=p.reduce((b,x,i)=>x>p[b]||x===p[b]&&a.nums[i]<a.nums[b]?i:b,0);
 return a.nums[i];
}
function describe161(a,rows){
 const models=models161[a.year];
 const line=labels161.map((l,j)=>{
  const p=a.ps[j],n=tip161(a,p),h=rows.find(x=>+x.number===n),m=models[j];
  return [l,n+' '+(h?.name||''),(100*Math.max(...p)).toFixed(1)+'%',m.first+'〜'+m.last,m.n.toLocaleString()];
 });
 return '<div class="lab161"><p>学習期間を変えたときの勝率1位です。重賞の成績だけを使い、標準予想・専門家の印・年間対決には反映しません。</p>'+
 grid57(['学習期間','勝率1位','勝率','使用年度','学習戦数'],line)+
 '<p class="hint">各方式で過去走の参照範囲は共通です。「近年を重視」は最長15年分のうち、4年古くなるごとに学習時の重みを半分にします。</p>'+
 fold154('全頭の勝率を見る',grid57(['馬番・馬名','3年','5年','10年','最長15年','近年重視'],a.nums.map((n,i)=>[n+' '+(rows.find(h=>+h.number===n)?.name||''),...a.ps.map(p=>(p[i]*100).toFixed(1)+'%')]).sort((x,y)=>parseInt(x[0])-parseInt(y[0]))))+'</div>';
}
function isolate161(l,rows,experts){
 if(!l)return null;
 const top=m=>+Object.keys(m).find(k=>m[k]==='◎');
 const terms=l.horses.map(h=>{
  const base=rows.find(t=>+t.number===h.number).factors.experts.suitability;
  const s=h.stats.map((t,i)=>rate160(t,i?35:50)),p=h.pair;
  return {number:h.number,base,v:[48*s[0]+22*sum57(s.slice(1,4)),9*(p.t-.25*p.n)/(p.n+5),28*(s[5]+s[6]),28*s[7],28*(s[4]+s[8])]};
 });
 return [top(experts.experts.suitability.marks),top(l.marks.suitability),...[0,1,2,3,4].map(k=>top(expertMarksFromScores(terms.map(x=>({number:x.number,score:Number.isFinite(x.base)?bounded(x.base+clamp(sum57(x.v.filter((_,i)=>i!==k)),-6,6)):null})))))];
}
function observe161(a,rows,lab,experts,winner,pay,date){
 const i=a.nums.indexOf(+winner);
 if(i<0||!(pay>0))return null;
 const v=a.ps.map(p=>({hit:tip161(a,p)===+winner,ll:-Math.log(Math.max(1e-15,p[i])),b:sum57(p.map((x,k)=>(x-+(k===i))**2))}));
 return {v,n:a.nums.length,year:a.year,date,winner:+winner,pay,tips:isolate161(lab,rows,experts)};
}
function report161(input,live=false){
 const arr=input.filter(Boolean),n=arr.length;
 if(!n)return '<p>発走前に固定保存した予想に、着順と払戻金を登録すると集計します。</p>';
 const count=t=>t.toLocaleString('ja-JP'),pct=t=>(t*100).toFixed(1)+'%',horses=sum57(arr.map(x=>x.n));
 const years=[...new Set(arr.map(x=>x.date.slice(0,4)))].sort();
 function row(l,hits){
  const yes=arr.filter((r,i)=>hits[i]),paid=yes.map(x=>x.pay),total=sum57(paid),big=Math.max(0,...paid);
  return [l,yes.length,pct(yes.length/n),pct(total/(100*n)),n>1&&big?pct((total-big)/(100*(n-1))):'—'];
 }
 const test=labels161.map((l,j)=>[...row(l,arr.map(x=>x.v[j].hit)),(sum57(arr.map(x=>x.v[j].ll))/n).toFixed(4),(sum57(arr.map(x=>x.v[j].b))/horses).toFixed(5)]);
 const full=arr.every(x=>x.tips);
 const names=['方式','的中','的中率','回収率','最高払戻除外'];
 const table=full?factors161.map((l,i)=>[...row(l,arr.map(x=>x.tips[i]===x.winner)),arr.filter(x=>x.tips[i]!==x.tips[1]).length]):[];
 const yr=years.map(y=>{const a=arr.filter(x=>x.date.startsWith(y)),m=models161[a[0].year][3];return [y+'年',a.length,m.first+'〜'+m.last,...labels161.map((l,i)=>pct(sum57(a.map(x=>x.v[i].hit?x.pay:0))/(100*a.length)))]});
 return '<div class="lab161"><h4>どこまで遡ると予想が安定するか</h4><p>'+count(n)+'戦・延べ'+count(horses)+'頭。'+(live?'発走前の固定保存時点の確率で検証します。':'各年の前年末で学習を止め、当日の結果を使わずに予想しました。')+' 各方式の勝率1位に単勝100円を使った場合です。</p>'+
 grid57([...names,'対数損失','ブライアスコア'],test)+
 '<p class="hint">最高払戻除外は各方式で最大の的中1件を購入分ごと外した回収率です。対数損失は勝ち馬に与えた確率、ブライアスコアは全頭の勝率と実績のずれを評価し、どちらも小さいほど良好です。</p>'+
 fold154('年別の回収率と学習期間',grid57(['対象年','戦数','最長の学習期間','3年','5年','10年','最長15年','近年重視'],yr)+
 '<p>学習開始は最も古くて2012年です。直近3・5・10年と最長15年、さらに最長15年で4年ごとに重みを半減する方式を比べます。期間はモデルの学習に使う年数で、各馬の過去走や騎手の集計範囲は共通です。</p>')+
 (full?fold154('専門家Bの補正項目を一つずつ外す',grid57([...names,'本命変更'],table)+'<p>専門家Bの標準点に加える候補の補正を1項目ずつ外し、◎の成績を比較します。本命変更は全補正時と◎が異なる戦数です。枠は脚質・頭数との組み合わせ、コースはコース別の枠と回り別の脚質を含みます。標準点に元から含む評価は共通です。</p>'):'')+
 '<p class="hint">対象の少ない年や高額的中1件で順位は変動します。比較結果による自動切替は行いません。</p></div>';
}
function audit161(){
 const summary=[];
 for(const y of [...new Set(embeddedGraded.map(r=>r.date.slice(0,4)))].sort().reverse()){
  const races=embeddedGraded.filter(x=>x.date.startsWith(y)),entries=races.flatMap(r=>r.runners),ranked=entries.filter(h=>h.rank>0);
  const paid=races.filter(r=>['単勝','馬連','3連単'].every(k=>r.payouts?.[k]?.every(t=>t.yen>0)&&r.payouts[k].length)).length;
  const miss=ranked.filter(x=>!x.time||!x.jockey||!x.agari).length;
  summary.push([y,races.length,...['GⅠ','GⅡ','GⅢ'].map(g=>races.filter(r=>r.grade===g).length),entries.length.toLocaleString(),entries.filter(wasStarted).length.toLocaleString(),paid,miss]);
 }
 $('year161').innerHTML=grid57(['年','重賞','GⅠ','GⅡ','GⅢ','登録馬','出走馬','払戻完備','欠損頭数'],summary);
}

function liveIndex57(date,open=false){
 const signature=String(open)+JSON.stringify(raceResults.filter(x=>x.race?.date<date&&x.complete));
 if(memoIndex57?.date===date&&memoIndex57.source===graded&&memoIndex57.signature===signature)return memoIndex57.index;
 const index=index57();
 if(knownRaceDate(date)){
  for(const r of (open?all60():graded).filter(x=>x.date<date&&(open||date<"2023"||x.date>="2017")).sort((a,b)=>a.date.localeCompare(b.date)))insert57(index,r,false,open);
  for(const x of raceResults)if((open||!isOpen60(x.race?.grade))&&x.complete&&knownRaceDate(x.race?.date)&&x.race.date<date&&x.race.raceNumber)insert57(index,{...x.race,runners:x.results},true);
 }
 memoIndex57={source:graded,date,index,signature};return index;
}
function evidence57(h,r,idx,replay,base){
 const past=records57(idx,r,h),seen=new Set(),recent=[];
 let pdf=replay?[]:usable157(h,r,idx);
 if(!pdf.length&&!replay&&!h.entryPastRuns)pdf=[h.last,h.second,h.third,h.fourth].map((rank,i)=>({rank,entrySlot:i+1}));
 if(replay)pdf=past.slice(0,4);
 for(const [i,x] of pdf.entries()){
  if(x.date&&(!knownRaceDate(x.date)||!knownRaceDate(r.date)||x.date>=r.date||seen.has(x.date)))continue;
  if(x.date)seen.add(x.date);
  if(!(x.rank>0)||recent.length>=4)continue;
  const found=past.find(a=>a.date===x.date&&a.course===x.course&&a.distance==x.distance&&(!x.surface||x.surface===a.surface)&&a.rank==x.rank&&(!x.horseNumber||x.horseNumber==a.horseNumber));
  recent.push({...x,...(found||{}),slot:x.entrySlot||i+1});
 }
 const old=base||recent.some(x=>!x.date)?[]:past.filter(x=>!seen.has(x.date)),style=style57([...recent,...old]);
 return {h,recent,old,style};
}
function assessRun57(x,r,old){
 const n=x.fieldSize>=x.rank&&x.fieldSize>1?x.fieldSize:16;
 const rank=bounded(100*(n-x.rank)/(n-1)),time=x.margin!=null&&x.margin!==''&&+x.margin>=0?100/(1+1.4*(x.rank==1?0:+x.margin)):null;
 const kick=x.section??(x.agari>0?bounded((38-x.agari)*20):null);
 const grade=({'GⅠ':6,'GⅡ':3,'GⅢ':1})[x.grade]||(isOpen60(r.grade)?({L:-1,OP:-3})[x.grade]||0:0);
 const quality=bounded(mean57([[rank,62],[time,23],[kick,15]])+grade);
 const fit=[x.distance&&+r.distance?Math.abs(x.distance-r.distance)/r.distance<=.15:null,x.course&&r.course?x.course===r.course:null,x.surface&&r.surface?x.surface===r.surface:null,x.going&&r.going?x.going===r.going:null,direction57(x)&&direction57(r)?direction57(x)===direction57(r):null];
 const similarity=mean57(fit.map((v,i)=>[v===null?null:+v,[3,2,3,1,1][i]]));
 const weight=old?Math.pow(.5,(Date.parse(r.date)-Date.parse(x.date))/63072000000):([.4,.3,.2,.1][x.slot-1]||.1);
 return {...x,weight57:weight,quality,rank57:rank,time57:time,kick,fit,similarity};
}
function summarize57(xs,r){
 const avg=f=>mean57(xs.map(x=>[f(x),x.weight57])),form=avg(x=>x.rank57),q=avg(x=>x.quality);
 const fit={};for(const [i,k] of ['distance','course','surface','going','turn'].entries()){
  const found=xs.filter(x=>x.fit[i]===true),value=avg(x=>x.fit[i]===true?x.rank57:null);
  fit[k]={value,n:found.length,label:value===null?'—':fmt(value,0)+'点（'+found.length+'走）'};
 }
 const relevance=x=>x.similarity**3*x.weight57*(x.fit[2]===false?0:1);
 const fitRaw=mean57(xs.map(x=>[x.rank57,relevance(x)])),fitMass=sum57(xs.map(relevance));
 const fitMean=fitRaw===null?null:50+(fitRaw-50)*fitMass/(fitMass+.24);
 const variance=xs.length>1?avg(x=>(x.rank57-form)**2):null;
 const steady=variance===null?null:bounded(100-Math.sqrt(variance)*1.5);
 const top=avg(x=>x.rank<=3?100:0),board=avg(x=>x.rank<=5?100:0),avoid=avg(x=>x.rank57>=25?100:0);
 const wins=avg(x=>x.rank==1?100:0),sameWin=mean57(xs.map(x=>[x.rank==1?100:0,x.similarity**3*x.weight57])),levelWin=avg(x=>x.grade&&x.grade===r.grade?(x.rank==1?100:0):null);
 return {fit,form,q,fitMean,steady,top,wins,board,avoid,sameWin,levelWin,finish:avg(x=>x.kick),time:avg(x=>x.time57),
 win:mean57([[q,50],[wins,22],[sameWin,12],[levelWin,8],[avg(x=>x.time57),8]]),
 place:mean57([[q,40],[top,25],[board,10],[steady,10],[avoid,5],[fitMean,10]])};
}
function expertAbility(s){return mean57([[s.q,90],[s.finish,10]])}
function expertSuitability(s){return s.fitMean}
function expertPace(s,pace){return mean57([[s.form,45],[s.steady,25],[s.finish,10],[pace,20]])}
function expertUpside(xs,pace,delta){
 const peak=xs.length?Math.max(...xs.map(x=>50+(x.quality-50)*(x.key&&!x.slot?x.weight57:1))):null;
 const last=xs[0],prev=xs[1],match=xs.slice(1).filter(x=>x.similarity>=.7&&x.fit[2]!==false);
 const rebound=match.length&&last.similarity!=null?mean57(match.map(x=>[bounded(50+(x.quality-50)*(x.slot?1:x.weight57)+35*(x.similarity-last.similarity)),x.weight57*x.similarity])):null;
 const better=mean57([[rebound,3],[delta===null?null:bounded(50-delta*10),1]]);
 const momentum=mean57([[prev?bounded(50+(last.quality-prev.quality)*.7):null,2],[last?.kick,1],[last?.time57,1]]);
 return {score:mean57([[peak,35],[better,25],[momentum,20],[pace,20]]),peak,better,momentum,pace};
}
function row57(e,r,idx,group,base){
 const {h,style}=e,now=e.recent.map(x=>assessRun57(x,r,false)),old=e.old.map(x=>assessRun57(x,r,true)),cur=summarize57(now,r),long=summarize57(old,r);
 const effective=sum57(old.map(x=>x.weight57)),reliable=effective/(effective+4);
 const ratio=(a,b,cap,q=reliable)=>b===null?0:a===null?1:cap*q;
 const mix=(a,b,cap,q)=>{const k=ratio(a,b,cap,q);return a===null&&b===null?null:(a??0)*(1-k)+(b??0)*k};
 const stats=statsKeys57(r,h,style).map((key,i)=>{
  const z=!base&&key?idx.stats.get(key):null,ok=z&&z.n>=[10,20,24,24][i];
  return {n:z?.n||0,points:ok?clamp((z.p-z.base)*30/(z.n+40),-3,3):0,win:ok?clamp((z.w-z.bw)*40/(z.n+50),-2,2):0,label:ok?pct(100*z.p/z.n)+'（'+z.n+'走）':'未評価（'+(z?.n||0)+'走）'};
 });
 const [jockey,sexAge,gate,styleStat]=stats;
 const leaders=group.filter(x=>x.style==='逃げ').length,known=group.filter(x=>x.style).length;
 const pace=style&&known>=Math.ceil(group.length/2)?(leaders>=3?({'差し':1.5,'追込':1,'逃げ':-1.5}[style]||0):leaders<=1?({'逃げ':1.5,'先行':.5,'追込':-.5}[style]||0):0):null;
 const tactical=pace===null?null:bounded(50+10*pace+styleStat.points*2);
 const latest=now.find(x=>x.slot===1),weightDelta=latest?.weight>0&&h.weight>0?h.weight-latest.weight:null;
 const adj=clamp(-(weightDelta||0)*.8,-5,5)+(pace||0)+jockey.points+sexAge.points*.45+gate.points*.45+styleStat.points*.45;

 const raw=mean57([[cur.form,.46],[latest?.time57,.17],[latest?.kick,.10],[cur.fitMean,.19]]);
 const strength=mean57([[long.q,75],[long.fitMean,25]]);
 const short=raw===null?null:bounded(raw+(cur.q-cur.form)*.15);
 const ability=bounded((mix(short,strength,.25)??50)+adj);
 const win0=mean57([[short,74],[cur.win,26]]),place0=mean57([[short,55],[cur.place,45]]);
 const winScore=bounded((mix(win0,long.win,.25)??50)+adj+jockey.win),placeScore=bounded((mix(place0,long.place,.30)??50)+adj);
 const fitN=sum57(old.map(x=>x.weight57*(x.fit[2]===false?0:x.similarity**3)));
 const bq=fitN/(fitN+4);
 const ua=expertAbility(cur),ub=expertSuitability(cur),uc=expertPace(cur,tactical),d=expertUpside([...now,...old],tactical,weightDelta);
 const experts={ability:mix(ua,expertAbility(long),.30),suitability:mix(ub,expertSuitability(long),.40,bq),pace:mix(uc,expertPace(long,tactical),.30),upside:d.score};
 const factors={current:short,history:strength,older:old.length,matched:now.filter(x=>x.key).length,effective,weights:[ratio(short,strength,.25),ratio(win0,long.win,.25),ratio(place0,long.place,.30),ratio(ua,expertAbility(long),.30),ratio(ub,expertSuitability(long),.40,bq),ratio(uc,expertPace(long,tactical),.30)],winScore,placeScore,adjust:adj,style,d,experts,stats,keys:[...now,...old].map(x=>x.key).filter(Boolean),dataN:now.length};
 return {...h,style,ability:{score:ability,fit:cur.fit,jockey,sexAge,weightDelta,weightAdj:weightDelta===null?'—':(weightDelta>0?'+':'')+fmt(weightDelta,1)+'kg',pace:{label:style?style+(pace===null?'（参考）':' '+(pace>0?'+':'')+fmt(pace,1)):'—'}},abilityScore:ability,finalScore:ability,factors};
}
// Sequential draws without replacement: win first, then two places conditional on earlier finishers.
function field57(field,r,idx,replay=false,base=false){
 const inputs=field.map(h=>evidence57(h,r,idx,replay,base));
 const rows=inputs.map(e=>row57(e,r,idx,inputs,base));
 const w=rows.map(x=>Math.exp(x.factors.winScore/12)),p=rows.map(x=>Math.exp(x.factors.placeScore/13));return finish58(rows,w,p);
}
function finish58(rows,w,p){
 const sw=sum57(w),sp=sum57(p);
 rows.forEach((x,i)=>{x.conditional153=p[i];x.place=x.win=100*w[i]/sw});
 if(rows.length<=3)rows.forEach(x=>x.place=100);
 else rows.forEach((a,i)=>rows.forEach((b,j)=>{
  if(i===j)return;
  const two=a.win*p[j]/(sp-p[i]);b.place+=two;
  rows.forEach((c,k)=>{if(k!==i&&k!==j)c.place+=two*p[k]/(sp-p[i]-p[j])});
 }));
 return rows;
}


function inputs154(x,r,n){
 const d=+r.distance,s=r.surface;
 return x.concat([x[30]*(d<=1400),x[24]*(d>=2200),x[11]*(s==='ダート'),x[37]*(s==='芝'),x[47]*(r.grade==='GⅠ'),x[38]*['重','不良','稍重'].includes(r.going),x[54]*(x[0]<0),x[5]*(d<=1600),x[32]*(x[0]>0),x[36]*(d>=2200),x[30]*(n>=16),x[42]*(r.grade==='GⅢ'),x[10]*(d<=1400),x[55]*(s==='ダート')]);
}
const extraLabels154=['短距離と先行度','長距離と末脚','ダートと脚質','芝とコース実績','GⅠと年間最高評価','道悪と適性','若馬と近況','短距離と枠','高齢馬と最高評価','長距離と距離実績','多頭数と先行度','GⅢと前走の変化','短距離と枠傾向','ダートと近3走最高'];
function trial154(rows,X,r,m,extra,results){
 const model=rank154[m.year],raw=X.map(x=>inputs154(x,r,rows.length));
 const means=model.scale.map((_,j)=>sum57(raw.map(x=>x[j]))/rows.length);
 const z=raw.map(x=>x.map((v,j)=>clamp((v-means[j])/model.scale[j],-5,5)));
 const p=results[0].map(a=>a.conditional153);
 for(const [b,t] of [[model.coef,model.temp],[model.cond,m.year<2024?1:.97]]){
  const w=z.map((x,i)=>Math.exp(dot58(b,x)*t+sum57(extra[i])));
  results.push(finish58(rows.map(h=>({...h})),w,p));
 }
 return {z,raw,model};
}
function alt154(rows){
 const ex={};
 panelists.forEach(([id])=>{
  const items=rows.map(x=>({number:x.number,score:x.factors.ml.trial[id]??null}));
  ex[id]={marks:expertMarksFromScores(items)};
 });
 return {experts:ex};
}
const confNames154={S:'上位の支持が特に集中',A:'上位の支持が集中',B:'標準',C:'混戦',D:'評価材料不足'};
const ref156={"2023":{"C":[28,7,4560,467.0991157810154],"D":[37,6,2360,603.740730256656],"A":[20,3,860,580.5269440917727],"S":[11,4,500,415.4578268920328],"B":[32,7,2450,647.9380449505104]},"2024":{"C":[23,5,1730,383.34153296997374],"B":[43,12,5320,863.0483656664002],"D":[35,7,2070,628.8612456882322],"A":[19,3,690,562.2218888125954],"S":[8,2,300,318.4621375207546]},"2025":{"B":[37,6,2200,752.1917491007465],"D":[38,12,6580,659.798513176665],"A":[17,4,1320,547.1209637069122],"C":[24,3,1010,389.4057038134307],"S":[12,5,1600,485.06423858699173]},"2026":{"B":[45,9,3340,905.3253666131125],"D":[36,6,1390,691.4480425342314],"S":[7,3,860,316.31246169406734],"C":[25,3,1210,402.18350177139337],"A":[16,8,2040,481.6696104881048]}};
const delta156=v=>(v>=.05?'+':'')+(Math.abs(v)<.05?0:v).toFixed(1)+'pt';
const spread156=x=>Math.max(...x.scenario)-Math.min(...x.scenario);
function refStats156(level,through){
 const values=Object.entries(ref156).filter(([y])=>+y<=through).map(([y,t])=>t[level]).filter(Boolean);
 return values.length?values.reduce((a,t)=>a.map((v,j)=>v+t[j])):null;
}
function showRef156(level,through){
 const data=refStats156(level,through);
 if(!data)return '<p>この開催年より前の比較データはありません。</p>';
 const [n,h,p,pre]=data;
 return '<div class="ref156"><b>信頼度'+esc(level)+'の過去検証　'+n+'戦</b><p>標準の勝率1位が'+h+'勝。予想勝率の平均は'+pct(pre/n)+'、実際の勝率は'+percent57(h,n)+'、単勝回収率は'+pct(p/n)+'です。</p><small>2023〜'+through+'年の内蔵重賞。'+(n<30?'少数のため参考値です。':'')+'重賞以外の過去走を含む出馬表の予想とは条件が異なります。</small></div>';
}
function flowDetail156(f,rows){
 const stable=rows.slice().sort((a,b)=>b.win-a.win||a.number-b.number).slice(0,5).map(h=>({h,x:f.runners.find(v=>v.number===+h.number)})).sort((a,b)=>spread156(a.x)-spread156(b.x));
 const first=stable[0],amount=spread156(first.x);
 const minMax=mode=>{const a=f.runners.map(x=>({x,h:rows.find(h=>+h.number===x.number)})).sort((a,b)=>mode*((b.x.exact-b.h.win)-(a.x.exact-a.h.win)));
 const {x,h}=a[0];return mode*(x.exact-h.win)>.05?resultMetricCell(h,{key:'number'}).slice(4,-5)+esc(h.name)+' '+delta156(x.exact-h.win):'該当なし'};
 return '<div class="ref156"><b>標準の勝率との差</b><p>上昇最大　'+minMax(1)+'</p><p>低下最大　'+minMax(-1)+'</p><p>標準上位5頭で展開による変動が最も小さいのは '+resultMetricCell(first.h,{key:'number'}).slice(4,-5)+esc(first.h.name)+'。3ペース間の勝率差は'+amount.toFixed(1)+'ポイントです。</p></div>';
}
function exactTable156(f,rows){
 const head=['馬番・馬名','加重勝率','標準差','加重3着内','標準勝率','試行勝率','試行3着内','C候補','脚質','スロー','平均','ハイ','変動幅'];
 const lines=f.runners.slice().sort((a,b)=>b.exact-a.exact||a.number-b.number).map(x=>{
  const h=rows.find(t=>+t.number===x.number);
  return '<tr><td>'+resultMetricCell(h,{key:'number'}).slice(4,-5)+esc(h.name)+'</td><td><b>'+pct(x.exact)+'</b></td><td>'+delta156(x.exact-h.win)+'</td><td>'+pct(x.exactPlace)+'</td><td>'+pct(h.win)+'</td><td>'+pct(x.win)+'</td><td>'+pct(x.place)+'</td><td data-pick="'+esc(f.marks[x.number])+'">'+esc(f.marks[x.number]||'-')+'</td><td>'+esc(x.role)+'</td>'+x.scenario.map(v=>'<td>'+pct(v)+'</td>').join('')+'<td>'+spread156(x).toFixed(1)+'pt</td></tr>';
 });
 return '<div class="table-wrap grid57 flowGrid155 exact156" tabindex="0" aria-label="展開の加重平均と試行結果"><table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+lines.join('')+'</tbody></table></div>';
}
function diagnostic156(rows,r,f,conf,winner,pay,version){
 const n=rows.length,order=rows.slice().sort((a,b)=>b.win-a.win||a.number-b.number),first=order[0];
 const ages=rows.map(t=>+t.age),seen=rows.filter(x=>x.factors.dataN+x.factors.older>0).length;
 const age=ages.some(a=>!(a>1))?'不明':ages.every(a=>a===2)?'2歳のみ':ages.every(a=>a===3)?'3歳のみ':Math.min(...ages)>=4?'4歳以上':'混合';
 const labels=[r.grade,r.course,r.surface,r.distance<=1400?'〜1400m':r.distance<=1800?'1401〜1800m':r.distance<=2200?'1801〜2200m':'2201m〜',r.going,age,n<=10?'10頭以下':n<=14?'11〜14頭':'15頭以上',f?paces155[top155(f.prob)]:'対象外',seen/n<.6?'6割未満':seen/n<.8?'6〜8割未満':'8割以上',conf.level,r.date.slice(0,4)];
 return {date:r.date,labels,level:conf.level,version,prob:first.win,paid:+first.number===+winner?pay:0,rank:1+order.findIndex(t=>+t.number===+winner),b:mean155(rows.map(x=>(x.win/100-+(+x.number===+winner))**2))};
}
function groups156(a,key){
 const map=new Map();
 for(const x of a){const v=key(x)||'不明';if(!map.has(v))map.set(v,[]);map.get(v).push(x)}
 return [...map].sort(([x],[y])=>String(x).localeCompare(String(y),'ja',{numeric:true}));
}
function breakdown156(q,j){
 const rows=groups156(q,x=>x.labels[j]);
 if(j===9)rows.sort(([a],[b])=>'SABCD'.indexOf(a)-'SABCD'.indexOf(b));
 return grid57(['区分','戦数','本命勝利','予想平均','実際の勝率','実績差','単勝回収率','最高1戦除外','勝ち馬TOP5','勝率Brier'],rows.map(([label,a])=>{
  const g=gains154(a.map(x=>x.paid)),p=mean155(a.map(x=>x.prob));
  return [label+(a.length<30?' ※':''),g[0],g[1],pct(p),g[2],delta156(100*g[1]/a.length-p),g[3],g[4],percent57(a.filter(x=>x.rank>0&&x.rank<=5).length,a.length),mean155(a.map(x=>x.b)).toFixed(5)];
 }));
}
function diagnostics156(a,live){
 if(!a.length)return '';
 const titles=['グレード','競馬場','芝・ダート','距離','馬場状態','出走馬の年齢','出走頭数','予想ペース','過去走がある馬の割合','信頼度','開催年'];
 const version=live?fold154('固定保存したモデル別の成績',grid57(['保存時のモデル',...head154],groups156(a,x=>x.version).map(([name,q])=>[name,...gains154(q.map(x=>x.paid))]))):'';
 return '<div class="diag156"><p>標準の勝率1位を単勝100円で比較します。実績差は実際の勝率から予想勝率の平均を引いた値です。マイナスが続く区分は過大評価の可能性があります。</p>'+
 '<h4>信頼度と実績　'+a.length+'戦</h4>'+breakdown156(a,9)+'<p>※ 30戦未満は参考値です。Dはデータ不足を示します。的中率や回収率が必ずSからDの順になるとは限りません。</p>'+
 '<label>条件別に見る　<select aria-label="分析条件" class="select156">'+titles.map((v,j)=>'<option value="'+j+'"'+(j===1?' selected':'')+'>'+v+'</option>').join('')+'</select></label>'+
 titles.map((v,j)=>'<div data-index156="'+j+'"'+(j===1?'':' hidden')+'>'+breakdown156(a,j)+'</div>').join('')+
 '<p>年齢は実際の出走馬、ペースはレース前の予想で分類。勝ち馬TOP5は1着馬を勝率上位5頭に含めた割合です。複数の条件を調べると偶然よく見える区分も出ます。</p>'+version+'</div>';
}
document.addEventListener('change',event=>{
 if(!event.target.matches('.select156'))return;
 event.target.closest('.diag156').querySelectorAll('[data-index156]').forEach(el=>el.hidden=el.dataset.index156!==event.target.value);
});
function trend156(a,key,title,labels){
 const lines=labels.map((label,k)=>{
  let total=0;return a.map((x,i)=>{const f=x.perf[k];total+=key==='roi'?f.paid:f.b;return total/(i+1)});
 });
 const ref=key==='roi'?100:null;
 let high=ref||0,low=ref??Infinity;
 for(const l of lines)for(const v of l){high=Math.max(high,v);low=Math.min(low,v)}
 const pad=Math.max((high-low)*.09,ref?5:.0003);low=Math.max(0,low-pad);high+=pad;
 const xx=i=>62+(a.length>1?424*i/(a.length-1):212),yy=v=>14+132*(high-v)/(high-low),fmt=v=>ref?Math.round(v)+'%':v.toFixed(4);
 const ticks=[high,(low+high)/2,low];
 const chart='<svg viewBox="0 0 500 178" role="img" aria-label="'+esc(title)+'">'+ticks.map(v=>'<text x="56" text-anchor="end" y="'+(yy(v)+4)+'">'+fmt(v)+'</text><path d="M62 '+yy(v)+'H486" stroke="currentColor" opacity=".18"/>').join('')+
 (ref?'<path d="M62 '+yy(ref)+'H486" stroke="currentColor" stroke-dasharray="4 5" opacity=".7"/>':'')+
 lines.map((l,k)=>'<g class="series156 s'+k+'"><polyline fill="none" stroke-width="2.4" points="'+l.map((v,i)=>xx(i).toFixed(2)+','+yy(v).toFixed(2)).join(' ')+'"/><circle cx="'+xx(l.length-1)+'" cy="'+yy(l.at(-1))+'" r="3"/></g>').join('')+
 '<text x="62" y="171">1戦目</text><text x="486" y="171" text-anchor="end">'+a.length+'戦目</text></svg>';
 return '<div class="chart156"><h4>'+title+'</h4>'+chart+'<div>'+labels.map((name,j)=>'<span class="s'+j+'">'+name+' '+(ref?pct(lines[j].at(-1)):lines[j].at(-1).toFixed(5))+'</span>').join('')+'</div></div>';
}
function compare156(list,live){
 const q=list.filter(t=>t.perf.length===3),n=q.length;
 if(!n)return '<p>加重平均を含む固定記録はまだありません。</p>';
 const labels=['標準','試行1万回','加重平均'],pays=(arr,i)=>arr.map(t=>t.perf[i].paid);
 const delta=q.map(t=>t.perf[2].paid-t.perf[0].paid),different=q.filter(t=>t.perf[2].number!==t.perf[0].number).length;
 const table=grid57(['方式',...head154,'回収率の95%区間','勝率Brier','3着内Brier'],labels.map((name,i)=>[name,...gains154(pays(q,i)),range59(pays(q,i)),...['b','p'].map(key=>mean155(q.map(t=>t.perf[i][key])).toFixed(5))]));
 const years=groups156(q,t=>t.date.slice(0,4));
 const annual=grid57(['年','戦数','標準回収','試行回収','加重回収','加重−標準','標準Brier','加重Brier'],years.map(([year,a])=>[year,a.length,...labels.map((v,k)=>pct(mean155(pays(a,k)))),delta156(mean155(pays(a,2))-mean155(pays(a,0))),...[0,2].map(k=>mean155(a.map(t=>t.perf[k].b)).toFixed(5))]));
 const bracket=n<20?'20戦から表示':range59(delta).replaceAll('%','pt');
 return '<div class="comp156"><h4>同じレースで3方式を比較　'+n+'戦</h4><p>'+(live?'発走前の固定記録から3方式が揃うレースを集計。':'各年の前年までのモデルを利用した過去検証です。開発時に参照した期間のため、今後の実戦とは分けて扱います。')+'各方式の勝率1位に毎回100円。標準と加重平均で本命が変わったのは'+different+'戦です。</p>'+table+
 '<p>単勝回収率の差（加重平均−標準）は <b>'+delta156(mean155(delta))+'</b>。同じレースの差で求めた95%区間の目安は '+bracket+' です。レース単位で2,000回復元抽出しています。0を含む場合は優劣を判断できません。</p>'+annual+
 (n>=2?fold154('累積回収率と予想誤差の推移',trend156(q,'roi','累積単勝回収率',labels)+trend156(q,'b','累積の勝率Brierスコア',labels)+'<p>横軸は開催順の累積レース数、破線は回収率100%です。Brierスコアは予想確率と結果の二乗誤差で、小さいほど良好です。</p>'):'<p>2戦以上で累積グラフが表示されます。</p>')+'</div>';
}
function plots156(obs){
 if(obs.length<2)return '';
 const data=obs.map(t=>({perf:t.model.map((paid,i)=>({paid,b:t.briers[i]}))}));
 return fold154('5方式の累積回収率と予想誤差',trend156(data,'roi','累積単勝回収率',names58)+trend156(data,'b','累積の勝率Brierスコア',names58)+'<p>最初の対象レースから開催順に集計します。破線は回収率100%。予想誤差は各レースで各馬の二乗誤差を平均した値を使い、小さいほど良好です。</p>');
}

function confidence154(rows){
 const sorted=[...rows].sort((a,b)=>b.win-a.win||a.number-b.number);
 const lead=sorted[0],gap=lead.win-sorted[1].win;
 const known=rows.filter(a=>a.factors.dataN+a.factors.older>0).length;
 const tests=[0,1,3,4];
 const agree=tests.filter(k=>[...rows].sort((a,b)=>b.factors.ml.comparison[k][1]-a.factors.ml.comparison[k][1]||a.number-b.number)[0].number===lead.number).length;
 const level=known<rows.length*.6||!(lead.factors.dataN+lead.factors.older)?'D':
  lead.win>=30&&gap>=10&&agree===4&&known>=rows.length*.8?'S':
  lead.win>=25&&gap>=5&&agree>=3?'A':gap<3||agree<2?'C':'B';
 return {level,known,gap,agree,n:rows.length,prob:lead.win};
}
function showConf154(rows){
 const el=$('conf154');el.hidden=!raceInfo().name||rows.length<3||!rows[0]?.factors.ml;
 if(el.hidden)return;
 const x=confidence154(rows);
 $('grade154').textContent=x.level;
 $('ref156').innerHTML=showRef156(x.level,rows[0].factors.ml.through);
 $('basis154').textContent=confNames154[x.level];
 $('keys154').innerHTML=['本命一致 '+x.agree+'/4方式','勝率差 '+fmt(x.gap,1)+'pt','過去走あり '+x.known+'/'+x.n+'頭'].map(t=>'<span>'+esc(t)+'</span>').join('');
}
function bundle154(data){
 if(!data[0]?.factors.ml||data.length<3)return null;
 const trial=alt154(data);
 return {edition:'R1',reference156:refStats156(confidence154(data).level,data[0].factors.ml.through),through:data[0].factors.ml.through,cutoff:'2026-12-27',confidence:confidence154(data),
  marks:Object.fromEntries(panelists.map(([id])=>[id,trial.experts[id].marks]))};
}
const cash154=n=>Number(n).toLocaleString('ja-JP')+'円';
const fold154=(t,b)=>'<details class="fold57 sub154"><summary>'+esc(t)+'</summary>'+b+'</details>';
function gains154(pay){
 let balance=0,peak=0,drop=0,lost=0,run=0;
 for(const p of pay){
  balance+=p-100;peak=Math.max(peak,balance);drop=Math.max(drop,peak-balance);
  run=p===0?run+1:0;lost=Math.max(lost,run);
 }
 const n=pay.length,w=pay.filter(p=>p>0).length;
 return [n,w,percent57(w,n),n?pct(sum57(pay)/n):'—',n>1?pct((sum57(pay)-Math.max(...pay))/(n-1)):'—',n?lost+'戦':'—',n?cash154(drop):'—'];
}
const head154=['戦数','的中','的中率','回収率','最高払戻1戦除外','最長連敗','最大下落額'];
function stats154(obs){
 const grid=(key,lines)=>grid57([key,...head154],lines);
 const model=grid('予想方式',names58.map((name,i)=>[name,...gains154(obs.map(x=>x.model[i]))]));
 const order=grid('標準の勝率順位',Array.from({length:5},(_,i)=>[i+1+'位',...gains154(obs.filter(x=>x.pos.length>i).map(x=>x.pos[i]))]));
 const annual=grid57(['開催年','全戦','全体回収率','S・A戦数','的中','的中率','回収率','最高1戦除外'],[...new Set(obs.map(x=>x.year)),'合計'].map(k=>{
  const all=obs.filter(x=>x.year===k||k==='合計'),high=all.filter(x=>x.conf==='S'||x.conf==='A').map(x=>x.pos[0]);
  return [k,all.length,pct(sum57(all.map(x=>x.pos[0]))/all.length),...gains154(high).slice(0,5)];
 }));
 const conf=grid('信頼度',Object.keys(confNames154).map(k=>[k,...gains154(obs.filter(x=>x.conf===k).map(x=>x.pos[0]))]));
 return '<p>各方式の勝率1位を毎回100円で集計。最大下落額は、累積収支が過去の最高額から落ち込んだ幅の最大値です。</p>'+model+plots156(obs)+
 '<h4>信頼度別の単勝成績</h4>'+conf+'<p>S・Aは標準の本命に各方式の支持が集中したレースです。Dは評価材料不足を表します。過去重賞と実際の出馬表では使える情報が異なり、少数の成績は参考値です。</p>'+
 '<h4>年度別の全戦とS・Aの比較</h4>'+annual+'<p>分類の基準は過去の傾向も参考に決めています。将来の成績は、発走前に保存した予想で検証してください。</p><h4>予想順位別の単勝成績</h4>'+order;
}
function observe154(ps,win,pay,conf,day){
 const order=[...ps].sort((a,b)=>b.win-a.win||a.number-b.number);
 const value=p=>+p.number===+win?pay:0;
 return {year:day.slice(0,4),conf,briers:names58.map((_,j)=>mean155(ps.map(t=>(t.factors.ml.comparison[j][1]/100-+(+t.number===+win))**2))),model:names58.map((_,j)=>value([...ps].sort((a,b)=>b.factors.ml.comparison[j][1]-a.factors.ml.comparison[j][1]||a.number-b.number)[0])),pos:order.slice(0,5).map(value)};
}
function altSettle154(h,rec,marks){
 const ps=h.predictions.map(p=>({number:p.number,name:p.name,expertMarks:Object.fromEntries(panelists.map(([id])=>[id,marks?.[id]?.[p.number]||'']))}));
 const slips=Object.fromEntries(panelists.map(([id])=>[id,game515.ticket(ps,id)]));
 if(Object.values(slips).some(t=>!t))return null;
 return game515.settle({predictions:ps,game:{budget:3000,slips}},rec,panelists)?.scores;
}
function expertReport154(games){
 const lines=[];
 for(const [id,name] of panelists){
  for(const [key,title] of [['s','対決'],['trial','比較用']]){
   const data=games.map(x=>x[key][id]),n=data.length;
   const hits=data.filter(a=>a.settled[0].paid>0).length;
   const gross=data.map(a=>a.paid+a.refund);
   lines.push([name+'・'+title,n,hits,percent57(sum57(data.map(a=>a.settled[0].paid+a.settled[0].refund)),1000*n),percent57(sum57(gross),3000*n),n>1?percent57(sum57(gross)-Math.max(...gross),3000*(n-1)):'—']);
  }
 }
 return '<p>同じレースで専門家ごとに2通りの印を比較。単勝は◎、合計は3券種で毎回3,000円です。比較用の収支は対決に加算しません。</p>'+grid57(['専門家','戦数','◎勝利','単勝回収率','合計回収率','最高1戦除外'],lines);
}
function live154(){
 const el=$('results154'),book=game515.rows().filter(x=>x.official&&x.h.lab154?.edition==='R1'&&x.r.date>'2026-12-31'&&x.h.lab154.through<+x.r.date.slice(0,4));
 const settled=book.filter(x=>x.s);
 const obs=[],games=[],flowFuture=[],liveReview=[],future157=[],future158=[],future159=[],future160=[],future161=[],future162=[];
 for(const {h,rec,s} of settled){
  if(!(Date.parse(rec.recordedAt)>Date.parse(h.recordedAt)&&Date.parse(rec.recordedAt)>=game515.start(h.race,h.game.postTime)))continue;
  const wins=rec.results.filter(x=>+x.rank===1);
  if(wins.length!==1||rec.results.some(x=>/取消|除外/.test(x.status))||!h.predictions.every(p=>p.factors?.ml?.comparison?.length===5))continue;
  const pay=game515.entries(rec.payouts.win)[0]?.amount;if(!(pay>0))continue;
  obs.push(observe154(h.predictions,wins[0].number,pay,h.lab154.confidence.level,h.race.date));
  liveReview.push(diagnostic156(h.predictions,h.race,h.flow155,h.lab154.confidence,wins[0].number,pay,h.modelVersion));
  const trial=altSettle154(h,rec,h.lab154.marks);
  if(trial)games.push({trial,s});
  if(h.lab162)future162.push(event162(h.lab162,h.predictions,h.fourParty,wins[0].number,pay,h.race.date,h.race.raceNumber));
  if(h.lab161)future161.push(observe161(h.lab161,h.predictions,h.lab160,h.fourParty,wins[0].number,pay,h.race.date));
  if(h.lab160)future160.push(observe160(h.lab160,h.predictions,h.race,h.flow155,h.fourParty,h.lab158,wins[0].number,pay,{h,rec,s},null));
  if(h.lab159)future159.push(observe159(h.lab159,h.race,wins[0].number,pay));
  if(h.lab158)future158.push(obs158(h.lab158,h.predictions,h.race,rec.results,pay,true));
  if(h.lab157)future157.push(observe157(h.lab157,h.race,rec.results,pay));
  if(h.flow155){const x=observe155(h.flow155,h.predictions,h.race.date,rec.results,pay,null,{h,rec,s});if(x)flowFuture.push(x)}
 }
 $('forward162').hidden=!book.some(x=>x.h.lab162);$('results162').innerHTML=report162(future162,true);
 $('forward161').hidden=!book.some(x=>x.h.lab161);$('results161').innerHTML=report161(future161,true);
 $('forward160').hidden=!book.some(x=>x.h.lab160);$('results160').innerHTML=report160(future160,true);
 $('forward159').hidden=!book.some(x=>x.h.lab159);$('results159').innerHTML=report159(future159,true);
 $('forward158').hidden=!book.some(x=>x.h.lab158);$('results158').innerHTML=report158(future158);
 $('forward157').hidden=!book.some(t=>t.h.lab157);$('results157').innerHTML=future157.some(Boolean)?review157(future157,true):'<p>対象の固定予想に発走後の結果を登録すると、標準との比較が表示されます。</p>';
 $('liveReview156').innerHTML=liveReview.length?fold154('実戦の弱点分析・信頼度と保存モデル',diagnostics156(liveReview,true)):'';
 $('forward155').hidden=!flowFuture.length;$('results155').innerHTML=flowFuture.length?report155(flowFuture):'';
 el.innerHTML='<div class="counts154">'+[['固定保存',book.length],['結果待ち',book.length-settled.length],['検証対象',obs.length],['除外',settled.length-obs.length]].map(([a,n])=>'<div>'+a+'<strong>'+n+'戦</strong></div>').join('')+'</div>'+
 (obs.length?stats154(obs)+fold154('順位学習による専門家の比較検証',expertReport154(games)):'<p>対象のレースで発走前に予想を固定保存し、発走後に結果を登録すると成績が表示されます。</p>');
}
function saved154(h){
 const lab=h.lab154;if(!lab?.confidence)return '';
 const ps=h.predictions,conf=lab.confidence;
 const label=p=>p.number+' '+p.name;
 return fold154('保存時の信頼度・5方式の本命','<p>信頼度 '+esc(conf.level)+'　勝率差 '+fmt(conf.gap,1)+'pt　本命一致 '+Number(conf.agree)+'/4方式</p>'+
 (Array.isArray(lab.reference156)&&lab.reference156.length===4&&lab.reference156.every(Number.isFinite)&&lab.reference156[0]>0?'<p>保存時の同ランク参考値　'+lab.reference156[0]+'戦 ／ 的中率 '+percent57(lab.reference156[1],lab.reference156[0])+' ／ 単勝回収率 '+pct(lab.reference156[2]/lab.reference156[0])+'</p>':'')+
 grid57(['予想方式','勝率1位','予想勝率'],names58.map((name,k)=>{
  const top=[...ps].sort((a,b)=>b.factors.ml.comparison[k][1]-a.factors.ml.comparison[k][1]||a.number-b.number)[0];
  return [name,label(top),pct(top.factors.ml.comparison[k][1])];
 }))+grid57(['馬番・馬名','比較A','比較B','比較C','比較D'],ps.map(p=>[label(p),...panelists.map(([id])=>lab.marks[id][p.number]||'-')])));
}
function details154(finished){
 const monthly=new Map();
 for(const item of finished){
  const k=item.r.date.slice(0,7);
  if(!monthly.has(k))monthly.set(k,[]);
  monthly.get(k).push(item);
 }
 const rows=[...monthly].map(([k,list])=>[k,list.length,...game515.players.map(([id])=>cash154(sum57(list.map(x=>x.s[id].net))))]);
 const marks=game515.players.map(([id,name])=>{
  let n=0,hit=0,run=0,miss=0,peak=0,now=0,drop=0;
  for(const x of finished){
   const pay=x.s[id].settled[0];
   if(!pay.refund){
    n++;hit+=+(pay.paid>0);run=pay.paid?0:run+1;miss=Math.max(miss,run);
   }
   now+=x.s[id].net;peak=Math.max(peak,now);drop=Math.max(drop,peak-now);
  }
  return [name,n,hit,percent57(hit,n),n?miss+'戦':'—',cash154(drop)];
 });
 return '<p>月別収支は3券種の合計です。◎の勝率・連敗は取消や除外による返還を除きます。最大下落額は、3券種の累計収支がピークから下がった最大幅です。</p>'+
 grid57(['開催月','戦数',...game515.players.map(x=>x[1])],rows)+grid57(['予想家','対象','◎勝利','◎勝率','◎最長連敗','最大下落額'],marks);
}
function training154(rows){
 const observations=new Map(),metadata=new Map();
 for(const h of history){
  if(!h.race||!h.predictions)continue;
  metadata.set(JSON.stringify([raceKey(h.race),h.recordedAt]),h);
 }
 const targets=[],payouts=new Map();
 for(const row of rows){
  const h=metadata.get(JSON.stringify([row.raceKey,row.saved]));
  const p=h?.predictions.find(p=>+p.number===+row.horse.number);
  const ml=p?.factors?.ml;
  const {age,sex,name}=row.horse;
  const year=birthYear(row.race.date,age);
  const before=!!h&&game515.official(h)&&!!h.game.postTime&&Date.parse(row.saved)<game515.start(row.race,h.game.postTime);
  row.preStart=before;row.model=h?.modelVersion;row.confidence=h?.lab154?.confidence??null;
  if(h?.lab162&&p){
   const a=h.lab162,i=a.horses.findIndex(v=>v.number===+p.number);
   if(i>=0)row.comparison162={edition:a.edition,through:a.p?a.year:null,winProbability:a.p?.[i]??null,b:a.b[p.number],d:a.d[p.number],signals:signalNames162,horse:a.horses[i]};
  }
  row.horse.style=p?.style||null;row.probabilities=ml?.comparison??null;row.track160=h?.lab160?{edition:h.lab160.edition,through:h.lab160.through,pace:h.lab160.pace,runner:h.lab160.horses.find(t=>t.number===+p.number),marks:panelists.map(([id])=>h.lab160.marks[id][p.number])}:null;row.win159=h?.lab159?{edition:h.lab159.edition,through:h.lab159.through,labels:titles159,context:h.lab159.context,runner:h.lab159.horses.find(x=>x.number===+p.number)}:null;row.ability158=h?.lab158?{edition:h.lab158.edition,through:h.lab158.through,runner:h.lab158.horses.find(x=>x.number===+p.number)}:null;row.lab157=h?.lab157?{edition:h.lab157.edition,through:h.lab157.through,weights:h.lab157.weights,components:component157,models:names157,temperatureExponent:h.lab157.temp,prediction:h.lab157.horses.find(x=>x.number===+p.number)}:null;
  row.featureValues=ml?.inputs154??null;row.flow155=h?.flow155?{through:h.flow155.through,prob:h.flow155.prob,risk:h.flow155.risk,runner:h.flow155.runners.find(x=>x.number===+p.number),mark:h.flow155.marks[p.number]}:null;row.supplement=ml?.extra??null;row.expertScores=p?.factors?.experts??null;row.trialScores=ml?.trial??null;row.marks={...p?.expertMarks,user:p?.userMark,trial:h?.lab154?.marks?Object.fromEntries(panelists.map(([id])=>[id,h.lab154.marks[id]?.[p.number]])):null};
  row.runKeys=row.runs.map(run=>{
   if(!year||!name||!run.course)return null;
   const key=JSON.stringify([norm(name),year,run.date,run.course]);
   const earlier=observations.get(key);
   if(!earlier||row.saved<earlier.firstSeen)observations.set(key,{key,name,year,firstSeen:row.saved,run});
   return key;
  });
  const result=raceResults.find(x=>x.raceKey===row.raceKey);
  const {outcome}=row;delete row.outcome;
  if(result)payouts.set(row.raceKey,{raceKey:row.raceKey,payouts:result.payouts,recordedAt:result.recordedAt});
  if(result)targets.push({raceKey:row.raceKey,number:row.horse.number,name,outcome,recordedAt:result.recordedAt});
 }
 return {schema:'GRaSim.entry.2',fields:[...featureLabels58,...extraLabels154],rows,uniqueRuns:[...observations.values()],targets,settlements:[...payouts.values()]};
}

const names58=['条件付きロジット','勾配ブースティング','統合モデル','順位学習','条件別補正'];
const featureLabels58=['年齢','高齢域','性別','今回の斤量','斤量差','枠','騎手の勝利実績','騎手の3着内実績','騎手の経験','性齢区分','枠の傾向','脚質の傾向','重賞経験','重賞履歴の有無','近年の経験','重賞間隔','直近重賞の着順','直近重賞の格','直近重賞のタイム差','直近重賞の末脚','直近重賞の相手','継続騎乗','直近の条件一致','相対着順','末脚','距離補正した着差','出走重賞の格','対戦相手の水準','勝利実績','3着内実績','位置取り','近走の強さ','最高実績','最高と近走の差','条件適性','芝・ダート適性','距離適性','競馬場適性','馬場状態適性','条件一致度','芝・ダート経験','着順の偏り','直近の変化','直近100日の成績','上位重賞での好走','騎手との実績','位置取りと末脚'];
featureLabels58.push('直近1年の最高評価','同距離帯の最高評価','近8走最高','上位入着の格','勝利した格','年間3着内','年間勝利','直近3走','近3走最高','年間出走数','年齢と最高評価','初重賞と年齢','重賞間隔と年齢','3歳夏以降','性別と斤量','末脚最高','末脚の安定','位置取りの幅','同騎手での好走','騎手の相対成績','同コースの最高評価','勝利時の評価','年間掲示板');
function era58(date){
 if(!knownRaceDate(date)||date<'2023')return null;
 return learned58.models[Math.min(2026,Number(date.slice(0,4))-1)];
}
function dot58(b,x){return x.reduce((a,v,j)=>a+b[j]*v,0)}
function tree58(n,x){while(Array.isArray(n))n=n[x[n[0]]<=n[1]?2:3];return n}
function compare58(rows,r,idx,replay=false){
 const m=era58(r.date);if(!m||!rows.length)return null;
 const X=rows.map(h=>features58(h,r,idx).concat(add153(h,r,idx))),avg=m.extended.map((_,i)=>sum57(X.map(x=>x[i]))/X.length);
 const z=X.map(x=>x.map((a,j)=>clamp((a-avg[j])/m.extended[j],-5,5)));
 const legacy=X.map(x=>m.scale.map((sd,j)=>clamp((x[j]-avg[j])/sd,-5,5)));
 const lin=z.map(x=>dot58(m.cw,x)),tree=legacy.map(x=>sum57(m.trees.map(n=>tree58(n,x))));
 // Only the unobserved portion of the entry sheet is supplemented in live use.
 const extra=rows.map((h,i)=>{
  if(replay)return [0,0];
  const e=evidence57(h,r,idx,false,false),non=e.recent.filter(x=>!x.key),recent=non.map(x=>assessRun57(x,r,false));
  const q=summarize57(recent,r),w=sum57(recent.map(x=>x.weight57));
  const delta=clamp((q.q??50)-50,-35,35)*.012*w;
  return [delta];

 });
 const results=learned58.validation.map(([alpha,temps],k)=>{
  const t=m.year<2024?[1,1]:temps;
  const base=lin.map((l,i)=>alpha*l+(1-alpha)*tree[i]);
  const winT=m.year<2024?1:.97,placeT=m.year<2024?1:.92;
  const w=base.map((a,i)=>Math.exp((k===0?winT*a:k===1?t[0]*a:(lin[i]*winT+tree[i]*(m.year<2024?1:learned58.validation[1][1][0]))/2)+sum57(extra[i])));
  const p=base.map((a,i)=>Math.exp((k===0?placeT*dot58(m.cp,z[i]):k===1?t[1]*a:(placeT*dot58(m.cp,z[i])+tree[i]*(m.year<2024?1:learned58.validation[1][1][1]))/2)+sum57(extra[i])));
  return finish58(rows.map(h=>({...h})),w,p);
 });
 const probe=trial154(rows,X,r,m,extra,results);
 const chosen=results[0];
 for(const [i,h] of chosen.entries()){
  const f=h.factors,experts={...f.experts};
  const details={},trial={};
  panelists.forEach(([id],k)=>{
   const a=learned58.blend[k];if(!a||experts[id]==null)return;
   const learned=50+30*Math.tanh(dot58(m.special[k]||m.experts[k],m.special[k]?z[i]:legacy[i]));
   details[id]={rule:experts[id],learned,share:a};experts[id]=(1-a)*experts[id]+a*learned;
   trial[id]=(1-a)*details[id].rule+a*(50+30*Math.tanh(dot58(probe.model.special[k],probe.z[i])));
  });
  const effects=m.cw.map((b,j)=>[featureLabels58[j],b*z[i][j]*(m.year<2024?1:.97)]);
  effects.push(['出馬表の補足',extra[i][0]]);
  const ml={trial,inputs154:replay?undefined:probe.raw[i],model:names58[0],through:m.year,records:m.n,extra:extra[i],experts:details,top:effects.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).filter(x=>Math.abs(x[1])>=.005).slice(0,5),comparison:[...results.map((d,j)=>[names58[j],d[i].win,d[i].place])]};
  h.factors={...f,experts,ml};
 }
 return results;
}

const top155=xs=>xs.indexOf(Math.max(...xs)),norm155=xs=>{const t=sum57(xs);return xs.map(x=>x/t)};
function forecast155(input,r,idx,replay=false){
 const rows=input.slice().sort((a,b)=>a.number-b.number),n=rows.length,through=rows[0]?.factors?.ml?.through;
 const m=paceModels155[through];
 if(!m||n<3||straight155(r)||!(r.distance>0&&+r.date.slice(0,4)>through))return null;
 const u=setup155(rows,r,idx,replay),z=u.x.map((x,j)=>(x-m.mu[j])/m.sd[j]);
 const prob=norm155(m.coef.map((b,k)=>Math.exp(dot58(b,z)+m.bias[k])));
 const modes=prob.map((_,k)=>{
  function utility(key){
   const vector=u.vectors.map(a=>a[k][key]),v=m[key],mu=v.b.map((_,j)=>mean155(vector.map(x=>x[j])));
   return vector.map(x=>dot58(v.b,x.map((a,j)=>clamp((a-mu[j])/v.scale[j],-4,4))));
  }
  const a=utility('shift'),win=norm155(rows.map((x,i)=>x.win*Math.exp(a[i]))),place=norm155(rows.map((x,i)=>x.conditional153*Math.exp(a[i])));
  const podium=finish58(rows.map(()=>({})),win,place).map(v=>v.place);return {win,place,podium,c:utility('c'),first:rows[top155(win)].number};
 });
 let seed=2166136261;
 for(const t of [r.date,r.course,r.raceNumber,r.distance,...rows.map(x=>x.number)].join('|'))seed=Math.imul(seed^t.charCodeAt(0),16777619);
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function draw(p,a=-1,b=-1){
  let v=random()*(1-(p[a]||0)-(p[b]||0)),last=-1;
  for(let i=0;i<p.length;i++)if(i!==a&&i!==b){last=i;if((v-=p[i])<0)return i}
  return last;
 }
 const wins=rows.map(()=>0),places=rows.map(()=>0);
 for(let j=0;j<10000;j++){
  const q=modes[draw(prob)],a=draw(q.win),b=draw(q.place,a),c=draw(q.place,a,b);
  wins[a]++;places[a]++;places[b]++;places[c]++;
 }
 const runners=rows.map((h,i)=>{
  const {prob:style,role,runs,lap,sd}=u.profiles[i],scenario=modes.map(q=>q.win[i]*100),v=modes.map(q=>q.c[i]);
  const avg=dot58(prob,v),risk=Math.sqrt(dot58(prob,v.map(x=>(x-avg)**2)));
  const score=h.factors.experts.pace==null&&!runs.length?null:50+35*Math.tanh(avg-.25*risk);
  return {number:+h.number,role,style,runs,lap,sd,scenario,score,exact:dot58(prob,scenario),exactPlace:dot58(prob,modes.map(q=>q.podium[i])),win:wins[i]/100,place:places[i]/100};
 });
 const marks=expertMarksFromScores(runners),leaders=modes.map(x=>+x.first);
 const spread=Math.max(...runners.map(x=>Math.max(...x.scenario)-Math.min(...x.scenario)));
 const risk=new Set(leaders).size>1?'首位交代':spread>=3?'変動大':'変動小';
 return {edition:'P2',through,prob,runners,marks,leaders,spread,risk,known:u.known,lead:u.lead,front:u.front};
}
function valid155(h){
 const f=h.flow155;if(f==null)return true;
 const arr=(a,n,t)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=t)&&Math.abs(sum57(a)-t)<.00001;
 const rows=f.runners;
 return ['P1','P2'].includes(f.edition)&&f.through===h.lab154?.through&&!!paceModels155[f.through]&&arr(f.prob,3,1)
 &&Array.isArray(rows)&&rows.length===h.predictions.length&&rows.length>=3&&Number.isFinite(f.spread)&&Number.isFinite(f.lead)&&Number.isFinite(f.front)&&Number.isInteger(f.known)
 &&['首位交代','変動大','変動小'].includes(f.risk)&&Array.isArray(f.leaders)&&f.leaders.length===3&&f.leaders.every(n=>rows.some(x=>x.number===n))
 &&rows.every(x=>[...roles155,'自在','不明'].includes(x.role)&&(x.style===null||arr(x.style,4,1))&&Array.isArray(x.runs)&&x.runs.length<=4&&x.runs.every(t=>knownRaceDate(t.date)&&t.date<h.race.date&&t.pos>0&&t.pos<=t.n)
 &&(!x.lap||([0,1,2].includes(x.lap.k)&&knownRaceDate(x.lap.date)&&x.lap.date<h.race.date&&[x.lap.early,x.lap.late].every(Number.isFinite)&&(x.lap.mid==null||Number.isFinite(x.lap.mid))&&(!x.lap.accel||Number.isFinite(x.lap.accel))))&&(x.score===null||Number.isFinite(x.score))&&x.win<=x.place&&x.place<=100&&userPredictionMarks.includes(f.marks?.[x.number]))
 &&arr(rows.map(x=>x.win),rows.length,100)&&arr(rows.map(x=>x.place),rows.length,300)&&[0,1,2].every(k=>arr(rows.map(x=>x.scenario?.[k]),rows.length,100))
 &&(f.edition==='P1'||(arr(rows.map(x=>x.exact),rows.length,100)&&arr(rows.map(x=>x.exactPlace),rows.length,300)&&rows.every(x=>x.exact<=x.exactPlace+1e-7&&x.exactPlace<=100.000001&&Math.abs(dot58(f.prob,x.scenario)-x.exact)<1e-6)))
 &&h.predictions.every(p=>rows.filter(x=>x.number===+p.number).length===1)&&!!game515.ticket(rows.map(x=>({number:x.number,expertMarks:{pace:f.marks[x.number]}})),'pace');
}
function observe155(flow,rows,date,results,pay,actual,replay){
 const top=results.filter(x=>x.rank>0&&x.rank<=3);
 if(!flow||top.length!==3||new Set(top.map(x=>+x.rank)).size!==3)return null;
 const rank=n=>+(top.find(t=>+t.number===+n)?.rank||0);
 const perf=a=>{
  const first=a.slice().sort((x,y)=>y.win-x.win||x.number-y.number)[0];
  return {number:first.number,paid:rank(first.number)===1?pay:0,b:mean155(a.map(x=>(x.win/100-+(rank(x.number)===1))**2)),p:mean155(a.map(x=>(x.place/100-+(rank(x.number)>0))**2))};
 };
 let pair=null;
 if(replay){
  const {h,rec,s}=replay;
  const marks=Object.fromEntries(panelists.map(([id])=>[id,id==='pace'?flow.marks:Object.fromEntries(h.predictions.map(x=>[x.number,x.expertMarks[id]]))]));
  const alt=altSettle154(h,rec,marks)?.pace;
  if(alt&&s.pace)pair=[s.pace,alt];
 }
 return {date,actual,prob:flow.prob,base:paceModels155[flow.through].base,risk:flow.risk,pair,perf:[perf(rows),perf(flow.runners),...(flow.edition==='P2'?[perf(flow.runners.map(x=>({number:x.number,win:x.exact,place:x.exactPlace})))]:[])]};
}
function report155(input){
 const a=input.filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date));
 if(!a.length)return '<p>展開を比較できるレースがありません。</p>';
 const measured=a.filter(t=>Number.isInteger(t.actual));
 const measure=(set,key)=>[set.length,percent57(set.filter(x=>top155(x[key])===x.actual).length,set.length),mean155(set.map(t=>sum57(t[key].map((p,j)=>(p-+(j===t.actual))**2)))).toFixed(4)];
 let out='';
 if(measured.length){
  out='<p>前後半のラップから判定した3区分と、最も確率が高かった予想を照合。基準は各学習期間の出現割合です。</p>'+grid57(['ペース','戦数','一致率','3区分のBrier'],[['学習期間の割合',...measure(measured,'base')],['展開モデル',...measure(measured,'prob')],...paces155.flatMap((name,k)=>{
   const q=measured.filter(t=>top155(t.prob)===k);return q.length?[[name+'予想',...measure(q,'prob')]]:[];
  })]);
 }
 const labels=['標準','試行1万回'],rates=(q,k)=>gains154(q.map(t=>t.perf[k].paid));
 out+=compare156(a,!measured.length);
 if(a.some(t=>t.perf.length<3))out+=fold154('試行のみの記録を含む比較',grid57(['方式',...head154],labels.map((name,i)=>[name,...rates(a,i)])));
 const lines=[];
 for(const group of ['首位交代','変動大','変動小']){
  const q=a.filter(t=>t.date.startsWith(group)||t.risk===group);
  if(!q.length)continue;
  const x=rates(q,0),y=rates(q,1),p=q.filter(t=>Number.isInteger(t.actual));
  lines.push([group,q.length,...(measured.length?[p.length?measure(p,'prob')[1]:'—']:[]),x[2],y[2],x[3],y[3],q.every(t=>t.perf[2])?rates(q,2)[3]:'—']);
 }
 out+=grid57(['展開差','戦数',...(measured.length?['ペース一致']:[]),'標準的中','試行的中','標準回収','試行回収','加重回収'],lines);
 const games=a.filter(t=>t.pair);
 if(games.length)out+='<p>専門家Cの印を同じ3券種・各戦3,000円で比較します。比較用の成績は年間対決に加算しません。</p>'+grid57(['専門家C','戦数','◎勝利','単勝回収率','3券種回収率','最高1戦除外'],['対決用','展開候補'].map((name,k)=>{
  const q=games.map(t=>t.pair[k]),g=q.map(x=>x.paid+x.refund),n=q.length;
  return [name,n,q.filter(x=>x.settled[0].paid>0).length,percent57(sum57(q.map(x=>x.settled[0].paid+x.settled[0].refund)),n*1000),percent57(sum57(g),3000*n),n>1?percent57(sum57(g)-Math.max(...g),3000*(n-1)):'—'];
 }));
 return out+'<p>直線競走・上位3着の同着などは除外。小標本や高額払戻1戦に左右されるため、年度と最高払戻を除いた成績もご確認ください。</p>';
}
function flowTable155(f,data){
 if(f.edition==='P2')return exactTable156(f,data);
 const sorted=f.runners.slice().sort((a,b)=>b.win-a.win||a.number-b.number);
 return '<div class="table-wrap grid57 flowGrid155" tabindex="0" aria-label="展開別の予想一覧"><table><thead><tr>'+['馬番・馬名','展開勝率','3着内','標準勝率','C候補','脚質','スロー','平均','ハイ'].map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+sorted.map(x=>{
  const h=data.find(a=>+a.number===x.number);
  return '<tr><td>'+resultMetricCell(h,{key:'number'}).slice(4,-5)+esc(h.name)+'</td><td><b>'+pct(x.win)+'</b></td><td>'+pct(x.place)+'</td><td>'+pct(h.win)+'</td><td data-pick="'+esc(f.marks[x.number])+'">'+esc(f.marks[x.number]||'-')+'</td><td>'+esc(x.role)+'</td>'+x.scenario.map(v=>'<td>'+pct(v)+'</td>').join('')+'</tr>';
 }).join('')+'</tbody></table></div>';
}
function saveCaption155(f){
 const k=top155(f.prob);
 return paces155[k]+' '+pct(f.prob[k]*100)+' ・ '+f.risk;
}
function savedFlow155(h){
 const f=h.flow155;
 return f?fold154('保存時の展開予想　'+saveCaption155(f),'<p>'+paces155.map((t,i)=>t+' '+pct(f.prob[i]*100)).join(' ／ ')+(f.edition==='P2'?'。加重は展開確率による平均、試行は1万回のシミュレーションです。':'。展開勝率と3着内率は1万回の試行結果です。')+'</p>'+flowTable155(f,h.predictions)):'';
}
function draw155(rows){
 const root=$('flow155'),body=$('body155'),f=rows.flow155;
 root.hidden=!rows.length;
 $('lead155').textContent=f?saveCaption155(f):'対象外';
 if(!f){body.innerHTML='<p>'+(straight155(raceInfo())?'直線競走はコーナーでの位置取りがないため、展開予想の対象外です。':'2023年以降の開催日・距離が確認できる3頭以上のレースで表示します。')+'</p>';return}
 const k=top155(f.prob),by=n=>rows.find(h=>+h.number===n),bib=n=>resultMetricCell(by(n),{key:'number'}).slice(4,-5);
 const boxes=f.prob.map((v,i)=>'<div'+(i===k?' class="main155"':'')+'><b>'+paces155[i]+'</b><strong>'+pct(v*100)+'</strong><div><i style="width:'+v*100+'%"></i></div><small>勝率1位</small>'+bib(f.leaders[i])+'<span>'+esc(by(f.leaders[i]).name)+'</span></div>').join('');
 const group=[...roles155,'自在','不明'].map(t=>{
  const q=f.runners.filter(x=>x.role===t).sort((a,b)=>(b.style?.[0]||0)-(a.style?.[0]||0)||a.number-b.number);
  return !q.length?'':'<div><b>'+t+'</b>'+q.map(x=>'<span title="'+esc(by(x.number).name)+'">'+bib(x.number)+'</span>').join('')+'</div>';
 }).join('');
 const diff=f.runners.map(x=>({number:x.number,v:x.scenario[k]-dot58(f.prob,x.scenario)})).filter(x=>x.v>=.1).sort((a,b)=>b.v-a.v).slice(0,3);
 const favors=diff.map(x=>'<span>'+bib(x.number)+esc(by(x.number).name)+' <b>+'+x.v.toFixed(1)+'pt</b></span>').join('');
 body.innerHTML='<div class="modes155">'+boxes+'</div>'+
 '<p><b>展開の影響　'+f.risk+'</b>　ペース別の勝率差は最大'+f.spread.toFixed(1)+'ポイント。'+(f.risk==='首位交代'?'ペースで勝率1位の馬が変わります。':'どのペースでも勝率1位は同じです。')+'</p>'+
 '<h4>想定隊列</h4><div class="order155">'+group+'</div><p>脚質を判定できた馬は'+f.known+'／'+rows.length+'頭。'+(f.known?'脚質の比率を合計すると逃げは'+f.lead.toFixed(1)+'頭分、逃げ・先行は'+f.front.toFixed(1)+'頭分です。':'')+(f.known<rows.length*.6?'通過順位が少ないため、隊列は参考程度にご覧ください。':'')+'</p>'+
 (favors?'<h4>'+paces155[k]+'で勝率が上がる馬</h4><div class="fav155">'+favors+'</div><p>3通りの勝率をペースの確率で重み付けした平均との差です。</p>':'')+
 '<h4>展開別の勝率を加重平均</h4><p>スロー・平均・ハイの確率で重み付けした勝率順です。標準差は標準勝率からの増減、試行は同じ条件で1万回抽選した結果です。</p>'+flowDetail156(f,rows)+'<p>C候補は専門家Cの展開分析を強めた比較用の印で、対決には使いません。</p>'+flowTable155(f,rows)+
 '<p>展開は'+f.through+'年までの'+paceModels155[f.through].n+'戦で学習。首位が同じでも勝率差が最大3ポイント以上なら「変動大」とします。予想信頼度とは別の指標です。試行結果にはばらつきがあります。</p>'+
 fold154('馬ごとの脚質の内訳',grid57(['馬番','馬名','対象','傾向',...roles155],f.runners.map(x=>[x.number,by(x.number).name,x.runs.length+'走',x.role,...(x.style?x.style.map(p=>pct(100*p)):roles155.map(()=>'—'))]))+'<p>新しさと条件の近さを重視した過去の比率です。最多が60%未満かつ3走以上なら自在とします。</p>');
}
function factors155(h,f){
 const effects=h.factors.ml?.top||[],x=f?.runners.find(a=>a.number===+h.number);
 if(!x&&!effects.length)return '';
 let html='<div class="why155"><h4>標準勝率と展開の根拠</h4>';
 for(const sign of [1,-1]){
  const q=effects.filter(t=>t[1]*sign>0).slice(0,3);
  if(q.length)html+='<p><b>'+(sign===1?'プラス材料':'マイナス材料')+'</b>　'+q.map(t=>esc(t[0])).join('、')+'</p>';
 }
 if(effects.length)html+='<p>標準モデルの勝率評価を上下させた主な項目です。</p>';
 if(x){
  const a=x.lap;
  html+='<p><b>展開での脚質　'+esc(x.role)+'</b>　'+(x.style?x.runs.length+'走の通過順位から算出。'+roles155.map((t,j)=>t+' '+pct(100*x.style[j])).join(' ／ '):'通過順位を確認できません。')+'</p>';
  html+='<p><b>展開別の勝率</b>　'+paces155.map((t,i)=>t+' '+pct(x.scenario[i])).join(' ／ ')+'</p>';
  if(a)html+='<p><b>直近の重賞ラップ　'+esc(a.date)+'</b>　'+paces155[a.k]+(a.shape?'・'+esc(a.shape):'')+'。序盤600m換算 '+a.early.toFixed(1)+'秒'+(a.mid==null?'':'、中盤200m平均 '+a.mid.toFixed(1)+'秒')+'、最後600m '+a.late.toFixed(1)+'秒。'+(a.accel?'スタート直後を除く最大の加速は残り'+a.accel+'m地点。':'')+'レース全体の時計です。</p>';
 }
 return html+'</div>';
}


// Only pre-race inputs. Standard order determines membership in each shortlist.
function inputs157(rows,r,index,flow){
 const ordered=rows.slice().sort((a,b)=>b.win-a.win||a.number-b.number);
 const field=ordered.map(a=>{
  const runs=records57(index,r,a).slice(0,10),N=runs.length;
  const rate=(fn,filter=()=>true)=>{const b=runs.filter(filter);return sum57(b.map(fn))/(b.length+3)};
  const same=x=>x.surface===r.surface&&Math.abs(r.distance-x.distance)<=.15*r.distance;
  const win=t=>+(t.rank===1),higher=t=>['GⅠ','GⅡ','GⅢ'].indexOf(t.grade)>=0&&['GⅠ','GⅡ','GⅢ'].indexOf(t.grade)<=['GⅠ','GⅡ','GⅢ'].indexOf(r.grade);
  const flowHorse=flow?.runners.find(t=>+a.number===t.number);
  const vals=[0,1,3,4].map(i=>a.factors.ml.comparison[i][1]/100);
  const std=vals[0];vals.push(flowHorse?flowHorse.exact/100:std);
  const v=[
    rate(win),rate(x=>+(x.rank===2||x.rank===3)),rate(win,x=>x.rank<=3),
    rate(win,higher),rate(win,same),rate(t=>1-t.margin/.4,x=>x.rank>1&&Number.isFinite(x.margin)&&x.margin<=.4),
    rate(x=>x.section/100,x=>Number.isFinite(x.section)),rate(x=>x.opponent,x=>Number.isFinite(x.opponent)),
    rate(x=>x.rank===1?1:0,x=>x.rank<=3&&x.date>=new Date(Date.parse(r.date)-365*86400000).toISOString().slice(0,10)),
    Math.log1p(N),Math.log(vals[4]/std),Math.log(vals[2]/std)
  ];
  return {no:+a.number,v,vals,conditional:a.conditional153,known:N>0};
 });
 const n=field.length,coverage=field.filter(a=>a.known).length/n;
 const z=[1,clamp((r.distance-1800)/750,-1,1),+(r.surface==='ダート'),+['稍重','重','不良'].includes(r.going),+(r.grade==='GⅠ'),(n-14)/5,coverage*2-1,clamp((field[0].vals[0]-field[1].vals[0])*8,0,1),+(flow?.risk==='首位交代')];
 return {field,z};
}
const names157=['標準','上位2頭','上位3頭','上位5頭','動的統合','確率校正'];
const component157=['標準','勾配ブースティング','順位学習','条件別補正','展開加重'];
const soft157=a=>{const m=Math.max(...a);return norm155(a.map(x=>Math.exp(x-m)))};
function predict157(rows,r,index,flow){
 const through=rows[0]?.factors?.ml?.through,m=trained157[through];
 if(!m||rows.length<5||!knownRaceDate(r.date)||r.date<=m.end||through>=+r.date.slice(0,4))return null;
 const {field,z}=inputs157(rows,r,index,flow);
 const baseline=field.map(v=>v.vals[0]),cond=field.map(v=>v.conditional),ps=field.map(x=>rows.find(h=>+h.number===x.no));
 const variants=[ps];
 function finish(w,p){return finish58(field.map(()=>({})),w,p)}
 for(const {k,b,scale} of m.rank){
  const group=field.slice(0,k),center=b.map((_,i)=>mean155(group.map(t=>t.v[i])));
  const ratio=soft157(group.map(t=>Math.log(t.vals[0])+dot58(b,t.v.map((a,j)=>clamp((a-center[j])/scale[j],-3,3)))));
  const mass=sum57(baseline.slice(0,k));
  variants.push(finish(baseline.map((x,i)=>i<k?mass*ratio[i]:x),cond));
 }
 const weights=soft157(m.g.map((a,j)=>m.base[j]+dot58(a,z)));
 if(!flow){weights[0]+=weights[4];weights[4]=0}
 variants.push(field.map((x,i)=>{
  const top=[0,1,3,4].map(k=>ps[i].factors.ml.comparison[k][2]);
  top.push(flow?.runners.find(h=>h.number===x.no)?.exactPlace??top[0]);
  return {win:100*dot58(weights,x.vals),place:dot58(weights,top)};
 }));
 variants.push(finish(baseline.map(x=>x**m.temp[0]),cond.map(x=>x**m.temp[1])));
 const horses=field.map((x,i)=>({number:x.no,win:variants.map(t=>t[i].win),place:variants.map(t=>t[i].place)}));
 return {edition:'W1',through,n:m.n,weights,temp:m.temp.slice(),horses};
}
function valid157(h){
 const a=h.lab157;if(a==null)return true;
 const vector=(xs,n,max)=>Array.isArray(xs)&&xs.length===n&&xs.every(x=>Number.isFinite(x)&&x>=0&&x<=max+1e-7);
 if(a.edition!=='W1'||!trained157[a.through]||a.through!==h.lab154?.through||a.n!==trained157[a.through].n||!vector(a.weights,5,1)||Math.abs(sum57(a.weights)-1)>1e-7||!vector(a.temp,2,2))return false;
 const q=a.horses;
 if(!Array.isArray(q)||q.length!==h.predictions.length||q.length<5||new Set(q.map(x=>x.number)).size!==q.length)return false;
 return q.every(x=>vector(x.win,6,100)&&vector(x.place,6,100)&&x.win.every((w,j)=>w<=x.place[j]+1e-6)&&h.predictions.some(p=>+p.number===x.number&&Math.abs(p.win-x.win[0])<1e-5&&Math.abs(p.place-x.place[0])<1e-5))&&[0,1,2,3,4,5].every(j=>Math.abs(sum57(q.map(x=>x.win[j]))-100)<1e-5&&Math.abs(sum57(q.map(x=>x.place[j]))-300)<1e-5);
}
const leader157=(xs,j)=>xs.reduce((a,x)=>x.win[j]>a.win[j]||x.win[j]===a.win[j]&&x.number<a.number?x:a);
function observe157(lab,r,results,pay){
 if(!lab||!(pay>0))return null;
 const top=results.filter(t=>+t.rank>0&&+t.rank<=3);
 if(top.length!==3||new Set(top.map(x=>+x.rank)).size!==3||top.some(t=>!lab.horses.some(x=>x.number===+t.number)))return null;
 const win=+top.find(t=>+t.rank===1).number,hs=lab.horses;
 const perf=names157.map((_,j)=>{
  const first=leader157(hs,j),hit=first.number===win;
  return {number:first.number,paid:hit?pay:0,pr:first.win[j],b:mean155(hs.map(x=>(x.win[j]/100-+(x.number===win))**2)),p:mean155(hs.map(x=>(x.place[j]/100-+top.some(t=>+t.number===x.number))**2)),ll:-Math.log(Math.max(1e-12,hs.find(x=>x.number===win).win[j]/100))};
 });
 return {date:r.date,through:lab.through,rank:hs.findIndex(x=>x.number===win)+1,perf};
}
function bounds157(xs){
 if(xs.length<30)return null;
 let seed=314157;const b=[];
 for(let i=0;i<2000;i++){
  let s=0;
  for(let j=0;j<xs.length;j++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   s+=xs[Math.floor(xs.length*seed/4294967296)];
  }
  b.push(s/xs.length);
 }
 b.sort((x,y)=>x-y);return [b[10],b[1989]];
}
function review157(records,live=false){
 const a=records.filter(Boolean).sort((x,y)=>x.date.localeCompare(y.date)),n=a.length;
 if(!n)return '<p>対象となる記録がありません。</p>';
 const years=groups156(a,x=>x.date.slice(0,4)),gain=(q,j)=>gains154(q.map(x=>x.perf[j].paid)),avg=(q,j,k)=>mean155(q.map(x=>x.perf[j][k]));
 const main=[],robust=[],switches=[];
 names157.forEach((label,j)=>{
  const g=gain(a,j),b=avg(a,j,'b'),p=avg(a,j,'p');
  main.push([label,n,g[1],g[2],g[3],b.toFixed(6),p.toFixed(6),avg(a,j,'ll').toFixed(4),pct(avg(a,j,'pr'))]);
  const changes=a.filter(t=>t.perf[0].number!==t.perf[j].number);
  if(j>0){
   const gained=changes.filter(x=>x.perf[j].paid>0).length,lost=changes.filter(x=>x.perf[0].paid>0).length;
   switches.push([label,changes.length,gained,lost,changes.length-gained-lost,gained-lost]);
  }
  const limits=j?bounds157(a.map(x=>x.perf[j].b-x.perf[0].b)):null;
  const better=years.filter(([,q])=>avg(q,j,'b')<avg(q,0,'b')).length;
  const base=gain(a,0),without=(i)=>{const xs=a.map(x=>x.perf[i].paid);return sum57(xs)-Math.max(...xs)};
  const improve=limits&&limits[1]<0&&better>years.length/2&&g[1]>=base[1]&&p<=avg(a,0,'p')&&avg(a,j,'paid')>=avg(a,0,'paid')&&without(j)>=without(0)&&parseInt(g[5])<=parseInt(base[5]);
  const verdict=!j?'基準':n<300||years.length<3?'集計中':improve?'再検証候補':'保留';
  robust.push([label,verdict,j?better+'/'+years.length:'—',!j?'—':limits?limits.map(x=>x.toFixed(6)).join(' 〜 '):'30戦未満',g[4],g[5],g[6]]);
 });
 const bins=[];
 for(const [lo,hi] of [[0,10],[10,20],[20,30],[30,40],[40,101]])for(const j of [0,5]){
  const v=a.filter(t=>t.perf[j].pr>=lo&&t.perf[j].pr<hi);
  if(!v.length)continue;
  const x=avg(v,j,'pr'),y=100*v.filter(t=>t.perf[j].paid>0).length/v.length;
  bins.push([lo===40?'40%以上':lo+'〜'+hi+'%未満',names157[j],v.length,pct(x),pct(y),delta156(y-x)]);
 }
 const annual=years.flatMap(([yr,q])=>names157.map((label,j)=>[yr+'年',q[0].through+'年まで',label,q.length,...gain(q,j).slice(2,4),avg(q,j,'b').toFixed(6),avg(q,j,'p').toFixed(6)]));
 return '<div class="report157"><p>'+esc(a[0].date)+' 〜 '+esc(a.at(-1).date)+' ・ '+n+'戦。'+(live?'発走前に全方式を固定し、発走後に結果を登録した年間対決のみ。':'2023年を追加学習の初年度とし、翌年から前年までの予想と結果だけで学習。開発時に確認した期間のため、将来の実戦とは別に集計します。')+'単勝は勝率1位に各100円。予想誤差は各レースの馬ごとの二乗誤差を平均しています。上位3着の同着など比較できないレースは除きます。</p>'+
 grid57(['方式','戦数','勝利','的中率','単勝回収率','勝率Brier','3着内Brier','対数損失','本命平均勝率'],main)+
 '<p>誤差（Brier）・対数損失は小さいほど良好です。勝ち馬が標準の上位2頭・3頭・5頭に含まれた割合は '+[2,3,5].map(k=>percent57(a.filter(x=>x.rank>=1&&x.rank<=k).length,n)).join(' ／ ')+' です。</p>'+
 fold154('本命を変更した結果',grid57(['方式','本命変更','的中に改善','的中を逃す','両方外れ','勝利数の差'],switches))+
 fold154('年度別成績と過学習の点検',grid57(['方式','判定','勝率誤差が改善した年','標準との勝率Brier差・99%区間','最大払戻1戦除外','最大連敗','最大下落額'],robust)+
 '<p>同一レースでの勝率Brierスコアの差（候補−標準）を2,000回復元抽出した区間です。5候補を比較するため1候補あたり99%を目安にし、上限が0未満かを確認します。レース間の相関や開発過程の試行錯誤は補正できません。</p><p>3年・300戦以上で過半の年の勝率誤差が改善し、区間の上限も0未満、的中数・3着内誤差・回収率・最高払戻除外後の回収率・最大連敗がいずれも標準より悪化しない場合に再検証候補とします。自動採用はしません。</p>'+grid57(['開催年','学習範囲','方式','戦数','的中率','単勝回収率','勝率Brier','3着内Brier'],annual))+
 fold154('確率校正の点検','<p>各方式の勝率1位を予想した確率帯で分類。実績差は的中率から予想平均を引いた値です。件数の少ない区分は参考値です。</p>'+grid57(['予想帯','方式','戦数','予想平均','的中率','実績差'],bins))+'</div>';
}
function show157(lab,rows){
 if(!lab)return '';
 const xs=lab.horses,h=n=>rows.find(t=>+t.number===n);
 const horse=n=>resultMetricCell(h(n),{key:'number'}).slice(4,-5)+esc(h(n).name);
 const order=xs.slice().sort((a,b)=>b.win[0]-a.win[0]||a.number-b.number);
 const firsts=names157.map((_,j)=>leader157(xs,j));
 const tiles=firsts.map((a,j)=>'<div><small>'+names157[j]+'</small><strong>'+horse(a.number)+'</strong><b>'+pct(a.win[j])+'</b></div>').join('');
 function grid(key){
  const best=names157.map((_,j)=>Math.max(...xs.map(x=>x[key][j])));
  return '<div class="table-wrap grid57 flowGrid155 race157" tabindex="0" aria-label="全頭の'+(key==='win'?'勝率':'3着内率')+'比較"><table><thead><tr><th>馬番・馬名</th>'+names157.map(name=>'<th>'+name+'</th>').join('')+'</tr></thead><tbody>'+order.map(x=>'<tr><td>'+horse(x.number)+'</td>'+x[key].map((p,j)=>'<td'+(p===best[j]?' class="high157"':'')+'>'+pct(p)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 }
 const weights=lab.weights.map((v,i)=>'<span>'+component157[i]+' <b>'+pct(v*100)+'</b></span>').join('');
 return '<div class="content157"><p>各方式で勝率が最も高い馬です。比較用の予想は標準の順位・予想対決の印・収支に影響しません。</p><div class="tiles157">'+tiles+'</div>'+
 '<h4>今回の動的統合の配分</h4><div class="parts157">'+weights+'</div>'+
 '<p>条件と出走馬の構成に応じて割合を変えます。展開予想が使えない場合は、その配分を標準に戻します。</p>'+
 '<h4>全頭の勝率</h4>'+grid('win')+fold154('全頭の3着内率',grid('place'))+
 '<p>標準の勝率順。太字は各方式の最高値。横にスクロールすると全方式を確認できます。上位2・3・5頭はそれぞれ対象馬の勝率合計を保って配分を見直します。確率校正では本命を維持したまま確率の偏りを補正します。</p>'+
 '<p>追加学習には'+(lab.through===2023?'2023年':('2023年から'+lab.through+'年末まで'))+'の'+lab.n+'戦を使用。固定保存で比較用の確率も一緒に残ります。</p></div>';
}
function display157(rows){
 const lab=rows.lab157,root=$('research157');
 root.hidden=!lab;
 $('body157').innerHTML=lab?show157(lab,rows):'';
}
function saved157(h){return h.lab157?fold154('保存時の上位馬の再評価・動的統合',show157(h.lab157,h.predictions)):''}
function auditRuns157(h,r,idx,input){
 const seen=new Set(),past=records57(idx,r,h),valid=[],report=[];
 for(const v of input){
  const t={...v},issues=[];
  let skip='';
  if(!knownRaceDate(t.date)||!knownRaceDate(r.date))skip='日付不明';
  else if(t.date>=r.date)skip='開催日以降';
  else if(seen.has(t.date))skip='同日の重複';
  else if(!Number.isInteger(+t.rank)||+t.rank<=0||+t.rank>18||(+t.fieldSize>0&&+t.rank>+t.fieldSize))skip=t.status||'着順不明・矛盾';
  const match=past.find(x=>x.date===t.date);
  if(!skip&&match){
   if((t.course&&t.course!==match.course)||(t.distance&&+t.distance!==+match.distance)||(t.surface&&t.surface!==match.surface)||+t.rank!==+match.rank||(t.horseNumber&&match.horseNumber&&+t.horseNumber!==+match.horseNumber))skip='内蔵記録と不一致（内蔵記録を優先）';
   else Object.assign(t,{course:match.course,distance:match.distance,surface:match.surface});
  }
  if(!skip){
   seen.add(t.date);
   if(t.pass&&String(t.pass).split('-').some(x=>!Number.isInteger(+x)||+x<1||+t.fieldSize>0&&+x>+t.fieldSize)){t.pass='';issues.push('通過順を除外')}
   if(t.agari!=null&&!(+t.agari>=25&&+t.agari<=70)){t.agari=null;issues.push('上がりを除外')}
   if(t.margin!=null&&(!Number.isFinite(+t.margin)||+t.margin<0)){t.margin=null;issues.push('着差を除外')}
   valid.push(t);
  }
  report.push({slot:v.entrySlot,date:v.date,name:v.raceName,skip,match:!!match&&!skip,issues});
 }
 return {valid,report};
}
function usable157(h,r,idx){
 return Array.isArray(h.entryPastRuns)?auditRuns157(h,r,idx,h.entryPastRuns).valid:h.pastRuns||[];
}
function pdfAudit157(list,r){
 if(!list.length||!knownRaceDate(r?.date))return '';
 const idx=liveIndex57(r.date,isOpen60(r.grade)),runs=list.flatMap(h=>h.pastRuns||[]),notes=[];
 let matched=0,supplement=0,excluded=0;
 for(const h of list){
  for(const t of auditRuns157(h,r,idx,h.pastRuns||[]).report){
   if(t.skip)excluded++;else if(t.match)matched++;else supplement++;
   if(t.skip||t.issues.length)notes.push([h.number,h.name,t.slot+'走目',t.date||'—',t.skip||t.issues.join('・')]);
  }
 }
 const fields=[['レース名','raceName'],['日付','date'],['着順','rank'],['頭数','fieldSize'],['馬場状態','going'],['距離','distance'],['コース','course'],['芝・ダート','surface'],['着差','margin'],['上がり','agari'],['通過順','pass'],['騎手','jockey'],['斤量','weight'],['走破時計','time']];
 return '<details class="audit157"><summary>出馬表のデータ点検　'+runs.length+'走'+(notes.length?' ・ 要確認 '+notes.length+'件':'')+'</summary><p>取得した過去走のうち、内蔵成績と照合 '+matched+'走 ／ 補足 '+supplement+'走 ／ 除外 '+excluded+'走。</p>'+
 (notes.length?grid57(['馬番','馬名','過去走','日付','確認内容'],notes):'')+
 '<div class="parts157">'+fields.map(([name,key])=>'<span>'+name+' <b>'+runs.filter(v=>v[key]!==null&&v[key]!==undefined&&v[key]!=='').length+'/'+runs.length+'</b></span>').join('')+'</div>'+
 '<p>各項目は取得できた件数で、正しさを保証するものではありません。一致した過去走は二重評価せず、その他の有効な過去走は着順・着差・上がりなどで補足。通過順は脚質や展開に使います。過去走の走破時計や騎手名は確認・分析用として保存します。</p><p>開催日以降・日付不明・同日の重複・着順不明などの過去走は予想に使いません。重賞の標準モデルの過去検証は一般競走の補足を含みません。L・OPの近走連携検証は収集済みの一般競走で直近走を再構成しています。</p></details>';
}

function ability158(rows,r,index,replay=false){
 const through=rows[0]?.factors.ml?.through,m=abilityModels158[through];
 if(!m||rows.length<5||!knownRaceDate(r.date)||through>=+r.date.slice(0,4))return null;
 const info=rows.map(h=>strength158(h,r,index,replay));
 const X=rows.map((h,i)=>info[i].vector.concat(features58(h,r,index),add153(h,r,index)));
 const mean=m.scale.map((_,j)=>mean155(X.map(x=>x[j])));
 const z=X.map(x=>x.map((v,j)=>clamp((v-mean[j])/m.scale[j],-4,4)));
 const skills=z.map(x=>dot58(m.skill,x.slice(0,m.skill.length)));
 const win=[],podium=[];
 for(const [i,x] of z.entries()){
  const extra=replay?0:sum57(rows[i].factors.ml.extra||[]);
  win.push(Math.exp(dot58(m.win,x)+extra));podium.push(Math.exp(dot58(m.podium,x)+extra));
 }
 const alt=finish58(rows.map(()=>({})),win,podium);
 const horses=rows.map((h,i)=>{
  const score=100*sum57(skills.map((v,k)=>k===i?0:1/(1+Math.exp(v-skills[i]))))/(skills.length-1);
  const parts=[ [0], [1,2,3], [4,5,6,7,11,13], [8,9,10,12,14,15], [16,17,18,19,20,21,22,23,24,25] ].map(group=>sum57(group.map(j=>z[i][j]*m.skill[j])));
  return {number:+h.number,base:h.abilityScore,score,win:alt[i].win,place:alt[i].place,parts,...info[i].summary};
 });
 return {edition:'E1',through,n:m.n,horses};
}
function active158(rows,r,index){
 const pack=ability158(rows,r,index);
 if(!pack)return;
 rows.lab158=pack;
 rows.forEach((h,i)=>{
  const a=pack.horses[i];h.abilityScore=h.finalScore=h.ability.score=a.score;
 });
}
function valid158(h){
 const l=h.lab158;if(l==null)return true;
 if(l.edition!=='E1'||!abilityModels158[l.through]||l.through!==h.lab154?.through||l.n!==abilityModels158[l.through].n||+h.race.date.slice(0,4)<=l.through)return false;
 const a=l.horses;
 if(!Array.isArray(a)||a.length!==h.predictions.length||a.length<5||new Set(a.map(x=>x.number)).size!==a.length)return false;
 return a.every(x=>h.predictions.some(p=>+p.number===x.number&&Math.abs(p.abilityScore-x.score)<1e-6)&&[x.base,x.score,x.win,x.place].every(v=>Number.isFinite(v)&&v>=0&&v<=100.000001)&&x.place>=x.win-1e-6&&[x.rating,x.opp,x.change,x.gap,x.gradedGap,x.latest,x.swing].every(v=>v===null||Number.isFinite(v))&&Number.isInteger(x.n)&&x.n>=0&&Number.isInteger(x.revised)&&[null,1,2,3].includes(x.phase)&&[100,180].includes(x.half)&&Array.isArray(x.parts)&&x.parts.length===5&&x.parts.every(Number.isFinite))&&Math.abs(mean155(a.map(x=>x.score))-50)<.00001&&Math.abs(sum57(a.map(x=>x.win))-100)<.00001&&Math.abs(sum57(a.map(x=>x.place))-300)<.00001;
}
function obs158(l,rows,r,result,pay,live=false){
 if(!l||pay<=0)return null;
 const ranks=new Map(result.filter(x=>+x.rank>0).map(t=>[+t.number,+t.rank]));
 if([1,2,3].some(k=>[...ranks.values()].filter(z=>z===k).length!==1))return null;
 const a=l.horses,rank=x=>ranks.get(+x.number);
 if(![1,2,3].every(k=>a.some(x=>rank(x)===k)))return null;
 const order=(xs,key)=>xs.slice().sort((x,y)=>y[key]-x[key]||x.number-y.number);
 const pair=['base','score'].map(key=>{
  const sorted=order(a,key),top=rank(sorted[0]);let n=0,right=0;
  for(let i=0;i<sorted.length;i++)for(let j=i+1;j<sorted.length;j++){
   const x=sorted[i],y=sorted[j],rx=rank(x),ry=rank(y);
   if(!rx||!ry||rx===ry)continue;
   n++;right+=x[key]===y[key]?.5:+(rx<ry);
  }
  return {n,correct:n?right/n:null,hit:+(top===1),place:+(top>0&&top<=3),five:+sorted.slice(0,5).some(t=>rank(t)===1)};
 });
 const perf=[rows,a].map(xs=>{const top=order(xs,'win')[0];return {paid:rank(top)===1?pay:0,b:mean155(xs.map(x=>(x.win/100-+(rank(x)===1))**2)),p:mean155(xs.map(x=>(x.place/100-+(rank(x)>0&&rank(x)<=3))**2))}});
 return {date:r.date,pair,perf,live};
}
function report158(input){
 const a=input.filter(Boolean).sort((x,y)=>x.date.localeCompare(y.date));if(!a.length)return '<p>対象レースの着順と払戻金を登録すると比較できます。</p>';
 const n=a.length,mean=(xs,j,k)=>mean155(xs.map(t=>t.pair[j][k]));
 const rate=(xs,j,k)=>pct(100*mean(xs,j,k)),years=groups156(a,x=>x.date.slice(0,4));
 const diff=a.map(t=>t.pair[1].correct-t.pair[0].correct),better=diff.filter(x=>x>0).length,worse=diff.filter(x=>x<0).length;
 const summary='<p class="pairNote158"><b>先着一致率の差　'+delta156(mean155(diff)*100)+'</b><br>基礎点と比べて、指数のほうが高いレースは'+better+'戦、同じレースは'+(n-better-worse)+'戦、低いレースは'+worse+'戦です。</p>';
 const ability=grid57(['能力評価','戦数','先着一致率','1位が優勝','1位が3着内','勝ち馬が上位5頭'],['基礎点','競走能力指数'].map((name,j)=>[name,n,...['correct','hit','place','five'].map(k=>rate(a,j,k))]));
 const annual=grid57(['開催年','戦数','基礎点の一致率','指数の一致率','指数1位が優勝','指数1位が3着内'],years.map(([y,q])=>[y,q.length,rate(q,0,'correct'),rate(q,1,'correct'),rate(q,1,'hit'),rate(q,1,'place')]));
 const perf=grid57(['勝率予想',...head154,'勝率Brier','3着内Brier'],['標準','能力併用'].map((name,j)=>[name,...gains154(a.map(t=>t.perf[j].paid)),...['b','p'].map(k=>mean155(a.map(t=>t.perf[j][k])).toFixed(6))]));
 return '<div class="report157"><p>'+(a[0].live?'発走前に固定し、1〜3着が各1頭のレースを集計します。先着順は着順を入力した馬同士で比較するため、6着以下を入力すると対象が増えます。':'各年の前年までの成績で学習。出馬表の一般競走は含みません。')+' 先着一致率は、着順の異なる2頭の先着順を当てた割合をレースごとに平均した値です。同点は0.5件として集計。対象は延べ'+sum57(a.map(t=>t.pair[0].n)).toLocaleString('ja-JP')+'組です。</p>'+ability+summary+annual+
 '<h4>標準の勝率予想と能力併用モデル</h4><p>能力併用は標準と同じ70項目に競走能力の26項目を追加して学習した比較用の予想です。各方式の勝率1位に毎回100円として計算します。競走能力の順位とは別に集計します。Brierスコアは予想確率と結果の誤差で、小さいほど正確です。</p>'+perf+'</div>';
}

const gap158=v=>v==null?'—':Number(v)+'日';
const points158=v=>Number.isFinite(v)?v.toFixed(1):'—';
const elo158=v=>Number.isFinite(v)?Math.round(v):'—';
const phase158=x=>x.phase===1?'休み明け':x.phase?'休み明け'+x.phase+'走目':x.gap==null?'不明':'—';
function table158(pack,rows){
 const a=pack.horses.slice().sort((x,y)=>y.score-x.score||x.number-y.number);
 const tr=a.map(x=>{
  const h=rows.find(p=>+p.number===x.number);
  return '<tr><td>'+resultMetricCell(h,{key:'number'}).slice(4,-5)+esc(h.name)+'</td><td><b>'+points158(x.score)+'</b></td><td>'+gap158(x.gap)+'</td><td>'+phase158(x)+'</td><td>'+x.n+'</td><td>'+elo158(x.rating)+'</td><td>'+elo158(x.opp)+'</td><td>'+gap158(x.gradedGap)+'</td><td>'+points158(x.base)+'</td><td>'+pct(h.win)+'</td><td>'+pct(x.win)+'</td><td>'+pct(x.place)+'</td></tr>';
 });
 return '<div class="table-wrap grid57 flowGrid155 power158" tabindex="0" aria-label="競走能力指数順の全頭比較"><table><thead><tr>'+['馬番・馬名','指数','前走間隔','休養後','重賞歴','Elo','相手Elo','重賞間隔','基礎点','標準勝率','併用勝率','併用3着内'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+tr.join('')+'</tbody></table></div>';
}
function body158(pack,rows){
 return '<div class="content157"><p><b>指数は今回の相手にどれだけ先着できそうか</b>を0〜100点で示します。50点は相手の約半数に先着する見込みです。勝率とは異なります。</p>'+
 table158(pack,rows)+'<p><span class="scroll158">表が収まらないときは、馬名の右側を横にスクロールできます。</span>重賞歴は照合できた完走数、Eloは重賞の先着順から求めた対戦評価、相手Eloは直近の対象重賞で対戦した他馬の当時の平均値です。計算できない値は「—」で示します。</p>'+
 '<p>前走間隔は出馬表から確認できた日数です。90日以上空いたときは「休み明け」とし、確認できる範囲で続く2・3走目も表示します。重賞間隔だけでは休養と判断しません。</p>'+
 '<p>基礎点は成績と適性のルール評価です。併用勝率・併用3着内は、能力の情報を加えた比較用の予想です。勝ち切り・複勝圏内の順位や対決の印には使いません。</p></div>';
}
function why158(rows,h){
 const x=rows.lab158?.horses.find(v=>v.number===+h.number);
 if(!x)return '';
 const groups=['基礎点',x.rating==null?'': '相手・対戦成績',x.n?'レース内容・条件':'',x.n?'近況・実績':'重賞歴なし',x.n?'馬齢・重賞間隔':'馬齢'];
 const impact=groups.map((key,i)=>({key,v:x.parts[i]})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).filter(t=>t.key&&Math.abs(t.v)>.005).slice(0,3);
 const signs=impact.map(t=>'<span class="'+(t.v>0?'up':'down')+'">'+(t.v>0?'＋':'−')+' '+t.key+'</span>').join('');
 const quality=x.n===0?'重賞の完走記録がないため、対戦評価や重賞での近況は不明です。指数は参考値です。':x.n===1?'重賞の完走記録は1走です。近況の変化は未判定です。':'直近の重賞内容は、それ以前の最大3走の平均と比べて'+(Math.abs(x.change)<.5?'ほぼ同じです。':(x.change>0?'上向き':'下向き')+'です。');
 const rest=x.gap==null?'出馬表から前走間隔を確認できません。':'前走から'+x.gap+'日。'+(x.phase?phase158(x)+'です。':'')+(x.swing==null?'':'前走の先着割合は2走前に比べて '+delta156(x.swing)+'（頭数を考慮した着順の変化）です。');
 return '<div class="reason158"><h4>競走能力指数　'+points158(x.score)+'点</h4>'+(signs?'<div class="drivers158">'+signs+'</div><p>今回の出走馬の平均と比べて、指数に影響した主な項目です。</p>':'')+
 '<p>'+quality+(x.n?' 近況評価では'+x.half+'日ごとに重みを半分にします。':'')+'</p><p>'+rest+'</p>'+
 (x.rating!=null?'<p>重賞Elo '+elo158(x.rating)+' ／ 直近の相手平均 '+elo158(x.opp)+'。'+(x.revised?'直近の重賞'+Math.min(x.n,4)+'走のうち'+x.revised+'走で、対戦相手のその後の重賞成績も参照しました。':'対戦相手のその後の重賞成績は未確認です。')+'</p>':'')+'</div>';
}
function display158(rows){
 const pack=rows.lab158,root=$('power158');root.hidden=!pack;
 $('powerContent158').innerHTML=pack?body158(pack,rows):'';
 if(activeTab==='ability'){
  $('resultCaption').textContent=pack?'先着できそうな相手の割合（100点満点）です。':'競走内容・適性の評価（100点満点）です。';
 }
}
function saved158(h){
 return h.lab158?fold154('保存時の競走能力指数と対戦評価',body158(h.lab158,h.predictions)):'';
}


const titles159=['標準','勝ち切り専用','条件別・勝ち切り'];
const ordered159=(lab,j)=>[...lab.horses].sort((a,b)=>b.p[j]-a.p[j]||a.number-b.number);
function predict159(rows,r,idx,power,flow,experts){
 const through=rows[0]?.factors?.ml?.through,m=models159[through];
 if(!m||!power||!knownRaceDate(r.date)||r.date<=m.end||through>=+r.date.slice(0,4)||power.through!==through||rows.length<5)return null;
 const {X,stats,context}=design159(rows,r,idx);
 const avg=m.s.map((_,i)=>mean155(X.map(x=>x[i])));
 const zs=X.map(x=>x.map((v,k)=>clamp((v-avg[k])/m.s[k],-3,3)));
 const p=rows.map(x=>x.win);
 if(p.some(x=>!Number.isFinite(x)||x<=0)||zs.some(z=>!z.every(Number.isFinite)))return null;
 const predicted=[p,...m.coef.map(b=>soft157(zs.map((z,i)=>Math.log(p[i]/100)+dot58(b,z.slice(0,b.length)))).map(v=>100*v))];
 const lead=(xs,k)=>xs.slice().sort((a,b)=>b[k]-a[k]||a.number-b.number)[0];
 const horse=lead(rows,'win'),no=+horse.number;
 const marks=experts||generateExpertPredictions(rows);
 const agree=panelists.filter(([id])=>marks.experts[id].marks[no]==='◎').length;
 const effects=zs.map(z=>m.coef[1].map((v,i)=>v*z[i]));
 const horses=rows.map((x,i)=>({number:+x.number,p:predicted.map(q=>q[i]),stats:stats[i],effect:[sum57(effects[i].slice(0,17)),sum57(effects[i].slice(17))]}));
 return {edition:'C1',through,n:m.n,end:m.end,context,agree,level:confidence154(rows).level,
   power:lead(power.horses,'score').number,pace:flow?.runners?.every(t=>Number.isFinite(t.exact))?lead(flow.runners,'exact').number:null,horses};
}
function valid159(h){
 const lab=h.lab159;if(lab==null)return true;
 const m=models159[lab.through],xs=lab.horses;
 if(!m||lab.edition!=='C1'||!Number.isInteger(lab.through)||lab.through!==h.lab154?.through||!h.lab158||lab.n!==m.n||lab.end!==m.end||!knownRaceDate(h.race?.date)||h.race.date<=m.end||lab.through>=+h.race.date.slice(0,4))return false;
 if(!Array.isArray(xs)||xs.length!==h.predictions.length||xs.length<5||!Array.isArray(lab.context)||lab.context.length!==4||!lab.context.every(v=>typeof v==='string'&&v.length<40))return false;
 if(!xs.every(x=>x&&Number.isInteger(x.number)&&Array.isArray(x.p)&&x.p.length===3&&x.p.every(v=>Number.isFinite(v)&&v>=0&&v<=100)&&h.predictions.some(t=>+t.number===x.number&&Math.abs(t.win-x.p[0])<1e-6)&&Array.isArray(x.effect)&&x.effect.length===2&&x.effect.every(Number.isFinite)&&Array.isArray(x.stats)&&x.stats.length===8&&x.stats.every(t=>Number.isInteger(t)&&t>=0&&t<=12)))return false;
 const nums=new Set(xs.map(x=>x.number));
 return nums.size===xs.length&&nums.has(lab.power)&&(lab.pace===null||nums.has(lab.pace))&&Number.isInteger(lab.agree)&&lab.agree>=0&&lab.agree<=4&&Object.hasOwn(confNames154,lab.level)&&lab.level===h.lab154.confidence?.level&&titles159.every((t,j)=>Math.abs(sum57(xs.map(x=>x.p[j]))-100)<1e-6);
}
function signals159(l){
 const sorted=ordered159(l,0),no=sorted[0].number,gap=sorted[0].p[0]-sorted[1].p[0];
 return {no,gap,high:['S','A'].includes(l.level),support:l.agree>=2,ability:no===l.power,flow:l.pace==null?null:no===l.pace,all:titles159.every((_,i)=>ordered159(l,i)[0].number===no)};
}
function observe159(l,r,winner,pay){
 if(!l||!(pay>0)||!l.horses.some(t=>t.number===+winner))return null;
 const perf=titles159.map((name,j)=>{
  const no=ordered159(l,j)[0].number;
  return {no,paid:no===+winner?pay:0,b:mean155(l.horses.map(x=>(x.p[j]/100-+(x.number===+winner))**2))};
 });
 const g=signals159(l),n=l.horses.length;
 const labels=[l.level,g.gap<3?'3pt未満':g.gap<5?'3〜5pt未満':g.gap<10?'5〜10pt未満':'10pt以上',l.agree+'人',g.ability?'一致':'不一致',g.flow===null?'未判定':g.flow?'一致':'不一致',r.grade,l.context[0],r.surface,r.course,n<=10?'10頭以下':n<=14?'11〜14頭':'15頭以上',l.context[3]];
 return {date:r.date,through:l.through,n:l.n,perf,labels,flags:[true,g.high,g.support,g.ability,g.flow===true,g.all],end:l.end};
}
// Resample whole race days, keeping the three forecasts for each race paired.
function sample159(a){
 const days=groups156(a,x=>x.date).map(([,q])=>[q.length,...titles159.map((_,j)=>sum57(q.map(t=>t.perf[j].paid))),... [1,2].map(j=>sum57(q.map(t=>t.perf[j].b-t.perf[0].b)))]);
 if(days.length<30)return null;
 const d=days.length,out=Array.from({length:7},()=>[]);let seed=271828;
 for(let k=0;k<2000;k++){
  const v=[0,0,0,0,0,0];
  for(let i=0;i<d;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const day=days[Math.floor(d*seed/4294967296)];
   for(let j=0;j<6;j++)v[j]+=day[j];
  }
  for(let j=0;j<5;j++)out[j].push(v[j+1]/v[0]);
  out[5].push((v[2]-v[1])/v[0]);out[6].push((v[3]-v[1])/v[0]);
 }
 return out.map((xs,j)=>{xs.sort((x,y)=>x-y);const lo=(j===3||j===4)?25:50;return [xs[lo],xs[1999-lo]]});
}
const fields159=['信頼度','標準の勝率1・2位の差','標準1位に◎を付けた専門家','競走能力指数の1位','展開加重の1位','グレード','距離','芝・ダート','競馬場','頭数','出走馬の年齢'];
const rules159=['全レース','信頼度S・A','専門家の◎が2人以上','能力指数1位と一致','展開加重1位と一致','3方式の1位が一致'];
const pays159=(xs,j)=>xs.map(x=>x.perf[j].paid);
function split159(a,k){
 const q=groups156(a,x=>x.labels[k]);
 if(k===0)q.sort(([a],[b])=>'SABCD'.indexOf(a)-'SABCD'.indexOf(b));
 if(k===6)q.sort(([a],[b])=>['短距離','マイル','中距離','長距離'].indexOf(a)-['短距離','マイル','中距離','長距離'].indexOf(b));
 return grid57(['区分','戦数',...titles159.map(t=>t+'回収率'),'標準的中率','専用的中率','条件別的中率'],q.map(([t,v])=>{
  const gs=titles159.map((_,j)=>gains154(pays159(v,j)));
  return [t+(v.length<30?' ※':''),v.length,...gs.map(z=>z[3]),...gs.map(z=>z[2])];
 }));
}
function report159(data,live=false){
 const a=data.filter(Boolean).sort((x,y)=>x.date.localeCompare(y.date));
 if(!a.length)return '<p>対象となる予想を発走前に固定保存し、発走後に着順・払戻金を登録すると成績を比較できます。</p>';
 const n=a.length,years=groups156(a,x=>x.date.slice(0,4));
 const ci=sample159(a),interval=(i,f)=>ci?ci[i].map(f).join(' 〜 '):'集計中';
 const meanB=(v,i)=>mean155(v.map(x=>x.perf[i].b));
 const summary=[],risk=[],review=[],changes=[];
 const base=pays159(a,0),trim=x=>sum57(x)-Math.max(...x);
 titles159.forEach((title,j)=>{
  const xs=pays159(a,j),g=gains154(xs);
  summary.push([title,n,g[1],g[2],g[3],delta156(mean155(xs)-mean155(base)),meanB(a,j).toFixed(6)]);
  risk.push([title,interval(j,pct),j?interval(4+j,delta156):'基準',g[4],sum57(xs)?pct(100*Math.max(...xs)/sum57(xs)):'—',g[5],g[6]]);
  if(j){
   const count=years.filter(([,v])=>meanB(v,j)<meanB(v,0)).length;
   const enough=n>=(live?100:300)&&ci&&(live||years.length>=3);
   const ok=enough&&ci[2+j][1]<0&&count>years.length/2&&g[1]>=base.filter(x=>x>0).length&&sum57(xs)>=sum57(base)&&trim(xs)>=trim(base);
   review.push([title,!enough?'集計中':ok?'再検証候補':'保留',count+' / '+years.length,interval(2+j,x=>x.toFixed(6))]);
   const changed=a.filter(t=>t.perf[j].no!==t.perf[0].no),gain=changed.filter(t=>t.perf[j].paid).length,loss=changed.filter(t=>t.perf[0].paid).length;
   changes.push([title,changed.length,gain,loss,changed.length-gain-loss]);
  }
 });
 const rules=grid57(['標準1位を選ぶ条件','戦数','参加率','的中率','回収率','最高1戦除外','差引収支'],rules159.map((name,j)=>{
  const v=a.filter(t=>t.flags[j]),p=pays159(v,0),g=gains154(p);
  return [name+(v.length<30?' ※':''),v.length,percent57(v.length,n),g[2],g[3],g[4],v.length?cash154(sum57(p)-100*v.length):'—'];
 }));
 const byYear=grid57(['対象年','学習最終年','学習戦数','検証戦数','標準回収率','専用回収率','条件別回収率','検証年の混入'],years.map(([y,v])=>[y,[...new Set(v.map(t=>t.through))].join('・'),[...new Set(v.map(t=>t.n))].join('・'),v.length,...titles159.map((_,j)=>pct(mean155(pays159(v,j)))),v.every(x=>x.end<x.date&&x.through<+y)?'なし':'要確認']));
 return '<div class="box159"><p class="info159"><b>'+a[0].date+' 〜 '+a.at(-1).date+'　'+n+'戦</b><br>'+(live?'2027年以降の年間対決で3方式を発走前に固定し、発走後に結果を登録したレースです。1着同着・取消・除外を含むレースは省きます。':'各年の前年までに学習した予想を比較します。開発に使った過去のレースです。')+' 各方式の勝率1位に毎回単勝100円。差は標準との回収率差です。</p>'+
 grid57(['方式','戦数','的中','的中率','回収率','差','勝率Brier'],summary)+'<span class="swipe159">表は横にスクロールできます。</span>'+
 '<p>勝率Brierは各馬の予想確率と結果の二乗誤差をレースごとに平均した値です。小さいほど正確です。※ 30戦未満は参考値です。</p>'+
 fold154('条件を絞った場合の単勝収支','<p>各条件に当てはまるレースだけで標準1位を集計します。条件は個別に判定し、同じレースが複数の行に含まれます。年間対決の買い目には影響しません。</p>'+rules)+
 fold154('条件別に3方式を比較','<label>集計項目　<select class="select159">'+fields159.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('')+'</select></label>'+fields159.map((_,i)=>'<div data-split159="'+i+'"'+(i?' hidden':'')+'>'+split159(a,i)+'</div>').join('')+'<p>区分は標準1位を基準に決めます。短距離は1,400m以下、マイルは1,401〜1,800m、中距離は1,801〜2,200m、長距離は2,201m以上。多数の区分を調べると偶然好成績の区分が生じます。</p>')+
 fold154('回収率の95%信頼区間と連敗','<p>同じ開催日の対象レースをまとめ、日単位で2,000回復元抽出した概算です。回収率差の区間に0を含むと、優劣は明確ではありません。30開催日未満は区間を表示しません。</p>'+grid57(['方式','回収率の95%区間','標準との差の95%区間','最高1戦除外','最高払戻の占有率','最長連敗','最大下落額'],risk)+'<p>最高1戦除外は最大払戻の1戦を除いた回収率、最大下落額は累積収支のピークからの最大の落ち込みです。開催日をまたぐ相関や将来の環境変化は反映できません。</p>')+
 fold154('年度別成績とモデルの採用判定',byYear+grid57(['方式','判定','誤差改善年','勝率Brier差の97.5%区間'],review)+
 '<p>2候補を比較するため、勝率Brierの差（候補から標準を引いた値）には各97.5%区間を使います。'+(live?'実戦100戦':'過去3年分かつ300戦')+'以上で、区間の上限が0未満、過半数の年で誤差が改善し、的中数・回収率・最高払戻1戦を除いた回収率が標準以上の方式を再検証候補とします。自動で入れ替えません。</p>'+grid57(['方式','1位変更','的中へ','的中を逃す','両方外れ'],changes)+'<p>過去の比較結果だけで将来の改善は判断できません。実戦の記録は学習に使わず、別枠で追跡します。</p>')+'</div>';
}
document.addEventListener('change',e=>{
 if(!e.target.matches('.select159'))return;
 e.target.closest('details').querySelectorAll('[data-split159]').forEach(d=>d.hidden=d.dataset.split159!==e.target.value);
});
function reason159(x){
 const [n,pod,win,close,back,high,known,turn]=x.stats;
 const note=n?'重賞'+n+'走で3着以内'+pod+'回、うち'+win+'勝。'+(known?'0.2秒差以内の惜敗は'+close+'回。':'着差は不明です。')+(turn?'最終コーナーで2番手以下からの逆転勝ちは'+back+'回。':win?'勝ったレースの最終コーナーの位置は不明です。':'')+'今回と同格以上の勝利は'+high+'回です。':'照合できた重賞の完走記録がありません。相対評価のため、他馬の補正でも確率が変わります。';
 const direction=z=>Math.abs(z)<.005?'ほぼ中立':z>0?'プラス':'マイナス';
 return '<p>'+note+'</p><p>条件別モデルの評価への影響　共通項目は'+direction(x.effect[0])+'、条件に応じた項目は'+direction(x.effect[1])+'。標準との勝率差は '+delta156(x.p[2]-x.p[0])+' です。</p>';
}
function show159(l,rows,live=false){
 const pick=number=>rows.find(p=>+p.number===number);
 const bib=x=>resultMetricCell(pick(x.number),{key:'number'}).slice(4,-5)+esc(pick(x.number).name);
 const top=titles159.map((_,j)=>ordered159(l,j)[0]);
 const cards=top.map((x,j)=>'<div><span>'+titles159[j]+'</span><strong>'+bib(x)+'</strong><b>'+pct(x.p[j])+'</b></div>').join('');
 const sorted=ordered159(l,0),g=signals159(l);
 const tr=sorted.map(x=>'<tr><td>'+bib(x)+'</td>'+x.p.map((v,j)=>'<td>'+(top[j]===x?'<b>'+pct(v)+'</b>':pct(v))+'</td>').join('')+'<td>'+delta156(x.p[2]-x.p[0])+'</td><td>'+x.stats[0]+'</td><td>'+(x.stats[0]?x.stats[2]:'—')+'</td><td>'+(x.stats[6]?x.stats[3]:'—')+'</td><td>'+(x.stats[7]?x.stats[4]:'—')+'</td></tr>').join('');
 const panel=live?'<label class="detail159">馬別の勝ち切り実績<select id="choose159">'+sorted.map(x=>'<option value="'+x.number+'">'+x.number+'　'+esc(pick(x.number).name)+'</option>').join('')+'</select></label><div id="reason159" aria-live="polite">'+reason159(sorted[0])+'</div>':'';
 return '<div class="box159"><p><b>'+l.context.filter(Boolean).map(esc).join(' ／ ')+'</b>　'+l.through+'年までの'+l.n+'戦で補正を学習</p><div class="cards159">'+cards+'</div>'+
 '<p class="info159"><b>'+(g.all?'3方式の1位が一致':'方式によって1位が異なります')+'</b><br>標準1位への専門家の◎は'+l.agree+'人。能力指数1位とは'+(g.ability?'一致':'不一致')+'、展開加重1位とは'+(g.flow===null?'比較できません':g.flow?'一致':'不一致')+'。</p>'+
 '<p>全頭の標準勝率を、重賞での勝ち方や惜敗の傾向から再計算します。「条件別」は距離・馬齢・斤量差なども考慮します。2候補は検証用で、メイン予想・対決の印は変わりません。</p>'+
 '<div class="table-wrap grid57 flowGrid155 table159" tabindex="0" aria-label="標準勝率順の全馬比較"><table><thead><tr>'+['馬番・馬名','標準','専用','条件別','条件別−標準','重賞歴','勝利','惜敗','逆転勝ち'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+tr+'</tbody></table></div>'+
 '<span class="swipe159">馬名の右側は横にスクロールできます。</span><p>太字は各方式の1位。同率なら馬番順です。直近最大12走の重賞から、勝ち時計との差が0.2秒以内の敗戦を「惜敗」、最終コーナーで2番手以下からの勝利を「逆転勝ち」として数えます。記録がない場合は「—」です。</p>'+panel+'</div>';
}
function display159(rows){
 const l=rows.lab159,previous=$('choose159')?.value;
 $('win159').hidden=!l;$('body159').innerHTML=l?show159(l,rows,true):'';
 if(!l)return;
 const sel=$('choose159');
 if(l.horses.some(x=>String(x.number)===previous))sel.value=previous;
 sel.onchange=()=>{$('reason159').innerHTML=reason159(l.horses.find(x=>x.number===+sel.value))};
 sel.onchange();
}
function saved159(h){
 return h.lab159?fold154('保存時の勝ち切り専用・条件別予想',show159(h.lab159,h.predictions)):'';
}

const trends160=['材料不足','上昇傾向','高水準安定','復調傾向','下降傾向','横ばい・変動'];
function trend160(past){
 const path=past.filter(t=>t.elo158).slice(0,5).reverse().map(t=>[t.date,Math.round(t.elo158.post)]);
 const v=path.map(x=>x[1]),n=v.length,last=v[n-1],d=n>=3?last-v[0]:0,prior=v.slice(0,-1);
 const rise=n>=3?last-v[n-2]:0;
 const id=n<3?0:Math.max(...prior)-v[n-2]>=25&&rise>=15?3:Math.min(...v)>=1540&&Math.max(...v)-Math.min(...v)<=35?2:d>=25&&rise>=0?1:d<=-25&&rise<=0?4:5;
 return {path,id,d,rise};
}
const rate160=(a,k)=>a?.[0]?(a[1]-a[2])/(a[0]+k):0;
function combo160(h,o,replay){
 const j=rider160(h),a=j?o.past.filter(x=>x.rider160===j):[],p=replay?null:o.combined.find(t=>+t.entrySlot===1);
 const prev=p?rider160(p):o.past[0]?.rider160;
 const cont=!j||!prev?'比較不可':j===prev?'継続':a.length?'再騎乗':'乗り替わり';
 return {n:a.length,w:a.filter(x=>x.rank===1).length,t:a.filter(x=>x.rank<=3).length,cont,ref:p?'出馬表の前走':'前回重賞'};
}
function predict160(rows,r,idx,f,replay=false){
 const thru=rows[0]?.factors?.ml?.through,model=trained160[thru];
 if(!model||rows.length<5||!knownRaceDate(r.date)||r.date<=model.end||thru>=+r.date.slice(0,4))return null;
 const info=rows.map(h=>history160(h,r,idx,replay));
 let pace=null;
 if(f){
  const t=flowX160(rows,r,idx,replay,info);
  if(t.known*2>=rows.length&&t.x.every(Number.isFinite)){
   const [prob,hold,breaks]=model.fits.map(m=>{
    const x=[1,...t.x.map((v,i)=>clamp((v-m.mu[i])/m.sd[i],-4,4))];
    return soft157(m.w.map(w=>dot58(w,x)));
   });
   pace={prob,hold:hold[1],collapse:breaks[1],known:t.known,leaders:t.leaders,front:t.front};
  }
 }
 const horses=rows.map((h,i)=>{
  const o=info[i],trend=trend160(o.past),pair=combo160(h,o,replay);
  const stats=keys160(r,h,o.role,rows.length).map(k=>k&&idx.book160?.has(k)?idx.book160.get(k).slice():null);
  const stat=stats.map((a,i)=>rate160(a,i===0?50:35));
  const scenario=f?.runners.find(x=>x.number===+h.number)?.scenario;
  const prob=pace?.prob||f?.prob;
  const mixed=scenario?dot58(prob,scenario):null;
  const span=scenario&&o.n>=2?Math.max(...scenario)-Math.min(...scenario):null;
  const swing=span==null?0:Math.max(...scenario)-mixed;
  const stability=o.dev==null?0:clamp((.20-o.dev)*12,-2,2);
  const impact=span==null?0:clamp(mixed-h.win,-4,4);
  const rebound=trend.id===3?4:trend.id===1?1.5:0;
  const level=trend.path.length?clamp((rating158(o.past[0],r.date)-1500)/35,-4,4):0;
  const pairAdj=(pair.t-.25*pair.n)/(pair.n+5);
  // Each specialist uses only its own original score and observed inputs, never another specialist's marks.
  const changes=[level+clamp(trend.d/20,-3,3)+(trend.id===2?1:0),
    clamp(48*stat[0]+22*sum57(stat.slice(1,4))+28*sum57(stat.slice(4))+9*pairAdj,-6,6),
    f?clamp(impact+stability+(o.hold==null?0:(o.hold-.5)*2)+(o.multi?1:0)-Math.min(2,(span||0)/4),-6,6):0,
    clamp(rebound+Math.min(4,swing*.85)+(o.gain==null?0:3*o.gain)+clamp(trend.rise/20,-1.5,1.5),-5,7)];
  const scores=panelists.map(([id],j)=>Number.isFinite(h.factors.experts[id])?bounded(h.factors.experts[id]+changes[j]):null);
  const {role,n,early,dev,lead,forward,delta,gain,hold,multi,kick,counts}=o;
  return {number:+h.number,trend,pair,stats,role,n,early,dev,lead,forward,delta,gain,hold,multi,kick,counts,span,mixed,scores};
 });
 const marks=Object.fromEntries(panelists.map(([id],i)=>[id,expertMarksFromScores(horses.map(x=>({number:x.number,score:x.scores[i]})))]));
 return {edition:'T1',through:thru,pace,horses,marks};
}
function valid160(h){
 const t=h.lab160;if(t==null)return true;
 const vector=(x,n,lo,hi)=>Array.isArray(x)&&x.length===n&&x.every(v=>Number.isFinite(v)&&v>=lo&&v<=hi);
 const m=trained160[t.through],xs=t.horses,p=t.pace;
 if(!m||!h.fourParty||!panelists.every(([id])=>h.fourParty.experts?.[id]?.marks)||t.edition!=='T1'||t.through!==h.lab154?.through||!knownRaceDate(h.race?.date)||h.race.date<=m.end||t.through>=+h.race.date.slice(0,4)||!Array.isArray(xs)||xs.length!==h.predictions.length||xs.length<5)return false;
 if(p!=null&&(!h.flow155||!vector(p.prob,3,0,1)||Math.abs(sum57(p.prob)-1)>1e-6||!vector([p.hold,p.collapse],2,0,1)||!vector([p.known,p.front],2,0,xs.length+.000001)||!Array.isArray(p.leaders)||!p.leaders.every(n=>xs.some(x=>x?.number===n))))return false;
 if(!xs.every(x=>{
  if(!x||!Number.isInteger(x.number)||!h.predictions.some(a=>+a.number===x.number)||!x.trend||!x.pair)return false;
  const {trend:a,pair:b}=x;
  return Number.isInteger(a.id)&&!!trends160[a.id]&&Array.isArray(a.path)&&a.path.length<=5&&a.path.every((u,i)=>Array.isArray(u)&&knownRaceDate(u[0])&&u[0]<h.race.date&&(!i||u[0]>a.path[i-1][0])&&Number.isFinite(u[1]))&&vector([a.d,a.rise],2,-5000,5000)
   &&vector([b.n,b.w,b.t],3,0,10000)&&b.w<=b.t&&b.t<=b.n&&['比較不可','継続','再騎乗','乗り替わり'].includes(b.cont)&&['出馬表の前走','前回重賞'].includes(b.ref)
   &&['',...roles155,'自在'].includes(x.role)&&vector(x.counts,4,0,8)&&Array.isArray(x.stats)&&x.stats.length===9&&x.stats.every(v=>v===null||vector(v,4,0,1e7))
   &&Array.isArray(x.scores)&&x.scores.length===4&&x.scores.every(v=>v===null||Number.isFinite(v)&&v>=0&&v<=100)
   &&Number.isInteger(x.n)&&x.n>=0&&x.n<=4&&[x.early,x.dev,x.lead,x.forward,x.delta,x.gain,x.hold,x.kick,x.span,x.mixed].every(v=>v===null||Number.isFinite(v))&&[null,true,false].includes(x.multi);
 }))return false;
 return new Set(xs.map(x=>x.number)).size===xs.length&&panelists.every(([id],i)=>{
  const marks=expertMarksFromScores(xs.map(x=>({number:x.number,score:x.scores[i]})));
  return xs.every(x=>t.marks?.[id]?.[x.number]===marks[x.number]);
 });
}
function observe160(l,rows,r,f,experts,power,winner,pay,replay,targets){
 if(!l||!(pay>0))return null;
 const order=(a,k)=>[...a].sort((x,y)=>y[k]-x[k]||x.number-y.number);
 const std=+order(rows,'win')[0].number,ability=power?order(power.horses,'score'):[],flow=f&&order(f.runners,'exact')[0].number;
 const original=panelists.map(([id])=>experts.experts[id].marks),main=original.map(m=>+Object.keys(m).find(k=>m[k]==='◎'));
 const test=panelists.map(([id])=>+Object.keys(l.marks[id]).find(k=>l.marks[id][k]==='◎'));
 const flags=[true,new Set(main).size===4,!main.slice(0,3).includes(main[3]),ability.length&&ability.findIndex(x=>x.number===std)>=Math.ceil(ability.length/2),f&&flow!==std,original.every(m=>!m[std])];
 const picks=flags.map((ok,i)=>ok?((i===2?main[3]:std)===+winner?pay:0):null);
 let game=null;
 if(replay?.s&&replay.h&&replay.rec){
  const trial=altSettle154(replay.h,replay.rec,l.marks);
  if(trial)game=panelists.map(([id],i)=>[main[i],test[i],...[replay.s[id],trial[id]].flatMap(a=>[+(a.settled[0].paid>0),a.paid+a.refund])]);
 }
 const p=l.pace;
 return {date:r.date,name:r.name||"",pay,through:l.through,game,picks,truth:targets,probs:p?[f.prob,p.prob,p.hold,p.collapse]:null};
}

function interval160(items,metric,cut=25){
 const days=groups156(items,x=>x.date).map(([,xs])=>[xs.length,sum57(xs.map(metric))]);
 if(days.length<30)return null;
 let seed=153609;const vals=[];
 for(let k=0;k<4000;k++){
  let v=0,n=0;
  for(let j=0;j<days.length;j++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const [size,total]=days[Math.floor(days.length*seed/4294967296)];v+=total;n+=size;
  }
  vals.push(v/n);
 }
 vals.sort((a,b)=>a-b);return [vals[cut],vals[3999-cut]];
}
function paceReport160(a){
 const q=a.filter(x=>x.probs&&x.truth?.[0]!=null);
 if(!q.length)return '<p>この期間にはペースと通過順の両方を評価できる記録がありません。</p>';
 const lines=['基本','位置取りを追加'].map((k,j)=>{
  const hit=q.filter(t=>top155(t.probs[j])===t.truth[0]).length;
  return [k,q.length,hit,percent57(hit,q.length),mean155(q.map(x=>sum57(x.probs[j].map((p,i)=>(p-+(i===x.truth[0]))**2)))).toFixed(4)];
 });
 const aux=['先頭維持','前崩れ'].map((k,i)=>{
  const xs=a.filter(t=>t.probs&&t.truth?.[i+1]!=null);
  if(!xs.length)return [k,0,'—','—','—','—'];
  const err=f=>mean155(xs.map(x=>(f(x)-x.truth[i+1])**2)).toFixed(4);
  return [k,xs.length,pct(100*mean155(xs.map(x=>x.probs[i+2]))),pct(100*mean155(xs.map(x=>x.truth[i+1]))),err(x=>x.probs[i+2]),err(x=>trained160[x.through].fits[i+1].base[1])];
 });
 return '<p>同じレースで最も確率が高かったペースを実際のラップと比べます。3区分の確率誤差は各区分の二乗誤差の合計をレースごとに平均しています。小さいほど正確です。</p>'+grid57(['方式','対象','一致','一致率','確率誤差'],lines)+
 '<h4>通過順を確認できるレース</h4>'+grid57(['項目','対象','平均予想','発生率','確率誤差','過去平均の誤差'],aux)+'<p>先頭維持と前崩れは別の事象です。各年の前年までの発生率を全レースに当てはめた場合と二乗誤差を比べます。</p>';
}
function report160(input,live=false){
 const a=input.filter(Boolean).sort((x,y)=>x.date.localeCompare(y.date));
 if(!a.length)return '<p>3券種を精算できるレースの結果を登録すると比較できます。</p>';
 const qs=a.filter(x=>x.game),n=qs.length,years=groups156(qs,t=>t.date.slice(0,4));
 const names=['全レース','4人の◎が全て別','Dだけが本命','能力下位・勝率1位','展開と1位が違う','4人全員が無印'];
 const special=names.map((name,j)=>{
  const pay=a.map(t=>t.picks[j]).filter(Number.isFinite),g=gains154(pay);
  return [name+(pay.length<30?' ※':''),j===2?'Dの◎':'標準1位',pay.length,g[1],g[2],g[3],g[4]];
 });
 let experts='<p>精算できるレースはまだありません。</p>';
 if(n){
  const lines=[],spikes=[],verdict=[],annual=[],singles=[];
  for(const [i,[,name]] of panelists.entries()){
   const take=(t,c)=>t.game[i][c?5:3],diff=t=>(take(t,true)-take(t,false))/30;
   const bounds=interval160(qs,diff);
   const summary=(v,c)=>{
    const gross=v.map(t=>take(t,c)),sum=sum57(gross),hi=Math.max(...gross),top=v[gross.indexOf(hi)],m=v.length;
    const win=v.filter(t=>t.game[i][c?4:2]);
    return {hit:win.length,unit:sum57(win.map(t=>t.pay))/m,roi:sum/(30*m),trim:m>1?(sum-hi)/(30*(m-1)):null,net:sum-3000*m,top,hi,ratio:sum?pct(100*hi/sum):'—'};
   };
   const base=summary(qs,false),cand=summary(qs,true);
   for(const [label,z] of [['対決',base],['候補',cand]]){
    const key=name+'・'+label;
    lines.push([key,n,z.hit,pct(z.unit),pct(z.roi),z.trim==null?'—':pct(z.trim),cash154(z.net)]);
    const dist=interval160(qs,t=>t.game[i][label==='対決'?2:4]?t.pay:0,100);
    const unit=gains154(qs.map(t=>t.game[i][label==='対決'?2:4]?t.pay:0));
    singles.push([key,unit[1],unit[2],unit[3],unit[4],dist?dist.map(pct).join(' 〜 '):'集計中']);
    spikes.push([key,z.hi?z.top.date+' '+z.top.name:'—',cash154(z.hi),z.ratio]);
   }
   let better=0;
   for(const [year,v] of years){
    const x=summary(v,false),y=summary(v,true);better+=+(y.roi>x.roi);
    annual.push([name,year,v.length,pct(x.roi),pct(y.roi),delta156(y.roi-x.roi)]);
   }
   const enough=bounds&&n>=(live?100:300)&&(live||years.length>=3);
   const ok=enough&&bounds[0]>0&&cand.trim>base.trim&&cand.hit>=base.hit&&better>years.length/2;
   verdict.push([name,qs.filter(t=>t.game[i][0]!==t.game[i][1]).length,delta156(cand.roi-base.roi),bounds?bounds.map(delta156).join(' 〜 '):'集計中',better+'/'+years.length,!enough?'集計中':ok?'再検証候補':'保留']);
  }
  experts='<p>各専門家が対決用と候補の印で同じレースに各3,000円を配分。単勝は◎に1,000円、総合は馬連・三連単を含みます。最高1戦除外は各行で最大の払戻・返還を得た1戦を除く総合回収率です。横にスクロールすると総合収支まで確認できます。</p>'+
   grid57(['専門家','戦数','◎勝利','単勝回収率','総合回収率','最高1戦除外','総合収支'],lines)+
   fold154('◎の単勝だけで比較',grid57(['専門家','的中','的中率','単勝回収率','最高1戦除外','回収率の95%区間'],singles)+'<p>開催日を単位に4,000回復元抽出した区間の目安です。30開催日未満は集計中と表示します。複数の候補を試した影響や将来の環境変化は含みません。</p>')+
   fold154('最大払戻のレースと影響度',grid57(['専門家','開催日・レース','最大払戻・返還','総額に占める割合'],spikes))+
   fold154('年度別の収支と候補印の採用判定',grid57(['専門家','◎変更','総合の差','差の98.75%区間','改善年','判定'],verdict)+
   '<p>差は候補から対決用を引いた値。開催日単位で4,000回復元抽出し、4人の比較を考慮した区間を表示します。30開催日未満は区間を出しません。'+(live?'実戦100戦':'3年以上かつ300戦')+'以上で、区間の下限が0を超え、過半数の年と最高1戦除外で改善し、◎勝利数も減らなければ再検証候補とします。自動採用はしません。</p>'+grid57(['専門家','年','戦数','対決','候補','回収率差'],annual));
 }
 return '<div class="box159 report160"><p class="info159"><b>'+a.length+'戦　'+a[0].date+' 〜 '+a.at(-1).date+'</b><br>'+(live?'2027年以降の発走前の固定予想だけを比較します。手入力の結果にラップと通過順位がないため、ペースや前崩れの判定は行いません。':'開催日前の重賞を使って再現した開発用の比較です。出馬表の一般競走は含みません。')+'</p>'+experts+
 fold154('専門家の意見が分かれたレースの単勝成績','<p>対決用の印で条件を判定し、表の対象馬に各100円とした場合の成績です。条件は重複します。※ 30戦未満は参考値です。</p>'+grid57(['条件','対象馬','戦数','的中','的中率','回収率','最高1戦除外'],special)+
 '<p>「Dだけが本命」はDの◎を他の3人が本命にしていない場合です。「能力下位」は指数順位が下半分、「展開」は基本の展開加重1位です。「4人全員が無印」は標準勝率1位に4人とも印を付けなかった場合です。少数例や高額払戻にご注意ください。</p>')+
 (live?'':fold154('ペース・先頭維持・前崩れの精度',paceReport160(a)))+'</div>';
}

const full160=x=>x==null?'—':pct(x*100);
const gap160=x=>x==null?'—':delta156(x*100);
const dep160=t=>t.span==null?'未判定':t.span<1?'低':t.span<3?'中':'高';
const spread160=t=>t.span==null?'—':dep160(t)+' '+t.span.toFixed(1)+'pt';
const labels160=['騎手全体','騎手 × 競馬場','騎手 × 芝ダート・距離帯','騎手 × 脚質','枠 × 競馬場・芝ダート・距離帯','枠 × 芝ダート・脚質','枠 × 芝ダート・頭数','馬場状態 × 芝ダート・脚質','回り × 芝ダート・脚質'];
function horse160(t,h){
 const k=t.trend,a=k.path,c=t.counts,b=t.pair;
 const plot=a.length?'<div class="trace160">'+a.map(([day,elo])=>'<div><strong>'+elo+'</strong><span><i style="height:'+clamp(50+(elo-1500)/4,3,100)+'%"></i></span><small>'+esc(day.slice(2).replaceAll('-','/'))+'</small></div>').join('')+'</div>':'<p>開催日前に照合できた重賞の対戦記録はありません。</p>';
 const names=['先行力','位置のばらつき','追い上げ','先行後の維持','異なる脚質で好走','重賞の末脚'];
 const vals=[full160(t.early),t.dev==null?'—':(t.dev*100).toFixed(1)+'pt',gap160(t.gain),full160(t.hold),t.multi==null?'—':t.multi?'あり':'未確認',t.kick==null?'—':t.kick.toFixed(1)+'点'];
 const profile=names.map((name,j)=>'<div><small>'+name+'</small><b>'+vals[j]+'</b><small>'+[t.n,t.n,c[0],c[1],c[2],c[3]][j]+'走</small></div>').join('');
 const cells=t.stats.map((z,i)=>[labels160[i],...(z?[z[0],pct(100*z[1]/z[0]),pct(100*z[2]/z[0]),delta156(100*(z[1]-z[2])/z[0]),pct(100*z[3]/z[0])]:[0,'—','—','—','—'])]);
 return '<div class="duo160"><section><h4>重賞の対戦評価　'+trends160[k.id]+'</h4>'+plot+'<p>古い順に最大5走のレース直後のElo（対戦評価）を表示します。金線は基準の1,500点です。3走未満は傾向を判定しません。</p></section><section><h4>脚質と位置取り　'+esc(t.role||'不明')+'</h4><div class="profile160">'+profile+'</div></section></div>'+
 '<h4>騎手と条件の相性</h4><p>'+esc(h.jockey||'騎手未確認')+'　'+esc(b.ref)+'との比較　'+esc(b.cont)+'<br>同じ馬との重賞完走 '+b.n+'走 ／ '+(b.n?b.w+'勝・3着内'+b.t+'回（'+percent57(b.t,b.n)+'）':'コンビの記録なし')+'　'+esc(zone160(h)||'枠不明')+'</p>'+
 grid57(['集計条件','出走','勝率','期待勝率','差','3着内率'],cells)+
 '<p>同じ条件だった過去の重賞出走を集計。勝率は1着同着を均等配分し、欠測値は「—」で示します。期待勝率は騎手を含めず、当時の出走馬の対戦評価から計算します。差には騎乗馬の特性なども影響するため、騎手や枠だけの効果とは限りません。</p>';
}
function show160(l,rows,flow,current=false){
 const f=l.pace,sorted=l.horses.slice().sort((x,y)=>x.number-y.number),find=n=>rows.find(h=>+h.number===n);
 const bib=t=>resultMetricCell(find(t.number),{key:'number'}).slice(4,-5)+esc(find(t.number).name);
 const pick=f?top155(f.prob):null;
 const pace=f?'<div class="pace160">'+[...paces155,'先頭維持','前崩れ'].map((k,i)=>'<div class="'+(i===pick?'best160':'')+'"><span>'+k+'</span><strong>'+full160([...f.prob,f.hold,f.collapse][i])+'</strong></div>').join('')+'</div>'+
 '<p><b>'+paces155[pick]+'の可能性が最も高い予想です。</b>　位置取りを確認できた馬は'+f.known+'／'+rows.length+'頭。'+(f.leaders.length?'逃げ候補は'+f.leaders.map(n=>n+'番').join('・')+'。'+(f.leaders.length>1?'複数の馬が先頭を争う可能性があります。':'単独で先頭に立つ可能性があります。'):'直近の通過記録から明確な逃げ候補を絞れません。')+'</p><p>先頭維持は全コーナーの記録で同じ馬が先頭にいること、前崩れは最初の位置が上位35%以内の馬が全て3着圏外になることです。先頭維持率は逃げ馬の勝率とは異なります。</p>':
 '<p>追加の展開予想は直線競走、または展開・通過順のデータ不足で対象外です。確認できる実績を表示します。</p>';
 const head=['馬番・馬名','能力推移','展開依存度','スロー','平均','ハイ','加重勝率','距離変化','脚質','騎手の勝率差'];
 const table=(headers,values)=>'<div class="table-wrap grid57 flowGrid155 table159 table160" tabindex="0" aria-label="'+headers[1]+'の全馬比較"><table><thead><tr>'+headers.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+sorted.map(x=>'<tr><td>'+bib(x)+'</td>'+values(x).map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 const summary=table(head,x=>{
  const runner=flow?.runners.find(v=>v.number===x.number),j=x.stats[0];
  return [x.trend.id?trends160[x.trend.id]:x.trend.path.length?'重賞'+x.trend.path.length+'走':'—',spread160(x),...(runner?runner.scenario.map(pct):['—','—','—']),x.mixed==null?'—':pct(x.mixed),x.delta==null?'—':x.delta>0?'延長':x.delta<0?'短縮':'同距離',x.role||'不明',j?delta156(100*(j[1]-j[2])/j[0]):'—'];
 });
 const test=table(['馬番・馬名','A 地力','B 適性','C 展開','D 穴'],x=>panelists.map(([id])=>l.marks[id][x.number]||'−'));
 return '<div class="box159 lab160"><h4>位置取りを加えた展開予想</h4>'+pace+'<span class="swipe159">馬名の右側を横にスクロールできます。</span>'+summary+
 '<p>能力推移は重賞3走未満なら走数のみを表示します。展開依存度はペース別勝率の最大差で、1ポイント未満は低、1以上3未満は中、3以上は高です。通過順2走未満は未判定です。加重勝率は上のペース確率で平均し、追加予想がないときは基本のペース確率を使います。</p>'+
 '<label>馬ごとの分析<select class="horse160">'+sorted.map(t=>'<option value="'+t.number+'">'+t.number+'　'+esc(find(t.number).name)+'</option>').join('')+'</select></label>'+
 (current?'<div id="liveHorse160"></div>':sorted.map((t,i)=>'<div data-run160="'+t.number+'" '+(i?'hidden':'')+'>'+horse160(t,find(t.number))+'</div>').join(''))+
 fold154('脚質・対戦評価・騎手の数値の読み方','<p>直近8走から通過順のある最大4走を取り、先頭なら100%、最後方なら0%として最初の位置を平均した値が先行力です。ばらつきはその標準偏差で、小さいほど位置が安定しています。距離変化は通過順を確認できた直近の対象走との比較です。</p><p>追い上げは最終コーナーからの順位上昇を頭数から1を引いた値で割った平均です。維持は最初の位置が上位35%以内のときにゴールでも上位35%以内だった割合。前と後ろの両方から3着以内に来たかは3走以上で判定します。末脚は重賞の上がり順位を100点満点に換算した平均です。</p><p>乗り替わりは出馬表の前走を優先し、内蔵重賞と比較した場合は「前回重賞」と表示します。再騎乗は同じコンビの過去の重賞記録がある場合です。記録がない場合に初騎乗とは断定しません。内枠は1〜3枠、中枠は4〜5枠、外枠は6〜8枠です。</p>')+
 fold154('専門家A〜Dの候補印を確認','<p>検証用の別案です。Aは対戦評価の推移、Bは騎手・枠・コース、Cは展開と位置の安定性、Dは復調と特定のペースでの好走に着目します。年間対決の印や利用者の印は変更しません。</p>'+test)+
 '<p>学習期限は'+l.through+'年末。対象レースは「開発APPENDIX」で対決用の印と候補印を比べられます。</p></div>';
}
document.addEventListener('change',e=>{
 if(!e.target.matches('.horse160')||e.target.closest('#body160'))return;
 e.target.closest('.lab160').querySelectorAll('[data-run160]').forEach(p=>p.hidden=p.dataset.run160!==e.target.value);
});
function display160(rows){
 const l=rows.lab160,root=$('body160'),old=root.querySelector('select')?.value;
 $('new160').hidden=!l;
 root.innerHTML=l?show160(l,rows,rows.flow155,true):'';
 if(!l)return;
 const sel=root.querySelector('select');
 if(old&&l.horses.some(t=>String(t.number)===old))sel.value=old;
 sel.onchange=()=>{
  const x=l.horses.find(t=>t.number===+sel.value);
  if(x)$('liveHorse160').innerHTML='<div data-run160="'+x.number+'">'+horse160(x,rows.find(h=>+h.number===x.number))+'</div>';
 };
 sel.onchange();
}
function saved160(h){return h.lab160?fold154('保存時の展開・成長度・騎手と候補印',show160(h.lab160,h.predictions,h.flow155)):''}


const weights162=[3,5,2,2.5,4,2,3];
// Score the same race card at a single cut-off. No prices, marks, payouts or current results.
const signalNames162=['相手と着差','条件の好転','展開への耐性','復調・伸び','末脚と着順','過去の地力','展開との相性'];
function upside162(past,r,pressure){
 const hist=past.slice(0,8),recent=hist[0];
 if(!recent)return Array(7).fill(null);
 const merit=x=>(x.fieldSize-x.rank)/(x.fieldSize-1);
 const near=x=>Number.isFinite(x.margin)&&x.distance?Math.exp(-Math.max(x.margin,0)*1600/x.distance):null;
 const fit=x=>.4*+(r.surface===x.surface)+.4*Math.exp(-Math.abs(x.distance-r.distance)/400)+.2*+(x.course===r.course);
 const evidence=hist.map(x=>{
  const gap=near(x),pct=merit(x),pos=turns160(x)[0],lap=x.lap155;
  const strength=x.elo158?.opp;
  const close=Number.isFinite(strength)&&gap!=null?gap*clamp((strength-1500)/60,0,1):null;
  const attack=pos>0&&lap?(pos/x.fieldSize<=.35&&lap.k===0||pos/x.fieldSize>=.65&&lap.k===2):null;
  const hold=attack?clamp((pct-.5)*2,0,1):null;
  const ability=gap==null?pct:.55*pct+.45*gap;
  const kick=Number.isFinite(x.section)?clamp(x.section/100-pct,0,1)*(gap??1):null;
  return {fit:fit(x),close,hold,ability,kick,k:lap?.k};
 });
 const first=evidence[0],prev=evidence.slice(1);
 const vals=(a,key)=>a.map(x=>x[key]).filter(Number.isFinite);
 const peak=a=>a.length?Math.max(...a):null;
 const delta=peak(prev.map(x=>Math.max(0,x.fit-first.fit)*x.ability));
 const strength=peak(vals(prev,'ability'));
 const rise=prev.length?first.ability-mean160(vals(prev.slice(0,2),'ability')):null;
 const restore=strength!=null&&prev.length>=2?Math.max(0,strength-prev[0].ability)*Math.max(0,rise):0;
 const lk=pressure==null?[]:hist.filter(x=>x.lap155?.k===pressure&&x.surface===r.surface);
 return [peak(vals(evidence.slice(0,4),'close')),delta,mean160(vals(evidence,'hold')),rise==null?null:clamp(rise+restore,-1,1),peak(vals(evidence.slice(0,2),'kick')),strength==null?null:Math.max(0,strength-first.ability)*strength,lk.length?mean160(lk.map(merit))-.5:null];
}
function reviewPair162(rows,r,idx,lab,replay){
 const history=rows.map(h=>records57(idx,r,h)),styles=history.map(p=>style160(p.slice(0,8)));
 const leaders=styles.filter(x=>x==='逃げ').length;
 const pace=styles.filter(Boolean).length*2<rows.length?null:leaders>=3?0:leaders<=1?2:1;
 const horses=rows.map((h,i)=>{
  const {suitability:b,upside:d}=h.factors.experts;
  let b1=lab?.horses.find(t=>t.number===+h.number)?.scores[1]??null;
  if(!lab&&Number.isFinite(b)){
   const o=history160(h,r,idx,replay),pair=combo160(h,o,replay);
   const z=keys160(r,h,o.role,rows.length).map((key,j)=>rate160(key?idx.book160?.get(key):null,j===0?50:35));
   b1=bounded(b+clamp(48*z[0]+22*sum57(z.slice(1,4))+28*sum57(z.slice(4))+9*(pair.t-.25*pair.n)/(pair.n+5),-6,6));
  }
  const v=upside162(history[i],r,pace);
  const plus=dot58(weights162,v.map(x=>x??0));
  const d1=Number.isFinite(d)?bounded(d+clamp(plus*Math.min(1,history[i].length/3),-4,9)):null;
  return {number:+h.number,b1,d1,v};
 });
 const mark=key=>expertMarksFromScores(horses.map(h=>({number:h.number,score:h[key]})));
 return {horses,b:mark('b1'),d:mark('d1')};
}
function inputs162(rows,flow,power,period,pair){
 const log=x=>Math.log(Math.max(1e-9,x)),val=x=>Number.isFinite(x)?(x-50)/20:0;
 return rows.map(h=>{
  const n=+h.number,i=period.nums.indexOf(n),m=h.factors.ml.comparison,base=log(h.win/100);
  const f=flow?.runners.find(x=>x.number===n),a=power.horses.find(x=>x.number===n);
  const s=pair.horses.find(x=>x.number===n);
  return [base,log(m[1][1]/100)-base,...[0,1,2,3,4].map(j=>log(period.ps[j][i])-base),val(a.score),f?log(f.exact/100)-base:0,val(h.factors.experts.ability),val(s.b1),val(h.factors.experts.pace),val(s.d1)];
 });
}
function calc162(x,year){
 const fit=stack162[year],avg=fit.s.map((s,i)=>sum57(x.map(row=>row[i]))/x.length);
 return soft157(x.map(row=>row[0]+dot58(fit.b,row.map((a,j)=>clamp((a-avg[j])/fit.s[j],-4,4)))));
}
function predict162(rows,r,idx,flow,power,period,lab,replay=false){
 if(!knownRaceDate(r.date)||rows.length<5||r.date<'2015')return null;
 const pair=reviewPair162(rows,r,idx,lab,replay),year=Math.min(+r.date.slice(0,4)-1,2026);
 const result={edition:'S1',...pair,year,p:null};
 if(!period||!power||!stack162[year]||stack162[year].end>=r.date)return result;
 const x=inputs162(rows,flow,power,period,pair);
 if(x.every(row=>row.every(Number.isFinite)))result.p=calc162(x,year);
 return result;
}
function valid162(h){
 const a=h.lab162;
 if(a==null)return true;
 const rows=h.predictions,nums=rows.map(x=>+x.number);
 if(!knownRaceDate(h.race.date)||h.race.date<'2015'||a.edition!=='S1'||a.year!==Math.min(2026,+h.race.date.slice(0,4)-1)||!Array.isArray(a.horses)||a.horses.length!==rows.length||rows.length<5||new Set(nums).size!==nums.length)return false;
 if(!a.horses.every((x,i)=>x&&x.number===nums[i]&&[x.b1,x.d1].every(z=>z===null||Number.isFinite(z)&&z>=0&&z<=100)&&Array.isArray(x.v)&&x.v.length===7&&x.v.every(v=>v===null||Number.isFinite(v)&&Math.abs(v)<=1.001)))return false;
 for(const k of ['b','d']){
  if(!a[k]||Object.keys(a[k]).length!==rows.length)return false;
  const marks=expertMarksFromScores(a.horses.map(x=>({number:x.number,score:x[k+'1']})));
  if(!nums.every(n=>marks[n]===a[k][n]))return false;
 }
 if(a.year<2023)return a.p===null;
 return !!h.lab161&&!!h.lab158&&Array.isArray(a.p)&&a.p.length===nums.length&&a.p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&Math.abs(sum57(a.p)-1)<1e-7;
}
function markTop162(m){return +Object.keys(m).find(k=>m[k]==='◎')}
function winner162(a){
 const top=a.p?Math.max(...a.p):null;
 return a.p?Math.min(...a.horses.filter((h,i)=>a.p[i]===top).map(h=>h.number)):null;
}
function paper162(title,lines,rows){
 const cells=lines.map(line=>{
  const n=parseInt(line[0]),h=rows.find(r=>+r.number===n);
  const bib='<span class="bib162"><span class="horse-number-bib '+(JRA_FRAME_CLASS[Number(h.gate)]||'frame-none')+'">'+n+'</span>'+esc(h.name)+'</span>';
  return '<tr><td>'+bib+'</td>'+line.slice(1).map(v=>{
   const k=['◎','○','▲','△'].indexOf(v);
   return '<td>'+(k<0?esc(v):'<span class="pick162" style="--tbg:var(--pick'+k+'-bg);--tfg:var(--pick'+k+'-fg)">'+symbol512(v)+'<span class="markText512">'+esc(v)+'</span></span>')+'</td>';
  }).join('')+'</tr>';
 });
 return '<div class="table-wrap grid57 paper162"><table><thead><tr>'+title.map(x=>'<th scope="col">'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+cells.join('')+'</tbody></table></div>';
}
function display162(a,rows){
 const lookup=n=>{const x=rows.find(h=>+h.number===n);return n+' '+(x?.name||'')};
 const fmtN=n=>esc(lookup(n));
 const db=markTop162(a.d),bb=markTop162(a.b),ws=winner162(a);
 const main=a.horses.map((v,i)=>[lookup(v.number),...(a.p?[a.p[i],rows[i].win/100]:[]),a.b[v.number]||'-',a.d[v.number]||'-',v.d1==null?'—':v.d1.toFixed(1)]);
 main.sort((x,y)=>a.p?y[1]-x[1]||parseInt(x[0])-parseInt(y[0]):parseInt(x[0])-parseInt(y[0]));
 const title=['馬番・馬名',...(a.p?['スタッキング','標準']:[]),'B 補正','D 巻き返し','D 評価点'];
 const score=v=>v==null?'—':v>0?'+'+v.toFixed(1):v.toFixed(1);
 const signals=a.horses.map(x=>[lookup(x.number),...x.v.map((z,i)=>score(z==null?null:z*weights162[i]))]);
 return '<div class="lab161 pro162"><div class="tiles162">'+(a.p?tile162('スタッキング・勝率1位',fmtN(ws),(100*Math.max(...a.p)).toFixed(1)+'%'):'')+tile162('専門家B・補正候補',fmtN(bb),'◎ 本命')+tile162('専門家D・巻き返し候補',fmtN(db),'◎ 本命')+'</div>'+
 '<p>'+(a.p?'スタッキングは'+a.year+'年末までの'+stack162[a.year].n+'戦で学習した比較用の勝率です。':'この年はスタッキングの学習に必要な過年度の予想がありません。')+' 予想対決の印や購入内容は変わりません。</p>'+
 paper162(title,main.map(row=>row.map((x,i)=>a.p&&(i===1||i===2)?(100*x).toFixed(1)+'%':x)),rows)+
 fold154('専門家Dが注目した材料','<p>直近8走までの平地重賞を使い、巻き返しの材料を評価します。各項目の点数を合計し、参照できた重賞が1走なら3分の1、2走なら3分の2に調整します。補正幅を−4〜＋9点に収めて専門家Dの評価点に加えます。材料のない項目は「—」です。</p>'+grid57(['馬番・馬名',...signalNames162],signals))+'</div>';
}
function event162(a,rows,experts,winner,pay,date,number){
 if(!a||!(pay>0))return null;
 const nums=rows.map(h=>+h.number),i=nums.indexOf(+winner);
 if(i<0)return null;
 const m=[experts.experts.suitability.marks,a.b,experts.experts.upside.marks,a.d];
 const tips=m.map(markTop162),loss=[],bs=[];
 if(a.p){
  const probs=[...names58.map((_,j)=>rows.map(h=>h.factors.ml.comparison[j][1]/100)),a.p];
  for(const p of probs){
   tips.push(tip161({nums},p));loss.push(-Math.log(Math.max(1e-15,p[i])));bs.push(sum57(p.map((x,k)=>(x-+(k===i))**2)));
  }
 }
 return {date,number,n:rows.length,tips,loss,bs,out:tips.map(n=>n===+winner?pay:0)};
}

const names162=['B 現行','B 補正','D 現行','D 巻き返し','標準','勾配ブースティング','統合モデル','順位学習','条件別補正','スタッキング'];
const tile162=(k,v,desc)=>'<div><span>'+k+'</span><b>'+v+'</b><small>'+desc+'</small></div>';
const pc162=x=>x.toFixed(1)+'%';
const dp162=x=>(x>0?'+':'')+x.toFixed(1);
function ci162(values,delta=false){
 const n=values.length;
 if(n<20||!values.some(x=>x!==values[0]))return '判定保留';
 let seed=71621;
 const means=new Float64Array(2000);
 for(let i=0;i<means.length;i++){
  let s=0;
  for(let j=0;j<n;j++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   s+=values[Math.floor(seed*n/4294967296)];
  }
  means[i]=s/n;
 }
 means.sort();const fmt=delta?dp162:pc162;
 return fmt(means[50])+'〜'+fmt(means[1949]);
}
function metric162(a,k){
 const payouts=a.map(x=>x.out[k]),hits=payouts.filter(x=>x>0).sort((x,y)=>y-x);
 const n=a.length,total=sum57(payouts),w=hits.length;
 let streak=0,longest=0,equity=100*n,peak=equity,dd=0;
 for(const y of payouts){
  streak=y?0:streak+1;longest=Math.max(longest,streak);
  equity+=y-100;peak=Math.max(peak,equity);dd=Math.max(dd,100*(peak-equity)/peak);
 }
 const tail=[1,3,5].map(c=>w>=c&&n>c?pc162((total-sum57(hits.slice(0,c)))/(n-c)):'—');
 const ll=k>=4?sum57(a.map(x=>x.loss[k-4]))/n:null,brier=k>=4?sum57(a.map(x=>x.bs[k-4]))/sum57(a.map(x=>x.n)):null;
 return {k,name:names162[k],n,w,rate:100*w/n,roi:total/n,ci:ci162(payouts),tail,longest,dd,ll,brier};
}
function paired162(a,i,j){
 const change=a.filter(x=>x.tips[i]!==x.tips[j]),diff=a.map(x=>x.out[j]-x.out[i]),avg=sum57(diff)/a.length;
 const n=k=>change.filter(x=>x.out[k]>0).length;
 return [names162[j],change.length,n(i),n(j),dp162(avg),ci162(diff,true)];
}
function risk162(list){
 return grid57(['方式','回収率','95%区間','上位1件除外','3件除外','5件除外','最長連敗','最大下落率'],list.map(m=>[m.name,pc162(m.roi),m.ci,...m.tail,m.longest+'戦',pc162(m.dd)]));
}
function year162(a,keys){
 const years=[...new Set(a.map(x=>x.date.slice(0,4)))].sort();
 return grid57(['年','戦数',...keys.map(k=>names162[k])],years.map(y=>{
  const rs=a.filter(x=>x.date.startsWith(y));
  return [y,rs.length,...keys.map(k=>pc162(sum57(rs.map(x=>x.out[k]))/rs.length))];
 }));
}
function contrast162(a,ks){
 return grid57(['候補','本命変更','現行的中','候補的中','回収率差','差の95%区間'],ks.map(([i,j])=>paired162(a,i,j)))+
 '<p class="hint">的中数は本命が変わったレースだけを集計します。回収率差は全対象戦での候補と現行の差（ポイント）です。区間が0を含む場合、優劣は保留します。</p>';
}
function experts162(a,early=false){
 const list=[0,1,2,3].map(k=>metric162(a,k));
 const info=early?'学習済みモデルがない時期は、ルール評価を基準に同じ補正を再現しました。以降のモデルとの合算はしません。':'専門家Bは騎手・コンビ・枠・馬場・コースの補正、専門家Dは巻き返しの評価を比較します。';
 return fold154((early?'ルール評価での追加検証':'専門家B・Dの本命を比較')+'（'+a.length.toLocaleString()+'戦）',
 '<p>'+a[0].date+' 〜 '+a.at(-1).date+'　'+info+'</p>'+
 grid57(['方式','的中数','的中率','回収率','収支'],list.map(m=>[m.name,m.w,pc162(m.rate),pc162(m.roi),Math.round((m.roi-100)*a.length).toLocaleString()+'円']))+
 '<h4>本命の入れ替えと収支の差</h4>'+contrast162(a,[[0,1],[2,3]])+
 '<h4>年度別の単勝回収率</h4>'+year162(a,[0,1,2,3])+
 '<h4>高額的中の影響と連敗</h4>'+risk162(list));
}
function digest162(a,live){
 const ks=[4,5,6,7,8,9],list=ks.map(k=>metric162(a,k));
 const best=(key,high=false)=>{
  const v=(high?Math.max:Math.min)(...list.map(x=>x[key])),ls=list.filter(x=>Math.abs(x[key]-v)<1e-10);
  return [ls.length===1?ls[0].name:ls.length+'方式同率',key==='ll'?v.toFixed(4):pc162(v)];
 };
 const n=a.length;
 const cards=[['的中率が最高',...best('rate',true)],['回収率が最高',...best('roi',true)],['対数損失が最小',...best('ll')],['最大下落率が最小',...best('dd')]];
 return '<div class="head162"><b>勝率モデルの比較</b><span>共通 '+n+'戦</span></div>'+
 '<p>'+a[0].date+' 〜 '+a.at(-1).date+'　延べ'+sum57(a.map(x=>x.n)).toLocaleString()+'頭。標準を含む6方式で同じレースを比較します。</p>'+
 (n<20?'<p>少数のため首位の表示は20戦からです。</p>':'<div class="tiles162">'+cards.map(([label,name,v])=>tile162(label,v,name)).join('')+'</div>')+
 '<p class="hint">正式採用は標準（条件付きロジット）です。スタッキングは検証候補です。'+(live?'発走前に保存した勝率だけを使います。':'スタッキングの比較は2024年以降です。2023年は初回の学習に使っています。')+'</p>'+
 fold154('6方式の成績と年度別の回収率',grid57(['方式','的中数','的中率','回収率','対数損失','ブライアスコア'],list.map(m=>[m.name,m.w,pc162(m.rate),pc162(m.roi),m.ll.toFixed(4),m.brier.toFixed(5)]))+
 '<p>対数損失は勝ち馬に与えた確率、ブライアスコアは全頭の勝率と実績のずれを評価します。ともに小さいほど良好です。統合モデルは標準と勾配ブースティングの組み合わせです。</p>'+year162(a,ks))+
 fold154('高額的中の影響・最大下落率と標準との差',risk162(list)+'<h4>標準と比べた回収率差</h4>'+contrast162(a,ks.slice(1).map(k=>[4,k])));
}
function report162(input,live=false){
 const rows=input.filter(Boolean).sort((a,b)=>a.date.localeCompare(b.date)||a.number-b.number);
 if(!rows.length)return live?'<p>対象の予想に着順と払戻金を登録すると、ここに実戦成績が表示されます。</p>':'';
 const aa=rows.filter(x=>x.loss.length),modern=rows.filter(x=>x.date>='2023'),early=rows.filter(x=>x.date<'2023');
 return '<section class="pro162 lab161">'+(aa.length?digest162(aa,live):'<h4>専門家の候補を検証</h4>')+
 '<p class="hint">勝率1位または◎の単勝を毎回100円ずつ集計します。専門家の候補は年間対決に加算しません。</p>'+
 (modern.length?experts162(modern):'')+(early.length?experts162(early,true):'')+
 fold154('比較の読み方と採用基準','<p>上位除外は、各方式で払戻額の大きい的中を指定件数だけ購入分ごと外した回収率です。的中数が不足するときは「—」と表示します。最長連敗は連続で外した回数です。最大下落率は対象戦数×100円から始め、残高のそれまでの最大値から何％減ったかを示します。同日はレース番号順で、同番号は記録順です。</p><p>95%区間はレース単位で2,000回復元抽出した推定です。方式間の差は同じレースを対にして抽出します。20戦未満や全件同じ値の場合は判定を保留します。年度間の偏りや多数の比較を考慮した区間ではありません。</p><p>過去の成績は候補の設計にも使っています。2027年以降の実戦100戦を最初の見直し時点とし、現行との差や高額的中への依存、年度別の安定性を確認します。候補への自動切替は行いません。</p>')+'</section>';
}

let scoreMemo601=null;
function scores(){
 const r=raceInfo();if(!horses.length){scoreMemo601=null;return []}
 const signature=JSON.stringify([r,horses.map(({mark,...h})=>h),raceResults.filter(x=>x.race?.date<r.date&&x.complete),history.length]);
 if(scoreMemo601?.signature===signature&&scoreMemo601.source===graded){
  const result=scoreMemo601.rows;
  result.forEach(h=>{h.mark=horses.find(x=>x.number===h.number)?.mark||''});return result
 }
 const rows=predict615(predict614(predict613(predict609(predict612(predict608(predict605(calculate601(r),r),r),r),r),r),r),r);
 if(typeof predict730==='function')predict730(rows,r);
 scoreMemo601={signature,source:graded,rows};return rows;
}
function calculate601(r){
 const idx=liveIndex57(r.date,isOpen60(r.grade)),rows=field57(horses,r,idx);if(isOpen60(r.grade))return power603(scores60(rows,r,idx),r);const data=compare58(rows,r,idx)?.[0]||rows;data.flow155=forecast155(data,r,idx);data.lab157=predict157(data,r,idx,data.flow155);active158(data,r,idx);data.lab159=predict159(data,r,idx,data.lab158,data.flow155);data.lab160=predict160(data,r,idx,data.flow155);data.lab161=candidate161(data,r);
 data.lab162=predict162(data,r,idx,data.flow155,data.lab158,data.lab161,data.lab160);
 return power603(data,r);

}
function predictionMode58(date){if(isOpen60(raceInfo().grade))return date>='2023'&&horses.length>=5?'6.0.2 '+(scores().recent602?.alpha>0?'動的統合':'内蔵成績')+' 条件付きロジット（'+Math.min(2026,+date.slice(0,4)-1)+'年まで学習）':'ルール評価';const m=era58(date);return m?MODEL_VERSION+'（'+m.year+'年まで学習）':'ルール評価'}
// Only the comparison table is sorted. Keep the original probabilities and prediction order.
const order511={column:1,ascending:false};
function renderComparison511(rows){
 const host=$('ml58Columns');
 const labels=rows.open60?['馬番・馬名','重賞','＋L','内蔵全区分','近走連携','共通特徴','動的統合']:['馬番・馬名','標準','勾配ブースティング','統合','順位学習','条件別補正'];
 const extra=rows.lab162?.p,blood=rows.blood613?.applied;
 if(extra)labels.push('スタッキング');if(blood)labels.push('AI本予想（血統反映）');
 host.classList.toggle('has162',!!extra);
 if(order511.column>=labels.length){order511.column=1;order511.ascending=false}
 const data=rows.map((h,i)=>({name:h.name,values:[Number(h.number),...(h.factors.open60?[...h.factors.open60,h.factors.recent601?.probability??h.factors.open60[2],h.factors.recent602?.robust??h.factors.open60[2],h.factors.blood613?.baseWin??h.win]:h.factors.ml.comparison.map(x=>x[1])),...(extra?[extra[i]*100]:[]),...(blood?[h.win]:[])]}));
 host.innerHTML=grid57(labels,[]);
 const table=host.querySelector('table'),head=Array.from(table.tHead.rows[0].cells);
 table.setAttribute('aria-label','モデル別の勝率。列見出しで並び替え');
 function draw(){
  const {column,ascending}=order511;
  data.sort((a,b)=>(ascending?1:-1)*(a.values[column]-b.values[column])||a.values[0]-b.values[0]);
  head.forEach((th,j)=>{
   const active=j===column,button=th.firstElementChild;
   const nextAsc=active?!ascending:j===0;
   if(active)th.setAttribute('aria-sort',ascending?'ascending':'descending');
   else th.removeAttribute('aria-sort');
   button.lastElementChild.textContent=active?(ascending?'↑':'↓'):'↕';
   button.title=(j===0?'馬番':labels[j]+'の勝率')+'を'+(nextAsc?'昇順':'降順')+'に並び替え';
   button.setAttribute('aria-label',button.title);
  });
  table.tBodies[0].innerHTML=data.map(({name,values})=>'<tr><td>'+values[0]+' '+esc(name)+'</td>'+values.slice(1).map(x=>'<td>'+pct(x)+'</td>').join('')+'</tr>').join('');
  table.parentElement.scrollTop=0;
 }
 head.forEach((th,j)=>{
  th.scope='col';
  const button=document.createElement('button');
  button.type='button';
  button.innerHTML='<span>'+labels[j]+'</span><b aria-hidden="true"></b>';
  button.onclick=()=>{
   order511.ascending=j===order511.column?!order511.ascending:j===0;
   order511.column=j;
   draw();
  };
  th.replaceChildren(button);
 });
 draw();
}

function panel58(rows){
 $('new162').hidden=!rows.lab162;
 $('body162').innerHTML=rows.lab162?display162(rows.lab162,rows):'';
 $('new161').hidden=!rows.lab161;
 $('body161').innerHTML=rows.lab161?describe161(rows.lab161,rows):'';
 display160(rows);
 display159(rows);
 display158(rows);
 display157(rows);
 draw155(rows);
 const m=rows[0]?.factors?.ml;
 raceRead153(rows);


 $('standard60').hidden=!!rows.open60;$('openModel60').hidden=!rows.open60;
 const op=isOpen60(raceInfo().grade);
 $('openNote60').hidden=!op;
 if(op)$('openNote60').textContent=(raceInfo().grade==='L'?'L　リステッド':'OP　オープン特別')+'　｜　'+(rows.open60?(rows.recent602?.alpha>0?'動的統合モデル':'内蔵成績モデル')+'（'+rows.open60+'年まで学習）｜ PDF近走 '+(rows.recent602?.count||0)+'/'+rows.length+'頭・'+(rows.recent602?.dated||0)+'走 ／ 内蔵成績 '+rows.cover60+'/'+rows.length+'頭。共通特徴の統合比率 '+pct((rows.recent602?.alpha||0)*100)+'。':'過去の成績と適性によるルール評価');

 $('ml58Table').hidden=!(m||rows.open60);
 if(m||rows.open60)renderComparison511(rows);
 else $('ml58Columns').replaceChildren();


 $('odds58Panel').hidden=!rows.length||!raceInfo().name;
 const root=$('odds58Rows');
 root.innerHTML=rows.slice().sort((a,b)=>a.number-b.number).map(h=>'<div class="odds58Row"><b>'+Number(h.number)+' '+esc(h.name)+'</b><span>'+pct(h.win)+'</span><input inputmode="decimal" type="number" min="1" max="9999" step="0.1" aria-label="'+esc(h.name)+'の参考単勝オッズ" data-no="'+Number(h.number)+'" placeholder="倍率" value="'+esc(h.reference58??'')+'"><output>—</output></div>').join('');
 for(const input of root.querySelectorAll('input')){
  const row=rows.find(h=>h.number==input.dataset.no),item=horses.find(h=>h.number==input.dataset.no);
  function update(){const v=Number(input.value),valid=v>=1&&v<=9999;input.nextElementSibling.textContent=valid?pct(row.win*v):'—';input.setAttribute('aria-invalid',String(!!input.value&&!valid));return valid?v:null}
  update();input.oninput=()=>{item.reference58=update();item.refTime58=item.reference58?new Date().toISOString():null};input.onchange=()=>{if(!update())input.value='';save()};
 }
 $('odds58Reset').onclick=()=>{for(const h of horses){h.reference58=null;h.refTime58=null}panel58(scores());save()};
}









function generateExpertPredictions(data=scores()){
 const result={version:data.performance701?.adoptedA?'M701 専門家A〜D':EXPERT_VERSION,participants:5,generatedAt:new Date().toISOString(),experts:{}};
 for(const [id,name,field] of panelists){
  const rows=data.map(({number,factors:f})=>({number,score:id==='ability'&&data.performance701?.adoptedA?f.m701.scores[0]:f.experts[id],n:f.dataN+f.older}));
  result.experts[id]={name,field,marks:expertMarksFromScores(rows),scores:Object.fromEntries(rows.map(({number,score,n})=>[number,{score,n,confidence:score===null?'評価材料不足':n<3?'少数':'通常'}]))};
 }
 return result;
}
const horseInfoColumns=[{key:'sex',label:'性別'},{key:'age',label:'年齢'},{key:'jockey',label:'騎手'},{key:'weight',label:'斤量'}];
const lastRunColumns=[{key:'lastRaceName',label:'前走レース名'},{key:'lastRaceRank',label:'前走着順'}];
function lastRunDisplay(h){
 const cutoff=raceInfo().date;
 const fromPDF=Array.isArray(h.entryPastRuns);
 const runs=fromPDF?h.entryPastRuns:(Array.isArray(h.pastRuns)?h.pastRuns:[]);
 const eligible=r=>r&&(!cutoff||!r.date||knownRaceDate(r.date)&&r.date<cutoff);
 const run=fromPDF?runs.find(r=>Number(r.entrySlot)===1&&eligible(r)):runs.find(eligible);
 if(!run)return {name:'—',rank:!fromPDF&&!runs.length&&Number(h.last)>0?Number(h.last)+'着':'—'};
 const name=String(run.raceName||run.name||'').trim();
 return {name:name&&name!=='ラス'?name:'—',rank:Number(run.rank)>0?Number(run.rank)+'着':String(run.status||'—')};
}
function resultColumnSpec(tab){
 const rankLabel=tab==='place'?'複勝圏内順位':tab==='ability'?'競走能力順位':'勝ち切り順位';
 const identity=[{key:'gate',label:'枠番'},{key:'number',label:'馬番'},{key:'name',label:'馬名'},{key:'rank',label:rankLabel}];
 const metrics=[
  {key:'win',label:'勝率',unit:'percent',_highlight:true},
  {key:'place',label:'複勝圏内率',unit:'percent',_highlight:true},
  {key:'abilityScore',label:'競走能力スコア',unit:'score',_highlight:true}
 ];
 const details=[...horseInfoColumns,...lastRunColumns];
 const captions={win:'1着になる確率。全頭の合計は100%です。',place:'3着以内に入る確率。3頭以上では合計300%です。',ability:'近走・適性・実績の評価（100点満点）です。'};
 const selected=tab==='place'?'place':tab==='ability'?'ability':'win';
 return {columns:[...identity,...metrics,...details],selected,caption:captions[selected]};
}
function resultMetricText(h,col){const v=Number(h[col.key]);if(col.key==='rank')return String(h.__rank??'—');if(col.key==='gate'||col.key==='number')return h[col.key]==null||h[col.key]===''?'—':String(h[col.key]);if(col.key==='name')return esc(h.name||'馬名未取得');if(col.key==='lastRaceName'||col.key==='lastRaceRank'){const last=lastRunDisplay(h);return esc(col.key==='lastRaceName'?last.name:last.rank);}if(col.key==='sex')return esc(h.sex||'—');if(col.key==='age')return h.age==null||h.age===''?'—':esc(String(h.age));if(col.key==='jockey')return esc(h.jockey&&String(h.jockey).trim()?String(h.jockey).trim():'未入力');if(col.key==='weight')return h.weight==null||h.weight===''||!Number.isFinite(Number(h.weight))?'—':`${fmt(h.weight,1)}kg`;if(col.unit==='percent')return Number.isFinite(v)?pct(v):'—';if(col.unit==='score')return Number.isFinite(v)?`${fmt(v,1)}点`:'—';return '—';}
function resultMetricWidth(h,col){const v=Number(h[col.key]);return Number.isFinite(v)?clamp(v,0,100):0;}
function jraFrameNumber(horseNumber,runnerCount){
 const n=Math.max(0,Math.floor(Number(runnerCount)||0)),num=Math.floor(Number(horseNumber)||0);
 if(n<1||num<1||num>n)return null;
 const counts=Array(8).fill(0);
 if(n<=8){for(let i=0;i<n;i++)counts[i]=1;}
 else{
  counts[0]=1;
  const remaining=n-1,base=Math.floor(remaining/7),extra=remaining%7;
  for(let i=1;i<8;i++)counts[i]=base;
  for(let i=0;i<extra;i++)counts[7-i]++;
 }
 let end=0;for(let i=0;i<8;i++){end+=counts[i];if(num<=end)return i+1;}
 return null;
}
const JRA_FRAME_CLASS={1:'frame-white',2:'frame-black',3:'frame-red',4:'frame-blue',5:'frame-yellow',6:'frame-green',7:'frame-orange',8:'frame-pink'};
function resultMetricCell(h,col){if(col.key==='gate'){
 const frame=Number(h.gate),valid=Number.isInteger(frame)&&frame>=1&&frame<=8,cls=valid?(JRA_FRAME_CLASS[frame]||'frame-none'):'frame-none';
 return `<td><span class="gate-bib ${cls}">${valid?frame:'—'}</span></td>`;
 }if(col.key==='number'){
 const importedFrame=Number(h.gate),frame=Number.isInteger(importedFrame)&&importedFrame>=1&&importedFrame<=8?importedFrame:null,cls=frame?(JRA_FRAME_CLASS[frame]||'frame-none'):'frame-none';
 const label=h.number==null||h.number===''?'—':String(h.number);
 return `<td><span class="horse-number-bib ${cls}">${esc(label)}</span></td>`;
 }const text=resultMetricText(h,col);if(col._highlight)return `<td class="metric-highlight metric-${col.key}"><span class="metric-value">${text}</span><div class="metric-track"><i style="width:${resultMetricWidth(h,col)}%"></i></div></td>`;return `<td class="${col.key==='rank'?'rank-column':(['gate','number','weight','lastRaceRank'].includes(col.key)?'num':col.key==='lastRaceName'?'last-race-name':'')}">${text}</td>`;}
function expertMarksFromScores(items){
 const out={},sorted=[...items].sort((a,b)=>{
  const av=Number.isFinite(a.score)?a.score:-Infinity,bv=Number.isFinite(b.score)?b.score:-Infinity;
  if(bv!==av)return bv-av;
  return Number(a.number)-Number(b.number);
 });
 // ◎・○・▲は必ず各1頭。データ不足馬が上位枠に入る場合は信頼性を明示する。
 sorted.forEach((x,i)=>{out[String(x.number)]=i===0?'◎':i===1?'○':i===2?'▲':(i<6&&Number.isFinite(x.score)&&x.score>=50?'△':'');});
 return out;
}

function symbol512(mark){
 const circle='<circle cx="12" cy="12" r="9.6"/>';
 const shapes={'◎':circle+'<circle cx="12" cy="12" r="5.1"/>','○':circle,
  '▲':'<path fill="currentColor" d="M12 2.5 22 21H2Z"/>','△':'<path d="M12 2.5 22 21H2Z"/>'};
 if(!Object.hasOwn(shapes,mark))return esc(mark||'-');
 return '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="'+(mark==='○'?2.8:2.25)+'">'+shapes[mark]+'</svg>';
}
function validateUserPredictionMarks(showMessage=true){const counts={'◎':0,'○':0,'▲':0,'△':0};horses.forEach(h=>{if(Object.prototype.hasOwnProperty.call(counts,h.mark))counts[h.mark]++;});const duplicate=requiredPredictionMarks.find(m=>counts[m]>1),missing=requiredPredictionMarks.find(m=>counts[m]!==1),tooMany=counts['△']>3;if(duplicate||tooMany){if(showMessage)alert(duplicate?`${duplicate}は1頭だけ選択できます。`:'△は最大3頭までです。');return false;}if(missing){if(showMessage)alert(`利用者の予想印は◎・○・▲をそれぞれ1頭ずつ設定してください。現在の${missing}は${counts[missing]}頭です。`);return false;}return true;}

function renderExpertPanel(data){
 const root=$('expertPredictionTable');if(!root)return;
 if(!horses.length){root.innerHTML='<div class="empty">出馬表を取り込むと予想対決が表示されます。</div>';return;}
 const ep=generateExpertPredictions(data),rows=[...horses].sort((a,b)=>Number(a.number)-Number(b.number));
 const ids=panelists.map(x=>x[0]),details=[...horseInfoColumns,...lastRunColumns];
 const pick=(m,label)=>'<td data-label="'+esc(label)+'" class="expert-pick-cell'+(m?'':' noPick')+'">'+(m?'<span class="expert-mark" data-mark="'+esc(m)+'">'+symbol512(m)+'<span class="markText512">'+esc(m)+'</span></span>':'-')+'</td>';
 const detailHeaders=details.map(c=>`<th scope="col" class="expert-detail expert-${c.key}">${esc(c.label)}</th>`).join('');
 root.innerHTML=`<table class="expert-table"><thead><tr><th scope="col" class="expert-num">馬番</th><th scope="col" class="expert-name">馬名</th>${['A','B','C','D'].map(x=>`<th scope="col" class="expert-pick-col"><span>専門家</span><span>${x}</span></th>`).join('')}<th scope="col" class="expert-pick-col"><span>利用者</span><span>予想</span></th>${detailHeaders}</tr></thead><tbody>${rows.map(h=>{
  const frame=Number(h.gate),frameClass=Number.isInteger(frame)&&frame>=1&&frame<=8?(JRA_FRAME_CLASS[frame]||'frame-none'):'frame-none';
  const cells=ids.map((id,i)=>pick(ep.experts[id].marks[String(h.number)]||'','専門家'+['A','B','C','D'][i])).join('');
  const extra=details.map(c=>`<td data-label="${esc(c.label)}" class="expert-detail expert-${c.key}">${resultMetricText(h,c)}</td>`).join('');
  return `<tr><td class="expert-num"><span class="horse-number-bib ${frameClass}">${esc(String(h.number))}</span></td><td class="expert-name">${esc(h.name)}</td>${cells}${pick(h.mark,'利用者')}${extra}</tr>`;
 }).join('')}</tbody></table>`;
}
const percent57=(n,d)=>d?pct(100*n/d):'—', metric57=n=>Number.isFinite(n)?fmt(n,1):'—';
function grid57(head,lines){
 return '<div class="table-wrap grid57"><table><thead><tr>'+head.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+lines.map(row=>'<tr>'+row.map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function explain57(rows){
 const root=$('why57');root.hidden=!rows.length;
 const prev=$('horse57').value;
 $('horse57').innerHTML=rows.map(x=>'<option value="'+Number(x.number)+'">'+Number(x.number)+'　'+esc(x.name)+'</option>').join('');
 if(rows.some(x=>String(x.number)===prev))$('horse57').value=prev;
 function show(){
  const row=rows.find(x=>x.number==$('horse57').value);if(!row)return;
  const f=row.factors,d=f.d;
  const lines=[['競走能力',row.abilityScore],['勝ち切り',f.winScore],['複勝圏内',f.placeScore],...panelists.map(([id,name])=>[name,id==='ability'&&rows.performance701?.adoptedA?f.m701.scores[0]:f.experts[id]])];
  $('facts57').innerHTML='<p class="hint">直近 '+f.dataN+'走（レース照合 '+f.matched+'走）・直近以外のレース '+f.older+'走。'+(f.keys.length?'出馬表と内蔵記録の重複は除いています。':'内蔵記録と照合できたレースはありません。')+'</p>'+
   grid57(['評価項目','評価点'],lines.filter((_,i)=>i===0||i>=3).map(([name,v])=>[name,metric57(v)]));
  $('factors155').innerHTML=why158(rows,row)+factors155(row,rows.flow155);





 }
 $('horse57').onchange=show;show();
}
function showHistory57(){
 const sel=$('saved57'),dev=$('savedDevSelect606'),prev=sel.value,dp=dev.value;
 $('past57').hidden=!history.length;
 const opts=history.map((h,i)=>'<option value="'+i+'">'+esc((h.race.date||'')+' '+(h.race.name||'サンプル')+' ・ '+new Date(h.recordedAt).toLocaleString('ja-JP'))+'</option>').reverse().join('');
 for(const [s,old] of [[sel,prev],[dev,dp]]){s.innerHTML=opts;if(old!==''&&history[+old]&&s.dataset.count==history.length)s.value=old;s.dataset.count=history.length;}
 function basic(h,technical=false){
  const f=h.fourParty;
  return grid57(['馬番・馬名','A','B','C','D','利用者','勝率','複勝圏内率','能力',...(technical?['参照レース数','参考オッズ']:[])],h.predictions.map(x=>[x.number+' '+x.name,...panelists.map(([id])=>f?.experts?.[id]||x.expertMarks?.[id]!=null?x.expertMarks?.[id]||f?.experts?.[id]?.marks?.[x.number]||'-':'未実施'),x.userMark||'-',pct(x.win),pct(x.place),metric57(x.abilityScore),...(technical?[x.factors?.keys?.length??'—',x.reference58??'—']:[])]));
 }
 sel.onchange=()=>{const h=history[+sel.value];$('savedMarks57').innerHTML=h?'<p class="hint">固定保存時の印と予想です。後から変更されません。</p>'+basic(h):''};
 dev.onchange=()=>{const h=history[+dev.value];$('savedDevBody606').innerHTML=h?basic(h,true)+savedRank609(h)+saved613(h)+saved614(h)+saved615(h)+(typeof saved730==='function'?saved730(h):'')+(typeof saved740==='function'?saved740(h):'')+(typeof saved760==='function'?saved760(h):'')+(typeof saved770==='function'?saved770(h):'')+(typeof saved780==='function'?saved780(h):'')+(typeof saved790==='function'?saved790(h):'')+(typeof savedBlend791==='function'?savedBlend791(h):'')+(typeof saved800==='function'?saved800(h):'')+(typeof saved701==='function'?saved701(h):'')+saved612(h)+saved608(h)+saved154(h)+(h.lab162?fold154('保存時のスタッキングと専門家B・Dの候補印',display162(h.lab162,h.predictions)):'')+(h.lab161?fold154('保存時の学習期間別の勝率',describe161(h.lab161,h.predictions)):'')+saved160(h)+saved159(h)+saved158(h)+savedFlow155(h)+saved157(h)+saved603(h)+reviewTop153(h):'<p class="hint">固定保存された予想はまだありません。</p>'};
 sel.onchange();if($('devAppendix606').open&&$('devSaved606').open)dev.onchange();
}
const labels57=['◎','○','▲','△'];
function markMetrics57(events,includeUser){
 const people=includeUser?[...panelists,['user','利用者','']]:panelists;
 const lines=[],detail=[],groups=[],cross=[];
 for(const [id,name] of people){
  const records=events.filter(e=>e.picks[id]?.length),main=records.flatMap(e=>e.picks[id].filter(x=>x.mark==='◎').map(x=>({...x,e})));
  const stats=xs=>[xs.length,percent57(xs.filter(x=>x.rank===1).length,xs.length),percent57(xs.filter(x=>x.rank<=3).length,xs.length)];
  const paid=main.filter(x=>x.pay>0),won=paid.filter(x=>x.rank===1),cash=sum57(won.map(x=>x.pay));
  let streak=0,loss=0;for(const x of main){loss=x.rank===1?0:loss+1;streak=Math.max(streak,loss)}
  lines.push([name,...stats(main),percent57(cash,paid.length*100),paid.length,won.length?Math.round(cash/won.length).toLocaleString()+'円':'—',main.length?streak+'回':'—']);
  for(const mark of [...labels57,'印全体']){
   const picks=records.map(e=>e.picks[id].filter(x=>mark==='印全体'||x.mark===mark)).filter(xs=>xs.length);
   detail.push([name,mark,picks.length,...stats(picks.flat())]);
  }
  if(id!=='user'){
   for(const [label,alone] of [['単独◎',true],['一致◎',false]]){
    const complete=main.filter(x=>panelists.every(([k])=>x.e.picks[k]?.some(y=>y.mark==='◎')));
    const b=complete.filter(x=>panelists.some(([k])=>k!==id&&x.e.picks[k].some(y=>y.mark==='◎'&&y.number===x.number))!==alone);
    cross.push([name,label,...stats(b)]);
   }
  }
  for(const tag of ['GⅠ','GⅡ','GⅢ','芝','ダート','〜1,400m','1,401〜1,800m','1,801〜2,200m','2,201m〜']){
   const a=main.filter(x=>{const r=x.e.race,d=r.distance;return [r.grade,r.surface,!d?'':d<=1400?'〜1,400m':d<=1800?'1,401〜1,800m':d<=2200?'1,801〜2,200m':'2,201m〜'].includes(tag)});
   if(a.length)groups.push([name,tag,...stats(a)]);
  }
 }
 const more=(name,head,rows)=>'<details class="fold57"><summary>'+name+'</summary>'+grid57(head,rows)+'</details>';
 return grid57(['予想家','◎対象数','◎勝率','◎複勝率','単勝回収率','払戻対象数','的中時平均','最長連敗'],lines)+
 '<p class="hint">◎は1レース1頭。回収率は単勝の払戻が分かるレースで各100円と仮定します。未実施は除外し、少数の結果は参考値とします。</p>'+
 more('印別の成績',['予想家','印','レース数','頭数','勝率','複勝率'],detail)+
 more('専門家4人の単独本命と一致本命',['専門家','◎の重なり','レース数','勝率','複勝率'],cross)+
 (groups.length?more('グレード・馬場区分・距離別の本命成績',['予想家','条件','レース数','勝率','複勝率'],groups):'');
}
function event57(h,rr){
 const ev=evaluate(h,rr),picks={};if(!ev.allObserved)return null;
 const res=new Map(rr.results.map(x=>[+x.number,x]));
 for(const [id] of [...panelists,['user']]){
  picks[id]=[];
  for(const p of h.predictions){
   const mark=id==='user'?p.userMark:p.expertMarks?.[id]||h.fourParty?.experts?.[id]?.marks?.[p.number],x=res.get(+p.number);
   if(!labels57.includes(mark)||/取消|除外/.test(x?.status||''))continue;
   picks[id].push({mark,number:+p.number,rank:+x?.rank||99,pay:+x?.rank===1?+x.winPayout:Number(rr.results.find(t=>+t.rank===1&&+t.winPayout>0)?.winPayout||0)});
  }
 }
 return {race:h.race,picks};
}
function renderFourPartyStats(matched){
 const events=matched.map(x=>event57(x.h,x.rr)).filter(Boolean).sort((a,b)=>String(a.race.date).localeCompare(String(b.race.date))||a.race.raceNumber-b.race.raceNumber);
 $('fourPartyStats').innerHTML=events.length?markMetrics57(events,true):'<p class="hint">予想の固定保存後、1〜5着を登録すると成績が表示されます。</p>';
 showHistory57();
}
function eval57(){
 return {n:0,horses:0,w:0,p:0,t:0,paid:0,cash:0,bw:0,bp:0,ll:0,bins:Array.from({length:10},()=>[0,0,0])};
}
function test57(m,rows,r,byNo,pay){
 const order=[...rows].sort((a,b)=>b.win-a.win||a.number-b.number),winner=x=>byNo.get(x.number).rank===1,top=x=>byNo.get(x.number).rank>0&&byNo.get(x.number).rank<=3;
 m.n++;m.horses+=rows.length;m.ll-=Math.log(Math.max(1e-15,rows.find(winner).win/100));m.w+=+winner(order[0]);m.p+=+top([...rows].sort((a,b)=>b.place-a.place||a.number-b.number)[0]);m.t+=+order.slice(0,5).some(winner);
 if(pay>0){m.paid++;if(winner(order[0]))m.cash+=pay}
 for(const x of rows){
  m.bw+=(x.win/100-Number(winner(x)))**2;m.bp+=(x.place/100-Number(top(x)))**2;
  for(const [j,v,y] of [[0,x.win,winner(x)],[5,x.place,top(x)]]){
   const b=m.bins[j+Math.min(4,Math.floor(v/20))];b[0]++;b[1]+=v;b[2]+=Number(y);
  }
 }
}
function range59(values){
 if(values.length<20)return '件数不足';
 let seed=1959;const samples=[];
 for(let j=0;j<2000;j++){
  let total=0;
  for(let i=0;i<values.length;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   total+=values[Math.floor(seed*values.length/4294967296)];
  }
  samples.push(total/values.length);
 }
 samples.sort((a,b)=>a-b);return pct(samples[50])+'〜'+pct(samples[1949]);
}
function summary59(m,label){
 return [label,m.n,m.w,percent57(m.w,m.n),percent57(m.cash,100*m.paid),percent57(m.p,m.n),percent57(m.t,m.n),m.paid];
}
function perf59(data){
 return grid57(['区分','レース','単勝的中','的中率','単勝回収率','複勝1位の3着内率','勝ち馬が上位5頭','払戻件数'],data);
}
function group59(map,label,rows,r,byNo,pay){
 if(!map.has(label))map.set(label,eval57());
 test57(map.get(label),rows,r,byNo,pay);
}
let cached162=null;
async function backtest57(){
 const el=$('btOutput'),btn=$('btStart'),source=graded,period=$('btYear').value;
 if(btn.disabled)return;
 if(cached162?.source===source&&cached162.period===period){el.innerHTML=cached162.html;return}
 btn.disabled=$('btYear').disabled=true;el.textContent='集計中…';
 try{
  const all=source.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.raceNumber-b.raceNumber);
  const idxBase=index57(),longIndex=index57(),test162=[],test161=[],annual=new Map(),groups=new Map(),events=[],ai=names58.map(()=>eval57()), observations=[];
  const rules=eval57(),older=[],sample=[],paid=[];
 const test160=[],test159=[],test158=[],replays=[],flowTest=[],review156=[],test157=[];let denied=0;
  let j=0,skipped=0,last=performance.now(),streak=0,maxStreak=0;
  for(let i=0;i<all.length;i++){
   const r=all[i],year=r.date.slice(0,4);
   while(j<i&&all[j].date<r.date){
    if(performance.now()-last>100){
     el.textContent='過去重賞を照合中　'+j.toLocaleString()+' / '+all.length.toLocaleString();
     await new Promise(ok=>setTimeout(ok,0));last=performance.now();
    }
    const pr=all[j++];
    if(pr.date>='2012')insert57(longIndex,pr);
    if(pr.date>='2017'&&period!=='early162'&&(!/^20[0-9]{2}$/.test(period)||period>='2023'))insert57(idxBase,pr);
   }
   const idx=year<'2023'?longIndex:idxBase;
   if(period==='early162'&&year>'2022'||/^20[0-9]{2}$/.test(period)&&year>period)break;
   if(period==='early162'?year<'2015':period==='recent'?(year<'2025'||year>'2026'):period==='ml'?year<'2023':period!=='all'&&period!==year)continue;
   const starters=r.runners.filter(wasStarted),top=starters.filter(x=>x.rank>0&&x.rank<=3);
   if(!idx.count||starters.length<5||top.length!==3||new Set(top.map(x=>x.rank)).size!==3){skipped++;continue}
   const race={date:r.date,grade:r.grade,distance:r.distance,surface:r.surface,course:r.course,going:r.going,layout:r.layout,raceNumber:r.raceNumber};
   const field=starters.map(({number,name,age,sex,gate,jockey,weight})=>({number,name,age,sex,gate,jockey,weight})).sort((a,b)=>a.number-b.number);
   const winner=top.find(t=>t.rank===1),byNo=new Map(starters.map(x=>[x.number,x]));
   const pay=Number(r.payouts?.['単勝']?.find(x=>+x.numbers===winner.number)?.yen||0);
   const full=field57(field,race,idx,true),options=compare58(full,race,idx,true),rows=options?.[0]||full;
   const res={results:starters.map(x=>({number:x.number,rank:x.rank,status:x.status,winPayout:x.rank===1?pay:null}))};
   const experts153=generateExpertPredictions(rows);const event=event57({race,predictions:rows,fourParty:experts153},res);
  const replay=replay153(r,rows,experts153);
  if(replay)replays.push(replay);else denied++;
   if(options&&pay>0){
    const f=forecast155(rows,race,idx,true);const power=ability158(rows,race,idx,true);const lab160=predict160(rows,race,idx,f,true);
    const w161=candidate161(field,race,longIndex);
    const a162=predict162(rows,race,idx,f,power,w161,lab160,true);
    test162.push(event162(a162,rows,experts153,winner.number,pay,r.date,r.raceNumber));
    if(w161)test161.push(observe161(w161,rows,lab160,experts153,winner.number,pay,r.date));
    if(lab160)test160.push(observe160(lab160,rows,r,f,experts153,power,winner.number,pay,replay,label160(r)));
    test158.push(obs158(power,rows,race,starters,pay));
    const trialWin=predict159(rows,race,idx,power,f,experts153);
    if(trialWin)test159.push(observe159(trialWin,race,winner.number,pay));
    const lab=predict157(rows,race,idx,f);
    if(lab)test157.push(observe157(lab,race,starters,pay));
    review156.push(diagnostic156(rows,race,f,confidence154(rows),winner.number,pay,'標準'));
    if(f)flowTest.push(observe155(f,rows,r.date,starters,pay,decode155(r).lap?.k,replay));
   }
   if(!options&&year>='2015'&&year<'2023'&&pay>0){
    const a162=predict162(rows,race,idx,null,null,null,null,true);
    test162.push(event162(a162,rows,experts153,winner.number,pay,r.date,r.raceNumber));
   }
   if(options&&pay>0)observations.push(observe154(rows,winner.number,pay,confidence154(rows).level,r.date));
   if(options){
    options.forEach((xs,k)=>test57(ai[k],xs,r,byNo,pay));
    events.push(event);
    group59(annual,year+'年',rows,r,byNo,pay);
    for(const label of [r.grade,r.surface,r.distance<=1400?'〜1400m':r.distance<=1800?'1401〜1800m':r.distance<=2200?'1801〜2200m':'2201m〜',r.going+'馬場'])group59(groups,label,rows,r,byNo,pay);
    const first=rows.reduce((a,b)=>b.win>a.win?b:a),hit=first.number===winner.number;
    streak=hit?0:streak+1;maxStreak=Math.max(streak,maxStreak);
    if(pay>0)paid.push(hit?pay:0);
    sample.push(r.date);
   }else{test57(rules,full,r,byNo,pay);older.push(event)}
   if(performance.now()-last>75){el.textContent='集計中　'+(ai[0].n+rules.n)+'レース';await new Promise(ok=>setTimeout(ok,0));last=performance.now()}
  }
  if(source!==graded){el.textContent='データが変わりました。再度実行してください。';return}
  const m=ai[0],pool=m.n?m:rules;
  if(!pool.n){el.textContent='検証できるレースがありません。';return}
  const fold=(title,body)=>'<details class="fold57"><summary>'+title+'</summary>'+body+'</details>';
  const grid=map=>perf59([...map].map(([k,v])=>summary59(v,k)));
  const main=m.n?'<h4>AI予想の成績</h4><p>'+sample[0]+' 〜 '+sample.at(-1)+' ／ '+m.n+'レース・'+m.horses.toLocaleString()+'頭分</p><div class="bt58summary"><div><span>標準モデルの単勝的中率</span><strong>'+percent57(m.w,m.n)+'</strong><small>'+m.n+'戦 '+m.w+'勝</small></div><div><span>単勝回収率</span><strong>'+percent57(m.cash,100*m.paid)+'</strong><small>'+ (100*m.paid).toLocaleString()+'円分 → '+m.cash.toLocaleString()+'円</small></div></div>'+
   perf59(ai.map((v,i)=>summary59(v,names58[i])))+
   '<p class="hint">以下は標準モデルの集計です。最長連敗 '+maxStreak+'回 ／ 最大の的中1件が払戻総額に占める割合 '+percent57(Math.max(0,...paid),m.cash)+'。回収率の95%信頼区間の目安は '+range59(paid)+' です。払戻が分かるレースを2,000回復元抽出した推定で、年ごとの傾向の変化は含みません。</p>'+
   fold('年度別の成績',grid(annual))+fold('グレード・芝とダート・距離・馬場別の成績','<p class="hint">同じレースを条件ごとに集計します。件数が少ない区分は参考値です。</p>'+grid(groups))+
   fold('確率の誤差と校正','<p>誤差は小さいほど良好です。校正表で標準モデルの平均予想と実際の割合が近いかを確認できます。</p>'+grid57(['モデル','勝率Brier','複勝Brier','対数損失'],ai.map((v,i)=>[names58[i],fmt(v.bw/v.horses,4),fmt(v.bp/v.horses,4),fmt(v.ll/v.n,4)]))+grid57(['対象','予想帯','頭数','平均予想','実績率'],m.bins.map(([n,v,t],i)=>[i<5?'勝率':'3着内',i%5*20+'〜'+(i%5+1)*20+'%',n,n?pct(v/n):'—',percent57(t,n)]))):'';
  const trials=replays.filter(x=>x.trial);
  el.innerHTML=(test162.length?'<div id="bench162">'+report162(test162)+'</div>':'')+main+(test161.length?fold154('学習期間別の勝率・単勝収支と専門家Bの検証','<div id="bench161">'+report161(test161)+'</div>'):'')+(test160.length?fold154('展開・専門家の候補印と単勝収支','<div id="bench160">'+report160(test160)+'</div>'):'')+(test159.length?fold154('勝ち切り3方式と単勝回収率の検証','<div id="bench159">'+report159(test159)+'</div>'):'')+(test158.length?fold154('競走能力指数と先着順の検証','<div id="bench158">'+report158(test158)+'</div>'):'')+(test157.length?fold154('上位馬の再評価・動的統合・確率校正','<div id="report157">'+review157(test157)+'</div>'):'')+(review156.length?fold154('条件別の弱点分析・信頼度と実績',diagnostics156(review156,false)):'')+(flowTest.length?fold154('展開予想と専門家Cの検証','<div id="report155">'+report155(flowTest)+'</div>'):'')+(observations.length?fold154('単勝の順位別・信頼度別成績と最大下落額',stats154(observations)):'')+backReport153(replays,denied)+(trials.length?fold154('専門家の独立学習モデルを比較（'+trials.length+'戦）',expertReport154(trials)):'')+(rules.n?fold('学習期間以前の重賞（ルール評価）',perf59([summary59(rules,'ルール評価')])):'')+
   fold('専門家の印別成績（'+(m.n?'学習モデル期間・':'ルール評価・')+pool.n+'レース）',markMetrics57((m.n?events:older).filter(Boolean),false))+
   '<p class="hint">AIの集計は2023年以降です。過去の検証成績はモデル選定にも使用しています。履歴不足・同着などで除外したレースは'+skipped+'件です。</p>';
  cached162={source,period,html:el.innerHTML};
 }catch(err){el.textContent='集計を完了できませんでした。'+err.message;console.error(err)}
 finally{btn.disabled=$('btYear').disabled=false}
}












































$('btStart').onclick=backtest57;
$('btYear').onchange=()=>{$('btOutput').textContent=''};


function sizeHorseRanking(){
 const wrap=$('horseRankingTable');
 if(wrap)wrap.style.maxHeight='none';
}
const rankSizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(sizeHorseRanking):null;
if(rankSizeObserver)rankSizeObserver.observe($('horseRankingTable').querySelector('table'));
window.addEventListener('resize',sizeHorseRanking);
function render(){
 horses.forEach(h=>{h.sex=normalizeSex(h.sex);h.reference58??=null;h.refTime58??=null;});
 const data=scores();$('runnerCount').value=horses.length+'頭';displayRace();if(matchData605!==data){matchPastEntries();matchData605=data}
 const config=resultColumnSpec(activeTab),sortKey=activeTab==='win'?'win':activeTab==='place'?'place':'abilityScore';
 const sorted=[...data].sort((a,b)=>b[sortKey]-a[sortKey]||Number(a.number)-Number(b.number));
 const sortSel=$('horseSortMode');
 if(sortSel){
  const rankOpt=sortSel.querySelector('option[value="rank"]');
  if(rankOpt)rankOpt.textContent=activeTab==='place'?'複勝圏内順位順':activeTab==='ability'?'競走能力順位順':'勝ち切り順位順';
 }
 $('resultCaption').textContent=config.caption;
 $('horseHeader').innerHTML=config.columns.map(c=>{const cls=['gate','number','name'].includes(c.key)?'sticky-'+c.key:(c.key==='rank'?'rank-column':(c._highlight?'metric-'+c.key:''));return `<th class="${cls}">${esc(c.label)}</th>`;}).join('');
 const topFive=sorted.slice(0,5);$('topFivePanel').innerHTML=topFive.length?`<div class="top-five-title">${activeTab==='win'?'🏆 勝ち切り予想 TOP5':activeTab==='place'?'🎯 複勝圏内予想 TOP5':'📊 競走能力 TOP5'}</div><div class="top-five-list">${topFive.map((h,i)=>`<div class="top-five-item"><span class="top-five-rank">${`${i+1}位`}</span><span class="top-five-horse"><span class="gate-bib ${JRA_FRAME_CLASS[Number(h.gate)]||'frame-none'}">${esc(String(h.number))}</span><span>${esc(h.name)}</span></span><span class="top-five-value">${activeTab==='ability'?fmt(h.abilityScore,1)+'点':pct(h[sortKey])}</span></div>`).join('')}</div>`:'<div class="empty">出走馬データがありません。</div>';
 const rankById=new Map(sorted.map((h,i)=>[String(h.id),i+1]));const tableRows=$('horseSortMode')?.value==='rank'?sorted:[...data].sort((a,b)=>Number(a.number)-Number(b.number));
 $('horseRows').innerHTML=tableRows.map(h=>{const row={...h,__rank:rankById.get(String(h.id))??'—'};return `<tr>${config.columns.map(c=>{let cell=resultMetricCell(row,c);if(['gate','number','name'].includes(c.key)){cell=cell.replace(/^<td(?: class="[^"]*")?/, '<td class="sticky-'+c.key+'"');}return cell.replace('<td','<td data-col="'+c.key+'" data-label="'+esc(c.key==='rank'?'順位':c.label)+'"');}).join('')}</tr>`;}).join('')||`<tr><td colspan="${config.columns.length}" class="empty">出走馬データがありません。先にJRA公式出馬表PDFを取り込んでください。</td></tr>`;
 sizeHorseRanking();
 requestAnimationFrame(sizeHorseRanking);
 $('resetMarksBtn').disabled=!horses.some(h=>!!h.mark);
 data.forEach((x,i)=>horses[i].style=x.factors.style||'');updateMarks59();refreshEditor605(data);renderExpertPanel(data);refreshAnalysis605(data);renderVerification();renderBackupInfo();draw163();
}
function renderEditors(data=scores()){
 $('horseEditRows').innerHTML=horses.map(h=>`<tr><td>${h.gate??'—'}</td><td>${h.number}</td><td class="horse">${esc(h.name)}</td><td><select class="cell-input" data-field="sex" data-id="${h.id}" aria-label="${esc(h.name)}の性別">${['','牡','牝','騙'].map(x=>`<option ${normalizeSex(h.sex)===x?'selected':''} value="${x}">${x||'未入力'}</option>`).join('')}</select></td><td><input class="cell-input" type="number" data-field="age" data-id="${h.id}" value="${esc(h.age??'')}" style="width:48px"></td><td><input class="cell-input" data-field="jockey" data-id="${h.id}" value="${esc(h.jockey||'')}" placeholder="騎手"></td><td><input class="cell-input" type="number" step="0.5" data-field="weight" data-id="${h.id}" value="${h.weight??''}" style="width:58px"></td><td><input class="cell-input" type="number" data-field="bodyWeight" data-id="${h.id}" value="${h.bodyWeight??''}" style="width:64px"></td><td>${esc(data.find(x=>x.id===h.id)?.factors.style||'—')}</td><td>${h.last||'—'}</td><td>${h.second||'—'}</td><td>${h.third||'—'}</td><td>${h.fourth||'—'}</td><td>${(h.pastRuns||[]).length||[h.last,h.second,h.third,h.fourth].filter(Boolean).length}</td></tr>`).join('');
 $('horseEditRows').querySelectorAll('input,select').forEach(el=>el.addEventListener('change',e=>{const h=horses.find(x=>String(x.id)===e.target.dataset.id);if(!h)return;const f=e.target.dataset.field;h[f]=['age','weight','bodyWeight'].includes(f)?(e.target.value===''?'':num(e.target.value)):e.target.value;render();save();}));
 $('factorRows').innerHTML=data.map(h=>{const a=h.ability,f=a.fit;return `<tr><td>${esc(h.name)}</td><td>${a.score.toFixed(1)}</td><td>${f.distance.label}</td><td>${f.course.label}</td><td>${f.surface.label}/${f.going.label}</td><td>${f.turn.label}</td><td>${a.jockey.label}</td><td>${a.sexAge.label}</td><td>${a.weightDelta===null?'未評価':a.weightAdj}</td><td>${a.pace.label}</td></tr>`}).join('');
}
function normalizeSex(value){const v=String(value??'').trim().replace(/[\s　]/g,'');if(/^(騙|騙馬|セ|せん|せん馬|せんば)$/i.test(v))return '騙';if(v==='牡'||v==='牝')return v;return v;}
function parseDelimitedLine(line,delimiter){if(delimiter==='\t')return line.split('\t');if(delimiter===','){const out=[];let cur='',q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&q){cur+='"';i++;}else if(c==='"')q=!q;else if(c===','&&!q){out.push(cur);cur='';}else cur+=c;}out.push(cur);return out;}return line.trim().split(/\s+/)}
function detectDelimiter(text){const lines=text.split(/\r?\n/).filter(x=>x.trim()).slice(0,20);let tabs=0,commas=0;for(const line of lines){tabs+=Math.max(0,(line.match(/\t/g)||[]).length);commas+=Math.max(0,(line.match(/,/g)||[]).length);}return tabs>commas?'\t':commas>0?',':'\t'}
function findCol(head,patterns){return head.findIndex(h=>patterns.some(p=>p.test(norm(h))))}
function parseEntryText(text){
 const raw=String(text||'').replace(/\r/g,'').trim();if(!raw)return [];
 const delimiter=detectDelimiter(raw),lines=raw.split('\n').filter(x=>x.trim()),matrix=lines.map(x=>parseDelimitedLine(x,delimiter).map(y=>y.trim()));
 const headAt=matrix.findIndex(row=>{const hh=row.map(norm);return findCol(hh,[/馬番/])>=0&&findCol(hh,[/馬名/])>=0;});
 if(headAt>=0){
  const head=(matrix[headAt]||[]).map(norm),dataRows=matrix.slice(headAt+1);
  const idx={gate:findCol(head,[/枠/]),number:findCol(head,[/馬番/]),name:findCol(head,[/馬名/]),sexage:findCol(head,[/性齢/,/性別/]),sex:findCol(head,[/^性別$/]),age:findCol(head,[/^年齢$/]),jockey:findCol(head,[/騎手/]),weight:findCol(head,[/斤量/]),bodyWeight:findCol(head,[/馬体重/]),pop:findCol(head,[/人気/]),odds:findCol(head,[/単勝オッズ/,/^オッズ$/]),last:findCol(head,[/前走着順/,/^前走$/]),second:findCol(head,[/2走前着順/,/２走前着順/]),third:findCol(head,[/3走前着順/,/３走前着順/]),fourth:findCol(head,[/4走前着順/,/４走前着順/])};
  if(idx.number>=0&&idx.name>=0){return dataRows.map((row,i)=>{const sa=idx.sexage>=0?(row[idx.sexage]||'').match(/(牡|牝|騙|セ|せん馬?|騙馬?)?\s*(\d{1,2})?/):null;return {id:uid()+i,gate:idx.gate>=0?num(row[idx.gate],null):null,number:num(row[idx.number],null),name:row[idx.name]||'',sex:normalizeSex(idx.sex>=0?row[idx.sex]||sa?.[1]||'':sa?.[1]||''),age:idx.age>=0?num(row[idx.age],null):sa?.[2]?Number(sa[2]):null,jockey:idx.jockey>=0?row[idx.jockey]||'':'',weight:idx.weight>=0?num(row[idx.weight],null):null,bodyWeight:idx.bodyWeight>=0?num((row[idx.bodyWeight]||'').match(/\d{3}/)?.[0],null):null,bodyWeightChange:'',pop:idx.pop>=0?num(row[idx.pop],null):null,odds:idx.odds>=0?num(row[idx.odds],null):null,last:idx.last>=0?num(row[idx.last],0):0,second:idx.second>=0?num(row[idx.second],0):0,third:idx.third>=0?num(row[idx.third],0):0,fourth:idx.fourth>=0?num(row[idx.fourth],0):0,margin:1,agari:35,style:'',mark:'',pastRuns:[]};}).filter(x=>x.number>0&&x.name);}
 }
 // Legacy JRA clipboard pattern is accepted only when its horse-row marker is explicit.
 const legacy=parseJRAEntry(raw);if(Array.isArray(legacy)&&legacy.length>=3)return legacy;
 // Never fall back to loose numeric-row guessing: whole-page text can contain many unrelated numbers.
 return [];
}
function cleanJockeyName(value){
 const t=String(value??'').replace(/\s+/g,' ').trim(),c=t.replace(/\s+/g,'');
 if(!t||/(?:19|20)\d{2}|年|月|日|[0-9]|kg|騎手|斤量|馬体重/.test(c))return '';
 if(c.length<2||c.length>12||!/^[一-龥々〆ヵヶぁ-ゔァ-ヴー・.A-Za-z]+$/.test(c))return '';
 return t;
}
function parseJRAEntry(text){const lines=String(text||'').replace(/\r/g,'').split('\n');const starts=[];for(let i=0;i<lines.length;i++){const m=lines[i].trim().match(/^枠\s*([1-8])[^\d]*\t?(\d{1,2})\s*$/);if(m)starts.push({index:i,gate:Number(m[1]),number:Number(m[2])});}if(!starts.length)return null;const out=[];for(let k=0;k<starts.length;k++){const st=starts[k],end=starts[k+1]?.index??lines.length,block=lines.slice(st.index,end).map(x=>x.trim()).filter(Boolean);const name=block.slice(1).find(x=>x&&!/^ブリンカー/.test(x)&&!/^[\d,.]+$/.test(x)&&!/番人気/.test(x))||'';if(!name)continue;const oddsLine=block.find(x=>/\d+(?:\.\d+)?\s*\(\s*\d+番人気/.test(x))||'';const odds=Number((oddsLine.match(/(\d+(?:\.\d+)?)/)||[])[1])||null;const pop=Number((oddsLine.match(/(\d+)番人気/)||[])[1])||null;const saText=block.find(x=>/(牡|牝|騙|セ|せん馬?|騙馬?)\s*\d{1,2}/.test(x))||'',sa=saText.match(/(牡|牝|騙|セ|せん馬?|騙馬?)\s*(\d{1,2})/);const jwLine=block.find(x=>/\d{2}(?:\.\d)?\s*kg/.test(x))||'',jw=jwLine.match(/(.+?)\s+(\d{2}(?:\.\d)?)\s*kg/);const runs=[];for(const line of block){const dm=line.match(/(20\d{2})[./年](\d{1,2})[./月](\d{1,2})/),rm=line.match(/(\d{1,2})着/);if(dm&&rm)runs.push({date:`${dm[1]}-${String(dm[2]).padStart(2,'0')}-${String(dm[3]).padStart(2,'0')}`,rank:Number(rm[1])});}out.push({id:uid()+out.length,gate:st.gate,number:st.number,name:name.replace(/\s+/g,''),pop,odds,sex:normalizeSex(sa?.[1]||''),age:sa?Number(sa[2]):null,jockey:cleanJockeyName(jw?.[1]||''),weight:jw?Number(jw[2]):null,bodyWeight:null,bodyWeightChange:'',last:runs[0]?.rank||0,second:runs[1]?.rank||0,third:runs[2]?.rank||0,fourth:runs[3]?.rank||0,margin:1,agari:35,style:'',mark:'',pastRuns:runs.slice(0,4)});}return out;}
const PDF_GLYPH_MAP={'戶':'戸','⼀':'一','⼆':'二','⼈':'人','⼝':'口','⼤':'大','⼥':'女','⼦':'子','⼩':'小','⼭':'山','⼼':'心','⼿':'手','⽂':'文','⽅':'方','⽇':'日','⽉':'月','⽊':'木','⽑':'毛','⽗':'父','⺟':'母','⽥':'田','⽰':'示','⽴':'立','⾊':'色','⾎':'血','⾏':'行','⾒':'見','⾕':'谷','⾚':'赤','⾛':'走','⾥':'里','⾦':'金','⾵':'風','⾺':'馬','⾼':'高','⿅':'鹿','⻄':'西','⻲':'亀','⻑':'長','⻩':'黄','⻔':'門'};
function normalizePdfText(value){return String(value??'').normalize('NFKC').replace(/[\u200b\uFEFF]/g,'').replace(/[戶⼀⼆⼈⼝⼤⼥⼦⼩⼭⼼⼿⽂⽅⽇⽉⽊⽑⽗⺟⽥⽰⽴⾊⾎⾏⾒⾕⾚⾛⾥⾦⾵⾺⾼⿅⻄⻲⻑⻩⻔]/g,c=>PDF_GLYPH_MAP[c]||c).replace(/[\t\r\n]+/g,' ').replace(/\s+/g,' ').trim();}
function groupPdfLines(items,tolerance=2.0){const sorted=items.filter(x=>x.t).slice().sort((a,b)=>a.y-b.y||a.x-b.x),groups=[];for(const item of sorted){const last=groups[groups.length-1];if(last&&Math.abs(last.y-item.y)<=tolerance){last.items.push(item);last.y=(last.y*(last.items.length-1)+item.y)/last.items.length;}else groups.push({y:item.y,items:[item]});}return groups.map(g=>{g.items.sort((a,b)=>a.x-b.x);g.text=g.items.map(x=>x.t).join(' ').replace(/\s+/g,' ').trim();return g;});}
const JRA_VENUES=['東京','中山','京都','阪神','中京','新潟','福島','札幌','函館','小倉'];
const JRA_GRADE_ALIASES_2026={
 'GⅠ':['フェブラリーステークス','フェブラリーS','高松宮記念','大阪杯','桜花賞','皐月賞','天皇賞（春）','天皇賞春','NHKマイルカップ','NHKマイルC','ヴィクトリアマイル','優駿牝馬','オークス','東京優駿','日本ダービー','安田記念','宝塚記念','スプリンターズステークス','スプリンターズS','秋華賞','菊花賞','天皇賞（秋）','天皇賞秋','エリザベス女王杯','マイルチャンピオンシップ','マイルCS','ジャパンカップ','ジャパンC','チャンピオンズカップ','チャンピオンズC','阪神ジュベナイルフィリーズ','阪神ジュベナイルF','朝日杯フューチュリティステークス','朝日杯フューチュリティS','ホープフルステークス','ホープフルS','有馬記念'],
 'GⅡ':['日経新春杯','アメリカジョッキークラブカップ','アメリカJCC','AJCC','プロキオンステークス','プロキオンS','京都記念','中山記念','チューリップ賞','フィリーズレビュー','弥生賞ディープインパクト記念','弥生賞','スプリングステークス','スプリングS','金鯱賞','阪神大賞典','日経賞','ニュージーランドトロフィー','ニュージーランドT','阪神牝馬ステークス','阪神牝馬S','青葉賞','フローラステークス','フローラS','マイラーズカップ','マイラーズC','京王杯スプリングカップ','京王杯スプリングC','京都新聞杯','目黒記念','札幌記念','紫苑ステークス','紫苑S','セントウルステークス','セントウルS','セントライト記念','ローズステークス','ローズS','オールカマー','神戸新聞杯','毎日王冠','京都大賞典','アイルランドトロフィー','アイルランドT','スワンステークス','スワンS','富士ステークス','富士S','アルゼンチン共和国杯','デイリー杯2歳ステークス','デイリー杯2歳S','東京スポーツ杯2歳ステークス','東スポ杯2歳S','ステイヤーズステークス','ステイヤーズS','阪神カップ','阪神C'],
 'GⅢ':['中山金杯','京都金杯','フェアリーステークス','フェアリーS','シンザン記念','京成杯','小倉牝馬ステークス','小倉牝馬S','根岸ステークス','根岸S','シルクロードステークス','シルクロードS','きさらぎ賞','東京新聞杯','クイーンカップ','クイーンC','共同通信杯','ダイヤモンドステークス','ダイヤモンドS','阪急杯','小倉大賞典','オーシャンステークス','オーシャンS','中山牝馬ステークス','中山牝馬S','フラワーカップ','フラワーC','ファルコンステークス','ファルコンS','愛知杯','毎日杯','マーチステークス','マーチS','ダービー卿チャレンジトロフィー','ダービー卿チャレンジT','チャーチルダウンズカップ','チャーチルダウンズC','アンタレスステークス','アンタレスS','福島牝馬ステークス','福島牝馬S','エプソムカップ','エプソムC','ユニコーンステークス','ユニコーンS','平安ステークス','平安S','葵ステークス','葵S','新潟大賞典','府中牝馬ステークス','府中牝馬S','しらさぎステークス','しらさぎS','ラジオNIKKEI賞','函館記念','北九州記念','七夕賞','小倉記念','函館2歳ステークス','函館2歳S','関屋記念','東海ステークス','東海S','アイビスサマーダッシュ','アイビスSD','クイーンステークス','クイーンS','エルムステークス','エルムS','レパードステークス','レパードS','CBC賞','中京記念','新潟2歳ステークス','新潟2歳S','キーンランドカップ','キーンランドC','新潟記念','中京2歳ステークス','中京2歳S','京成杯オータムハンデ','京成杯オータムH','札幌2歳ステークス','札幌2歳S','チャレンジカップ','チャレンジC','シリウスステークス','シリウスS','サウジアラビアロイヤルカップ','サウジアラビアロイヤルC','アルテミスステークス','アルテミスS','ファンタジーステークス','ファンタジーS','みやこステークス','みやこS','武蔵野ステークス','武蔵野S','福島記念','京都2歳ステークス','京都2歳S','京阪杯','鳴尾記念','中日新聞杯','カペラステークス','カペラS','ターコイズステークス','ターコイズS']
};
function normalizeRaceNameForGrade(value){return norm(String(value||'').replace(/第\s*\d+\s*回/g,'').replace(/[（(].*?[）)]/g,'').replace(/[・･]/g,''));}
function resolveJraGrade(name,date){const title=normalizeRaceNameForGrade(name);if(!title)return '';const year=Number(String(date||'').slice(0,4));if(title.includes(normalizeRaceNameForGrade('プロキオンステークス')))return year===2026?'GⅡ':'GⅢ';if(year&&year!==2026)return '';const maps=JRA_GRADE_ALIASES_2026;for(const grade of ['GⅠ','GⅡ','GⅢ']){const aliases=maps[grade].slice().sort((a,b)=>normalizeRaceNameForGrade(b).length-normalizeRaceNameForGrade(a).length);for(const alias of aliases){const key=normalizeRaceNameForGrade(alias);if(key&&title.includes(key))return grade;}}
 return '';
}
function parseJraPdfMeta(pages){
 const first=pages[0],items=(first?.items||[]).filter(x=>x.y<90);
 const text=normalizePdfText(items.slice().sort((a,b)=>a.y-b.y||a.x-b.x).map(x=>x.t).join(' ')).replace(/(\d{1,2})\s*(?:レース|R\b)/gi,'$1R');
 const dateM=text.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
 const raceNoM=text.match(new RegExp('(?:^|\\s)('+JRA_VENUES.join('|')+')\\s*(\\d{1,2})R'))||text.match(new RegExp('('+JRA_VENUES.join('|')+')\\s*\\d{1,2}日\\s*(\\d{1,2})R'));
 const venue=raceNoM?raceNoM[1]:(JRA_VENUES.find(v=>text.includes(v))||'');
 const raceNumber=Number(raceNoM?.[2]||text.match(/(?:^|\D)(\d{1,2})R/)?.[1])||null;
 let name='';
 const titleM=text.match(/第\s*\d+\s*回\s*(.+?)(?=\s+(?:本賞金|付加賞|コース|サラ系)|$)/);
 if(titleM)name=titleM[1].trim();
 if(!name){const afterRace=text.match(new RegExp('(?:'+JRA_VENUES.join('|')+')\\s*\\d{1,2}R\\s*(?:第\\s*\\d+\\s*回\\s*)?(.+?)(?=\\s+(?:本賞金|付加賞|コース|サラ系)|$)'));if(afterRace)name=afterRace[1].trim();}
 name=name.replace(/^第\s*\d+\s*回\s*/,'').replace(new RegExp('\\s+(?:'+JRA_VENUES.join('|')+')\\s*\\d{1,2}R.*$'),'').replace(/\s+/g,' ').trim();
 const courseM=text.match(/([\d,]{3,5})\s*(?:m|メートル)\s*[(]?\s*(芝|ダ)/)||text.match(/コース\s*(\d{3,4})\s*m\s*(芝|ダ)/)||text.match(/(\d{3,4})\s*m\s*(芝|ダ)/);
 const explicitGrade=text.match(/(?:Jpn\s*)?G\s*(Ⅰ|Ⅱ|Ⅲ|1|2|3|I{1,3})/i);
 let grade=resolveJraGrade(name,dateM?`${dateM[1]}-${dateM[2]}-${dateM[3]}`:'');
 if(explicitGrade){const g=String(explicitGrade[1]).toUpperCase();grade=({'1':'GⅠ','2':'GⅡ','3':'GⅢ','I':'GⅠ','II':'GⅡ','III':'GⅢ','Ⅰ':'GⅠ','Ⅱ':'GⅡ','Ⅲ':'GⅢ'})[g]||'';}
 name=name.replace(/\s*[(（]?\s*G\s*(?:I{1,3}|[123ⅠⅡⅢ])\s*[)）]?\s*$/i,'').trim();
 const clock=text.normalize('NFKC').match(/発\s*走(?:時刻|予定)?\s*[:：]?\s*([01]?\d|2[0-3])\s*[:時]\s*([0-5]\d)/);
 const postTime=clock?clock[1].padStart(2,'0')+':'+clock[2]:'';
 return classify60({name,postTime,date:dateM?`${dateM[1]}-${String(dateM[2]).padStart(2,'0')}-${String(dateM[3]).padStart(2,'0')}`:'',raceNumber,course:venue,distance:courseM?Number(courseM[1].replace(/,/g,"")):null,surface:courseM?(courseM[2]==='芝'?'芝':'ダート'):'',grade,rawHeader:text});
}
function pastDateIn(text){
 const m=String(text||'').trim().match(/^(20\d{2})\s*[./年]\s*(\d{1,2})\s*[./月]\s*(\d{1,2})(?:日)?(?!\d)/);
 if(!m)return '';
 const date=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0');
 return knownRaceDate(date)?date:'';
}
function pastRunLayout(items){
 const defaults=[254,328,402,476],headers=['前走','前々走','3走前','4走前'].map((v,i)=>items.find(x=>x.x>230&&x.y<120&&[v,i===1?'2走前':v].includes(String(x.t).replace(/\s+/g,''))));
 let estimates=defaults.slice(),step=74;
 if(headers.every(Boolean)){
  const centers=headers.map(x=>x.x+(Number(x.w)||String(x.t).length*5)/2);
  const gaps=centers.slice(1).map((x,i)=>x-centers[i]);
  if(gaps.every(n=>n>48&&n<100)){step=gaps.reduce((a,b)=>a+b,0)/3;estimates=centers.map(x=>x-step/2);}
 }
 const dates=items.filter(x=>x.y>94&&x.x>230&&pastDateIn(x.t));
 const starts=estimates.map((x,i)=>{
  const candidates=dates.filter(q=>Math.abs(q.x-x)<14).map(q=>q.x).sort((a,b)=>a-b);
  return candidates.length?candidates[Math.floor(candidates.length/2)]-1.2:x-1;
 });
 if(starts.some((x,i)=>i&&x-starts[i-1]<48))return defaults.map((x,i)=>[x-1,i<3?defaults[i+1]-1:551]);
 return starts.map((x,i)=>[x,i<3?starts[i+1]:x+step+2]);
}
function pastRunDateGroups(items,ranges){
 return groupPdfLines(items.filter(x=>x.y>94&&ranges.some(([l,r])=>x.x>=l&&x.x<r)&&pastDateIn(x.t)),2.0);
}
function parseJraPdfRun(items,left,right,slot,rowDateY,cutBottom){
 const local=items.filter(x=>x.x>=left&&x.x<right&&x.y>=rowDateY-2.3&&x.y<cutBottom);
 const lines=groupPdfLines(local),dateLine=lines.find(line=>Math.abs(line.y-rowDateY)<2.5&&pastDateIn(line.text));
 // A slot without its own dated line is never promoted from another slot.
 if(!dateLine)return null;
 const date=pastDateIn(dateLine.text),dateCompact=dateLine.text.replace(/\s+/g,'');
 const distanceM=dateCompact.match(/(\d{3,4})m?(芝|ダ)/),going=['稍重','不良','重','良'].find(x=>dateCompact.includes(x))||'';
 const following=lines.filter(x=>x.y>dateLine.y+1.7);
 const rankLine=following.find(x=>/^(?:\d{1,2}着|競走中止|中止|取消|除外|失格)/.test(x.text.replace(/\s+/g,'')));
 const rankText=rankLine?.text.replace(/\s+/g,'')||'',rankM=rankText.match(/^(\d{1,2})着/);
 const status=rankText.match(/^(競走中止|中止|取消|除外|失格)/)?.[1]||'';
 const fieldM=rankText.match(/(\d{1,2})頭/),horseNoM=rankText.match(/(\d{1,2})番(?!人気)/),popularityM=rankText.match(/(\d{1,2})番人気/);
 const rawRank=rankM?Number(rankM[1]):null,rank=rawRank>=1&&rawRank<=18&&(!fieldM||rawRank<=Number(fieldM[1]))?rawRank:null;
 const venues=[...JRA_VENUES,'大井','川崎','船橋','浦和','盛岡','水沢','門別','札幌','函館','金沢','笠松','名古屋','園田','姫路','高知','佐賀','香港','UAE','サウジ','アメリカ','フランス','イギリス','オーストラリア','韓国'];
 const nameLines=following.filter(x=>!rankLine||x.y<rankLine.y-1);
 let raceName='',course='',raceLabelRaw='';
 for(const line of nameLines.slice(0,2)){
  const text=line.text.trim(),v=venues.find(v=>text.startsWith(v));
  if(v){course=v;raceName=text.slice(v.length).trim().replace(/\s+(?:OP|[123]勝ク(?:ラス)?|L)$/,'').trim();raceLabelRaw=text;break;}
  const foreign=text.match(/^(仏|英|独|米|豪|愛|韓|UAE|サウジ)\s+(.+)$/);
  if(foreign){course=({仏:'フランス',英:'イギリス',独:'ドイツ',米:'アメリカ',豪:'オーストラリア',愛:'アイルランド',韓:'韓国'})[foreign[1]]||foreign[1];raceName=foreign[2].trim();raceLabelRaw=text;break;}
 }
 // Preserve a complete, clearly isolated race-title row when venue label is unfamiliar; do not guess the venue.
 if(!raceName&&nameLines.length===1&&!course&&rankLine){
  const x=nameLines[0].text.trim();if(x&&!/\d{3}kg|\d{1,2}:\d{2}|番人気|\d{1,2}頭/.test(x)){raceLabelRaw=x;raceName=x;}
 }
 const dataLines=rankLine?following.filter(x=>x.y>=rankLine.y):[];
 const compact=dataLines.map(x=>x.text).join('').replace(/\s+/g,'');
 const timeM=compact.match(/(\d{1,2}:\d{2}\.\d)/);let pass='';
 if(timeM){const after=compact.slice(compact.indexOf(timeM[1])+timeM[1].length).split('3F')[0];pass=(after.match(/(\d{1,2}(?:-\d{1,2}){1,4})/)||[])[1]||'';}
 const agariM=compact.match(/3F([\d.]+)/),marginMatches=[...compact.matchAll(/\((\d+(?:\.\d+)?)\)/g)];
 let bodyWeight=null,carriedWeight=null,jockey='';
 // Overseas races may have 計不 or no body weight. Read the rider and
 // carried weight independently; an absent body weight remains null.
 for(const line of dataLines){
  const c=line.text.replace(/\s+/g,''),bwM=c.match(/(?<!\d)([3-7]\d{2})kg/),after=c.replace(/^(?:(?:[3-7]\d{2}kg)|計不|計測不能|馬体重不明)/,'');
  const wtM=after.match(/(?<!\d)([4-6]\d(?:\.\d)?|70(?:\.0)?)kg/);
  if(!wtM)continue;
  const rider=cleanJockeyName(after.slice(0,wtM.index).replace(/^[◇☆▲△★□]/,'').replace(/[()]/g,''));
  if(!rider)continue;
  bodyWeight=bwM?Number(bwM[1]):null;carriedWeight=Number(wtM[1]);jockey=rider;break;
 }
 return {entrySlot:slot,date,rank,status,distance:distanceM?Number(distanceM[1]):null,surface:distanceM?(distanceM[2]==='芝'?'芝':'ダート'):'',going,course,raceName,raceLabelRaw,fieldSize:fieldM?Number(fieldM[1]):null,horseNumber:horseNoM?Number(horseNoM[1]):null,popularity:popularityM?Number(popularityM[1]):null,time:timeM?timeM[1]:'',pass,agari:agariM?Number(agariM[1]):null,margin:marginMatches.length?Number(marginMatches[marginMatches.length-1][1]):null,bodyWeight,weight:carriedWeight,jockey};
}
function parseJraPdfPage(page){
 const items=page.items||[],anchors=[];
 for(const x of items){if(x.x>=60&&x.x<=76&&/^\d{1,2}$/.test(x.t)&&x.y>95&&x.y<780){const n=Number(x.t);if(n>=1&&n<=18&&!anchors.some(a=>a.number===n&&Math.abs(a.y-x.y)<2.2))anchors.push({number:n,y:x.y});}}
 anchors.sort((a,b)=>a.y-b.y);if(!anchors.length)return {horses:[],anchorCount:0};
 const out=[],colRanges=pastRunLayout(items),dateGroups=pastRunDateGroups(items,colRanges);
 for(let i=0;i<anchors.length;i++){
  const a=anchors[i],top=i?(anchors[i-1].y+a.y)/2:98,bottom=i+1<anchors.length?(a.y+anchors[i+1].y)/2:780,block=items.filter(x=>x.y>=top&&x.y<bottom);
  const leftLines=groupPdfLines(block.filter(x=>x.x>=74&&x.x<215)),nameLine=leftLines.find(line=>line.items.some(x=>x.x<165&&x.t!=='父'&&x.t!=='母')&&!line.text.includes('プレレーティング'));
  let name='',odds=null,pop=null;
  if(nameLine){const lineText=nameLine.text,compact=lineText.replace(/\s+/g,''),oddsPop=compact.match(/(\d{1,3}(?:\.\d+)?)\((\d+)番人気\)/),oddsOnly=compact.match(/(\d{1,3}(?:\.\d+)?)$/);if(oddsPop){odds=Number(oddsPop[1]);pop=Number(oddsPop[2]);name=compact.slice(0,oddsPop.index);}else{if(oddsOnly)odds=Number(oddsOnly[1]);name=oddsOnly?compact.slice(0,oddsOnly.index):compact;}name=name.replace(/\s+/g,'').trim();}
  const bodyLine=leftLines.find(line=>/\d{3}kg/.test(line.text.replace(/\s+/g,''))),bodyCompact=bodyLine?.text.replace(/\s+/g,''),bodyM=bodyCompact?.match(/(\d{3})kg/),changeM=bodyCompact?.match(/\(([^)]*kg)\)/);
  const centralLines=groupPdfLines(block.filter(x=>x.x>=215&&x.x<254)),centralText=centralLines.map(x=>x.text).join(' '),centralCompact=centralText.replace(/\s+/g,'');
  const sexAgeM=centralCompact.match(/(牡|牝|騙|セ|せん馬?|騙馬?)(\d{1,2})/),currentWeightM=centralCompact.match(/(?<!\d)(\d{2}(?:\.\d)?)kg/);
  // 騎手欄は中央列の文字だけを対象にし、過去走日付・年/月/日を含む文字列を候補から除外する。
  // JRA PDFでは過去走の日付が近接座標に抽出される場合があるため、文字種と内容を二重に検証する。
  let jockey='';
  for(const line of centralLines){
   const t=String(line.text||'').trim(),c=t.replace(/\s+/g,'');
   if(!t||/(?:19|20)\d{2}|年|月|日|[0-9]/.test(c))continue;
   if(/(牡|牝|騙|セ|せん馬?|騙馬?)|kg|騎手|斤量|馬体重/.test(c))continue;
   if(c.length<2||c.length>12)continue;
   if(!/^[一-龥々〆ヵヶぁ-ゔァ-ヴー・.A-Za-z]+$/.test(c))continue;
   jockey=cleanJockeyName(t);if(jockey)break;
  }
  const gateItem=block.filter(x=>x.x>=52&&x.x<62&&/^[1-8]$/.test(x.t)).sort((x,y)=>Math.abs(x.y-a.y)-Math.abs(y.y-a.y))[0];
  const possible=dateGroups.filter(g=>g.y>=top-2&&g.y<bottom&&g.y<=a.y+4);
  const group=possible.sort((x,y)=>Math.abs(x.y-(a.y-12))-Math.abs(y.y-(a.y-12)))[0];
  const next=group?dateGroups.find(g=>g.y>group.y+4):null,cutBottom=group?Math.min(next?next.y-1.8:Infinity,group.y+36):bottom;
  const pastRuns=group?colRanges.map(([l,r],j)=>parseJraPdfRun(items,l,r,j+1,group.y,cutBottom)).filter(Boolean):[];
  const bySlot=n=>pastRuns.find(x=>x.entrySlot===n),rank=bySlot(1)?.rank||0;
  if(/(?:19|20)\d{2}|年|月|日|[0-9]/.test(String(jockey||'')))jockey='';
  out.push({id:uid()+out.length,gate:gateItem?Number(gateItem.t):null,number:a.number,name,sex:sexAgeM?.[1]||'',age:sexAgeM?Number(sexAgeM[2]):null,jockey,weight:currentWeightM?Number(currentWeightM[1]):null,bodyWeight:bodyM?Number(bodyM[1]):null,bodyWeightChange:changeM?changeM[1]:'',pop,odds,last:rank,second:bySlot(2)?.rank||0,third:bySlot(3)?.rank||0,fourth:bySlot(4)?.rank||0,margin:bySlot(1)?.margin??null,agari:bySlot(1)?.agari??null,style:'',mark:'',pastRuns,...parseBlood609(leftLines)});
 }
 return {horses:out,anchorCount:anchors.length};
}
function validateEntryDraft(list,meta){
 const errors=[],warnings=[];
 if(!Array.isArray(list)||list.length<3)errors.push('出走馬を3頭以上認識できませんでした。');
 if(list.length>18)errors.push('18頭を超える馬データが検出されました。JRA出馬表の構造を確認してください。');
 const seen=new Set();
 for(const h of list||[]){
  if(h.jockey&&/(?:19|20)\d{2}|\d+月|\d+日/.test(h.jockey))errors.push('馬番'+h.number+'の騎手欄に日付が含まれています。修正してください。');
  const n=Number(h.number);
  if(!Number.isInteger(n)||n<1||n>18)errors.push(`馬番が不正です（${h.name||'馬名不明'}）。`);else if(seen.has(n))errors.push(`馬番${n}が重複しています。`);else seen.add(n);
  if(!String(h.name||'').trim())errors.push(`馬番${h.number||'?'}の馬名を取得できませんでした。`);
  if(!Number.isInteger(Number(h.gate))||Number(h.gate)<1||Number(h.gate)>8)errors.push(`馬番${h.number}の枠番を取得できませんでした。`);
 }
 if(!meta?.name)errors.push('レース名を取得できません。出馬表のPDFを確認してください。');
 if(!knownRaceDate(meta?.date))errors.push('開催日を確認してください。');
 if(!JRA_VENUES.includes(meta?.course||''))errors.push('競馬場を取得できません。出馬表のPDFを確認してください。');
 if(!Number.isFinite(Number(meta?.distance))||Number(meta.distance)<800)errors.push('距離を取得できません。出馬表のPDFを確認してください。');
 if(!['芝','ダート'].includes(meta?.surface||''))errors.push('芝・ダートを取得できません。出馬表のPDFを確認してください。');
 const missingJ=(list||[]).filter(x=>!x.jockey).length,missingSex=(list||[]).filter(x=>!x.sex||!x.age).length,missingW=(list||[]).filter(x=>x.weight==null||!Number.isFinite(Number(x.weight))).length,missingPast=(list||[]).filter(x=>!x.pastRuns?.length).length;
 if(missingJ)warnings.push(`騎手を取得できない馬：${missingJ}頭`);if(missingSex)warnings.push(`性齢を取得できない馬：${missingSex}頭`);if(missingW)warnings.push(`斤量を取得できない馬：${missingW}頭`);if(missingPast)warnings.push(`過去走を取得できない馬：${missingPast}頭（新馬等を含む可能性があります）`);
 const questionable=(list||[]).filter(h=>{const runs=h.pastRuns||[],first=runs.find(r=>r.entrySlot===1),dated=runs.filter(r=>r.entrySlot).sort((a,b)=>a.entrySlot-b.entrySlot);return dated.length&&(!first||!first.raceName||!(Number(first.rank)>0||first.status)||dated.some((r,i)=>r.date&&meta?.date&&r.date>=meta.date||i&&r.date&&dated[i-1].date&&r.date>=dated[i-1].date))}).length;
 if(questionable)warnings.push(`前走の確認が必要な馬：${questionable}頭（前走欄のレース名・着順・日付を確認してください）`);
 if(!meta?.raceNumber||!Number.isInteger(Number(meta?.raceNumber))||Number(meta.raceNumber)<1||Number(meta.raceNumber)>12)errors.push('レース番号を確認できません。出馬表PDFを確認してください。');
 if(meta?.unsupported)errors.push('対象はJRA平地重賞・リステッド・オープン特別です。');else if(!['GⅠ','GⅡ','GⅢ','L','OP'].includes(meta?.grade))errors.push('公式出馬表を確認して競走区分を選んでください。');
 const nums=[...seen].sort((a,b)=>a-b);if(nums.length&&nums.some((n,i)=>n!==i+1))warnings.push('馬番に欠番があります。取消・除外またはPDFの読み取り漏れがないか確認してください。');
 return {ok:errors.length===0,errors,warnings};
}
function prepareEntryDraft(list,meta,source='pdf',anchorCount=null){
 const incoming=Array.isArray(list)?list:[];
 entryDraft=incoming.map((h,i)=>({
  id:h.id||uid()+i,
  gate:h.gate==null?null:num(h.gate,null),
  number:h.number==null?null:num(h.number,null),
  name:String(h.name||'').trim(),
  sex:String(h.sex||'').trim(),
  age:h.age==null||h.age===''?null:num(h.age,null),
  jockey:String(h.jockey||'').trim(),
  ...pedigreeFields609(h),
  weight:h.weight==null||h.weight===''?null:num(h.weight,null),
  bodyWeight:h.bodyWeight==null||h.bodyWeight===''?null:num(h.bodyWeight,null),
  bodyWeightChange:String(h.bodyWeightChange||'').trim(),
  pop:h.pop==null||h.pop===''?null:num(h.pop,null),
  odds:h.odds==null||h.odds===''?null:num(h.odds,null),
  last:num(h.last,0),second:num(h.second,0),third:num(h.third,0),fourth:num(h.fourth,0),
  margin:h.margin==null?null:num(h.margin,null),agari:h.agari==null?null:num(h.agari,null),
  style:String(h.style||''),mark:String(h.mark||''),
  pastRuns:(Array.isArray(h.pastRuns)?h.pastRuns:[]).slice(0,4).map(r=>({...r}))
 }));
 entryDraftMeta={...(meta||{})};
 if(!entryDraftMeta.rawHeader)entryDraftMeta=classify60(entryDraftMeta);
 entryDraftDiagnostics={source,anchorCount,extraError:''};
 if(source==='pdf'&&Number.isFinite(Number(anchorCount))&&Number(anchorCount)!==entryDraft.length){
  entryDraftDiagnostics.extraError=`PDFの馬番アンカー数（${anchorCount}）と抽出頭数（${entryDraft.length}）が一致しません。登録を停止しました。`;
 }
 if(entryDraft.length>18)entryDraftDiagnostics.extraError=`18頭を超える出走馬（${entryDraft.length}頭）が検出されました。未対応レイアウトまたは誤認識の可能性があるため登録できません。`;
 renderEntryPreview();requestAnimationFrame(()=>{$('entryPreview').scrollIntoView({block:'start'})});
 const validation=validateEntryDraft(entryDraft,entryDraftMeta);
 if(entryDraftDiagnostics.extraError||!validation.ok){
  setStatus('entryStatus','PDFをプレビューに変換しましたが、必須情報または頭数に不整合があります。内容を確認・修正してください。','err');
 }else{
  const warningCount=validation.warnings.length;
  setStatus('entryStatus',`${entryDraft.length}頭を解析しました。レース条件・馬ごとの情報を確認してから登録してください。${warningCount?` 確認事項：${warningCount}件。`:''}`,'ok');
 }
}

function previewFirstRunCells(h,i){
 const pdf=entryDraftDiagnostics.source==='pdf',run=pdf?h.pastRuns.find(r=>r.entrySlot===1):h.pastRuns[0];
 const input=(f,t,v)=>`<td><input class="cell-input preview-run-input preview-run-${f}" data-run-i="${i}" data-run-f="${f}" type="${t}" value="${esc(v??'')}" ${pdf?'':'disabled'}></td>`;
 return input('date','date',run?.date)+input('raceName','text',run?.raceName)+input('rank','text',run?.rank||run?.status||'');
}
function renderEntryPreview(){
 const prevWrap=$('entryPreview').querySelector('.table-wrap'),scroll=prevWrap?.scrollTop||0;
 if(!entryDraft.length){$('entryPreview').innerHTML='';step608();return;}
 const v=validateEntryDraft(entryDraft,entryDraftMeta||{}),m=entryDraftMeta||{};if(entryDraftDiagnostics.extraError)v.errors.push(entryDraftDiagnostics.extraError);v.ok=v.errors.length===0;
 $('entryPreview').innerHTML=`<div class="panel" style="padding:12px"><h3 style="font-size:14px;margin:0 0 8px">出馬表PDF解析プレビュー（${entryDraft.length}頭）</h3><p class="hint">全頭を確認し、誤りは欄内で修正してください。未発表の馬体重は空欄で登録できます。</p><p><b>${esc([m.date,m.raceNumber?m.raceNumber+'R':'番号未取得',m.name,m.grade||'格付け未取得',m.course,m.surface,m.distance?m.distance+'m':''].join('　'))}</b></p>${v.errors.length?`<div class="warning"><b>登録できません。</b><br>${v.errors.map(esc).join('<br>')}</div>`:''}${v.warnings.length?`<div class="warning" style="margin-top:8px"><b>確認事項</b><br>${v.warnings.map(esc).join('<br>')}</div>`:''}<div class="table-wrap" style="margin-top:10px"><table style="min-width:1430px"><thead><tr><th>枠</th><th>馬番</th><th>馬名</th><th>性別</th><th>年齢</th><th>騎手</th><th>斤量</th><th>馬体重</th><th>増減</th><th>前走日</th><th>前走レース名</th><th>着順</th><th>走数</th><th>過去走</th></tr></thead><tbody>${entryDraft.map((h,i)=>`<tr>${[['gate',h.gate,'number'],['number',h.number,'number'],['name',h.name,'text'],['sex',h.sex,'text'],['age',h.age,'number'],['jockey',h.jockey,'text'],['weight',h.weight,'number'],['bodyWeight',h.bodyWeight,'number'],['bodyWeightChange',h.bodyWeightChange,'text']].map(([f,val,t])=>`<td><input class="cell-input" data-ei="${i}" data-ef="${f}" type="${t}" value="${esc(val??'')}"></td>`).join('')}${previewFirstRunCells(h,i)}<td>${h.pastRuns?.length||0}</td><td>${(h.pastRuns||[]).length?`<details><summary>${h.pastRuns.length}走の詳細</summary><div class="runFly59">${h.pastRuns.map((r,j)=>`<div style="padding:4px 0;border-bottom:1px solid var(--line)"><b>${r.entrySlot||j+1}走目</b> ${esc(r.date||'日付不明')} ${esc(r.course||'')} ${esc(r.raceName||'')}｜${r.distance||'—'}m ${esc(r.surface||'')}・${esc(r.going||'馬場不明')}｜${r.rank?r.rank+'着':esc(r.status||'—')} 着差${r.margin??'—'}｜${esc(r.time||'')}｜通過 ${esc(r.pass||'—')}｜上がり${r.agari??'—'}｜馬体重${r.bodyWeight??'—'}kg｜斤量${r.weight??'—'}kg｜${esc(r.jockey||'')}</div>`).join('')}</div></details>`:'—'}</td></tr>`).join('')}</tbody></table></div><div class="actions"><button id="registerEntryBtn" ${v.ok?'':'disabled'}>確認して出走馬を登録</button><button class="secondary" id="discardEntryBtn">確認を取り消す</button></div></div>`;
 preview60(m);
 if(entryDraftDiagnostics.source==='pdf')$('entryPreview').insertAdjacentHTML('beforeend',pdfAudit157(entryDraft,m));
  for(const tr of $('entryPreview').querySelectorAll('tbody tr'))[...tr.cells].forEach((c,j)=>{c.dataset.label=$('entryPreview').querySelectorAll('th')[j].textContent;c.querySelector('input')?.setAttribute('aria-label',(tr.rowIndex)+'頭目の'+c.dataset.label)});
  $('entryPreview').querySelectorAll('[data-ei]').forEach(el=>el.addEventListener('change',e=>{const i=num(e.target.dataset.ei),f=e.target.dataset.ef,val=e.target.value;entryDraft[i][f]=['gate','number','age','weight','bodyWeight','pop','odds'].includes(f)?(val===''?null:num(val,null)):val;renderEntryPreview();}));
 $('entryPreview').querySelectorAll('[data-run-f]').forEach(el=>el.addEventListener('change',e=>{
  const h=entryDraft[Number(e.target.dataset.runI)],f=e.target.dataset.runF,v=e.target.value.trim();if(!h)return;
  let r=h.pastRuns.find(x=>x.entrySlot===1);if(!r){if(!v)return;r={entrySlot:1,date:'',raceName:'',rank:null,status:''};h.pastRuns.unshift(r)}
  if(f==='rank'){
   const m=v.match(/^(\d{1,2})(?:着)?$/),n=m?Number(m[1]):null;
   if(v&&!(n>=1&&n<=18)&&!['中止','競走中止','取消','除外','失格'].includes(v)){alert('前走着順は1〜18、または中止・取消・除外・失格を入力してください。');e.target.value=r.rank||r.status||'';return}
   r.rank=n>=1&&n<=18?n:null;r.status=r.rank?'':v;
  }else r[f]=v;
  h.last=r.rank||0;renderEntryPreview();
 }));
 $('registerEntryBtn').onclick=registerEntryDraft;$('discardEntryBtn').onclick=()=>{entryDraft=[];entryDraftMeta=null;entryDraftDiagnostics={};$('entryPreview').innerHTML='';setStatus('entryStatus','解析プレビューを破棄しました。','ok');step608()}; $('entryPreview').querySelector('.table-wrap').scrollTop=scroll;previewBlood609();step608();
}
function applyEntryMeta(meta){
 if(meta.name)$('raceName').value=meta.name;
 if(meta.date)$('raceDate').value=meta.date;
 $('raceNumber').value=meta.raceNumber||'';
 $('grade').value=meta.grade||'';
 if(meta.course)$('course').value=meta.course;
 if(meta.distance)$('distance').value=meta.distance;
 if(meta.surface)$('surface').value=meta.surface;
 // 馬場状態は出馬表の情報ではない。別レースの状態を誤って引き継がないよう未設定に戻す。
 $('going').value='';
}
function pastRunKey(run){return [run.date||'',norm(run.raceName||run.name||''),run.course||'',run.distance||'',run.surface||''].join('|');}
function enrichFromHorseRecords(list){
 return (list||[]).map(h=>{
  const record=horseRecords.find(x=>norm(x.name)===norm(h.name)),current=Array.isArray(h.pastRuns)?h.pastRuns:[],stored=Array.isArray(record?.runs)?record.runs:[];
  const merged=[],seen=new Set();
  for(const run of [...current,...stored]){const key=pastRunKey(run);if(seen.has(key))continue;seen.add(key);merged.push({...run});}
  merged.sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
  const runs=merged.slice(0,4);
  return {...h,pastRuns:runs,last:runs[0]?.rank??h.last??0,second:runs[1]?.rank??h.second??0,third:runs[2]?.rank??h.third??0,fourth:runs[3]?.rank??h.fourth??0,margin:runs[0]?.margin??h.margin??null,agari:runs[0]?.agari??h.agari??null};
 });
}
async function registerEntryDraft(){
 const v=validateEntryDraft(entryDraft,entryDraftMeta||{});
 if(entryDraftDiagnostics.extraError||!v.ok){setStatus('entryStatus','必須項目または馬番に不整合があるため登録できません。プレビューを確認してください。','err');return;}
 if(horses.length&&!confirm('現在画面に表示されている出走馬データを、今回確認した出馬表の内容に置き換えますか？予想履歴・確定結果は保持されます。'))return;
 const before=snapshot(),main=document.querySelector('main');main.inert=true;
 try{
  const incoming=entryDraft.map((h,i)=>({...h,id:uid()+i,pastRuns:Array.isArray(h.pastRuns)?h.pastRuns.slice(0,4):[]}));
  const parsed=(entryDraftDiagnostics.source==='pdf'?incoming.map(h=>{
   const cutoff=entryDraftMeta?.date,entryPastRuns=h.pastRuns.map(r=>({...r})),runs=entryPastRuns.filter(r=>!r.date||knownRaceDate(r.date)&&r.date<cutoff).map(r=>({...r})),at=n=>runs.find(r=>Number(r.entrySlot)===n);
   return {...h,entryPastRuns,pastRuns:runs,last:at(1)?.rank||0,second:at(2)?.rank||0,third:at(3)?.rank||0,fourth:at(4)?.rank||0,margin:at(1)?.margin??null,agari:at(1)?.agari??null};
  }):enrichFromHorseRecords(incoming)).sort((a,b)=>a.number-b.number);
  applyEntryMeta(entryDraftMeta||{});
  entryRaceInfo={...raceInfo(),postTime:entryDraftMeta?.postTime||'',fromPdf:entryDraftDiagnostics.source==='pdf'};
  addEntry621(entryRaceInfo,incoming,entryDraftDiagnostics.source);
  clearDraft57();horses=parsed;
  render();
  if(!await save())throw Error('端末への保存に失敗しました。');
  const registeredCount=horses.length;
  entryDraft=[];entryDraftMeta=null;entryDraftDiagnostics={};$('entryPreview').innerHTML='';$('entryImportPanel').open=false;step608();main.inert=false;jump59('predictionPanel');
  setStatus('entryStatus',`${registeredCount}頭を登録しました。レース情報で馬場状態を選んでください。`,'ok');
 }catch(err){applySnapshot(before);setStatus('entryStatus','登録できませんでした。直前の出走馬データを維持しました：'+(err?.message||err),'err');}
 finally{main.inert=false}
}
function extractMetaFromPlainText(text){const t=normalizePdfText(text);const d=t.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);const venue=JRA_VENUES.find(v=>t.includes(v))||'';const rn=t.match(new RegExp('(?:'+JRA_VENUES.join('|')+')\\s*(\\d{1,2})R'));const tm=t.match(/第\s*\d+\s*回\s*(.+?)(?=\s+(?:東京|中山|京都|阪神|中京|新潟|福島|札幌|函館|小倉)\s*\d{1,2}R|\s+本賞金|$)/);const cm=t.match(/コース\s*(\d{3,4})\s*m\s*(芝|ダ)/)||t.match(/(\d{3,4})\s*m\s*(芝|ダ)/);const name=tm?tm[1].trim().replace(/^第\s*\d+\s*回\s*/,''):'';const date=d?`${d[1]}-${String(d[2]).padStart(2,'0')}-${String(d[3]).padStart(2,'0')}`:'';return classify60({rawHeader:t,name,date,raceNumber:rn?Number(rn[1]):null,course:venue,distance:cm?Number(cm[1]):null,surface:cm?(cm[2]==='芝'?'芝':'ダート'):'',grade:resolveJraGrade(name,date)});}
function parseEntryTextToDraft(){const raw=$('entryText').value;if(!raw.trim()){setStatus('entryStatus','全文テキストを貼り付けてください。','err');return;}const parsed=parseEntryText(raw);const meta=extractMetaFromPlainText(raw);if(!parsed.length){setStatus('entryStatus','全文テキストを出走馬データとして認識できませんでした。JRA公式PDFのアップロードをお試しください。数字だけの行を馬データと推測して登録することはしません。','err');return;}prepareEntryDraft(parsed,meta,'clipboard');}
async function ocrJraResultTableRows(pageCanvas,worker,statusId='resultStatus'){
 const w=pageCanvas.width,h=pageCanvas.height,ctx=pageCanvas.getContext('2d');if(!ctx)return [];
 const x0=Math.round(w*.047),x1=Math.round(w*.84),y0=Math.round(h*.07),y1=Math.round(h*.30),data=ctx.getImageData(x0,y0,x1-x0,y1-y0).data,lineCandidates=[];
 for(let yy=0;yy<y1-y0;yy++){
  let dark=0;for(let xx=0;xx<x1-x0;xx+=2){const k=(yy*(x1-x0)+xx)*4,r=data[k],g=data[k+1],b=data[k+2];if(r<115&&g<130&&b<115)dark++;}
  if(dark>(x1-x0)/2.8)lineCandidates.push(yy+y0);
 }
 const lines=[];for(const yy of lineCandidates){const last=lines[lines.length-1];if(last&&yy-last[last.length-1]<=4)last.push(yy);else lines.push([yy]);}
 const bounds=lines.map(a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length));if(bounds.length<5||bounds.length>24)return [];
 const rowBounds=bounds.slice(1);if(rowBounds.length<4)return [];
 const rowCount=rowBounds.length-1,items=[],up=4;await worker.setParameters({tessedit_pageseg_mode:'7'});
 for(let i=0;i<rowCount;i++){
  const top=rowBounds[i]+1,bottom=rowBounds[i+1]-1;if(bottom-top<5)continue;
  const rowCanvas=document.createElement('canvas');rowCanvas.width=(x1-x0)*up;rowCanvas.height=(bottom-top)*up;const rc=rowCanvas.getContext('2d');if(!rc)continue;
  rc.imageSmoothingEnabled=true;rc.imageSmoothingQuality='high';rc.drawImage(pageCanvas,x0,top,x1-x0,bottom-top,0,0,rowCanvas.width,rowCanvas.height);
  setStatus(statusId,`📋 結果表を行ごとにOCR解析中：${i+1}/${rowCount}頭`);
  const {data:rd}=await worker.recognize(rowCanvas);const centerY=((top+bottom)/2)/h*842;
  for(const word of rd.words||[]){if(!word.text?.trim()||!word.bbox)continue;items.push({x:(x0+word.bbox.x0/up)/w*595,y:centerY,t:normalizePdfText(word.text),confidence:Number(word.confidence)||0,rowIndex:i+1});}
  rowCanvas.width=0;rowCanvas.height=0;
 }
 return items;
}
async function ocrJraResultAuxText(pageCanvas,worker){
 const w=pageCanvas.width,h=pageCanvas.height,ctx=pageCanvas.getContext('2d');if(!ctx)return '';
 const run=async(xr,yr,psm)=>{const x=Math.round(w*xr[0]),y=Math.round(h*yr[0]),cw=Math.round(w*(xr[1]-xr[0])),ch=Math.round(h*(yr[1]-yr[0])),up=4,c=document.createElement('canvas');c.width=cw*up;c.height=ch*up;const cx=c.getContext('2d');cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';cx.drawImage(pageCanvas,x,y,cw,ch,0,0,c.width,c.height);await worker.setParameters({tessedit_pageseg_mode:String(psm)});const {data}=await worker.recognize(c);c.width=0;c.height=0;return data.text||'';};
 const header=await run([.035,.97],[.035,.082],6),condition=await run([.32,.79],[.045,.09],6),payoutLeft=await run([.025,.435],[.385,.472],6),payout=await run([.025,.98],[.385,.472],6);return '\n'+header+'\n'+condition+'\n__JRA_PAYOUT_LEFT__\n'+payoutLeft+'\n__JRA_PAYOUT_ROW__\n'+payout;
}
async function extractPdfPositioned(file,statusId='entryStatus',resultMode=false){
 const pdfjs=await loadPdfJs();
 const pdfData=new Uint8Array(await file.arrayBuffer());let pdf;try{pdf=await pdfjs.getDocument({data:pdfData,isEvalSupported:false,useSystemFonts:true}).promise;}catch(workerErr){try{pdf=await pdfjs.getDocument({data:pdfData,isEvalSupported:false,useSystemFonts:true,disableWorker:true,isEvalSupported:false}).promise;}catch(fallbackErr){throw new Error('PDFを開けませんでした。PDF.jsのWorker起動またはページデータの読み込みに失敗しました。'+(fallbackErr?.message||workerErr?.message||''));}}const pages=[];let ocrWorker=null,ocrPages=0,allText='';
 try{for(let n=1;n<=pdf.numPages;n++){if(!resultMode)setStatus(statusId,'PDF解析中：'+n+' / '+pdf.numPages+'ページ');const page=await pdf.getPage(n),content=await page.getTextContent(),view=page.view,width=view[2]-view[0],height=view[3]-view[1],sx=595/width,sy=842/height,sourceItems=(content.items||[]).filter(it=>it.str?.trim()&&Array.isArray(it.transform)&&it.transform.length>=6),sourceChars=sourceItems.reduce((n,it)=>n+String(it.str||'').length,0),sourceText=sourceItems.map(it=>it.str).join(' '),hasUsableText=resultMode?(sourceItems.length>=20&&sourceChars>=220&&/着順/.test(sourceText)&&/馬番/.test(sourceText)):(sourceItems.length>=20);let items=[];
  if(hasUsableText){for(const it of sourceItems){const t=normalizePdfText(it.str);if(!t)continue;items.push({x:(it.transform[4]-view[0])*sx,y:(view[3]-it.transform[5])*sy,w:Math.abs(Number(it.width)||0)*sx,t,confidence:100});}}
  else{if(!ocrWorker)ocrWorker=await createJraOcrWorker(statusId);const viewport=page.getViewport({scale:resultMode?2.0:3.0}),canvas=document.createElement('canvas');canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);const ctx=canvas.getContext('2d');if(!ctx)throw new Error('PDFページ画像を作成できませんでした。');await page.render({canvasContext:ctx,viewport}).promise;if(resultMode){const rowItems=await ocrJraResultTableRows(canvas,ocrWorker,statusId);await ocrWorker.setParameters({tessedit_pageseg_mode:'3'});setStatus(statusId,'📖 レース全体を追加確認しています…');const fullPage=await ocrWorker.recognize(canvas);allText+='\n__JRA_FULL_PAGE__\n'+(fullPage.data.text||'');canvas.width=0;canvas.height=0;setStatus(statusId,'💴 払戻欄を高解像度で確認しています…');const hiViewport=page.getViewport({scale:3.0}),hiCanvas=document.createElement('canvas');hiCanvas.width=Math.ceil(hiViewport.width);hiCanvas.height=Math.ceil(hiViewport.height);const hiCtx=hiCanvas.getContext('2d');if(hiCtx){await page.render({canvasContext:hiCtx,viewport:hiViewport}).promise;try{const auxText=await ocrJraResultAuxText(hiCanvas,ocrWorker);allText+='\n'+auxText;}finally{hiCanvas.width=0;hiCanvas.height=0;}}if(rowItems.length>=3)items=rowItems;else{items=(fullPage.data.words||[]).filter(w=>w.text?.trim()&&w.bbox).map(w=>({x:w.bbox.x0*595/viewport.width,y:w.bbox.y0*842/viewport.height,t:normalizePdfText(w.text),confidence:Number(w.confidence)||0}));}}else{const {data}=await ocrWorker.recognize(canvas);items=(data.words||[]).filter(w=>w.text?.trim()&&w.bbox).map(w=>({x:w.bbox.x0*595/viewport.width,y:w.bbox.y0*842/viewport.height,t:normalizePdfText(w.text),confidence:Number(w.confidence)||0}));allText+='\n'+(data.text||'');}canvas.width=0;canvas.height=0;ocrPages++;}
  if(hasUsableText)allText+='\n'+groupPdfLines(items).map(g=>g.text).join('\n');pages.push({items,width,height,pageNumber:n,ocrUsed:!hasUsableText});
 }}finally{if(ocrWorker)await ocrWorker.terminate();}
 return {pages,numPages:pdf.numPages,ocrPages,text:allText};
}
function parseJraPdfDocument(doc){const pages=(doc.pages||[]).map(page=>({...page,items:(page.items||[]).map(item=>({...item,t:normalizePdfText(item.t)}))}));const meta=parseJraPdfMeta(pages),horses=[];let anchorCount=0;for(const page of pages){const parsed=parseJraPdfPage(page);horses.push(...parsed.horses);anchorCount+=parsed.anchorCount;}const seen=new Set();const duplicate=[];for(const h of horses){if(seen.has(Number(h.number)))duplicate.push(h.number);seen.add(Number(h.number));}return {horses,meta,anchorCount,duplicate};}
function jraEditDistance(a,b){const dp=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=0;i<=a.length;i++)dp[i][0]=i;for(let j=0;j<=b.length;j++)dp[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return dp[a.length][b.length];}
function longestCommonSubstringLength(a,b){if(!a||!b)return 0;let prev=Array(b.length+1).fill(0),best=0;for(let i=1;i<=a.length;i++){const next=Array(b.length+1).fill(0);for(let j=1;j<=b.length;j++){if(a[i-1]===b[j-1]){next[j]=prev[j-1]+1;if(next[j]>best)best=next[j];}}prev=next;}return best;}
function closestKnownJraRaceName(raw){const source=normalizeRaceNameForGrade(raw);if(!source)return '';const aliases=[...new Set(Object.values(JRA_GRADE_ALIASES_2026).flat())];for(const alias of aliases){const key=normalizeRaceNameForGrade(alias);if(key&&source.includes(key))return alias;}let best='',bestScore=0;for(const alias of aliases){const key=normalizeRaceNameForGrade(alias);if(key.length<4)continue;const common=longestCommonSubstringLength(key,source),score=common/Math.min(key.length,source.length);if(common>=8&&score>bestScore){bestScore=score;best=alias;}}return bestScore>=.58?best:'';}
function parseJraResultMeta(text){
 const t=normalizePdfText(text),d=t.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/),venue=JRA_VENUES.find(v=>t.includes(v))||'';
 const rn=t.match(new RegExp(venue+'\\s*(\d{1,2})R'))||t.match(/\b(\d{1,2})R\b/),titleArea=t.match(/第\s*\d+\s*回\s*(.+?)(?=\s*(?:[23４4]歳|古馬|オープン|コース|本賞金|G\s*[ⅠⅡⅢ123]|芝\s*\d{3,4}|ダ\s*\d{3,4}))/i),title=titleArea||t.match(/第\s*\d+\s*回\s*(.+?)(?=\s*[（(]?G\s*[ⅠⅡⅢ123]|\s*芝\s*\d{3,4}\s*m|\s*ダ\s*\d{3,4}\s*m|$)/i);
 let rawName=title?title[1].replace(/第\s*\d+\s*回/g,'').replace(/罰目|MSS|MSO/g,'').trim():'';let name=closestKnownJraRaceName(rawName)||closestKnownJraRaceName(t)||'';name=name.replace(/[（(]?(?:G\s*[ⅠⅡⅢ123])[）)]?.*$/i,'').trim();
 const dateKey=d?`${d[1]}-${d[2]}-${d[3]}`:'',gm=t.match(/(?:^|[\s　])G[ \t]*(Ⅰ|Ⅱ|Ⅲ|[123])(?=$|[\s　,、)）])/i),grade=resolveJraGrade(name,dateKey)||(gm?({'1':'GⅠ','2':'GⅡ','3':'GⅢ','Ⅰ':'GⅠ','Ⅱ':'GⅡ','Ⅲ':'GⅢ'})[gm[1].toUpperCase()]:'');
 const dm=t.match(/(?:芝|ダ)\s*(\d{3,4})\s*m/)||t.match(/(\d{3,4})\s*m\s*(芝|ダ)/),surface=t.includes('芝')?'芝':t.includes('ダ')?'ダート':'';
 const goingM=t.match(/馬場\s*[:：]?\s*(稍重|不良|重|良)/)||t.match(/(?:芝|ダ)\s*[:：]?\s*(稍重|不良|重|良)/)||t.match(/(稍重|不良|重|良)\s*(?:馬場|芝|ダ)/),going=goingM?goingM[1]:(/(?:馬場|芝|ダ)\s*[:：]?\s*征重/.test(t)?'稍重':'');
 return {name,date:d?`${d[1]}-${String(d[2]).padStart(2,'0')}-${String(d[3]).padStart(2,'0')}`:'',raceNumber:rn?Number(rn[1]):null,course:venue,distance:dm?Number(dm[1]):null,surface,grade,going};
}
function resultColumnText(items,left,right){return items.filter(x=>x.x>=left&&x.x<right).sort((a,b)=>a.x-b.x).map(x=>x.t).join('').replace(/\s+/g,'').trim();}
function parseJraPayouts(text,results=[]){
 const source=String(text||'');
 const markedLeft=source.includes('__JRA_PAYOUT_LEFT__');
 const leftRaw=markedLeft?source.split('__JRA_PAYOUT_LEFT__')[1].split('__JRA_PAYOUT_ROW__')[0]:source;
 const rowRaw=source.includes('__JRA_PAYOUT_ROW__')?source.split('__JRA_PAYOUT_ROW__')[1].split('__JRA_FULL_PAGE__')[0]:source;const pageRaw=source.includes('__JRA_FULL_PAGE__')?source.split('__JRA_FULL_PAGE__')[1]:'';const fullRaw=rowRaw;
 const makeLines=s=>String(s||'').replace(/\r/g,'').split('\n').map(v=>v.normalize('NFKC').replace(/[\u200b\uFEFF]/g,'').replace(/[戶⼀⼆⼈⼝⼤⼥⼦⼩⼭⼼⼿⽂⽅⽇⽉⽊⽑⽗⺟⽥⽰⽴⾊⾎⾏⾒⾕⾚⾛⾥⾦⾵⾺⾼⿅⻄⻲⻑⻩⻔]/g,c=>PDF_GLYPH_MAP[c]||c).replace(/[|｜]/g,' ').replace(/[\t　 ]+/g,' ').trim()).filter(Boolean);
 const leftLines=makeLines(leftRaw),fullLines=makeLines(fullRaw),pageLines=makeLines(pageRaw);
 const moneyMatches=s=>[...String(s||'').matchAll(/([0-9][0-9.,]{0,9})\s*円/g)].map(m=>({raw:m[1],amount:Number(m[1].replace(/[^0-9]/g,''))})).filter(x=>Number.isFinite(x.amount)&&x.amount>0);
 const top=results.filter(r=>Number(r.rank)>0&&Number(r.number)>0).sort((a,b)=>Number(a.rank)-Number(b.rank));
 const top3=top.slice(0,3),top2=top.slice(0,2);
 const pair=(a,b)=>[Number(a),Number(b)].sort((x,y)=>x-y).join('-');
 const trioCombo=top3.map(r=>Number(r.number)).sort((a,b)=>a-b).join('-');
 const ordered2=top2.map(r=>Number(r.number)).join('-');
 const findLabel=(lines,labelRe,stopRe)=>{
  for(let i=0;i<lines.length;i++){
   const line=lines[i],m=labelRe.exec(line);if(!m)continue;
   let tail=line.slice(m.index+m[0].length);
   if(stopRe){const stop=stopRe.exec(tail);if(stop)tail=tail.slice(0,stop.index);}
   return {index:i,tail};
  }
  return null;
 };
 const firstMoney=segment=>moneyMatches(segment)[0]||null;
 const getSingle=(lines,labelRe,stopRe,combination)=>{
  const hit=findLabel(lines,labelRe,stopRe);if(!hit)return null;
  const money=firstMoney(hit.tail);if(!money)return null;
  return {combination:combination||'',amount:money.amount};
 };
 const winner=top.find(r=>Number(r.rank)===1)||top[0];
 const win=getSingle(leftLines,/単\s*勝/,/馬単|複\s*[勝騰]|枠\s*連|馬連|ワイド/,String(winner?.number||''))
   ||getSingle(fullLines,/単\s*勝/,/馬単|複\s*[勝騰]|枠\s*連|馬連|ワイド/,String(winner?.number||''));
 // 複勝は左半分の独立OCRから3つの払戻額を抽出し、実際の1～3着に対応づける。
 let place=[];
 const placeHit=findLabel(leftLines,/複\s*[勝騰]/,/枠\s*連|馬連/);
 if(placeHit){
  const placeText=markedLeft?[placeHit.tail,...leftLines.slice(placeHit.index+1)].join('\n'):placeHit.tail;
  const amountList=moneyMatches(placeText).slice(0,markedLeft?3:1);
  place=amountList.map((m,i)=>({combination:String(top3[i]?.number||''),amount:m.amount})).filter(x=>x.combination);
 }
 // 枠連は組番のOCRが明瞭な場合のみ保存。払戻金額だけを誤って組番と結びつけない。
 const frameHit=findLabel(fullLines,/枠\s*連/,/馬連|ワイド|馬単|(?:3|三)連複|(?:3|三)連単/);
 let frame=null;
 if(frameHit){
  const combo=frameHit.tail.match(/(\d{1,2})\s*[-ー－]\s*(\d{1,2})/),money=firstMoney(frameHit.tail);
  if(combo&&money&&Number(combo[1])<=8&&Number(combo[2])<=8)frame={combination:`${Number(combo[1])}-${Number(combo[2])}`,amount:money.amount};
 }
 const quinella=getSingle(fullLines,/馬\s*連/,/(?:3|三)連単|ワイド|馬単|(?:3|三)連複/,top2.length===2?pair(top2[0].number,top2[1].number):'');
 const exacta=getSingle(fullLines,/馬\s*単/,/複\s*[勝騰]|枠\s*連|馬連|ワイド|(?:3|三)連複|(?:3|三)連単/,ordered2);
 // ワイドはワイド見出し以降、3連複見出しより前にある3組を読み取る。
 let wide=[];
 const wideHit=findLabel(fullLines,/ワイ\s*ド|ワイド/,/(?:3|三)連複|(?:3|三)連単/);
 if(wideHit){
  let wideText=wideHit.tail;
  for(let i=wideHit.index+1;i<fullLines.length;i++){
   if(/(?:3|三)\s*連\s*(?:複|単)/.test(fullLines[i]))break;
   wideText+='\n'+fullLines[i];
  }
  const parsed=[...wideText.matchAll(/(\d{1,2})\s*[-ー－]\s*(\d{1,2})\s*([0-9][0-9.,]{0,9})\s*円/g)].map(m=>({combination:pair(m[1],m[2]),amount:Number(m[3].replace(/[^0-9]/g,''))})).filter(x=>x.amount>0);
  const expected=top3.length===3?[pair(top3[0].number,top3[1].number),pair(top3[0].number,top3[2].number),pair(top3[1].number,top3[2].number)]:[];
  wide=parsed.slice(0,3).map((v,i)=>({...v,combination:expected.includes(v.combination)?v.combination:(expected[i]||v.combination)}));
 }
 const trio=getSingle(fullLines,/(?:3|三)\s*連\s*複/,/(?:3|三)\s*連\s*単|馬連/,trioCombo);
 const readAmountAfterCombo=(lines,combo)=>{if(!combo)return null;for(const line of lines){const at=line.indexOf(combo);if(at<0)continue;const tail=line.slice(at+combo.length),m=tail.match(/([0-9][0-9.,]{2,9})\s*(?:円|[0-9]{1,3}番人気|$)/);if(m){const amount=Number(m[1].replace(/[^0-9]/g,''));if(Number.isFinite(amount)&&amount>0)return {combination:combo,amount};}}return null;};
 const trifectaCombo=top3.map(r=>Number(r.number)).join('-');
 const trifecta=getSingle(pageLines,/(?:3|三)\s*連\s*単/,null,trifectaCombo)||readAmountAfterCombo(pageLines,trifectaCombo)||getSingle(fullLines,/(?:3|三)\s*連\s*単/,null,trifectaCombo);
 if(!frame){const gates=top2.map(r=>Number(r.gate)).filter(n=>n>=1&&n<=8);if(gates.length===2){const frameCombo=gates.sort((a,b)=>a-b).join('-');frame=readAmountAfterCombo(pageLines,frameCombo)||readAmountAfterCombo(fullLines,frameCombo);}}
 return {win,place,frame,quinella,wide,exacta,trio,trifecta,raw:fullRaw};
}
function parseJraResultWords(items,text=''){
 const clean=(items||[]).filter(x=>x.t).map(x=>({...x,t:normalizePdfText(x.t)})),groups=groupPdfLines(clean,3.0),results=[],conf=[],numberCorrections=[],nameCorrections=[],jockeyCorrections=[],fullText=String(text||'')+' '+groups.map(g=>g.text).join(' '),meta=parseJraResultMeta(fullText),currentInfo=raceInfo(),matchInfo={...currentInfo,...Object.fromEntries(Object.entries(meta).filter(([k,v])=>v!==''&&v!==null&&v!==undefined))},saved=history.filter(h=>sameRaceCore(h.race,matchInfo)).sort((a,b)=>String(b.recordedAt).localeCompare(String(a.recordedAt)))[0],matchHorses=saved?.predictions?.length?saved.predictions:(sameRaceCore(entryRaceInfo,matchInfo)?horses:[]);
 // Coordinates are normalized to a 595 x 842 point page. These bands match the JRA "レース結果（印刷用）" table.
 for(const g of groups){if(g.y<65||g.y>260)continue;const it=g.items;
  const rankT=resultColumnText(it,29,50),gateT=resultColumnText(it,50,65),numT=resultColumnText(it,64,78),numberDigits=numT.replace(/\D/g,''),numberM=numT.match(/\d{1,2}/),rankM=rankT.match(/\d{1,2}/),rowIndex=it.find(x=>Number.isInteger(x.rowIndex))?.rowIndex;let number=numberM?Number(numberM[0]):null;if(numberDigits.length===3&&Number(numberDigits.slice(-2))<=18)number=Number(numberDigits.slice(-2));const statusT=rankT.match(/中止|競走中止|失格|取消|除外|降着/)?.[0]||'';let rank=rankM&&Number(rankM[0])>=1&&Number(rankM[0])<=18?Number(rankM[0]):(statusT?null:Number(rowIndex||0));if(!statusT&&Number.isInteger(rowIndex)&&rowIndex>=10&&rowIndex<=18&&rankM&&Number(rankM[0])===Math.floor(rowIndex/10))rank=rowIndex;const rowCanBeKept=Number.isInteger(rowIndex)&&rowIndex>=1&&rowIndex<=18;if((!rank||rank<1||rank>18)&&!statusT||(!number||number<1||number>18)&&!(rowCanBeKept&&!number))continue;
  const name=resultColumnText(it,77,171).replace(/[|｜]/g,''),sexAge=resultColumnText(it,168,192),sa=sexAge.match(/(牡|牝|騙|セ|せん馬?|騙馬?)(\d{1,2})/),weightT=resultColumnText(it,192,213),weightRaw=weightT.match(/\d{3}|\d{2}\.\d|\d{2}/),weightValue=weightRaw?(Number(weightRaw[0])>=100?Number(weightRaw[0])/10:Number(weightRaw[0])):null,jockey=resultColumnText(it,213,266).replace(/[|｜]/g,'').replace(/^[0-9Il]+/,'').replace(/^[.．·・]+/,''),timeT=resultColumnText(it,266,296).replace(/[|]/g,''),timeM=timeT.match(/\d{1,2}:\d{2}\.\d/),timeFix=timeT.match(/(\d{1,2}:\d{2})(\d)/),margin=resultColumnText(it,293,326).replace(/[|]/g,''),passT=resultColumnText(it,326,373).replace(/[|]/g,''),passRaw=passT.match(/\d{1,3}(?:[-ー–]\d{1,2}){1,4}/)?.[0]||passT,passFirst=Number(passRaw.match(/^\d+/)?.[0]||0),passClean=passFirst>18?passRaw.replace(/^1(?=\d{1,2}[-ー–]\d)/,''):passRaw,passM=passClean.match(/\d{1,2}(?:[-ー–]\d{1,2}){1,4}/),agariT=resultColumnText(it,373,396),agariRaw=agariT.match(/\d{3}|\d{2}\.\d|\d{2}/),agariValue=agariRaw?(Number(agariRaw[0])>=100?Number(agariRaw[0])/10:Number(agariRaw[0])):null,bodyT=resultColumnText(it,396,415),bodyM=bodyT.match(/(\d{3})/),bodyChangeT=resultColumnText(it,415,435),bodyChangeM=bodyChangeT.match(/[+-]\d+|\b0\b/),popT=resultColumnText(it,485,499),popM=popT.match(/\d{1,2}/);
  let correctedNumber=number,matchedHorse=null,bestNameScore=0;const observedName=norm(name).replace(/[^ぁ-ゖァ-ヺー一-龯々ヶ]/g,'');for(const h of matchHorses){const expectedName=norm(h.name).replace(/[^ぁ-ゖァ-ヺー一-龯々ヶ]/g,'');if(!observedName||!expectedName)continue;const similarity=1-jraEditDistance(observedName,expectedName)/Math.max(observedName.length,expectedName.length);if(similarity>bestNameScore){bestNameScore=similarity;matchedHorse=h;}}const strongNameMatch=!!(matchedHorse&&bestNameScore>=.78),horseByNumber=matchHorses.find(h=>Number(h.number)===number),numberNameScore=horseByNumber&&observedName?1-jraEditDistance(observedName,norm(horseByNumber.name))/Math.max(observedName.length,norm(horseByNumber.name).length):0;if(strongNameMatch){correctedNumber=Number(matchedHorse.number);if(correctedNumber!==number)numberCorrections.push({rank,ocrNumber:number,correctedNumber,name:matchedHorse.name,similarity:bestNameScore});}else if(horseByNumber&&numberNameScore>=.5){matchedHorse=horseByNumber;nameCorrections.push({rank,number,name:horseByNumber.name,ocrName:name,similarity:numberNameScore});}
  const blankNameMatch=!!(horseByNumber&&!observedName);if(blankNameMatch){matchedHorse=horseByNumber;nameCorrections.push({rank,number,name:horseByNumber.name,ocrName:name,similarity:1,source:'blank-name-filled-from-entry'});}const cleanOcrName=name.replace(/[^ぁ-ゖァ-ヺー一-龯々ヶ]/g,'');const finalName=strongNameMatch||horseByNumber&&(numberNameScore>=.5||blankNameMatch)?matchedHorse.name:(cleanOcrName||name);const expectedJockey=String(matchedHorse?.jockey||horseByNumber?.jockey||'');const observedJockeyKey=norm(jockey).replace(/[^ぁ-ゖァ-ヺー一-龯々ヶ]/g,'');const expectedJockeyKey=norm(expectedJockey).replace(/[^ぁ-ゖァ-ヺー一-龯々ヶ]/g,'');const jockeySimilarity=observedJockeyKey&&expectedJockeyKey?1-jraEditDistance(observedJockeyKey,expectedJockeyKey)/Math.max(observedJockeyKey.length,expectedJockeyKey.length):0;const useEntryJockey=!!(expectedJockey&&(!observedJockeyKey||observedJockeyKey.length<3||(jockeySimilarity>=.65&&jockeySimilarity<1)));const finalJockey=useEntryJockey?expectedJockey:jockey;if(useEntryJockey)jockeyCorrections.push({rank,number:correctedNumber,ocrJockey:jockey,correctedJockey:expectedJockey,similarity:jockeySimilarity});const finalGate=matchedHorse?.gate??(gateT.match(/\d/) ? Number(gateT.match(/\d/)[0]) : null);let normalizedTime=timeM?.[0]||(timeFix?`${timeFix[1]}.${timeFix[2]}`:'');if(!normalizedTime){const compactTime=timeT.replace(/[^0-9.]/g,'').match(/^(\d)(\d{2})\.?([0-9])$/);if(compactTime)normalizedTime=`${compactTime[1]}:${compactTime[2]}.${compactTime[3]}`;}const c=it.map(x=>Number(x.confidence)).filter(Number.isFinite);if(c.length)conf.push(c.reduce((a,b)=>a+b,0)/c.length);
  results.push({id:uid()+results.length,rowIndex:rowIndex||null,rank:rank||null,status:statusT,gate:finalGate,number:correctedNumber,ocrNumber:number,ocrName:name,name:finalName,sex:sa?.[1]||matchedHorse?.sex||'',age:sa?Number(sa[2]):matchedHorse?.age??null,weight:weightValue??matchedHorse?.weight??null,jockey:finalJockey||matchedHorse?.jockey||'',time:normalizedTime,margin,pass:passM?.[0]||passClean,agari:agariValue,bodyWeight:bodyM?Number(bodyM[1]):null,bodyWeightChange:bodyChangeM?.[0]||'',pop:popM?Number(popM[0]):null,winPayout:null});
 }
 // 出馬表が未登録でも、全ページOCRで同じ着順・馬名の行を確認できる場合は、罫線の誤読による馬番重複を補正する。
 const fullPageText=String(text||'').includes('__JRA_FULL_PAGE__')?String(text).split('__JRA_FULL_PAGE__').slice(1).join(' '):'';
 if(fullPageText&&results.length){
  const counts=new Map();for(const r of results)counts.set(Number(r.number),(counts.get(Number(r.number))||0)+1);
  const pageLines=String(fullPageText).split(/\r?\n/).map(v=>v.trim()).filter(Boolean);
  for(const r of results){if((counts.get(Number(r.number))||0)<2||!r.name)continue;
   const nameKey=norm(r.name).slice(0,Math.min(3,norm(r.name).length));
   const line=pageLines.find(v=>new RegExp('^'+Number(r.rank)+'\\s').test(v)&&nameKey&&norm(v).includes(nameKey));if(!line)continue;
   let prefix='';const exactAt=line.indexOf(r.name);if(exactAt>=0)prefix=line.slice(0,exactAt);else{const roughAt=line.indexOf(r.ocrName||r.name);if(roughAt>=0)prefix=line.slice(0,roughAt);}
   if(!prefix)continue;const noRank=prefix.replace(new RegExp('^\\s*'+Number(r.rank)+'\\b'),'');const candidates=[...noRank.matchAll(/\d{1,2}/g)].map(m=>Number(m[0])).filter(n=>n>=1&&n<=18);if(!candidates.length)continue;
   const candidate=candidates[candidates.length-1],occupied=results.some(x=>x!==r&&Number(x.number)===candidate);
   if(candidate!==Number(r.number)&&!occupied){const oldNo=Number(r.number);r.number=candidate;numberCorrections.push({rank:r.rank,ocrNumber:oldNo,correctedNumber:candidate,name:r.name,source:'full-page-row-ocr'});counts.set(oldNo,Math.max(0,(counts.get(oldNo)||1)-1));counts.set(candidate,1);}
  }
 }
 // 全18行が揃い、馬番が1～18のうち17頭分だけ一意に読めた場合に限り、残る1頭の馬番を補完する。
 // 17頭以下のレースや複数の欠損・重複がある場合は推測せず、プレビューで手修正を促す。
 const unknownNumberRows=results.filter(r=>!(Number(r.number)>=1&&Number(r.number)<=18));
 const knownNumbers=new Set(results.filter(r=>Number(r.number)>=1&&Number(r.number)<=18).map(r=>Number(r.number)));
 if(results.length===18&&unknownNumberRows.length===1&&knownNumbers.size===17){
  const missing=[...Array(18)].map((_,i)=>i+1).filter(n=>!knownNumbers.has(n));
  if(missing.length===1){const target=unknownNumberRows[0];target.number=missing[0];numberCorrections.push({rank:target.rank,ocrNumber:null,correctedNumber:missing[0],name:target.name,source:'single-missing-number-complement'});}
 }
 const compact=normalizePdfText(fullText).replace(/\s+/g,'');
 const payouts=parseJraPayouts(text,results),winM=payouts.win;if(winM){const winner=results.find(r=>r.number===Number(winM.combination));if(winner)winner.winPayout=winM.amount;}
 return {meta,results,payouts,numberCorrections,nameCorrections,jockeyCorrections,averageConfidence:conf.length?conf.reduce((a,b)=>a+b,0)/conf.length:null};
}
function parseJraResultPdfDocument(doc){const allItems=(doc.pages||[]).flatMap(p=>p.items||[]),text=doc.text||allItems.map(x=>x.t).join(' '),parsed=parseJraResultWords(allItems,text);return {...parsed,ocrPages:doc.ocrPages||0,numPages:doc.numPages||0};}
async function loadScript(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');let settled=false;const timer=setTimeout(()=>{if(settled)return;settled=true;s.remove();reject(new Error('外部ライブラリの読み込みがタイムアウトしました：'+src));},25000);s.src=src;s.crossOrigin='anonymous';s.onload=()=>{if(settled)return;settled=true;clearTimeout(timer);resolve(s)};s.onerror=()=>{if(settled)return;settled=true;clearTimeout(timer);s.remove();reject(new Error('外部ライブラリの読み込みに失敗しました：'+src))};document.head.appendChild(s);});}
async function loadTesseract(){if(window.Tesseract)return window.Tesseract;const urls=['https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js','https://unpkg.com/tesseract.js@5.1.1/dist/tesseract.min.js','https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/tesseract.min.js'];let last;for(const url of urls){try{await loadScript(url);if(window.Tesseract)return window.Tesseract;}catch(e){last=e;}}throw new Error('OCRエンジン本体を読み込めませんでした。Wi-Fi/モバイル通信、コンテンツブロッカー、CDN接続を確認してください。'+(last?.message?' ('+last.message+')':''));}
async function createJraOcrWorker(statusId='resultStatus'){const T=await loadTesseract(),logger=m=>{if(m.status)setStatus(statusId,`📖 日本語OCR準備中：${m.status}${m.progress?` ${Math.round(m.progress*100)}%`:''}`)};const bases=[{worker:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/worker.min.js',core:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1'},{worker:'https://unpkg.com/tesseract.js@5.1.1/dist/worker.min.js',core:'https://unpkg.com/tesseract.js-core@5.1.1'},{worker:'https://cdnjs.cloudflare.com/ajax/libs/tesseract.js/5.1.1/worker.min.js',core:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1'}];let last;for(const b of bases){for(const blob of [true,false]){try{return await T.createWorker('jpn+eng',1,{workerPath:b.worker,corePath:b.core,langPath:'https://tessdata.projectnaptha.com/4.0.0',workerBlobURL:blob,logger});}catch(e){last=e;}}}throw new Error('日本語OCRワーカーを起動できませんでした。OCR本体・WASM・日本語学習データのいずれかを読み込めない可能性があります。'+(last?.message?' ('+last.message+')':''));}
let pdfPromise609;
async function loadPdfJs(){
 if(!window.pdfjsLib?.getDocument){
  pdfPromise609||=loadScript(new URL('js/vendor/pdf.min.js',document.baseURI).href);
  try{await pdfPromise609}catch(e){pdfPromise609=null;throw Error('PDF解析用ファイルが見つかりません。GitHubに js/vendor フォルダを含めてください。')}
 }
 if(!window.pdfjsLib?.getDocument)throw Error('PDF解析ファイルを確認してください');
 window.pdfjsLib.GlobalWorkerOptions.workerSrc=new URL('js/vendor/pdf.worker.min.js',document.baseURI).href;return window.pdfjsLib;
}
async function extractPdf(file){const pdfjs=await loadPdfJs();const pdf=await pdfjs.getDocument({isEvalSupported:false,data:new Uint8Array(await file.arrayBuffer())}).promise;let all='';for(let n=1;n<=pdf.numPages;n++){const page=await pdf.getPage(n);const content=await page.getTextContent();const rows=new Map();for(const it of content.items){if(!it.str?.trim())continue;const y=Math.round(it.transform?.[5]||0);if(!rows.has(y))rows.set(y,[]);rows.get(y).push({x:it.transform?.[4]||0,s:it.str});}const ys=[...rows.keys()].sort((a,b)=>b-a);for(const y of ys){all+=rows.get(y).sort((a,b)=>a.x-b.x).map(x=>x.s).join('\t')+'\n';}}return all;}
$('entryPdf').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{setStatus('entryStatus','PDFの文字情報と配置座標を抽出しています…');const doc=await extractPdfPositioned(f);const parsed=parseJraPdfDocument(doc);if(!parsed.horses.length)throw new Error('JRA出馬表の馬番列を識別できませんでした。文字情報がない画像PDF、または未対応レイアウトの可能性があります。');if(parsed.duplicate.length)throw new Error('馬番が重複して検出されました：'+parsed.duplicate.join(',')+'。登録を中止しました。');prepareEntryDraft(parsed.horses,parsed.meta,'pdf',parsed.anchorCount);if(doc.ocrPages)setStatus('entryStatus',`${parsed.horses.length}頭をOCRで解析しました（${doc.ocrPages}ページ）。画像認識の誤りがあり得るため、馬番・馬名・全項目を必ず確認してから登録してください。`,'ok');}catch(err){entryDraft=[];entryDraftMeta=null;$('entryPreview').innerHTML='';setStatus('entryStatus','PDFを登録用データに変換できませんでした：'+err.message,'err');}e.target.value=''};
function parseResultText(text){const raw=text.replace(/\r/g,'').trim();if(!raw)return [];const delim=detectDelimiter(raw);const lines=raw.split('\n').filter(x=>x.trim());const mat=lines.map(x=>parseDelimitedLine(x,delim).map(y=>y.trim()));const headAt=mat.findIndex(row=>{const hh=row.map(norm);return findCol(hh,[/着順/,/^順位$/])>=0&&findCol(hh,[/馬番/])>=0;});
 if(headAt>=0){const heads=mat[headAt].map(norm);const ix={rank:findCol(heads,[/着順/,/^順位$/]),number:findCol(heads,[/馬番/]),name:findCol(heads,[/馬名/]),sexage:findCol(heads,[/性齢/]),sex:findCol(heads,[/^性別$/]),age:findCol(heads,[/^年齢$/]),weight:findCol(heads,[/斤量/]),jockey:findCol(heads,[/騎手/]),time:findCol(heads,[/タイム/,/走破時計/]),margin:findCol(heads,[/着差/]),agari:findCol(heads,[/上がり3?f/,/上り3?f/,/後3f/]),pass:findCol(heads,[/通過/,/コーナー/]),body:findCol(heads,[/馬体重/]),pop:findCol(heads,[/人気/]),odds:findCol(heads,[/単勝オッズ/,/^オッズ$/]),payout:findCol(heads,[/単勝払戻/,/単勝配当/,/払戻金/])};return mat.slice(headAt+1).map((p,i)=>{const sa=ix.sexage>=0?(p[ix.sexage]||'').match(/(牡|牝|騙|セ|せん馬?|騙馬?)?\s*(\d{1,2})?/):null;return {id:uid()+i,rank:num(p[ix.rank]),number:num(p[ix.number]),name:ix.name>=0?p[ix.name]||'':'',sex:ix.sex>=0?p[ix.sex]||sa?.[1]||'':sa?.[1]||'',age:ix.age>=0?p[ix.age]||sa?.[2]||'':sa?.[2]||'',weight:ix.weight>=0?num(p[ix.weight],null):null,jockey:ix.jockey>=0?p[ix.jockey]||'':'',time:ix.time>=0?p[ix.time]||'':'',margin:ix.margin>=0?p[ix.margin]||'':'',agari:ix.agari>=0?num(p[ix.agari],null):null,pass:ix.pass>=0?p[ix.pass]||'':'',bodyWeight:ix.body>=0?p[ix.body]||'':'',pop:ix.pop>=0?num(p[ix.pop],null):null,odds:ix.odds>=0?num(p[ix.odds],null):null,winPayout:ix.payout>=0?num(p[ix.payout],null):null};}).filter(x=>x.number>0&&x.rank>0);}
 const jraRows=[];for(const line of lines){const m=line.trim().match(/^(\d{1,2})\s+(\d{1,2})\s+(\d{1,2})\s+(.+?)\s+(牡|牝|騙|セ|せん馬?|騙馬?)\s*(\d{1,2})\s+([\d.]+)\s+(.+?)\s+(\d:\d{2}\.\d)\s+([^\s]+)\s+([\d.]+)(?:\s+(\d+)人気)?/);if(m)jraRows.push({id:uid()+jraRows.length,rank:num(m[1]),gate:num(m[2]),number:num(m[3]),name:m[4].trim(),sex:m[5],age:m[6],weight:num(m[7]),jockey:m[8].trim(),time:m[9],margin:m[10],agari:num(m[11]),pop:num(m[12],null)});}if(jraRows.length)return jraRows;
 const simple=[];for(const line of lines){const p=parseDelimitedLine(line,delim).map(x=>x.trim());if(p.length>=2){const no=num(p[0]),rank=num(p[1]);if(no>0&&rank>0)simple.push({id:uid()+simple.length,number:no,rank,name:p[2]||'',time:p[3]||'',margin:p[4]||'',agari:num(p[5],null),jockey:p[6]||'',weight:num(p[7],null),winPayout:num(p[8],null)});}}return simple;}

function parseDailyRacePanelText(text,numberStripText,venue,fileDate,expectedRaceNo){
 const lines=String(text||'').replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);
 const raceM=text.match(/第\s*(\d{1,2})\s*(?:競走|競走目)/)||text.match(/(?:^|\s)(\d{1,2})\s*R(?:\s|$)/i);
 const raceNumber=expectedRaceNo|| (raceM?Number(raceM[1]):null);
 const d=text.match(/(\d{1,2})月\s*(\d{1,2})日/);let date=fileDate||$('raceDate').value||'';if(d){const year=(fileDate||$('raceDate').value||new Date().getFullYear()+'-01-01').slice(0,4);date=`${year}-${String(d[1]).padStart(2,'0')}-${String(d[2]).padStart(2,'0')}`;}
 const expected=(history.filter(h=>Number(h.race?.raceNumber)===Number(raceNumber)&&h.race?.date===date&&norm(h.race?.course)===norm(venue)).sort((a,b)=>String(b.recordedAt).localeCompare(String(a.recordedAt)))[0]?.predictions)||(Number(raceNumber)===Number($('raceNumber').value)?horses:[]);
 const fieldM=text.match(/\(?\s*(\d{1,2})\s*頭\s*\)?/),fieldSize=fieldM?Number(fieldM[1]):null;
 const rowStart=lines.findIndex(x=>/(牡|牝|騙|セ|せん馬?|騙馬?)/.test(x)&&/[ぁ-ゖァ-ヺ一-龯々ヶー]{2,}/.test(x));const rowTail=rowStart>=0?lines.slice(rowStart):[];const stopAt=rowTail.findIndex(x=>/売\s*得|払戻|ワイド|連単|連複|ハロン|通過|コーナー/.test(x));const tableLines=stopAt>0?rowTail.slice(0,stopAt):rowTail.slice(0,(expected.length||fieldSize||18)*2);const nameRows=[];for(const line of tableLines){if(!/[ぁ-ゖァ-ヺ一-龯々ヶー]{2,}/.test(line)||/売得|払戻|ワイド|連単|連複|ハロン|通過|コーナー|勝馬|紹介/.test(line))continue;const sa=line.match(/(牡|牝|騙|セ|せん馬?|騙馬?)\s*(\d{1,2})/);if(!sa&&!/[|｜]/.test(line))continue;let before=sa?line.slice(0,sa.index):(line.split(/[|｜]/)[0]||line);let name=before.replace(/^[^ぁ-ゖァ-ヺ一-龯々ヶー]+/,'').replace(/[|｜]/g,'').replace(/[0-9０-９].*$/,'').replace(/[\s　]+/g,'');if(name.length>=2)nameRows.push({name,sex:normalizeSex(sa?.[1]||''),age:sa?Number(sa[2]):null,line});if(nameRows.length>=(fieldSize||expected.length||18))break;}
 const numRows=[];for(const line of String(numberStripText||'').split('\n')){const digits=(line.match(/[0-9０-９]+/g)||[]).join('').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xFEE0));if(digits.length<2)continue;let gate=Number(digits[0]),horse=Number(digits.slice(1));if(gate<1||gate>8)continue;if(horse>99&&String(horse).startsWith('1'))horse=Number(String(horse).slice(1));if(fieldSize&&fieldSize<=10&&horse>fieldSize&&horse<=19)horse-=10;if(horse<1||horse>18)horse=null;numRows.push({gate,number:horse,raw:digits});}
 const results=[],used=new Set(),alignedNumbers=numRows.length===nameRows.length?numRows:[],count=nameRows.length;
 for(let i=0;i<count;i++){
  const nr=alignedNumbers[i]||{gate:null,number:null,raw:''},hr=nameRows[i];let number=nr.number,matched=null;
  if(hr.name&&expected.length){let best=null,score=0;for(const h of expected){const a=norm(hr.name),b=norm(h.name);if(!a||!b)continue;const common=a.split('').filter(ch=>b.includes(ch)).length/Math.max(a.length,b.length),edit=1-jraEditDistance(a,b)/Math.max(a.length,b.length);const sim=Math.max(common,edit);if(sim>score){score=sim;best=h;}}if(score>=.58)matched=best;}
  if(matched)number=Number(matched.number);if(number&&used.has(number))number=null;if(number)used.add(number);
  const time=(hr.line.match(/\d:\d{2}\.\d/)||[])[0]||'';const weightM=hr.line.match(/\b(5[0-9]|6[0-9])\b/);
  results.push({id:uid()+results.length,rank:i+1,gate:matched?.gate??nr.gate,number,ocrNumber:nr.number,ocrName:hr.name,name:matched?.name||hr.name,sex:hr.sex||matched?.sex||'',age:hr.age||(matched?.age??null),weight:weightM?Number(weightM[1]):(matched?.weight??null),jockey:matched?.jockey||'',time,margin:'',pass:'',agari:null,bodyWeight:null,bodyWeightChange:'',winPayout:null});
 }
 const payouts=parseJraPayouts(text,results);if(payouts.win){const w=results.find(x=>x.number===Number(payouts.win.combination));if(w)w.winPayout=payouts.win.amount;}
 return {raceNumber,date,course:venue,results,payouts,text,fieldSize,expectedCount:expected.length||fieldSize||null,detectedNameCount:nameRows.length,detectedNumberCount:numRows.length};
}
async function scanDailyResultPdf(file){
 let worker=null;try{
  const pdfjs=await loadPdfJs(),pdf=await pdfjs.getDocument({isEvalSupported:false,data:new Uint8Array(await file.arrayBuffer()),useSystemFonts:true}).promise;
  if(pdf.numPages<2)throw new Error('複数レースの開催日PDFではないようです。通常の1レースPDFをお使いください。');
  worker=await createJraOcrWorker('resultStatus');dailyRaceCandidates=[];
  const fileDate=(file.name.match(/(20\d{2})[-_](\d{1,2})[-_](\d{1,2})/)||[]);const yearOnly=file.name.match(/(20\d{2})/);const fileDateStr=fileDate.length?`${fileDate[1]}-${String(fileDate[2]).padStart(2,'0')}-${String(fileDate[3]).padStart(2,'0')}`:(yearOnly?`${yearOnly[1]}-01-01`:'');
  const racePages=Math.min(pdf.numPages,6);for(let n=1;n<=racePages;n++){
   setStatus('resultStatus',`📖 開催日PDFを解析中：${n}/${racePages}ページ（左右のレース欄を分離）`);
   const page=await pdf.getPage(n),vp=page.getViewport({scale:2.5}),canvas=document.createElement('canvas');canvas.width=Math.ceil(vp.width);canvas.height=Math.ceil(vp.height);await page.render({canvasContext:canvas.getContext('2d'),viewport:vp}).promise;
   const half=Math.floor(canvas.width/2),venueFromFile=([['hanshin','阪神'],['tokyo','東京'],['nakayama','中山'],['kyoto','京都'],['chukyo','中京'],['niigata','新潟'],['fukushima','福島'],['sapporo','札幌'],['hakodate','函館'],['kokura','小倉']].find(([k])=>file.name.toLowerCase().includes(k))||[])[1]||$('course').value;for(let side=0;side<2;side++){
    const crop=document.createElement('canvas');crop.width=half-8;crop.height=canvas.height;crop.getContext('2d').drawImage(canvas,side?half+4:0,0,crop.width,crop.height,0,0,crop.width,crop.height);
    await worker.setParameters({tessedit_pageseg_mode:'4'});const rec=await worker.recognize(crop);const text=rec.data.text||'';if(!/本\s*賞|本賞金|賞金/.test(text)&&!/(?:牡|牝|騙|セ|せん馬?|騙馬?)\s*\d{1,2}/.test(text)){crop.width=0;crop.height=0;continue;}const metaHead=text.match(/阪神|東京|中山|京都|中京|新潟|福島|札幌|函館|小倉/);const venue=metaHead?metaHead[0]:venueFromFile;
    const strip=document.createElement('canvas'),sx0=Math.round(crop.width*.03),sx1=Math.round(crop.width*.17),sy0=Math.round(crop.height*.29),sy1=Math.round(crop.height*.64);strip.width=(sx1-sx0)*3;strip.height=(sy1-sy0)*3;strip.getContext('2d').drawImage(crop,sx0,sy0,sx1-sx0,sy1-sy0,0,0,strip.width,strip.height);await worker.setParameters({tessedit_pageseg_mode:'6'});const numRec=await worker.recognize(strip);const parsed=parseDailyRacePanelText(text,numRec.data.text||'',venue,fileDateStr,(n-1)*2+(side?2:1));
    if(parsed.raceNumber&&parsed.results.length>=3){dailyRaceCandidates.push({...parsed,page:n,side:side?'右':'左',confidence:rec.data.confidence||null});}
    strip.width=0;strip.height=0;crop.width=0;crop.height=0;
   }canvas.width=0;canvas.height=0;
  }
  if(!dailyRaceCandidates.length)throw new Error('レース欄を特定できませんでした。PDFの画質・向き、またはOCR認識を確認してください。');
  renderDailyRaceChoices();setStatus('resultStatus',`開催日PDFのレース掲載${racePages}ページを確認し、${dailyRaceCandidates.length}レース候補を検出しました。対象の重賞を選択してください。`,'ok');
 }finally{if(worker)await worker.terminate();}
}
function renderDailyRaceChoices(){
 const target=Number($('raceNumber').value),match=dailyRaceCandidates.find(x=>x.raceNumber===target&&norm(x.course)===norm($('course').value));
 $('resultPreview').innerHTML=`<div class="panel" style="padding:12px"><h3 style="margin:0 0 8px;font-size:15px">開催日全成績PDF：レース選択</h3><p class="hint">検出したレース欄から、予想済みの重賞を選択してください。馬番・馬名・着順は必ず確認してから登録します。</p><div class="daily-race-choices">${dailyRaceCandidates.map((r,i)=>`<button class="secondary daily-race-choice" data-daily="${i}">${esc(r.course)} ${r.raceNumber}R｜${r.results.length}頭｜${r.page}ページ${r.side}側</button>`).join('')}</div><div id="dailySelectedInfo" class="status">${match?'現在のレース設定に一致する候補があります。':'レースを選択してください。'}</div></div>`;
 $('resultPreview').querySelectorAll('[data-daily]').forEach(b=>b.onclick=()=>selectDailyRace(Number(b.dataset.daily)));if(match)selectDailyRace(dailyRaceCandidates.indexOf(match));
}
function selectDailyRace(index){const r=dailyRaceCandidates[index];if(!r)return;resultDraft=r.results.map(x=>({...x}));resultDraftMeta={...(r),source:'jra-daily-results-pdf'};$('raceDate').value=r.date||$('raceDate').value;$('raceNumber').value=r.raceNumber;$('course').value=r.course||$('course').value;const saved=history.filter(h=>Number(h.race?.raceNumber)===r.raceNumber&&h.race?.date===$('raceDate').value&&norm(h.race?.course)===norm(r.course)).sort((a,b)=>String(b.recordedAt).localeCompare(String(a.recordedAt)))[0];if(saved){$('raceName').value=saved.race.name;$('grade').value=saved.race.grade||$('grade').value;$('distance').value=saved.race.distance||$('distance').value;$('surface').value=saved.race.surface||$('surface').value;const byNo=new Map(saved.predictions.map(h=>[Number(h.number),h]));resultDraft.forEach(x=>{const h=byNo.get(Number(x.number));if(h){x.name=h.name;x.gate=h.gate??x.gate;x.jockey=x.jockey||h.jockey;x.sex=x.sex||h.sex;x.age=x.age||h.age;x.weight=x.weight??h.weight;}});const present=new Set(resultDraft.map(x=>Number(x.number)).filter(n=>n>0));for(const h of saved.predictions){if(!present.has(Number(h.number)))resultDraft.push({id:uid()+resultDraft.length,rank:null,status:'',gate:h.gate,number:h.number,ocrNumber:null,ocrName:'未検出',name:h.name,sex:h.sex||'',age:h.age??null,weight:h.weight??null,jockey:h.jockey||'',time:'',margin:'',pass:'',agari:null,bodyWeight:null,bodyWeightChange:'',winPayout:null});}}renderResultPreview();setStatus('resultStatus',`${r.course} ${r.raceNumber}R（馬名行${r.detectedNameCount??r.results.length}頭・馬番行${r.detectedNumberCount??'—'}件）を選択しました。馬番・馬名・着順を確認してください。` ,'ok');}
// Virtual race slips. Never use results or odds in allocation.
const game515=(()=>{
 const players=[...panelists.map(([key,name])=>[key,name]),['user','利用者']];
 const kinds=['win','quinella','trifecta'], labels=['単勝','馬連','三連単'], stakes=[1000,800,1200];
 const sum=(xs,f=x=>x)=>xs.reduce((n,x)=>n+f(x),0);
 const pair=(x,y)=>[x,y].sort((a,b)=>a-b).join('-');
 function ticket(ps,id){
  const at=m=>ps.filter(p=>(id==='user'?p.userMark:p.expertMarks?.[id])===m).map(p=>+p.number);
  const main=['◎','○','▲'].map(at),d=at('△');
  if(main.some(a=>a.length!==1)||d.length>3)return null;
  const [[a],[b],[c]]=main,slip=[];
  function put(k,num,amount){slip.push({kind:kinds[k],combination:String(num),amount})}
  put(0,a,1000);
  put(1,pair(a,b),600-100*d.length);put(1,pair(a,c),200);
  d.forEach(t=>put(1,pair(a,t),100));
  const box=[[a,b,c],[a,c,b],[b,a,c],[b,c,a],[c,a,b],[c,b,a]];
  box.forEach((line,i)=>put(2,line.join('-'),i<6-2*d.length?200:100));
  for(const t of d){put(2,[a,b,t].join('-'),100);put(2,[b,a,t].join('-'),100)}
  return slip;
 }
 function start(r,clock){
  if(!knownRaceDate(r?.date))return NaN;
  return Date.parse(r.date+'T'+(/^([01]\d|2[0-3]):[0-5]\d$/.test(clock)?clock:'00:00')+':00+09:00');
 }
 function freeze(h,entry){
  const nums=h.predictions.map(p=>+p.number);
  if(!knownRaceDate(h.race?.date)||!h.race.name||!h.race.raceNumber||!h.race.course||nums.length<5||new Set(nums).size!==nums.length||nums.some(n=>!Number.isInteger(n)||n<1||n>18))return null;
  const slips=Object.fromEntries(players.map(([id])=>[id,ticket(h.predictions,id)]));
  if(Object.values(slips).some(x=>!x))return null;
  const pdf=entry?.fromPdf && sameRaceCore(entry,h.race);
  const time=pdf?entry.postTime||'':'';
  const official=!!pdf && Date.parse(h.recordedAt)<start(h.race,time);
  return {rule:'fixed-3000-1',budget:3000,postTime:time,official,slips};
 }
 function official(h){return h.game?.official===true&&Date.parse(h.recordedAt)<start(h.race,h.game.postTime)}
 function key(r){return [r.date,norm(r.course),Number(r.raceNumber)].join('|')}
 function latest(){
  const m=new Map();
  for(const h of history){
   if(!h.game)continue;
   const k=key(h.race),old=m.get(k);
   if(!old||(official(h)!==official(old)?official(h):h.recordedAt>=old.recordedAt))m.set(k,h);
  }
  return m;
 }
 // A tied group occupies consecutive places. Generate every ordered prefix through third.
 function winners(rows){
  const result=kinds.map(()=>new Set());
  function visit(prefix,group){
   const rank=prefix.length+1;
   if(rank>3)return;
   if(!group.length)group=rows.filter(x=>+x.rank===rank).map(x=>+x.number);
   for(const n of group){
    if(prefix.includes(n))continue;
    const next=[...prefix,n];
    result[rank-1].add(rank===2?pair(...next):next.join('-'));
    visit(next,group.filter(x=>x!==n));
   }
  }
  visit([],[]);return result.map(s=>[...s]);
 }
 function validRanks(rows){
  let n=1;
  for(let k=1;k<=5;k++){
   const count=rows.filter(x=>+x.rank===k).length;
   if(k===n&&!count)return k+'着が未入力です。掲示板の着順をすべて入力してください。';
   if(k<n&&count)return '同着により'+k+'着は空欄にしてください。';
   n+=count;
  }
  return '';
 }
 const entries=p=>Array.isArray(p)?p:p?[p]:[];
 function settle(h,r,participants=players){
  const g=h.game;
  if(!r||!g||validRanks(r.results))return null;
  const field=new Map(h.predictions.map(p=>[+p.number,p.name]));
  if(new Set(r.results.map(x=>+x.number)).size!==r.results.length||r.results.some(x=>!field.has(+x.number)||norm(x.name)!==norm(field.get(+x.number))))return null;
  const combos=winners(r.results),prices=new Map();
  for(const [i,k] of kinds.entries()){
   const payments=entries(r.payouts?.[k]);
   if(!combos[i].length||payments.length!==combos[i].length)return null;
   for(const line of combos[i]){
    const amount=payments.find(p=>String(p?.combination)===line)?.amount;
    if(!Number.isSafeInteger(amount)||amount<=0)return null;
    prices.set(k+'/'+line,amount);
   }
  }
  const out=new Set(r.results.filter(x=>/取消|除外/.test(x.status)).map(x=>String(x.number)));
  const scores={};
  for(const [id] of participants){
   const slip=g.slips[id];
   const settled=slip.map(t=>{
    const refund=t.combination.split('-').some(n=>out.has(n))?t.amount:0;
    const paid=refund?0:(prices.get(t.kind+'/'+t.combination)||0)*(t.amount/100);
    return {paid,refund};
   });
   const paid=sum(settled,x=>x.paid),refund=sum(settled,x=>x.refund);
   scores[id]={paid,refund,net:paid+refund-g.budget,settled};
  }
  return {predictionId:h.id,rule:g.rule,scores};
 }
 function validate(g,ps){
  if(!g||g.budget!==3000||g.rule!=='fixed-3000-1')return false;
  return players.every(([id])=>{
   const t=g.slips?.[id],expected=ticket(ps,id);
   return Array.isArray(t)&&expected&&t.length===expected.length&&expected.every((v,i)=>v.kind===t[i]?.kind&&v.amount===t[i]?.amount&&v.combination===t[i]?.combination);
  });
 }
 function book(rec,byRace=latest()){
  const h=byRace.get(key(rec.race));
  if(h)rec.gameResult=settle(h,rec);
 }
 function rows(){
  const results=new Map(raceResults.filter(x=>x.race).map(x=>[key(x.race),x]));
  return [...latest().values()].map(h=>{
   const rec=results.get(key(h.race)),s=rec?.gameResult;
   const score=s?.predictionId===h.id&&s.rule===h.game.rule?s:settle(h,rec);
   return {h,rec,r:h.race,s:score?.scores,official:official(h)};
  }).sort((a,b)=>a.r.date.localeCompare(b.r.date)||String(a.h.game.postTime).localeCompare(String(b.h.game.postTime))||a.r.course.localeCompare(b.r.course)||a.r.raceNumber-b.r.raceNumber);
 }
 function totals(list,kind=null,participants=players){
  const stats=participants.map(([id,name])=>{
   let cost=0,paid=0,refund=0,hits=0,profits=0,losses=0,peak=0,streak=0,longest=0;
   const trend=[0];
   for(const row of list){
    const slip=row.h.game.slips[id],result=row.s[id];
    let c=0,p=0,f=0;
    slip.forEach((t,i)=>{if(!kind||t.kind===kind){c+=t.amount;p+=result.settled[i].paid;f+=result.settled[i].refund}});
    cost+=c;paid+=p;refund+=f;hits+=+(p>0);peak=Math.max(peak,p);
    if(p+f>c)profits++;
    if(p+f<c)losses++;
    streak=p+f<c?streak+1:0;longest=Math.max(longest,streak);
    trend.push(paid+refund-cost);
   }
   return {id,name,cost,paid,refund,hits,peak,profits,losses,longest,trend,net:paid+refund-cost,rate:cost?100*(paid+refund)/cost:null};
  }).sort((a,b)=>b.net-a.net);
  stats.forEach(x=>x.rank=stats.findIndex(y=>y.net===x.net)+1);
  return stats;
 }
 return {ticket,players,kinds,labels,stakes,freeze,official,latest,key,settle,book,validate,totals,rows,entries,winners,validRanks,start};
})();
const byNumber153=new Intl.Collator('ja',{numeric:true});
// Derive paired and ordered outcomes from the same draw probabilities as the main table.
function combos153(rows){
 const pairs=[],triples=[];
 const sum=sum57(rows.map(x=>x.conditional153));
 if(rows.length<3||!(sum>0))return {pairs,triples};
 for(const a of rows)for(const b of rows){
  if(a===b)continue;
  const q=a.win*b.conditional153/(sum-a.conditional153);
  if(+a.number<+b.number)pairs.push({line:a.number+'-'+b.number,v:q+b.win*a.conditional153/(sum-b.conditional153)});
  for(const c of rows)if(c!==a&&c!==b)triples.push({line:[a.number,b.number,c.number].join('→'),v:q*c.conditional153/(sum-a.conditional153-b.conditional153)});
 }
 const order=(a,b)=>b.v-a.v||byNumber153.compare(a.line,b.line);
 return {pairs:pairs.sort(order),triples:triples.sort(order)};
}
function raceRead153(rows){
 showConf154(rows);const el=$('read153');el.hidden=!raceInfo().name||rows.length<3;
 if(el.hidden)return;
 const byWin=[...rows].sort((a,b)=>b.win-a.win);
 const spread=byWin[0].win-byWin[1].win, known=rows.filter(x=>x.factors?.dataN+x.factors?.older>0).length;
 const ex=generateExpertPredictions(rows);
 const picks=panelists.map(([id])=>Object.keys(ex.experts[id].marks).find(n=>ex.experts[id].marks[n]==='◎'));
 const most=Math.max(...picks.map(a=>picks.filter(b=>a===b).length));
 const top=sum57(byWin.slice(0,3).map(a=>a.win));
 $('indicators153').innerHTML='<div class="ind153">'+[['勝率1・2位の差',fmt(spread,1)+'pt'],['上位3頭の勝率計',pct(top)],['過去走あり',known+' / '+rows.length+'頭'],['同じ馬に◎',most+' / 4人']].map(([a,b])=>'<div>'+a+'<b>'+b+'</b></div>').join('')+'</div><p class="hint">'+(spread<3?'上位2頭の勝率差は3ポイント未満です。':'')+(known<rows.length?'過去走が確認できない馬も含まれます。':'')+'勝率差が小さいほど上位は接戦です。◎の一致数は専門家の見解の重なりを示します。</p>';
 function show(){
  const {pairs,triples}=combos153(rows);
  const grid=xs=>grid57(['馬番','予想確率'],xs.slice(0,5).map(x=>[x.line,fmt(x.v,2)+'%']));
  $('forecasts153').innerHTML='<div><h4>馬連</h4>'+grid(pairs)+'</div><div><h4>三連単</h4>'+grid(triples)+'</div>';
 }
 el.ontoggle=()=>{if(el.open)show()};if(el.open)show();
}
const updateClock153=(()=>{
 let active;
 const pad=n=>String(n).padStart(2,'0');
 function tick(){
  if(!active)return;
  const {el,ts,clock,date,status,cur,recorded}=active,now=Date.now(),left=ts-now;
  const ended=recorded||(clock?left<=0:now>=ts+86400000);
  el.dataset.phase=ended?'end':!clock?'unknown':left<=300000?'soon':'open';
  let line;
  if(ended)line='発走済　｜　対決締切';
  else if(!clock)line=left<=0?'発走時刻不明　｜　対決締切':'発走時刻不明　｜　前日締切';
  else{
   const s=Math.ceil(left/1000),d=Math.floor(s/86400);
   line=(s<=300?'締切間近　':'')+'発走まで '+(d?d+'日 ':'')+pad(Math.floor(s/3600)%24)+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60);
  }
  if(el.textContent!==line)el.textContent=line;
  const state=cur?(cur.official?'年間対決':'参考対決')+'・'+(cur.s?'精算済み':'未精算'):recorded?'結果登録済み':left>0?'固定保存で年間対決に参加':'固定保存で参考対決に参加';
  if(status.textContent!==state)status.textContent=state;
 }
 setInterval(tick,1000);document.addEventListener('visibilitychange',tick);window.addEventListener('pageshow',tick);
 return (info,clock,status,cur)=>{
  const el=$('clock153');active=null;
  el.hidden=!info||!knownRaceDate(info.date)||!status;
  if(el.hidden){el.textContent='';return}
  active={el,ts:game515.start(info,clock),clock,status,cur,recorded:raceResults.some(x=>sameRaceCore(x.race,info))};tick();
 };
})();
function replay153(r,rows,experts){
 const g=game515;
 const predictions=rows.map(p=>({number:p.number,name:p.name,expertMarks:Object.fromEntries(panelists.map(([id])=>[id,experts.experts[id].marks[p.number]]))}));
 const slips=Object.fromEntries(panelists.map(([id])=>[id,g.ticket(predictions,id)]));
 if(Object.values(slips).some(t=>!t))return null;
 const h={predictions,game:{slips,budget:3000,rule:'fixed-3000-1'}};
 const payouts=Object.fromEntries(g.kinds.map((k,i)=>[k,(r.payouts?.[['単勝','馬連','3連単'][i]]||[]).map(p=>({combination:String(p.numbers),amount:p.yen}))]));
 const scores=g.settle(h,{results:r.runners.filter(wasStarted),payouts},panelists)?.scores;
 if(!scores)return null;
 const {pairs,triples}=combos153(rows);
 let trial=null;
 if(rows[0].factors.ml){
  const alt=alt154(rows);
  trial=altSettle154(h,{results:r.runners.filter(wasStarted),payouts},Object.fromEntries(panelists.map(([id])=>[id,alt.experts[id].marks])));
 }
 const coverage=rows.filter(x=>x.factors.dataN+x.factors.older>0).length/rows.length;
 return {r,h,rec:{results:r.runners.filter(wasStarted),payouts},coverage,trial,s:scores,model:!!rows[0].factors.ml,accuracy:[pairs,triples].map((xs,j)=>{
  const line=payouts[g.kinds[j+1]][0].combination.replaceAll('-',j?'→':'-');
  const ix=xs.findIndex(a=>a.line===line);
  return [Number(ix===0),Number(ix>=0&&ix<5),-Math.log(Math.max(1e-15,(xs[ix]?.v||0)/100))];
 })};
}
function backReport153(list,excluded){
 const g=game515,price=n=>n.toLocaleString('ja-JP')+'円';
 if(!list.length)return '<p>3券種を精算できるレースがありません。</p>';
 const n=list.length,totals=g.totals(list,null,panelists);
 const fold=(t,b)=>'<details class="fold57"><summary>'+t+'</summary>'+b+'</details>';
 const main=grid57(['順位','予想家','収支','回収率','黒字','最高払戻','最大払戻の1戦を除いた回収率'],totals.map(a=>[a.rank+'位',a.name,price(a.net),pct(a.rate),a.profits+'戦',price(a.peak),n>1?pct(100*(a.paid-a.peak)/(a.cost-3000)):'—']));
 const split=g.kinds.map((k,i)=>'<h4>'+g.labels[i]+'　1戦 '+price(g.stakes[i])+'</h4>'+grid57(['予想家','的中数','的中率','払戻','収支','回収率'],g.totals(list,k,panelists).map(a=>[a.name,a.hits+'/'+n,pct(100*a.hits/n),price(a.paid),price(a.net),pct(a.rate)]))).join('');
 const groups=new Map();
 for(const x of list){
  const r=x.r;
  for(const k of [r.date.slice(0,4)+'年',x.coverage>=.8?'重賞歴あり8割以上':'重賞歴あり8割未満',x.model?'学習モデル適用期間':'ルール評価期間',r.grade,r.surface,r.course,r.distance<=1400?'〜1,400m':r.distance<=1800?'1,401〜1,800m':r.distance<=2200?'1,801〜2,200m':'2,201m〜']){
   if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);
  }
 }
 const annual=grid57(['条件','戦数','専門家A','専門家B','専門家C','専門家D'],[...groups].map(([k,x])=>{
  const a=g.totals(x,null,panelists);return [k,x.length,...panelists.map(([id])=>pct(a.find(z=>z.id===id).rate))];
 }).sort((a,b)=>String(a[0]).localeCompare(String(b[0]),'ja')));
 const comb=grid57(['券種','1位的中','上位5点内','対数損失'],['馬連','三連単'].map((label,i)=>{
  const s=j=>sum57(list.map(x=>x.accuracy[i][j]));
  return [label,s(0)+'戦（'+pct(100*s(0)/n)+'）',s(1)+'戦（'+pct(100*s(1)/n)+'）',fmt(s(2)/n,3)];
 }));
 return '<section id="replay153"><h4>🏆 専門家4人の馬券収支</h4><p>対象 '+n+'戦　1人あたり '+price(n*3000)+'（毎回3,000円）</p>'+main+
 '<p class="hint">高額払戻の影響を見るため、各人の最高払戻の1戦を除いた回収率も示します。重賞歴の少ないレースでは印の根拠が限られます。出走した馬だけで予想し、払戻と着順を照合できないものは除外しました（追加除外 '+excluded+'戦）。</p>'+
 fold('券種別の収支',split)+fold('年度・条件別の回収率',annual)+fold('組み合わせ予想の精度','<p>勝率計算から求めた組み合わせの上位と実着順を照合します。専門家の買い目とは別集計です。対数損失は同じ券種で小さいほど良好です。</p>'+comb)+
 fold('レース別の収支',grid57(['開催日','レース','重賞歴あり','専門家A','専門家B','専門家C','専門家D'],list.slice().reverse().map(x=>[x.r.date,x.r.name,pct(x.coverage*100),...panelists.map(([id])=>price(x.s[id].net))])))+'</section>';
}
function personal153(){
 const games=game515.rows().filter(x=>x.official&&x.s);
 const root=$('personal153');$('personalWrap153').hidden=!games.length;
 if(!games.length){root.innerHTML='';return}
 const by=new Map(),samples=[];
 for(const x of games){
  const picks=x.h.predictions,main=picks.find(a=>a.userMark==='◎'),r=x.r;
  const actual=x.rec.results.find(a=>+a.number===+main?.number);
  if(main&&!/取消|除外/.test(actual?.status)){
   const same=panelists.filter(([id])=>main.expertMarks?.[id]==='◎');
   const keys=[r.date.slice(0,7),r.course,r.grade,r.surface,r.distance<=1400?'〜1,400m':r.distance<=1800?'1,401〜1,800m':r.distance<=2200?'1,801〜2,200m':'2,201m〜',...(same.length?['専門家と一致',...same.map(([id,name])=>name+'と一致')]:['自分だけの◎'])];
   for(const k of keys){
    if(!by.has(k))by.set(k,[]);
    by.get(k).push({rank:+actual?.rank||99,net:x.s.user.net});
   }
  }
  if(!picks.every(a=>a.win>0&&a.factors?.ml)||x.rec.results.some(a=>/取消|除外/.test(a.status)))continue;
  const wins=x.rec.results.filter(a=>a.rank===1);if(wins.length!==1)continue;
  const j=picks.findIndex(a=>+a.number===+wins[0].number);if(j<0)continue;
  samples.push({day:r.date,time:x.rec.recordedAt,saved:x.h.recordedAt,w:picks.map(a=>a.win/100),j});
 }
 const rows=[...by].map(([k,a])=>[k,a.length,percent57(a.filter(v=>v.rank===1).length,a.length),percent57(a.filter(v=>v.rank<=3).length,a.length),pct(100*(1+sum57(a.map(v=>v.net))/(a.length*3000)))]);
 const powers=[.75,.875,1,1.125,1.25];
 const losses=(x,t)=>Math.log(sum57(x.w.map(a=>a**t)))-t*Math.log(x.w[x.j]);
 let n=0,raw=0,adapt=0;
 for(const x of samples)x.loss=powers.map(t=>losses(x,t));
 for(const x of samples){
  const past=samples.filter(t=>t.day<x.day&&t.time&&t.time<x.saved);
  if(past.length<30)continue;
  const v=powers.map((t,j)=>sum57(past.map(z=>z.loss[j]))+10*(t-1)**2);
  n++;raw+=x.loss[2];adapt+=x.loss[v.indexOf(Math.min(...v))];
 }
 root.innerHTML='<p>精算済みの年間対決 '+games.length+'戦。◎の取消・除外を除き、月・競馬場・条件・本命の一致別に集計します。回収率は3券種の合計です。各区分は重複し、少数の結果は参考値です。</p>'+grid57(['区分','戦数','◎勝率','◎3着内率','回収率'],rows)+
 '<h4>保存した予想で勝率の補正を試す</h4><p>利用できる記録 '+samples.length+'戦。各予想を保存する前に結果が登録された前日までの30戦以上から、勝率の差を広げるか縮めるかを学習し、その後の結果で検証します。ルール評価・1着同着・取消・除外を除きます。</p>'+
 (n?grid57(['検証数','元の対数損失','補正後'],[[n+'戦',fmt(raw/n,4),fmt(adapt/n,4)]])+'<p>対数損失は小さいほど良好です。</p>':'<p>検証に必要な記録がまだそろっていません。</p>')+'<p class="hint">検証専用です。表示中の予想、印、対決の収支は変わりません。</p>';
}
function keepTop153(rows){
 const {pairs,triples}=combos153(rows);
 return [pairs.slice(0,5),triples.slice(0,5)];
}
function reviewTop153(h){
 const pair=h.topLines153;
 if(!Array.isArray(pair)||pair.length!==2||!pair.every(xs=>Array.isArray(xs)&&xs.length>0))return '';
 const res=raceResults.find(r=>r.raceKey===h.raceKey),w=res&&game515.winners(res.results);
 const line=(xs,k)=>xs.slice(0,5).map((a,i)=>{
  const id=String(a?.line||'').replaceAll('→','-'),v=Number(a?.v);
  const status=!res?'—':w[k].includes(id)?'的中':res.results.some(x=>/取消|除外/.test(x.status)&&id.split('-').includes(String(x.number)))?'対象外':'不的中';
  return [i+1,a?.line||'—',Number.isFinite(v)?fmt(v,2)+'%':'—',status];
 });
 return '<details class="fold57"><summary>固定保存した馬連・三連単の予想</summary><p>保存時の確率が高い順に表示します。対決の買い目とは別に、登録した着順で照合します。</p>'+pair.map((xs,j)=>grid57(['順位',j?'三連単':'馬連','確率','結果'],line(xs,j+1))).join('')+'</details>';
}

const leagueView515=(()=>{
 const g=game515, year=$('year515'),mode=$('mode515'),panel=$('game515');
 const yen=n=>n.toLocaleString('ja-JP')+'円',signed=n=>(n>0?'+':'')+yen(n),rate=x=>x.rate===null?'—':pct(x.rate);
 const tone=n=>n>0?'plus515':n<0?'minus515':'';
 const option=(v,label)=>'<option value="'+esc(v)+'">'+esc(label)+'</option>';
 const heading=r=>r.date+'　'+r.course+' '+r.raceNumber+'R　'+r.name;
 const fold=(title,body)=>'<details class="fold515"><summary>'+title+'</summary>'+body+'</details>';
 const colors=['#19825f','#3881ce','#c1742f','#9761cd','#d8496f'];
 const dot=id=>'<i class="dot515" style="background:'+colors[g.players.findIndex(p=>p[0]===id)]+'"></i>';
 let initialized=false,selection='',who='user',filter='grade',active=[],finished=[];
 function board(stats){
  const max=Math.max(1,...stats.map(x=>Math.abs(x.net)));
  return '<div class="raceBoard616" aria-label="5人の収支と回収率">'+stats.map(x=>'<div class="raceRow616 '+(x.id==='user'?'me515':'')+'"><div class="raceRowText616"><b>'+x.rank+'位</b><span>'+dot(x.id)+esc(x.name)+'</span><strong class="'+tone(x.net)+'">'+signed(x.net)+'</strong><small>'+rate(x)+'</small></div><div class="netTrack616" aria-hidden="true"><i class="'+(x.net<0?'loss616':'gain616')+'" style="width:'+50*Math.abs(x.net)/max+'%"></i></div></div>').join('')+'<div class="netLegend616"><span>赤字</span><span>0円</span><span>黒字</span></div></div>';
 }
 function raceHero616(stats){
  const me=stats.find(x=>x.id==='user');
  return '<div class="raceHero616"><div><small>あなたの順位</small><b>'+me.rank+'位 / 5人</b></div><div><small>このレースの収支</small><strong class="'+tone(me.net)+'">'+signed(me.net)+'</strong></div><p>軍資金 '+yen(me.cost)+'　払戻 '+yen(me.paid)+'　返還 '+yen(me.refund)+'</p></div>';
 }
 const breakdown=stats=>grid57(['予想家','軍資金','払戻','返還','収支','回収率'],stats.map(x=>[x.name,yen(x.cost),yen(x.paid),yen(x.refund),signed(x.net),rate(x)]));
 function analytics(stats,n){
  const stat=grid57(['予想家','的中レース','黒字','赤字','最高払戻','最長連続赤字'],stats.map(x=>[x.name,x.hits+' / '+n,x.profits,x.losses,yen(x.peak),x.longest+'戦']));
  const rows=g.kinds.map((k,i)=>'<h4>'+g.labels[i]+'　各レース '+yen(g.stakes[i])+'</h4>'+grid57(['予想家','的中','的中率','収支','回収率','払戻','返還'],g.totals(finished,k).map(x=>[x.name,x.hits+' / '+n,pct(100*x.hits/n),signed(x.net),rate(x),yen(x.paid),yen(x.refund)]))).join('');
  return fold('払戻・返還と的中成績',breakdown(stats)+stat+'<p>いずれかの券種で払戻があれば的中1戦です。返還だけのレースは的中に含めません。</p>')+fold('単勝・馬連・三連単の成績',rows);
 }
 function graph(stats,n){
  let low=0,high=0;
  stats.forEach(x=>x.trend.forEach(v=>{low=Math.min(low,v);high=Math.max(high,v)}));
  if(low===high){low=-100;high=100}
  const y=v=>10+135*(high-v)/(high-low),x=i=>8+384*i/n;
  const line=stats.map(a=>'<polyline fill="none" stroke="'+colors[g.players.findIndex(p=>p[0]===a.id)]+'" stroke-width="'+(a.id==='user'?3:2)+'" points="'+a.trend.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/>').join('');
  return '<div class="chart515"><b>累計収支の推移</b><small>'+signed(high)+'</small><svg viewBox="0 0 400 155" role="img" aria-label="5人の累計収支。破線は0円"><path d="M8 '+y(0)+'H392" stroke="currentColor" opacity=".55" stroke-dasharray="4 4"/>'+line+'</svg><small>'+signed(low)+'</small><div>開始<span>破線 0円</span>'+n+'戦</div></div>';
 }
 function splits(){
  const data=new Map();
  for(const row of finished){
   const r=row.r,k=filter==='distance'?r.distance+'m':r[filter]||'不明';
   if(!data.has(k))data.set(k,[]);
   data.get(k).push(row);
  }
  const head=['区分','戦数',...g.players.map(x=>x[1])];
  $('splitTable515').innerHTML=grid57(head,[...data].map(([k,v])=>{
   const t=g.totals(v);return [k,v.length,...g.players.map(([id])=>signed(t.find(x=>x.id===id).net))];
  }));
 }
 function showRace(){
  const row=active.find(x=>String(x.h.id)===selection)||active.at(-1);
  if(!row){$('raceView515').innerHTML='<p class="empty515">対象のレースを固定保存すると、レース別の収支を確認できます。</p>';return}
  selection=String(row.h.id);
  const {h,s,r}=row,stats=s?g.totals([row]):null;
  const time=new Date(h.recordedAt).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',hour12:false});
  const slips=h.game.slips[who],paid=s?.[who];
  const byNum=new Map(h.predictions.map(p=>[+p.number,p.name]));
  const names=slips.map((t,i)=>{
   const nums=t.combination.split('-'),sep=t.kind==='trifecta'?'→':'-';
   const line=paid?.settled[i],value=!line?'未精算':line.refund?'返還 '+yen(line.refund):line.paid?'的中 '+yen(line.paid):'—';
   return '<div class="slip515"><div><b>'+g.labels[g.kinds.indexOf(t.kind)]+'　'+esc(nums.join(sep))+'</b><small>'+nums.map(n=>esc(byNum.get(+n))).join('・')+'</small></div><span>'+yen(t.amount)+'</span><strong class="'+(line?.paid?'plus515':'')+'">'+value+'</strong></div>';
  }).join('');
  const text=s?'精算済み':row.rec?'未精算（払戻金・着順・馬名を確認）':'結果待ち';
  $('raceView515').innerHTML='<h3>レース別の収支</h3><select aria-label="収支を見るレース" id="race515">'+[...active].reverse().map(a=>option(a.h.id,heading(a.r)+(a.s?'':'　未精算'))).join('')+'</select>'+
   '<p>'+esc(r.name)+'　'+text+'<br>固定保存 '+esc(time)+'（日本時間）</p>'+
   (s?raceHero616(stats)+board(stats)+fold('このレースの払戻と返還',breakdown(stats)):'<p class="raceWait616">結果を登録すると、このレースの収支と順位が表示されます。</p>')+
   '<div class="player515"><b>仮想買い目</b><select id="player515" aria-label="買い目を見る予想家">'+g.players.map(([id,name])=>option(id,name)).join('')+'</select></div>'+
   '<p>'+slips.length+'点・合計 '+yen(h.game.budget)+(paid?'　払戻 '+yen(paid.paid)+' ／ 返還 '+yen(paid.refund):'')+'</p>'+
   '<details class="fold515" id="tickets515"><summary>買い目・馬名・金額を確認</summary>'+names+'</details>'+
   (!row.rec?'<button type="button" class="secondary" id="enter515">このレースの結果を入力</button>':'<div class="actions"><button type="button" id="check515">レース結果を確認</button><button type="button" class="secondary" id="edit515">レース結果を修正</button></div>');
  $('race515').value=selection;$('player515').value=who;
  $('race515').onchange=e=>{selection=e.target.value;showRace()};
  $('player515').onchange=e=>{who=e.target.value;showRace();$('tickets515').open=true};
  if($('enter515'))$('enter515').onclick=()=>route163(r,true);
  if($('check515'))$('check515').onclick=()=>route163(r);
  if($('edit515'))$('edit515').onclick=()=>route163(r,true);









 }
 function digest(data){
  const latest=[...data].reverse().find(x=>x.official);
  const y=year.value!=='all'?year.value:latest?.r.date.slice(0,4)||new Date().toLocaleDateString('ja-JP',{year:'numeric',timeZone:'Asia/Tokyo'}).slice(0,4);
  const races=data.filter(x=>x.official&&x.r.date.startsWith(y+'-')),done=races.filter(x=>x.s);
  const stats=g.totals(done);
  $('digestBody5151').innerHTML='<div class="digestInfo"><b>'+esc(y)+'年'+($('scope60').value==='all'?'':'・'+esc($('scope60').value==='G'?'重賞':$('scope60').value))+'</b><span>精算済み '+done.length+'戦'+(races.length>done.length?'　未精算 '+(races.length-done.length)+'戦':'')+'</span></div>'+
    (done.length?'<ol class="digestList">'+stats.map(x=>'<li class="'+(x.id==='user'?'me515':'')+'"><b>'+x.rank+'位</b><span>'+dot(x.id)+esc(x.name)+'</span><strong class="'+tone(x.net)+'">'+signed(x.net)+'</strong></li>').join('')+'</ol>':'<p class="digestEmpty">年間対決の結果を登録すると、5人の順位と収支が表示されます。</p>');
  $('digestLink5151').onclick=e=>{
   e.preventDefault();year.value=[...year.options].some(o=>o.value===y)?y:'all';mode.value='official';selection='';draw();jump59('league515');
  };
 }
 function draw(focus){
  const whole=g.rows(),sel60=$('scope60');if(focus&&!scope60(sel60.value,focus.grade))sel60.value='all';const data=whole.filter(x=>scope60(sel60.value,x.r.grade)),yr=x=>x.r.date.slice(0,4);
  const years=[...new Set(data.map(yr))].sort().reverse();
  const target=focus?data.find(x=>g.key(x.r)===g.key(focus)):null;
  let choice=target?yr(target):year.value;
  if(target){selection=String(target.h.id);mode.value=target.official?'official':'practice';who='user'}
  if(!data.length)initialized=false;
  if(data.length&&!initialized){
   initialized=true;
   if(!target){const init=[...data].reverse().find(x=>x.official)||data.at(-1);choice=yr(init);mode.value=init.official?'official':'practice'}
  }
  year.innerHTML=years.map(y=>option(y,y+'年')).join('')+option('all','全期間');
  year.value=years.includes(choice)||choice==='all'?choice:years[0]||'all';
  digest(data);
  const annual=mode.value==='official',scope=data.filter(x=>year.value==='all'||yr(x)===year.value);
  active=scope.filter(x=>x.official===annual);finished=active.filter(x=>x.s);
  mode.options[0].textContent='年間対決（'+scope.filter(x=>x.official).length+'戦）';
  mode.options[1].textContent='参考対決（'+scope.filter(x=>!x.official).length+'戦）';
  const n=finished.length,stats=g.totals(finished),me=stats.find(x=>x.id==='user');
  const name=annual?(year.value==='all'?'通算':'年間'):'参考';
  $('league515').innerHTML='<h3>'+(sel60.value==='all'?'':esc(sel60.selectedOptions[0].textContent)+'　')+name+'収支ランキング</h3>'+
   (!annual?'<p>発走前の固定保存を確認できないため、年間順位の対象外です。</p>':'')+
   '<p>精算済み '+n+'戦　未精算 '+(active.length-n)+'戦　1人あたり '+yen(me.cost)+'</p>'+
   (n?'<div class="score515"><div>あなたの順位<b>'+me.rank+'位</b></div><div>累計収支<b class="'+tone(me.net)+'">'+signed(me.net)+'</b></div><div>首位との差<b>'+yen(stats[0].net-me.net)+'</b></div></div>'+
    board(stats)+(n<10?'<p>まだ少数のレースによる成績です。高額払戻の影響にご注意ください。</p>':'')+
    (n>1?fold('累計収支の推移',graph(stats,n)):'')+analytics(stats,n)+fold('月別収支・本命の勝率と連敗',details154(finished))+fold('条件別の収支','<select id="split515" aria-label="集計条件">'+[['grade','グレード'],['surface','芝・ダート'],['course','競馬場'],['distance','距離']].map(a=>option(...a)).join('')+'</select><div id="splitTable515"></div>'):
    '<p class="empty515">'+(active.length?'レース結果を登録すると、ここに5人の順位が表示されます。':scope.length?'この区分に記録がありません。「表示対象」を切り替えてください。':'出馬表を取り込み、予想を固定保存すると5人の買い目を確認できます。')+'</p>');
  if($('split515')){$('split515').value=filter;$('split515').onchange=e=>{filter=e.target.value;splits()};splits()}
  showRace();
  const archive=[];
  for(const y of years){
   const done=data.filter(x=>x.official&&x.s&&yr(x)===y);if(!done.length)continue;
   const t=g.totals(done),u=t.find(x=>x.id==='user');
   archive.push([y+'年',done.length,t.filter(x=>x.rank===1).map(x=>x.name).join('・'),u.rank+'位',signed(u.net),rate(u)]);
  }
  $('years515').innerHTML=archive.length?fold('年別の首位とあなたの成績',grid57(['開催年','戦数','首位','順位','収支','回収率'],archive)):'';
  const cur=whole.find(x=>g.key(x.r)===g.key(raceInfo()));
  $('goGame515').textContent=cur?'固定した買い目・収支を見る':'予想対決の馬券収支を見る';
  const info=raceInfo(),entry=entryRaceInfo?.fromPdf&&sameRaceCore(info,entryRaceInfo);
  const hint=$('gameHint515');
  hint.replaceChildren();
  if(entry||cur){
   const clock=cur?.h.game.postTime||entryRaceInfo?.postTime||'';
   const date=info.date.replace(/^(\d{4})-(\d{2})-(\d{2})$/,'$1年$2月$3日');
   const time=document.createElement('time'),status=document.createElement('span');
   time.textContent=date+'　'+(clock||'時刻不明');
   time.dateTime=info.date+(clock?'T'+clock+':00+09:00':'');
   status.className='state5151';
   status.textContent=cur?(cur.official?'年間対決':'参考対決')+'・'+(cur.s?'精算済み':'未精算'):(clock?'':'前日締切・')+(Date.now()<g.start(info,clock)?'固定保存で年間対決に参加':'固定保存で参考対決に参加');
   hint.append('発走予定 ',time,'　',status);
   updateClock153(info,clock,status,cur);
  }else {updateClock153(null);hint.textContent='各自3,000円の仮想馬券で競います。';}
 }
 $('scope60').onchange=year.onchange=mode.onchange=()=>{selection='';draw()};
 $('goGame515').onclick=()=>{draw(raceInfo());jump59('raceView515')};
 return {draw};
})();

const types510=[['Win','単勝'],['Quinella','馬連'],['Trifecta','三連単']];
function pairs510(combo,field){
 const names=new Map(field.map(h=>[+h.number,h.name]));
 return combo.split(/・| ／ /).map(group=>{
  const nums=group.split('-');
  const notation=nums.length===1?nums[0]+'番':nums.join(nums.length===3?'→':'-');
  const labels=nums.map(n=>'<span>'+esc(names.get(+n)||'')+'</span>').join('');
  return '<span class="pair510"><b>'+esc(notation)+'</b><small>'+labels+'</small></span>';
 }).join('');

}
function syncPayouts515(editor,field,selects){
 const rows=selects.filter(s=>s.value).map(s=>({rank:+s.dataset.manualPosition,number:+s.value}));
 const combos=game515.winners(rows),cleared=[];
 for(const row of editor.querySelectorAll('[data-rank-group]')){
  const k=+row.dataset.rankGroup,skip=rows.filter(x=>x.rank<k).length>=k;
  const filled=[...row.querySelectorAll('select')].some(s=>s.value);
  const disabled=skip&&!filled;
  row.querySelectorAll('select,button').forEach(el=>el.disabled=disabled);
  row.querySelector('select').required=!skip&&k<=5;
  row.hidden=disabled;
 }
 types510.forEach(([kind,label],i)=>{
  const base=$('manual'+kind+'Combination'),root=base.closest('.field');
  const options=combos[i].length?combos[i]:[''],sig=options.join('|');
  if(root.dataset.combos===sig)return;
  const prev=[root,...editor.querySelectorAll('[data-tie-kind="'+kind+'"]')];
  const values=new Map(prev.map(el=>[el.querySelector('output').dataset.value,el.querySelector('input').value]));
  if([...values].some(([k,v])=>k&&v&&!options.includes(k)))cleared.push(label);
  prev.slice(1).forEach(el=>el.remove());
  let last=root;
  options.forEach((combo,j)=>{
   const el=j?root.cloneNode(true):root,output=el.querySelector('output'),input=el.querySelector('input');
   if(j){
    el.dataset.tieKind=kind;output.id=base.id+'_'+j;input.id='manual'+kind+'Payout_'+j;
    el.querySelector('label').htmlFor=input.id;
    input.setAttribute('aria-describedby',output.id);last.after(el);last=el;
   }
   el.querySelector('.invalid510')?.remove();input.removeAttribute('aria-invalid');
   input.value=values.get(combo)||(!j?values.get(''):'')||'';
   output.dataset.value=combo;
   output.innerHTML=combo?pairs510(combo,field):['1着','1着・2着','1〜3着'][i]+'を選択してください';
   input.setAttribute('aria-label',label+' '+combo+' 払戻金');
  });
  root.dataset.combos=sig;
 });
 if(cleared.length)$('manualResultStatus').textContent=cleared.join('・')+'の対象馬が変わりました。払戻金を再入力してください。';
}
function readPayouts510(){
 const out={},bad=[];
 for(const [kind,label] of types510){
  const list=[];
  for(const field of [$('manual'+kind+'Combination')?.closest('.field'),...document.querySelectorAll('[data-tie-kind="'+kind+'"]')]){
   if(!field)return null;
   const input=field.querySelector('input'),combination=field.querySelector('output').dataset.value;
   field.querySelector('.invalid510')?.remove();
   const raw=input.value.trim().normalize('NFKC'),amount=Number(raw.replaceAll(',',''));
   if(!combination||!/^([0-9]+|[0-9]{1,3}(,[0-9]{3})+)$/.test(raw)||!Number.isSafeInteger(amount)||amount<1){
    input.setAttribute('aria-invalid','true');
    field.insertAdjacentHTML('beforeend','<small class="invalid510">'+label+'の払戻金を1円以上の整数で入力してください。</small>');bad.push({label,input});
   }else{input.removeAttribute('aria-invalid');list.push({amount,combination})}
  }
  out[kind.toLowerCase()]=list.length===1?list[0]:list;
 }
 if(!bad.length)return out;
 $('manualResultStatus').textContent=[...new Set(bad.map(x=>x.label))].join('・')+'の払戻金を確認してください。';
 bad[0].input.focus();return null;
}
function summary510(payouts,field){
 return '<div class="summary510">'+types510.flatMap(([kind,label])=>game515.entries(payouts[kind.toLowerCase()]).map(p=>
  '<div><b>'+label+'</b><div>'+pairs510(p.combination,field)+'</div><strong>'+p.amount.toLocaleString('ja-JP')+'円</strong></div>')).join('')+'</div>';
}




























// Results are a separate view. Opening a prior race never replaces the active entry sheet.
let resultDrafts163=[],focus163=null,edit163=null,busy163=false,auto163=true,draftSeq163=0;
const key163=r=>r&&knownRaceDate(r.date)&&r.course&&+r.raceNumber>0?game515.key(r):'';
const find163=(list,r)=>key163(r)?list.find(t=>key163(t.race)===key163(r)):null;
const registered163=r=>find163(raceResults,r);
const savedDraft163=r=>find163(resultDrafts163,r);
const shown163=()=>focus163||raceInfo();
const shortField163=xs=>xs.map(({number,name,gate,sex,age,jockey,weight,bodyWeight,bodyWeightChange})=>({number:+number,name,gate,sex,age,jockey,weight,bodyWeight,bodyWeightChange}));
function prediction163(r){
 if(!key163(r))return null;
 const playing=game515.latest().get(key163(r));
 return playing||history.filter(h=>key163(h.race)===key163(r)).sort((a,b)=>String(b.recordedAt).localeCompare(String(a.recordedAt)))[0]||null;
}
function context163(r){
 const rec=registered163(r)||raceResults.find(x=>x.race===r),d=savedDraft163(r),h=prediction163(r);
 const race=rec?.race||d?.race||r;
 const current=key163(r)===key163(raceInfo())?horses:[];
 const archived=latestEntry621(r)?.horses||[];
 const restoredField=archived.length&&(!rec||compatibleField621(archived,rec.results))?archived:[];
 const partial=rec&&!rec.complete&&!h?.predictions?.length&&!current.length&&!restoredField.length&&(!rec.field||rec.partialField);
 const joined=rec?.field?.length?rec.field:h?.predictions?.length?h.predictions:d?.field?.length?d.field:current.length?current:restoredField.length?restoredField:rec?.results||[];
 const replacement=rec?.partialField?(current.length&&compatibleField621(current,rec.results)?current:restoredField):null;
 const field=shortField163(replacement?.length?replacement:joined).sort((x,y)=>x.number-y.number);
 return {race:{...race},rec,h,d,field,partial:!!partial};
}
function stamp163(x){
 if(!x||!Number.isFinite(Date.parse(x)))return '記録なし';
 return new Date(x).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
}
function title163(r){
 return '<div class="race163"><span>'+esc([r.date,r.course,r.raceNumber?r.raceNumber+'R':'',r.distance?(r.surface||'')+r.distance+'m':''].filter(Boolean).join('　'))+'</span><strong>'+esc(r.name||'レース')+(r.grade?' <em>'+esc(r.grade)+'</em>':'')+'</strong></div>';
}
function badge163(mark){
 const k=['◎','○','▲','△'].indexOf(mark);
 return k<0?'<span class="no163">-</span>':'<span class="pick162" style="--tbg:var(--pick'+k+'-bg);--tfg:var(--pick'+k+'-fg)">'+symbol512(mark)+'<span class="markText512">'+esc(mark)+'</span></span>';
}
function board163(ctx){
 const {race:r,rec,h,field}=ctx;
 const ps=(h?.predictions||[]).slice().sort((x,y)=>y.win-x.win||x.number-y.number);
 const rows=rec.results.slice().sort((a,b)=>(+a.rank||99)-(+b.rank||99)||a.number-b.number);
 const top=rows.filter(x=>x.rank>0&&x.rank<=5),others=rows.filter(x=>!top.includes(x));
 function line(x){
  const i=ps.findIndex(p=>+p.number===+x.number&&norm(x.name)===norm(p.name));
  const f=field.find(t=>t.number===+x.number),frame=Number(x.gate||f?.gate);
  const tied=x.rank>0&&rows.filter(y=>+y.rank===+x.rank).length>1;
  const rank=x.rank>0?esc(x.rank)+'着':esc(x.status||'—');
  return '<div class="line163 place'+(+x.rank||0)+'" role="row"><div role="cell">'+rank+(tied?'<small>同着</small>':'')+'</div><div role="cell"><span class="horse-number-bib '+(JRA_FRAME_CLASS[frame]||'frame-none')+'">'+esc(x.number)+'</span><b>'+esc(x.name||f?.name||'—')+'</b></div><div role="cell">'+(i>=0&&Number.isFinite(ps[i].win)?i+1+'位':'—')+'</div><div role="cell">'+badge163(ps[i]?.userMark)+'</div></div>';
 }
 const header='<div class="line163 thead163" role="row"><div role="columnheader">着順</div><div role="columnheader">馬番・馬名</div><div role="columnheader">AI順位</div><div role="columnheader">利用者</div></div>';
 const table=group=>'<div class="chart163" role="table" aria-label="着順と固定予想">'+header+group.map(line).join('')+'</div>';
 const paid=types510.flatMap(([kind,label])=>game515.entries(rec.payouts?.[kind.toLowerCase()]).filter(x=>x&&x.amount>0&&/^[0-9]+(-[0-9]+){0,2}$/.test(String(x.combination))).map(x=>'<div class="money163"><span>'+label+'</span>'+pairs510(String(x.combination),field)+'<strong>'+Number(x.amount).toLocaleString('ja-JP')+'円</strong></div>')).join('');
 return '<div class="board163 pro162"><div class="cap163"><strong>🏆 レース結果掲示板</strong><span>登録済み</span></div>'+title163(r)+'<div class="parts163"><div><h4 class="top163">着順と予想</h4>'+table(top)+
 (others.length?'<details class="rest163"><summary>6着以下・取消・除外・中止（'+others.length+'頭）</summary>'+table(others)+'</details>':'')+
 '<p class="note163">'+(ps.length?'固定保存時の勝ち切り予想の順位と、あなたの印を表示しています。':'固定保存した予想がないため、順位と印は表示できません。')+'</p>'+
 '</div><div><h4>払戻金 <small>100円あたり</small></h4><div class="pays163">'+(paid||'払戻金の記録がありません。')+'</div>'+
 '</div></div><div class="dates163"><span>登録 '+stamp163(rec.registeredAt||rec.recordedAt)+'</span><span>最終更新 '+stamp163(rec.updatedAt||rec.recordedAt)+'</span></div></div>';
}
function resetView163(){
 draftSeq163++;edit163=null;focus163=null;auto163=true;
}
function close163(){
 draftSeq163++;edit163=null;resultDraft=[];resultDraftMeta={};
 $('manualResultEditor').replaceChildren();$('resultPreview').replaceChildren();setStatus('resultStatus','');
}
function route163(r,edit=false){
 if(busy163)return;
 close163();focus163=!key163(r)||key163(r)!==key163(raceInfo())?r:null;auto163=false;
 draw163();if(edit)startManualResultEntry();
 jump59('resultEntryPanel');
}
function draw163(){
 if(edit163&&!focus163&&key163(edit163.race)!==key163(raceInfo()))close163();
 const r=shown163(),c=context163(r),{rec,d,h}=c;
 const view=$('resultCard163'),action=$('manualResultStartBtn');
 $('return163').hidden=!focus163;
 $('resultEntryLabel163').textContent='📋 レース結果入力';
 $('resultIntro163').hidden=!!rec||!!edit163;
 $('resultActions163').hidden=!!edit163;
 $('profit163').hidden=!(rec&&h?.game);
 $('resultState163').textContent=edit163?(rec?'修正中':'編集中'):d?(rec?'修正中':'下書き'):rec?'登録済み':'未登録';
 $('resultState163').dataset.type=rec?'saved':'draft';
 action.hidden=!!rec&&!key163(r);
 action.textContent=d?(rec?'修正を再開':'下書きから再開'):rec?'登録結果を修正':'✍️ このレースの結果を入力';
 if(edit163&&view.querySelector('#autosave163')){history163();return}
 view.innerHTML=edit163?'<div class="editing163">'+title163(edit163.race)+(edit163.partial?'<p class="note163">この記録には全出走馬の情報がありません。別の馬を選ぶには同じレースの出馬表を取り込んでください。</p>':'')+'<div id="autosave163" role="status">'+(d?'下書きから再開しました。':rec?'登録済みの内容を読み込みました。更新するまで成績は変わりません。':'入力中の内容は下書きとして自動保存します。')+'</div></div>':
 (rec?board163(c):key163(r)?title163(c.race):'')+(d?'<p class="note163">下書きあり　'+stamp163(d.savedAt)+'　未登録の変更は成績に含めません。</p>':'');
 history163();
 const resume=auto163&&d&&!edit163;auto163=false;
 if(resume)startManualResultEntry();
}
function history163(){
 const y=$('year163'),q=norm($('query163').value),prev=y.value;
 const years=[...new Set(raceResults.map(x=>x.race?.date?.slice(0,4)).filter(Boolean))].sort().reverse();
 const options=['<option value="">全年度</option>',...years.map(a=>'<option value="'+esc(a)+'">'+esc(a)+'年</option>')].join('');
 if(y.innerHTML!==options){y.innerHTML=options;y.value=years.includes(prev)?prev:''}
 const byRace=new Map(history.map(h=>[key163(h.race),h.predictions]));
 const list=raceResults.filter(x=>x.race&&(!y.value||String(x.race.date).startsWith(y.value))&&(!q||norm([x.race.name,x.race.course,...x.results.map(z=>z.name),...(x.field||byRace.get(key163(x.race))||[]).map(z=>z.name)].join(' ')).includes(q))).sort((a,b)=>String(b.race.date).localeCompare(String(a.race.date))||b.race.raceNumber-a.race.raceNumber);
 $('total163').textContent=raceResults.length+'件';
 $('found163').textContent=list.length+'件を表示';
 const root=$('list163');
 root.innerHTML=list.map((x,i)=>{
  const r=x.race,first=x.results.filter(z=>+z.rank===1).map(z=>z.name).join('・');
  return '<article>'+title163(r)+'<div class="detail163"><b>優勝　'+esc(first||'—')+'</b><small>登録 '+stamp163(x.registeredAt||x.recordedAt)+'<br>更新 '+stamp163(x.updatedAt||x.recordedAt)+'</small></div><div class="actions"><button class="secondary" data-view163="'+i+'">詳細</button><button data-edit163="'+i+'" '+(key163(r)?'':'disabled title="レースを特定できません"')+'>'+(savedDraft163(r)?'修正を再開':'修正')+'</button></div></article>';
 }).join('')||'<p class="note163">'+(raceResults.length?'該当する結果がありません。':'手入力したレース結果がここに並びます。')+'</p>';
 root.onclick=e=>{const b=e.target.closest('button');if(!b)return;const row=list[+(b.dataset.view163??b.dataset.edit163)];if(row)route163(row.race,b.hasAttribute('data-edit163'))};
 const drafts=$('draftList163');
 drafts.hidden=!resultDrafts163.length;
 drafts.innerHTML='<h4>入力途中のレース</h4>'+resultDrafts163.map((x,i)=>'<article>'+title163(x.race)+'<small>'+stamp163(x.savedAt)+'</small><button type="button" data-resume163="'+i+'">再開</button></article>').join('');
 drafts.onclick=e=>{const b=e.target.closest('[data-resume163]');if(b){const draft=resultDrafts163[+b.dataset.resume163];if(draft)route163(draft.race,true)}};
}
$('return163').onclick=()=>{if(busy163)return;close163();focus163=null;auto163=false;draw163();jump59('resultEntryPanel')};
$('year163').onchange=history163;$('query163').oninput=history163;
$('profit163').onclick=()=>{leagueView515.draw(shown163());jump59('game515');$('raceView515').scrollIntoView({block:'start'})};

let draftDb163=null;
function checkDrafts163(data){
 const ds=data.resultDrafts??[],keys=new Set();
 const okField=f=>Array.isArray(f)&&f.length>0&&f.every(x=>x&&Number.isInteger(x.number)&&x.number>0&&typeof x.name==='string')&&new Set(f.map(x=>x.number)).size===f.length;
 if(!Array.isArray(ds)||data.raceResults.some(r=>r.field!==undefined&&!okField(r.field)))throw Error('結果の出走馬情報を確認してください。');
 for(const d of ds){
  const key=key163(d?.race);
  if(!key||keys.has(key)||!okField(d.field)||!Array.isArray(d.positions)||!Array.isArray(d.status)||!Array.isArray(d.amounts))throw Error('結果の下書きが不正です。');
  keys.add(key);
  const available=new Set(d.field.map(x=>x.number));
  if(d.positions.some(x=>!x||!Number.isInteger(x.rank)||x.rank<1||x.rank>d.field.length||!available.delete(x.number))||
     d.status.some(x=>!x||!['取消','除外','中止'].includes(x.status)||!available.delete(x.number))||
     d.amounts.some(x=>!x||!types510.some(([k])=>k===x.kind)||typeof x.value!=='string'||typeof x.combination!=='string')||
     (d.extra!=null&&!Array.isArray(d.extra)))throw Error('下書きの着順・出走状態・払戻金を確認してください。');
 }
}
const extraKeys163=['sex','age','gate','time','margin','pass','agari','jockey','weight','bodyWeight','bodyWeightChange'];
function copyExtra163(row){return Object.fromEntries(['number',...extraKeys163].filter(k=>Object.hasOwn(row,k)).map(k=>[k,row[k]]))}
function payments163(editor){
 return types510.flatMap(([kind])=>[$('manual'+kind+'Combination').closest('.field'),...editor.querySelectorAll('[data-tie-kind="'+kind+'"]')].map(root=>({kind,combination:root.querySelector('output').dataset.value||'',input:root.querySelector('input')})));
}
function writeDrafts163(){
 if(!draftDb163)return dbSave(snapshot());
 return new Promise((resolve,reject)=>{
  const tx=draftDb163.transaction('state','readwrite');
  tx.oncomplete=()=>resolve();tx.onabort=tx.onerror=()=>reject(tx.error);
  tx.objectStore('state').put(resultDrafts163,'drafts163');
 });
}
function omit163(r){return resultDrafts163.filter(d=>key163(d.race)!==key163(r))}
async function capture163(){
 if(!edit163||busy163)return;
 const {race,field,extra}=edit163,editor=$('manualResultEditor'),seq=++draftSeq163;
 const positions=[...editor.querySelectorAll('[data-manual-position]')].filter(x=>x.value).map(x=>({rank:+x.dataset.manualPosition,number:+x.value}));
 const status=[...editor.querySelectorAll('[data-manual-status]')].filter(x=>x.value).map(x=>({number:+x.dataset.manualStatus,status:x.value}));
 const amounts=payments163(editor).map(({kind,combination,input})=>({kind,combination,value:input.value})).filter(x=>x.value);
 const first=!savedDraft163(race);
 resultDrafts163=[{race,field,positions,status,amounts,extra,savedAt:new Date().toISOString()},...omit163(race)];
 if(first)renderBackupInfo();
 history163();
 $('autosave163').textContent='下書きを保存中…';
 try{
  await writeDrafts163();
  if(seq===draftSeq163)$('autosave163').textContent='下書き保存済み　'+stamp163(resultDrafts163[0].savedAt)+'　成績には未反映です。';
 }catch(e){
  if(seq===draftSeq163)$('autosave163').textContent='下書きを保存できません。ページを閉じる前にJSONバックアップを作成してください。';
 }
}
async function discard163(clear){
 if(busy163||!edit163)return;
 const r=edit163.race,has=!!savedDraft163(r);
 if((clear||has)&&!confirm((clear?'このレースの入力欄と下書きをクリアしますか？':'このレースの下書きを破棄して戻りますか？')+' 登録済みの結果・予想・収支は残ります。'))return;
 if(has){
  const backup=resultDrafts163;
  busy163=true;$('resultEntryPanel').inert=true;draftSeq163++;
  resultDrafts163=omit163(r);
  try{await writeDrafts163()}catch(e){resultDrafts163=backup;setStatus('resultStatus','下書きを削除できませんでした。','err');return}
  finally{busy163=false;$('resultEntryPanel').inert=false}
 }
 close163();auto163=false;renderBackupInfo();
 if(clear)startManualResultEntry(true);else draw163();
 jump59('resultEntryPanel');
}

function startManualResultEntry(empty=false){
 const ctx=context163(shown163()),info=ctx.race;
 if(!ctx.field.length||!key163(info)){setStatus('resultStatus','出馬表PDFを取り込んでください。過去の登録結果は下の一覧から確認できます。','err');return;}
 if(!info.date||!info.name||!info.course||!info.distance||!info.raceNumber){setStatus('resultStatus','出馬表PDFからレース情報を取得してから入力してください。','err');return;}
 if(ctx.field.some(h=>!Number.isInteger(h.number)||h.number<=0||!h.name)||new Set(ctx.field.map(h=>h.number)).size!==ctx.field.length){setStatus('resultStatus','馬番と馬名を確認できないため、入力を開始できません。','err');return;}
  const editor=$('manualResultEditor');
 if(editor.childElementCount){
  const next=editor.querySelector('.manual-board select:required:invalid')||
   [...editor.querySelectorAll('.manual-payout-grid input')].find(el=>!el.value.trim())||
   $('manualResultPreviewBtn');
  next?.focus();return;
 }
 setStatus('resultStatus','');
 resultDraft=[];resultDraftMeta={};$('resultPreview').replaceChildren();
 const sorted=ctx.field;edit163=ctx;auto163=false;draw163();
 const horseOptions=`<option value="">馬番・馬名を選択</option>${sorted.map(h=>`<option value="${h.number}">${h.number}番 ${esc(h.name)}</option>`).join('')}`;
 const rankRow=(rank)=>`<div class="manual-rank-row manual-rank-${rank<=3?rank: "other"}" data-rank-group="${rank}"><div class="manual-rank-no"><strong>${rank}着</strong><span>${rank===1?"優勝馬":rank<=3?"馬券対象":"掲示板"}</span></div><div class="manual-rank-selects"><select ${rank<=5?"required":""} data-manual-position="${rank}" aria-label="${rank}着の馬を選択">${horseOptions}</select><div class="manual-tie-extra"></div><button type="button" class="secondary manual-add-tie" data-rank-add="${rank}">同着を追加</button></div></div>`;
 editor.innerHTML=`<div class="panel manual-result-entry" style="padding:12px"><h3 style="font-size:15px;margin:0 0 7px">✍️ レース結果の手入力</h3><p class="hint">各着順に馬番・馬名を選択してください。同じ馬は複数の着順に登録できません。1〜5着と払戻金3種は必須です。6着以下は任意です。同着は同じ順位に馬を追加してください。次の着順は自動で飛ばします。取消・除外・中止は下で指定し、同着時の払戻金は組み合わせごとに入力してください。</p><section class="manual-board"><div class="manual-board-heading"><b>📋 掲示板掲載</b><span>1着～5着・必須</span></div>${[1,2,3,4,5].map(n=>rankRow(n)).join('')}</section><details class="manual-outside-details"><summary>6着以下を入力（任意）</summary><section class="manual-board manual-board-outside"><div class="manual-board-heading"><b>掲示板外</b><span>6着以下・任意</span></div>${Array.from({length:Math.max(0,sorted.length-5)},(_,i)=>rankRow(i+6)).join('')}</section></details><details class="manual-status-details"><summary>取消・除外・中止の馬を指定</summary><div class="table-wrap"><table style="min-width:430px"><thead><tr><th>馬番</th><th>馬名</th><th>状態</th></tr></thead><tbody>${sorted.map(h=>`<tr><td>${h.number}</td><td class="horse">${esc(h.name)}</td><td><select data-manual-status="${h.number}"><option value="">通常</option><option value="取消">出走取消</option><option value="除外">競走除外</option><option value="中止">競走中止</option></select></td></tr>`).join('')}</tbody></table></div></details><h4 class="manual-payout-heading">💴 払戻金（100円あたり・円）</h4><p class="hint">馬番と馬名を確認し、3種類すべての金額を円単位で入力してください。</p><div class="manual-payout-grid"><div class="field"><label for="manualWinPayout">単勝<small>必須</small></label><output id="manualWinCombination" class="manual-payout-combination">1着を選択してください</output><input id="manualWinPayout" aria-describedby="manualWinCombination" type="text" inputmode="numeric" required autocomplete="off" placeholder="金額（円）" aria-label="単勝払戻金"></div><div class="field"><label for="manualQuinellaPayout">馬連<small>必須</small></label><output id="manualQuinellaCombination" class="manual-payout-combination">1着・2着を選択してください</output><input id="manualQuinellaPayout" aria-describedby="manualQuinellaCombination" type="text" inputmode="numeric" required autocomplete="off" placeholder="金額（円）" aria-label="馬連払戻金"></div><div class="field"><label for="manualTrifectaPayout">三連単<small>必須</small></label><output id="manualTrifectaCombination" class="manual-payout-combination">1着・2着・3着を選択してください</output><input id="manualTrifectaPayout" aria-describedby="manualTrifectaCombination" type="text" inputmode="numeric" required autocomplete="off" placeholder="金額（円）" aria-label="三連単払戻金"></div></div><div class="actions"><button type="button" id="manualResultPreviewBtn">入力内容を確認</button><button type="button" class="secondary" id="pause163">中断して戻る</button><button type="button" class="secondary" id="manualResultClearBtn">入力欄をクリア</button><button type="button" class="secondary" id="manualResultCancelBtn">キャンセル</button></div><div id="manualResultStatus" role="alert" class="status"></div></div>`;
 const positionSelects=()=>Array.from(editor.querySelectorAll('[data-manual-position]'));
 function refreshManualSelectionsAndPayouts(){
  const selects=positionSelects();
  const statusFields=Array.from(editor.querySelectorAll('[data-manual-status]'));
  const unavailable=new Set(statusFields.filter(el=>el.value).map(el=>el.dataset.manualStatus));
  const assigned=new Set(selects.map(el=>el.value).filter(Boolean));
  for(const field of statusFields){
   const hasRank=assigned.has(field.dataset.manualStatus);
   field.disabled=hasRank&&!field.value;
   field.title=field.disabled?'着順を解除すると状態を変更できます':'';
   field.setAttribute('aria-label',field.dataset.manualStatus+'番の出走状態');
  }
  const selectedBySelect=new Map(selects.map(el=>[el,el.value]).filter(([,v])=>v));
  selects.forEach(el=>{const own=el.value;Array.from(el.options).forEach(opt=>{if(!opt.value)return;opt.disabled=unavailable.has(opt.value)||Array.from(selectedBySelect.entries()).some(([other,value])=>other!==el&&value===opt.value);});if(own)el.value=own;});
  syncPayouts515(editor,sorted,selects);



















 }
 editor.querySelectorAll('[data-manual-position],[data-manual-status]').forEach(el=>el.addEventListener('change',refreshManualSelectionsAndPayouts));
 function addTie163(btn){const rank=Number(btn.dataset.rankAdd);const wrap=btn.parentElement.querySelector('.manual-tie-extra');const select=document.createElement('select');select.dataset.manualPosition=String(rank);select.setAttribute('aria-label',`${rank}着の同着馬を選択`);select.innerHTML=horseOptions;select.addEventListener('change',refreshManualSelectionsAndPayouts);wrap.appendChild(select);return select}
 editor.querySelectorAll('[data-rank-add]').forEach(btn=>btn.onclick=()=>{const select=addTie163(btn);refreshManualSelectionsAndPayouts();select.focus()});
 const source=empty?null:ctx.d||ctx.rec;
 ctx.extra=empty?[]:(source?.extra||source?.results||[]).filter(Boolean).map(copyExtra163);
 const ranks=source?.positions||source?.results?.filter(x=>x.rank>0)||[];
 for(const x of ranks){
  let sel=positionSelects().find(s=>+s.dataset.manualPosition===+x.rank&&!s.value);
  if(!sel){
   const btn=editor.querySelector('[data-rank-add="'+Number(x.rank)+'"]');
   if(btn)sel=addTie163(btn);
  }
  if(sel)sel.value=String(x.number);
 }
 const states=source?.status||source?.results?.filter(x=>x.status)||[];
 for(const x of states){
  const sel=editor.querySelector('[data-manual-status="'+Number(x.number)+'"]');
  if(sel)sel.value=x.status;
 }
 if(ranks.some(x=>+x.rank>5))editor.querySelector('.manual-outside-details').open=true;
 if(states.length)editor.querySelector('.manual-status-details').open=true;
 refreshManualSelectionsAndPayouts();
 if(source)for(const {kind,combination,input} of payments163(editor)){
  const amount=source.amounts?.find(x=>x.kind===kind&&x.combination===combination)?.value??
   game515.entries(source.payouts?.[kind.toLowerCase()]).find(x=>String(x?.combination)===combination)?.amount;
  if(amount!=null)input.value=String(amount);
 }
 if(empty)$('autosave163').textContent='入力欄をクリアしました。登録済みの結果はそのままです。';

 editor.oninput=editor.onchange=e=>{e.target.removeAttribute('aria-invalid');e.target.closest('.field')?.querySelector('.invalid510')?.remove();if(e.type==='input')$('manualResultStatus').textContent='';if(resultDraftMeta?.source==='manual'&&$('registerResultBtn')){$('resultPreview').replaceChildren();resultDraft=[];setStatus('resultStatus','');$('manualResultStatus').textContent='変更を反映するにはもう一度入力内容を確認してください。'}if(e.type==='change'||e.target.tagName==='INPUT')capture163();};
 $('manualResultPreviewBtn').onclick=()=>{
  refreshManualSelectionsAndPayouts();
  const selected=[];const used=new Set();
  positionSelects().forEach(el=>{const number=Number(el.value);if(!number)return;if(used.has(number)){selected.push({duplicate:number});return;}used.add(number);const h=sorted.find(x=>Number(x.number)===number);if(h)selected.push({rank:Number(el.dataset.manualPosition),h});});
  const duplicate=selected.find(x=>x.duplicate);if(duplicate){$('manualResultStatus').textContent=`${duplicate.duplicate}番の馬が重複しています。選択を確認してください。`;return;}
  const rows=selected.filter(x=>x.h).map(x=>({id:uid(),rank:x.rank,status:'',gate:x.h.gate,number:x.h.number,name:x.h.name,sex:x.h.sex||'',age:x.h.age??null,jockey:x.h.jockey||'',weight:x.h.weight??null,time:'',margin:'',pass:'',agari:null,bodyWeight:x.h.bodyWeight??null,bodyWeightChange:x.h.bodyWeightChange||'',winPayout:null}));
  for(const h of sorted){const st=editor.querySelector(`[data-manual-status="${h.number}"]`)?.value||'';if(st&&used.has(+h.number)){
   $('manualResultStatus').textContent=h.number+'番の着順と出走状態が重複しています。どちらかを解除してください。';return;
  }
  if(st)rows.push({id:uid(),rank:null,status:st,gate:h.gate,number:h.number,name:h.name,sex:h.sex||'',age:h.age??null,jockey:h.jockey||'',weight:h.weight??null,time:'',margin:'',pass:'',agari:null,bodyWeight:h.bodyWeight??null,bodyWeightChange:h.bodyWeightChange||'',winPayout:null});}
  for(const row of rows){const v=ctx.extra.find(a=>+a.number===+row.number);if(v)Object.assign(row,copyExtra163(v),{number:+row.number})}
  const issue=game515.validRanks(rows);if(issue){$('manualResultStatus').textContent=issue;return;}
  for(const x of rows)if(x.rank>5&&rows.some(y=>y.rank>0&&y.rank<x.rank&&y.rank+rows.filter(z=>z.rank===y.rank).length>x.rank)){$('manualResultStatus').textContent='同着により'+x.rank+'着は空欄にしてください。';return}
  const payouts=readPayouts510();
  if(!payouts)return;
  rows.filter(x=>Number(x.rank)===1).forEach(w=>w.winPayout=game515.entries(payouts.win).find(p=>+p.combination===+w.number).amount);
  resultDraft=rows;resultDraftMeta={source:'manual',payouts};






  $('manualResultStatus').textContent='';renderResultPreview();
 };
 $('manualResultClearBtn').onclick=()=>discard163(true);
 $('manualResultCancelBtn').onclick=()=>discard163(false);
 $('pause163').onclick=async()=>{
  const c=edit163;
  try{await writeDrafts163()}catch(e){setStatus('resultStatus','下書きを保存できませんでした。','err');return}
  if(edit163!==c||busy163)return;
  close163();auto163=false;draw163();jump59('resultEntryPanel');
 };
}
$('manualResultStartBtn').onclick=()=>startManualResultEntry();



function applyResultMeta(meta){if(!meta)return;if(meta.name)$('raceName').value=meta.name;if(meta.date)$('raceDate').value=meta.date;if(meta.raceNumber)$('raceNumber').value=meta.raceNumber;if(meta.grade)$('grade').value=meta.grade;if(meta.course)$('course').value=meta.course;if(meta.distance)$('distance').value=meta.distance;if(meta.surface)$('surface').value=meta.surface;/* 馬場状態はユーザー手入力を優先し、PDF解析では上書きしない */}
function renderResultPreview(){if(!resultDraft.length){$('resultPreview').innerHTML='<div class="warning">入力された結果データがありません。着順や状態を確認してください。</div>';setStatus('resultStatus','登録する結果データがありません。','err');return;}
 const rr=edit163?.race||raceInfo();
 $('resultPreview').innerHTML=`<h3 style="font-size:14px;margin:0 0 7px">📋 結果入力内容の確認（${resultDraft.length}頭）</h3><p class="hint">レース：${esc(rr.name)}　｜　${esc(rr.date)}　｜　${esc(rr.course)} ${esc(rr.distance)}m ${esc(rr.surface)}　｜　${esc(rr.grade)}</p>${resultDraftMeta?.source==='manual'?summary510(resultDraftMeta.payouts,resultDraft):resultDraftMeta?.payouts?`<p class="hint">💴 払戻：${Object.entries(resultDraftMeta.payouts).filter(([k,v])=>k!=='raw'&&v&&(typeof v==='string'||(Array.isArray(v)?v.length>0:true))).map(([k,v])=>`${esc(({win:'単勝',quinella:'馬連',trifecta:'三連単'})[k]||k)} ${typeof v==='string'?esc(v):Array.isArray(v)?v.map(x=>`${x.combination} ${Number(x.amount).toLocaleString('ja-JP')}円`).join('・'):`${v.combination??''} ${Number(v.amount||0).toLocaleString('ja-JP')}円`}`).join(' ／ ')||'金額未入力'}</p>`:''}${resultDraftMeta?.source==='manual'?'<p class="confirmBrief616">入力した着順・払戻金をご確認のうえ、結果を登録してください。</p>':`<div class="table-wrap"><table style="min-width:1180px"><thead><tr><th>着順・状態</th><th>枠番</th><th>馬番</th><th>馬名</th><th>性齢</th><th>斤量</th><th>騎手</th><th>タイム</th><th>着差</th><th>通過順位</th><th>上がり3F</th><th>馬体重</th><th>増減</th><th>単勝払戻</th></tr></thead><tbody>${resultDraft.map((r,i)=>`<tr class="preview-row">${[['rank',r.rank??r.status],['gate',r.gate],['number',r.number],['name',r.name],['sexAge',`${r.sex||''}${r.age||''}`],['weight',r.weight],['jockey',r.jockey],['time',r.time],['margin',r.margin],['pass',r.pass],['agari',r.agari],['bodyWeight',r.bodyWeight],['bodyWeightChange',r.bodyWeightChange],['winPayout',r.winPayout]].map(([f,v])=>`<td><input data-ri="${i}" data-rf="${f}" ${resultDraftMeta?.source==='manual'&&['rank','number','name','winPayout'].includes(f)?'readonly':''} value="${esc(v??'')}"></td>`).join('')}</tr>`).join('')}</tbody></table></div>`}<div class="actions"><button id="registerResultBtn">✔ 確認した結果を登録・照合</button><button class="secondary" id="discardResultBtn">確認を取り消す</button></div>`;
 if(resultDraftMeta?.source==='jra-daily-results-pdf'&&resultDraft.some(r=>!Number(r.rank)&&!String(r.status||'').trim())){const warn=document.createElement('div');warn.className='warning';warn.style.margin='8px 0';warn.textContent='⚠ 開催日PDFから未検出の馬、または着順未確定の行があります。行抜けによって後続の着順がずれている可能性があります。公式PDFと照合し、全頭の着順または取消・中止等の状態を入力してください。未確認のままでは登録できません。';$('resultPreview').prepend(warn);}
 $('resultPreview').querySelectorAll('input').forEach(el=>el.addEventListener('input',e=>{const i=num(e.target.dataset.ri),f=e.target.dataset.rf,v=e.target.value;if(f==='sexAge'){const m=v.match(/(牡|牝|騙|セ|せん馬?|騙馬?)?\s*(\d{1,2})?/);resultDraft[i].sex=normalizeSex(m?.[1]||'');resultDraft[i].age=m?.[2]?Number(m[2]):null;}else if(f==='rank'){if(/^\d+$/.test(v.trim())){resultDraft[i].rank=num(v,null);resultDraft[i].status='';}else{resultDraft[i].rank=null;resultDraft[i].status=v.trim();}}else resultDraft[i][['number','weight','agari','bodyWeight','winPayout'].includes(f)?f:f]=['number','weight','agari','bodyWeight','winPayout'].includes(f)?(v===''?null:num(v)):v;
  if(edit163){const row=resultDraft[i];edit163.extra=[...edit163.extra.filter(z=>+z.number!==+row.number),copyExtra163(row)];capture163()}
 }));
 if(edit163?.rec)$('registerResultBtn').textContent='登録結果を更新';
  $('registerResultBtn').onclick=registerResults;$('discardResultBtn').onclick=()=>{$('resultPreview').innerHTML='';resultDraft=[];setStatus('resultStatus','確認を取り消しました。入力内容は修正できます。','ok');$('manualResultPreviewBtn')?.focus({preventScroll:true})};setStatus('resultStatus','着順・馬名・払戻金を確認してから登録してください。','ok');}
async function registerResults(){
 if(busy163)return;busy163=true;const main=document.querySelector('main');main.inert=true;
 try{await commit163()}finally{busy163=false;main.inert=false}
}
async function commit163(){
 const valid=resultDraft.filter(r=>Number(r.number)>0&&(Number(r.rank)>0||String(r.status||'').trim()));if(resultDraftMeta?.source==='manual'&&game515.validRanks(valid)){setStatus('resultStatus','手入力では1〜5着がすべて必要です。','err');return;}if(valid.length<3){setStatus('resultStatus','有効な結果行が3頭未満です。結果行を確認してください。','err');return;}
 if(resultDraftMeta?.source==='manual'){
  const amounts=readPayouts510();
  if(!amounts||JSON.stringify(amounts)!==JSON.stringify(resultDraftMeta.payouts)){
   setStatus('resultStatus','払戻金3種を入力し、もう一度「入力内容を確認」を押してください。','err');return;
  }
 }
 const seen=new Set();for(const r of valid){if(seen.has(Number(r.number))){setStatus('resultStatus',`馬番${r.number}が重複しています。プレビューを修正してください。`,'err');return;}seen.add(Number(r.number));}
 const rawInfo=edit163?.race||raceInfo();if(!rawInfo.date||!rawInfo.name||!rawInfo.course||!rawInfo.distance||!rawInfo.raceNumber){setStatus('resultStatus','レース名・開催日・競馬場・距離・レース番号を特定できません。出馬表PDFを確認してください。','err');return;}
 const savedPrediction=edit163?.h||prediction163(rawInfo);
 const info=savedPrediction&&!edit163?.rec?{...rawInfo,name:savedPrediction.race.name,grade:savedPrediction.race.grade}:rawInfo;
 const key=raceKey(info),expected=edit163?.field||savedPrediction?.predictions||horses;
 const expectedByNo=new Map(expected.map(h=>[Number(h.number),h])),matchedNames=valid.filter(r=>{const h=expectedByNo.get(Number(r.number));return h&&r.name&&norm(h.name)===norm(r.name)}).length,matchRatio=valid.length?matchedNames/valid.length:0,hasMatchingField=matchRatio>=.7;
 if(resultDraftMeta?.source==='jra-daily-results-pdf'&&expected.length&&(valid.length!==expected.length||matchRatio<.75)){setStatus('resultStatus',`結果入力の確認が未完了です（有効行${valid.length}/${expected.length}頭・馬名一致${pct(matchRatio*100)}）。未検出馬の行に正しい着順、または取消・中止などの状態を入力し、全頭分を確認してから登録してください。`,'err');return;}
 if(resultDraftMeta?.source!=='manual'&&expected.length&&valid.length!==expected.length&&!confirm(`予想時の出走馬は${expected.length}頭、今回の入力は${valid.length}頭です。未入力の馬や取消・除外・中止がないか確認してください。入力済みの${valid.length}頭を登録しますか？`))return;
 if(expected.length&&matchRatio<.7&&savedPrediction&& !confirm('保存済み予想と入力結果の馬名照合率が低い状態です。馬番・馬名を確認済みの場合のみ続行してください。'))return;
 for(const r of valid){const cur=hasMatchingField?expectedByNo.get(Number(r.number)):null;if(cur){r.name=r.name||cur.name;r.sex=r.sex||cur.sex||'';r.age=r.age||cur.age||'';r.jockey=r.jockey||cur.jockey||'';r.weight=r.weight??cur.weight??null;}}
 const complete=!!(!edit163?.partial&&expected.length&&valid.length===expected.length&&valid.every(r=>expectedByNo.has(Number(r.number))));
 const rec={id:uid(),race:info,raceKey:key,recordedAt:new Date().toISOString(),source:resultDraftMeta?.source||'manual',ocrPages:resultDraftMeta?.ocrPages||0,complete,payouts:resultDraftMeta?.payouts||null,numberCorrections:resultDraftMeta?.numberCorrections||[],nameCorrections:resultDraftMeta?.nameCorrections||[],jockeyCorrections:resultDraftMeta?.jockeyCorrections||[],results:valid.map(r=>({...r,source:resultDraftMeta?.source||'manual'}))};
 const prev=registered163(info);
 rec.field=shortField163(expected);rec.partialField=!!edit163?.partial;rec.updatedAt=rec.recordedAt;
 rec.registeredAt=prev?(prev.registeredAt||prev.recordedAt||null):rec.recordedAt;
 if(prev){rec.id=prev.id||rec.id;rec.recordedAt=prev.recordedAt||rec.recordedAt}

 const contender=game515.latest().get(game515.key(info));
 if(contender&&game515.official(contender)&&Date.now()<game515.start(info,contender.game.postTime)){
  setStatus('resultStatus','発走予定時刻の後に結果を登録してください。','err');return;
 }
 game515.book(rec);
 if(prev&&!confirm(info.date+' '+info.course+info.raceNumber+'R '+info.name+' の登録結果を更新しますか？ 固定予想は保持し、成績と馬券収支を再計算します。'))return;
 const oldResults=raceResults,oldHorses=horseRecords,oldDrafts=resultDrafts163;
 const target=key163(info);
 raceResults=raceResults.filter(x=>key163(x.race)!==target);raceResults.push(rec);
 resultDrafts163=omit163(info);
 const isRun=x=>x.resultKey163?x.resultKey163===target:x.date===info.date&&norm(x.raceName)===norm(info.name)&&(!x.course||norm(x.course)===norm(info.course));
 horseRecords=horseRecords.map(x=>({...x,runs:x.runs.filter(run=>!isRun(run))})).filter((x,i)=>x.runs.length||!oldHorses[i].runs.length);



 for(const r of valid){const current=expectedByNo.get(+r.number),name=r.name||current?.name;if(!name)continue;let hr=horseRecords.find(x=>norm(x.name)===norm(name));if(!hr){hr={name,runs:[]};horseRecords.push(hr);}const run={date:info.date,raceName:info.name,rank:r.rank==null?null:Number(r.rank),status:r.status||'',margin:r.margin,agari:r.agari,distance:info.distance,surface:info.surface,course:info.course,going:info.going,weight:r.weight,jockey:r.jockey||current?.jockey||'',sex:r.sex||current?.sex||'',age:r.age||current?.age||'',time:r.time,pass:r.pass,bodyWeight:r.bodyWeight,bodyWeightChange:r.bodyWeightChange||''};run.resultKey163=target;
 hr.runs.unshift(run);hr.runs.sort((a,b)=>String(b.date).localeCompare(String(a.date)));hr.runs=hr.runs.slice(0,50);}
 if(!await save()){raceResults=oldResults;horseRecords=oldHorses;resultDrafts163=oldDrafts;setStatus('resultStatus','結果を保存できませんでした。端末の空き容量を確認してください。','err');return}
 close163();auto163=false;
 // Only a full result before the current race can change its pre-race features.
 if((prev?.complete||rec.complete)&&info.date<raceInfo().date)render();
 else {renderVerification();renderBackupInfo();draw163()}
 if(contender)leagueView515.draw(info);
 const msg=info.name+' の結果を'+(prev?'更新':'登録')+'しました。';
 $('resultRegisteredStatus').textContent=msg;setStatus('resultStatus',msg,'ok');jump59('resultEntryPanel');
}
// Private notebook. This state is not referenced by any scoring, ticket or learning function.
const NOTE_COURSES604=['未指定','札幌','函館','福島','新潟','東京','中山','中京','京都','阪神','小倉'];
const NOTE_GRADES604=['','GⅠ','GⅡ','GⅢ','L','OP','新馬','未勝利','1勝クラス','2勝クラス','3勝クラス','その他'];
const NOTE_TEXT604=8000,NOTE_MEMO722=16002,NOTE_MAX604=10000000000;
const noteStateEmpty604=()=>({schema:1,days:[]});
let noteState604=noteStateEmpty604(),noteDate604='',noteVenue604='未指定',noteDetailNo604=0,noteMobileNo604=1,noteLookupTarget604=null,noteCandidates604=[],noteImport604=[],noteSuggestions604=null,noteSuggestInput604=null;
let noteUndo721=null,noteInputErrors721=new Map();
let noteWrite604=Promise.resolve(),noteRev604=0,noteSavedRev604=0,noteSaveError604='';
const noteTop604=()=>({number:'',name:'',jockey:''});
function noteRace604(course='未指定',number=0){
 return {course,number,name:'',grade:'',surface:'',distance:'',going:'',condition:'',source:'',official:'',buyNo:'',purchase:null,payout:null,refund:null,memo:'',top:[noteTop604(),noteTop604(),noteTop604()],popularity:'',selected:'',remaining:null,ties:[],fieldNumbers:[]};
}
const noteWin604=()=>({legs:Array.from({length:5},()=>noteRace604()),purchase:null,payout:null,refund:null,officialPayout:null,winning:null,sales:null});
function newNoteDay604(date){return {date,main:{name:'',grade:'',course:'',number:0,source:''},races:[],win:noteWin604(),comments:{before:'',after:'',next:'',free:'',title1:'メモ1',title2:'メモ2',title3:'メモ3'},watch:[]}}
const noteDay604=()=>noteState604.days.find(d=>d.date===noteDate604);
function ensureNoteDay604(){let d=noteDay604();if(!d){d=newNoteDay604(noteDate604);noteState604.days.push(d)}return d}
const noteGetRace604=(d,course,n)=>d?.races.find(x=>x.course===course&&x.number===n);
function ensureNoteRace604(d,course,n){let r=noteGetRace604(d,course,n);if(!r){r=noteRace604(course,n);d.races.push(r)}return r}
const noteString604=(v,max=NOTE_TEXT604)=>typeof v==='string'&&v.length<=max;
const noteAmountOK604=v=>v===null||Number.isSafeInteger(v)&&v>=0&&v<=NOTE_MAX604;
const noteGrade604=g=>NOTE_GRADES604.includes(g)?g:NOTE_GRADES604.includes(String(g||'').normalize('NFKC'))?String(g||'').normalize('NFKC'):/^G?I{1,3}$/i.test(norm(g).toUpperCase())?'G'+['','Ⅰ','Ⅱ','Ⅲ'][(norm(g).toUpperCase().replace('G','')).length]:g&&g!=='-'?'その他':'';
function validateNoteState604(n){
 if(!n||n.schema!==1||!Array.isArray(n.days)||n.days.length>5000)throw Error('利用者ノートの保存形式が不正です。');
 const dates=new Set(), text=(o,fields,max=NOTE_TEXT604)=>fields.every(k=>noteString604(o?.[k],max));
 function money(o){return ['purchase','payout','refund'].every(k=>noteAmountOK604(o?.[k]))&&!(o.refund>0&&o.purchase!==null&&o.refund>o.purchase)}
 function race(r,leg=false){return r&&NOTE_COURSES604.includes(r.course)&&Number.isInteger(r.number)&&r.number>=(leg?0:1)&&r.number<=12&&NOTE_GRADES604.includes(r.grade)&&text(r,['name','surface','distance','going','condition','source','official','buyNo','memo','popularity','selected'])&&money(r)&&noteAmountOK604(r.remaining)&&Array.isArray(r.top)&&r.top.length===3&&r.top.every(t=>text(t,['number','name','jockey'],200))&&(r.ties===undefined||Array.isArray(r.ties)&&r.ties.length<=18&&r.ties.every(t=>Number.isInteger(t.rank)&&t.rank>=1&&t.rank<=3&&text(t,['number','name','jockey'],200)))&&(r.fieldNumbers===undefined||Array.isArray(r.fieldNumbers)&&r.fieldNumbers.length<=18&&new Set(r.fieldNumbers).size===r.fieldNumbers.length&&r.fieldNumbers.every(n=>Number.isInteger(n)&&n>=1&&n<=18))}
 for(const d of n.days){
  if(!d||!knownRaceDate(d.date)||dates.has(d.date)||!text(d.main,['name','source'],200)||!NOTE_GRADES604.includes(d.main.grade)||!['',...NOTE_COURSES604].includes(d.main.course)||!Number.isInteger(d.main.number)||d.main.number<0||d.main.number>12||!Array.isArray(d.races)||d.races.length>132||!d.races.every(r=>race(r))||new Set(d.races.map(r=>r.course+'|'+r.number)).size!==d.races.length||!d.win||!money(d.win)||!['officialPayout','winning','sales'].every(k=>noteAmountOK604(d.win[k]))||!Array.isArray(d.win.legs)||d.win.legs.length!==5||!d.win.legs.every(r=>race(r,true))||!text(d.comments,['before','after','next'])||!noteString604(d.comments?.free,NOTE_MEMO722)||['title1','title2','title3'].some(k=>d.comments[k]!==undefined&&!noteString604(d.comments[k],60))||(d.comments.next.length+d.comments.free.length+(d.comments.next&&d.comments.free?2:0)>NOTE_MEMO722)||!Array.isArray(d.watch)||d.watch.length>200||!d.watch.every(w=>w&&text(w,['name','memo'])&&noteString604(w.birth,4)&&(!w.birth||/^\d{4}$/.test(w.birth)&&+w.birth>=1900&&+w.birth<=2099)))throw Error('利用者ノートの内容に不備があります（'+(d?.date||'開催日不明')+'）。');
  dates.add(d.date)
 }
 return true
}
function replaceNoteState604(n){validateNoteState604(n);noteState604=structuredClone(n);for(const d of noteState604.days){delete d.start;if(d.comments.next){d.comments.free=[d.comments.next,d.comments.free].filter(Boolean).join('\n\n');d.comments.next='';}for(const r of [...d.races,...d.win.legs])for(const h of [...r.top,...(r.ties||[])]){h.jockey=noteJockeyCanon711(h.jockey);h.number=noteHorseNumber711(h.number)}}noteUndo721=null;noteInputErrors721.clear();noteRev604++;noteSavedRev604=noteRev604;noteSaveError604='';if($('userNotes604')?.open)renderNote604();noteCountDisplay604()}
function noteCountDisplay604(){if($('noteCount604'))$('noteCount604').textContent=noteState604.days.length+'日';if($('noteRetry604'))$('noteRetry604').hidden=!noteSaveError604;if($('noteUndo721'))$('noteUndo721').hidden=!noteUndo721}
function noteStatusText604(message,error=false){const e=$('noteStatus604');if(e){e.textContent=noteInputErrors721.size?message+' ／ 未保存の入力 '+noteInputErrors721.size+'件：入力欄を確認してください。':message;e.dataset.error=String(error||noteInputErrors721.size>0)}noteCountDisplay604()}
function noteDbWrite604(data){
 if(!('indexedDB'in window)){try{localStorage.setItem('grasim_private_notes604',JSON.stringify(data));return Promise.resolve()}catch(e){return Promise.reject(e)}}
 return new Promise((resolve,reject)=>{
  const q=indexedDB.open('JRA_Graded_Simulator',1);q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains('state'))q.result.createObjectStore('state')};
  q.onerror=()=>reject(q.error||Error('ノートを開けません'));q.onblocked=()=>reject(Error('別のタブでデータベースが開かれています'));
  q.onsuccess=()=>{const db=q.result;let tx;try{tx=db.transaction('state','readwrite');tx.objectStore('state').put(data,'userNotes604')}catch(e){db.close();reject(e);return}tx.oncomplete=()=>{db.close();resolve()};tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('ノートの保存が中断されました'))}}
 })
}
function queueNoteSave604(){
 noteRev604++;noteStatusText604('保存中…');
 noteWrite604=noteWrite604.catch(()=>{}).then(async()=>{
  if(noteSavedRev604===noteRev604&&!noteSaveError604)return;
  const rev=noteRev604,data=structuredClone(noteState604);
  try{validateNoteState604(data);await noteDbWrite604(data);noteSavedRev604=rev;noteSaveError604='';if(rev===noteRev604)noteStatusText604('自動保存済み '+new Date().toLocaleTimeString('ja-JP',{hour:'2-digit',minute:'2-digit'}))}
  catch(e){noteSaveError604=e.message;noteStatusText604('保存できませんでした。再保存またはJSONバックアップを作成してください。 '+e.message,true)}
 });
 return noteWrite604
}
async function flushNote604(){await noteWrite604}
function noteMutated604(full=false){
 if(full)renderNote604();else{refreshNoteMoney604();if($('noteStatsPanel604').open)drawNoteStats604();if($('noteHistory604').open)drawNoteHistory604();noteCountDisplay604()}
 queueNoteSave604();renderBackupInfo()
}
const noteCurrency604=v=>Number.isFinite(v)?v.toLocaleString('ja-JP')+'円':'—';
const noteSigned604=v=>Number.isFinite(v)?(v>0?'+':'')+noteCurrency604(v):'—';
const notePct604=v=>Number.isFinite(v)?v.toFixed(1)+'%':'—';
const noteSignClass604=v=>v>0?'notePositive604':v<0?'noteNegative604':'';
function noteLine604(r){
 const purchase=r?.purchase??null,payout=r?.payout??null,refund=r?.refund??0;
 const empty={recorded:false,invalid:false,pending:false,settled:false,eligible:false,gross:0,paid:0,refund:0,net:null,base:0,return:0,state:'未入力'};
 if(purchase===null)return {...empty,invalid:(payout??0)>0||refund>0,state:(payout??0)>0||refund>0?'購入額を確認':'未入力'};
 if(purchase===0)return {...empty,invalid:(payout??0)>0||refund>0,state:(payout??0)>0||refund>0?'購入額を確認':'未購入'};
 if(refund>purchase||refund===purchase&&(payout??0)>0)return {...empty,invalid:true,state:'返還額・払戻額を確認'};
 const full=refund===purchase,settled=full||payout!==null,paid=payout??0;
 return {recorded:true,invalid:false,pending:!settled,settled,eligible:settled&&!full,gross:purchase,paid,refund,net:settled?paid+refund-purchase:null,base:settled?purchase-refund:0,return:settled?paid:0,state:full?'全額返還':!settled?'結果待ち':paid>0?'的中':refund>0?'不的中（一部返還）':'不的中'};
}
function noteTotal604(lines){
 const z={gross:0,paid:0,refund:0,net:0,base:0,return:0,recorded:0,pending:0,invalid:0,settled:0,eligible:0,hit:0,pendingStake:0};
 for(const t of lines.map(noteLine604)){for(const k of ['gross','paid','refund','net','base','return'])z[k]+=t[k]??0;for(const k of ['recorded','pending','invalid','settled','eligible'])z[k]+=+t[k];z.hit+=+(t.eligible&&t.paid>0);if(t.pending)z.pendingStake+=t.gross-t.refund}
 return {...z,roi:z.base>0?100*z.return/z.base:null,hitRate:z.eligible>0?100*z.hit/z.eligible:null}
}
const noteTotalNet721=t=>t.settled?noteSigned604(t.net):t.pending?'結果待ち':'—';
function noteDateLabel721(date){if(!knownRaceDate(date))return '';const a=new Date(date+'T00:00:00+09:00');return new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'long',day:'numeric',weekday:'short'}).format(a)}
function noteCanInput721(){return noteVenue604!=='未指定'||!!noteDay604()?.races.some(r=>r.course==='未指定')}
const noteStateMark721=t=>'<small class="noteState604" data-state721="'+esc(t.state)+'">'+esc(t.state)+'</small>';
function noteWinWinners721(l){return [l.top[0],...(l.ties||[]).filter(t=>t.rank===1)].map(h=>+noteHorseNumber711(h.number)).filter(n=>n>=1&&n<=18)}
function noteWinCheck721(l){const pick=notePicks604(l.selected),w=noteWinWinners721(l);return !pick.valid?'馬番の入力内容を確認':!pick.nums.size?'購入馬番を選択してください':!w.length?'勝ち馬の結果待ち':w.some(n=>pick.nums.has(n))?'選択馬に勝ち馬が含まれます':'選択馬に勝ち馬が含まれません'}
function noteOrdered604(d){return (d?.races||[]).slice().sort((a,b)=>a.number-b.number||NOTE_COURSES604.indexOf(a.course)-NOTE_COURSES604.indexOf(b.course))}
function noteKpi604(label,value,net=false,sign=0){return '<div class="noteKpi604'+(net?' noteNet604':'')+'"><span>'+esc(label)+'</span><b class="'+noteSignClass604(sign)+'">'+esc(value)+'</b></div>'}
function refreshNoteMoney604(){
 if(!$('userNotes604')?.open)return;
 const d=noteDay604(),races=d?.races||[],win=d?.win||noteWin604(),normal=noteTotal604(races),wt=noteTotal604([win]),total=noteTotal604([...races,win]),complete=total.pending+total.invalid===0;
 $('noteSummary604').innerHTML='<div class="noteResultHero721"><span>'+(complete?'この日の収支合計':'確定分の収支')+'</span><strong class="'+noteSignClass604(total.settled?total.net:0)+'">'+esc(noteTotalNet721(total))+'</strong><small>'+esc(total.invalid?'入力内容を確認してください':total.pending?total.pending+'件が結果待ち（残り購入額 '+noteCurrency604(total.pendingStake)+'）':!total.settled?'購入記録を入力すると表示します':total.net>0?'プラス収支':total.net<0?'マイナス収支':'収支は差し引きゼロ')+'</small></div><div class="noteKpis604">'+[
  noteKpi604('購入金額合計',noteCurrency604(total.gross)),noteKpi604('払戻・返還合計',noteCurrency604(total.paid+total.refund)),noteKpi604('通常レース収支',noteTotalNet721(normal),false,normal.net),noteKpi604('WIN5収支',noteTotalNet721(wt),false,wt.net),noteKpi604('回収率（確定分）',notePct604(total.roi)),noteKpi604('結果待ち・要確認',total.pending+'件・'+total.invalid+'件')
 ].join('')+'</div>';
 for(const tr of $('noteRows604').querySelectorAll('tr[data-num604]')){
  const n=+tr.dataset.num604,r=noteGetRace604(d,noteVenue604,n),t=noteLine604(r),net=tr.querySelector('[data-out604=net]');
  net.className=noteSignClass604(t.net??0);
  net.innerHTML=(t.settled?esc(noteSigned604(t.net)):'—')+noteStateMark721(t);
 }
 const vt=noteTotal604(races.filter(r=>r.course===noteVenue604));
 $('noteVenueTotal721').innerHTML='<b>'+esc(noteVenue604==='未指定'?'競馬場未指定':noteVenue604)+' の合計</b><span>購入 '+esc(noteCurrency604(vt.gross))+'</span><span>払戻 '+esc(noteCurrency604(vt.paid))+'</span><span>返還 '+esc(noteCurrency604(vt.refund))+'</span><strong class="'+noteSignClass604(vt.net)+'">'+(vt.pending?'確定分 ':'収支 ')+esc(noteTotalNet721(vt))+'</strong>'+(vt.pending||vt.invalid?'<small>結果待ち '+vt.pending+'件・要確認 '+vt.invalid+'件</small>':'');
 const mr=noteGetRace604(d,noteVenue604,noteMobileNo604),mt=noteLine604(mr);
 $('noteMobileTotal604').textContent=(mt.settled?'収支 '+noteSigned604(mt.net):'収支 —')+' ／ '+mt.state;
 $('noteWinSequence722').innerHTML='<div class="noteWinSeqLabel722">WIN5 勝ち馬の馬番</div><div class="noteWinSeqRow722">'+win.legs.map((l,i)=>{const nums=[...new Set(noteWinWinners721(l))].sort((a,b)=>a-b);return (i?'<span class="noteWinDash722" aria-hidden="true">－</span>':'')+'<div class="noteWinSeqLeg722"><small>WIN'+(i+1)+'</small><b>'+esc(nums.length?nums.join('・'):'—')+'</b></div>'}).join('')+'</div>';
 $('noteWinSummary604').innerHTML='<div class="noteKpis604">'+noteKpi604('WIN5収支',noteTotalNet721(wt),true,wt.net)+noteKpi604('回収率（確定分）',notePct604(wt.roi))+noteKpi604('記録状態',noteLine604(win).state)+'</div>';
 if($('noteWinPanel604').open){
  for(const el of $('noteWinLegs604').querySelectorAll('[data-leg-result604]')){
   const l=win.legs[+el.dataset.legResult604],head=el.closest('details')?.querySelector('[data-win-name616]');
   if(head)head.textContent=[l.course==='未指定'?'':l.course,l.number?l.number+'R':'',l.name||'未入力'].filter(Boolean).join(' ');
   el.textContent=noteWinCheck721(l);
   el.dataset.hit721=l.selected&&noteWinWinners721(l).length&&notePicks604(l.selected).valid?(noteWinWinners721(l).some(n=>notePicks604(l.selected).nums.has(n))?'yes':'no'):'';
  }
  const completeLegs=win.legs.every(l=>noteWinWinners721(l).length&&notePicks604(l.selected).valid&&notePicks604(l.selected).nums.size);
  const ids=win.legs.map(l=>l.course+'|'+l.number),unique=win.legs.every(l=>l.course!=='未指定'&&l.number>0)&&new Set(ids).size===5;
  $('noteWinCheck721').textContent=completeLegs&&unique?'5レース照合：'+win.legs.filter(l=>noteWinWinners721(l).some(n=>notePicks604(l.selected).nums.has(n))).length+' / 5レースに勝ち馬を含む（受取額は手入力）':'対象レース・選択馬・勝ち馬を入力すると照合できます。';
 }
}
const noteEsc604=v=>esc(v??'');
function noteAttrs604(scope,key,opts={}){return 'data-scope604="'+scope+'" data-field604="'+key+'" data-date-context604="'+esc(noteDate604)+'"'+(scope==='row'?' data-venue-context604="'+esc(noteVenue604)+'"':'')+(opts.num!=null?' data-num604="'+opts.num+'"':'')+(opts.index!=null?' data-index604="'+opts.index+'"':'')+(opts.suggest?' data-suggest604="'+opts.suggest+'"':'')}
function noteInput604(scope,key,v,opts={}){
 const max=opts.amount?NOTE_MAX604:opts.max||200;
 return '<input type="text" value="'+noteEsc604(opts.amount&&v!==null&&v!==undefined?Number(v).toLocaleString('ja-JP'):v)+'" '+noteAttrs604(scope,key,opts)+(opts.amount?' data-amount721="1" maxlength="18" inputmode="numeric"':' maxlength="'+max+'"'+(['distance','popularity'].includes(key)?' inputmode="numeric"':''))+(opts.placeholder?' placeholder="'+esc(opts.placeholder)+'"':'')+(opts.label?' aria-label="'+esc(opts.label)+'"':'')+(opts.cls?' class="'+esc(opts.cls)+'"':'')+(opts.suggest?' role="combobox" aria-autocomplete="list" aria-expanded="false"':'')+'>'
}
const noteLabel604=(label,html,cls='')=>'<label'+(cls?' class="'+cls+'"':'')+'>'+esc(label)+html+'</label>';
function noteSelect604(scope,key,v,values,opts={}){
 return '<select '+noteAttrs604(scope,key,opts)+'>'+values.map(x=>'<option value="'+esc(x)+'"'+(String(x)===String(v)?' selected':'')+'>'+esc(x===0?'未設定':x||'未設定')+'</option>').join('')+'</select>'
}
// A valid stored horse number is normalized without losing unrecognized legacy text.
function noteHorseNumber711(v){
 const raw=String(v??'').trim(),n=raw.normalize('NFKC').replace(/^[（(](\d+)[）)]$/,'$1');
 return /^\d+$/.test(n)&&+n>=1&&+n<=18?String(+n):raw;
}
function noteHorseSelect711(scope,key,v,opts={},other=[]){
 const value=noteHorseNumber711(v),numbers=Array.from({length:18},(_,i)=>String(i+1)),known=numbers.includes(value);
 return '<select '+noteAttrs604(scope,key,opts)+' class="noteHorseNo711" aria-label="'+esc(opts.label||'馬番')+'"><option value=""'+(!value?' selected':'')+'>未入力</option>'+
 (value&&!known?'<option value="'+esc(value)+'" selected>'+esc(value)+'（旧記録）</option>':'')+
 numbers.map(n=>'<option value="'+n+'"'+(value===n?' selected':other.includes(n)?' disabled':'')+'>'+n+'</option>').join('')+'</select>'
}
function syncNoteHorseOptions711(obj,scope,o){
 const host=scope==='row'?$('noteDetail604'):$('noteWinLegs604');
 const selector='[data-scope604="'+scope+'"][data-'+(scope==='row'?'num604':'index604')+'="'+o+'"].noteHorseNo711';
 for(const el of host.querySelectorAll(selector)){
  const [part,k]=el.dataset.field604.split('.'),used=['top','ties'].flatMap(t=>(obj[t]||[]).filter((_,i)=>!(t===part&&i===+k)).map(h=>noteHorseNumber711(h.number)));
  for(const opt of el.options)opt.disabled=opt.value!==el.value&&used.includes(opt.value)&&opt.value!=='';
 }
}
function noteArea604(scope,key,v,opts={}){
 return '<textarea maxlength="'+(opts.max||NOTE_TEXT604)+'" '+noteAttrs604(scope,key,opts)+' placeholder="'+esc(opts.placeholder||'')+'"'+(opts.label?' aria-label="'+esc(opts.label)+'"':'')+'>'+noteEsc604(v)+'</textarea>'
}
function renderNoteLedger604(){
 const d=noteDay604();
 $('noteRows604').innerHTML=Array.from({length:12},(_,i)=>{
  const n=i+1,r=noteGetRace604(d,noteVenue604,n)||noteRace604(noteVenue604,n);
  return '<tr data-num604="'+n+'"'+(noteDetailNo604===n?' class="noteActive604"':'')+'><td>'+n+'R</td><td><button type="button" class="noteRaceBtn604" data-note-detail604="'+n+'" aria-label="'+n+'Rの詳細" title="'+esc((r.name||'レース検索・入力')+(r.grade?' '+r.grade:''))+'">'+esc((r.name||'レース検索・入力')+(r.grade?' '+r.grade:''))+' ›</button></td><td>'+noteInput604('row','buyNo',r.buyNo,{num:n,max:80,label:n+'R 購入番号',placeholder:'—'})+'</td>'+['purchase','payout','refund'].map((k,j)=>'<td>'+noteInput604('row',k,r[k],{amount:true,num:n,cls:'noteMoneyInput604',label:n+'R '+['購入額','払戻額','返還額'][j],placeholder:'—'})+'</td>').join('')+'<td data-out604="net"></td></tr>';
 }).join('');
 const counts=NOTE_COURSES604.map(c=>[c,d?.races.filter(r=>r.course===c).length||0]).filter(x=>x[1]),can=noteCanInput721();
 $('noteVenue604').innerHTML=NOTE_COURSES604.map(c=>'<option'+(c===noteVenue604?' selected':'')+' value="'+c+'">'+(c==='未指定'?(counts.some(x=>x[0]===c)?'競馬場未指定（旧記録）':'競馬場を選択'):c)+'</option>').join('');
 $('noteVenues604').textContent=counts.length?'記録あり：'+counts.map(x=>(x[0]==='未指定'?'競馬場未指定':x[0])+' '+x[1]+'件').join('・'):'記録はまだありません。';
 $('noteVenuePrompt721').hidden=can;$('noteLedgerWrap604').inert=!can;$('noteMobileFields604').inert=!can;
 $('noteLedgerWrap604').hidden=!can;$('noteMobileBox721').hidden=!can;
 $('noteDateCourse721').textContent=noteDateLabel721(noteDate604)+'　'+(noteVenue604==='未指定'?(can?'競馬場未指定（旧記録）':'競馬場を選択'):noteVenue604+'競馬場');
 $('noteVenueTotal721').hidden=!can;
 $('noteVenueMove604').disabled=!counts.some(x=>x[0]===noteVenue604);
 renderNoteMobile604();
 if(noteVenue604==='未指定'&&can)for(const tr of $('noteRows604').querySelectorAll('tr[data-num604]'))if(!noteGetRace604(d,noteVenue604,+tr.dataset.num604))for(const el of tr.querySelectorAll('input,button'))el.disabled=true;
}
function renderNoteMobile604(){
 const n=noteMobileNo604,d=noteDay604(),r=noteGetRace604(d,noteVenue604,n)||noteRace604(noteVenue604,n),o={num:n};
 $('notePrevRace711').disabled=n<=1;$('noteNextRace711').disabled=n>=12;
 $('noteMobileRace604').innerHTML=Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'"'+(i+1===n?' selected':'')+'>'+(i+1)+'R'+(noteGetRace604(d,noteVenue604,i+1)?.name?' '+esc(noteGetRace604(d,noteVenue604,i+1).name):'')+'</option>').join('');
 $('noteMobileFields604').innerHTML='<div class="noteTools604"><b>'+esc(r.name||noteVenue604+' '+n+'R')+'</b><button type="button" class="secondary" data-note-detail604="'+n+'">レース検索・入力</button></div><div class="noteFields604">'+noteLabel604('購入番号（IPAT控え・任意）',noteInput604('row','buyNo',r.buyNo,{...o,max:80,placeholder:'—'}))+noteLabel604('購入金額（円）',noteInput604('row','purchase',r.purchase,{...o,amount:true,placeholder:'—'}))+noteLabel604('払戻金額（円）',noteInput604('row','payout',r.payout,{...o,amount:true,placeholder:'—'}))+noteLabel604('返還金額（円）',noteInput604('row','refund',r.refund,{...o,amount:true,placeholder:'—'}))+'</div>';
 $('noteMobileFields604').inert=noteVenue604==='未指定'&&!noteGetRace604(d,noteVenue604,n);
}
function renderNoteDetail604(){
 const el=$('noteDetail604'),n=noteDetailNo604;el.hidden=!n;if(!n)return;
 const r=noteGetRace604(noteDay604(),noteVenue604,n)||noteRace604(noteVenue604,n),o={num:n};
 el.innerHTML='<div class="noteDetailTitle604"><h3>'+esc(noteVenue604)+' '+n+'R レース詳細</h3><button type="button" class="secondary" data-note-search604="row">レース情報・結果を検索</button><button type="button" class="ghost" data-note-close-detail604>閉じる</button></div>'+
 '<div class="noteFields604">'+noteLabel604('レース名',noteInput604('row','name',r.name,{...o,max:100}),'wide604')+noteLabel604('グレード',noteSelect604('row','grade',r.grade,NOTE_GRADES604,o))+noteLabel604('芝・ダート',noteSelect604('row','surface',r.surface,['','芝','ダート','障害','その他'],o))+noteLabel604('距離（m）',noteInput604('row','distance',r.distance,{...o,max:20,placeholder:'例：1600'}))+noteLabel604('馬場状態',noteSelect604('row','going',r.going,['','良','稍重','重','不良'],o))+noteLabel604('重量条件',noteSelect604('row','condition',r.condition,['','定量','別定','ハンデ','馬齢','その他'],o))+'</div>'+
 '<h4>1〜3着馬・騎手</h4><p class="hint notePlaceHelp711">馬番は1〜18から選択。馬名・騎手名は入力すると候補が表示されます。候補にない名前も手入力できます。</p>'+r.top.map((h,i)=>'<div class="notePlace604"><span class="notePlaceRank711">'+(i+1)+'着</span>'+noteLabel604('馬番',noteHorseSelect711('row','top.'+i+'.number',h.number,{...o,label:(i+1)+'着馬番'},[...r.top.filter((_,j)=>i!==j),...(r.ties||[])].map(t=>noteHorseNumber711(t.number))),'noteHorseNum711')+noteLabel604('馬名',noteInput604('row','top.'+i+'.name',h.name,{...o,suggest:'horse',max:100,placeholder:'馬名',label:(i+1)+'着馬名'}),'noteHorseName711')+noteLabel604('騎手',noteInput604('row','top.'+i+'.jockey',noteJockeyCanon711(h.jockey),{...o,suggest:'jockey',max:100,placeholder:'騎手名',label:(i+1)+'着騎手'}),'noteRider711')+'</div>').join('')+
 noteTieHtml721(r,'row',o)+
 noteLabel604('勝ち馬の人気（番人気・任意）',noteInput604('row','popularity',r.popularity,{...o,max:20}))+
 
 '<div class="noteOfficial604">'+esc(r.source?'参照元：'+r.source:'参照元：手入力')+'<br>'+esc(r.official||'公式払戻（100円あたり）：未取得')+'<br>この公式払戻は購入記録の払戻額に自動入力されません。</div>'+
 noteLabel604('レース別メモ',noteArea604('row','memo',r.memo,o))+'<details class="noteAdmin721"><summary>記録先の修正・削除</summary><div class="noteTools604"><label>開催日<input type="date" id="noteSingleDate721" value="'+esc(noteDate604)+'"></label><label>競馬場<select id="noteSingleVenue604">'+NOTE_COURSES604.map(c=>'<option'+(c===r.course?' selected':'')+'>'+c+'</option>').join('')+'</select></label><label>レース番号<select id="noteSingleNumber721">'+Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'"'+(n===i+1?' selected':'')+'>'+(i+1)+'R</option>').join('')+'</select></label><button type="button" class="secondary" data-note-move-single604>記録先を修正</button><button type="button" class="ghost" data-note-delete-row604="'+n+'">このレースの記録を削除</button></div></details>'
}

function noteTieHtml721(r,scope,o){
 const ties=r.ties||[],used=[...r.top,...ties].map(h=>noteHorseNumber711(h.number));
 return '<details class="noteAdmin721"'+(ties.length?' open':'')+'><summary>同着馬の記録（該当時のみ）</summary><p class="hint">同じ着順の馬を追加できます。通常は入力不要です。</p>'+ties.map((h,i)=>'<div class="noteFields604 noteTie721">'+noteLabel604('着順',noteSelect604(scope,'ties.'+i+'.rank',h.rank,scope==='leg'?[1]:[1,2,3],o))+noteLabel604('馬番',noteHorseSelect711(scope,'ties.'+i+'.number',h.number,{...o,label:'同着馬番'},[...r.top,...ties.filter((_,k)=>k!==i)].map(t=>noteHorseNumber711(t.number))))+noteLabel604('馬名',noteInput604(scope,'ties.'+i+'.name',h.name,{...o,suggest:'horse'}))+noteLabel604('騎手',noteInput604(scope,'ties.'+i+'.jockey',h.jockey,{...o,suggest:'jockey'}))+'<button type="button" class="ghost" data-tie-remove721="'+i+'" data-tie-scope721="'+scope+'" data-tie-index721="'+(o.index??'')+'">同着馬を削除</button></div>').join('')+'<button type="button" class="secondary" data-tie-add721="'+scope+'" data-tie-index721="'+(o.index??'')+'">同着馬を追加</button></details>'
}
function notePickHtml721(l,i){
 const pick=notePicks604(l.selected),available=l.fieldNumbers?.length?l.fieldNumbers:Array.from({length:18},(_,j)=>j+1),nums=[...new Set([...available,...pick.nums])].sort((a,b)=>a-b);
 return '<div class="notePickWrap721 wide604"><b>購入馬番（複数選択可）</b><div class="notePickGrid721">'+nums.map(n=>'<button type="button" data-win-pick721="'+n+'" data-win-index721="'+i+'" aria-pressed="'+pick.nums.has(n)+'"'+(!available.includes(n)?' title="以前の記録"':'')+'>'+n+'</button>').join('')+'</div><p class="notePickText721">'+esc(pick.valid?(pick.nums.size?[...pick.nums].sort((a,b)=>a-b).join('・')+'（'+pick.nums.size+'頭）':'未選択'):'以前の入力：'+l.selected+'（確認が必要）')+'</p><button type="button" class="ghost" data-win-clear721="'+i+'">選択をクリア</button></div>'
}
function notePicks604(v){
 const s=String(v||'').normalize('NFKC').trim().replace(/[^0-9,、，\s\-~〜～→]/g,'!');
 if(!s)return {valid:true,nums:new Set()};if(s.includes('!'))return {valid:false,nums:new Set()};
 const nums=new Set();for(const p of s.split(/[,、，\s]+/).filter(Boolean)){const m=p.match(/^(\d+)(?:[\-~〜～](\d+))?$/);if(!m)return {valid:false,nums:new Set()};const a=+m[1],b=m[2]?+m[2]:a;if(a<1||b<a||b>18)return {valid:false,nums:new Set()};for(let i=a;i<=b;i++)nums.add(i)}
 return {valid:true,nums}
}
function renderNoteWin604(){
 if(!$('noteWinPanel604').open)return;
 const w=noteDay604()?.win||noteWin604(),host=$('noteWinLegs604');
 const opened=new Set(host.dataset.date616===noteDate604?[...host.querySelectorAll('details[open]')].map(d=>+d.dataset.winLeg616):[0]);
 host.dataset.date616=noteDate604;
 host.innerHTML=w.legs.map((l,i)=>{const o={index:i};
 return '<details class="noteLeg604" data-win-leg616="'+i+'"'+(opened.has(i)?' open':'')+'><summary><b>WIN '+(i+1)+'</b><span data-win-name616="'+i+'">'+esc(l.name||'未入力')+'</span></summary><div class="noteLegHead604"><button type="button" class="secondary" data-note-search604="leg:'+i+'">レース検索</button></div><div class="noteFields604">'+
 noteLabel604('レース名',noteInput604('leg','name',l.name,{...o,max:100}),'wide604')+
 noteLabel604('競馬場',noteSelect604('leg','course',l.course,NOTE_COURSES604,o))+noteLabel604('レース番号',noteSelect604('leg','number',l.number,[0,...Array.from({length:12},(_,k)=>k+1)],o))+
 noteLabel604('グレード',noteSelect604('leg','grade',l.grade,NOTE_GRADES604,o))+noteLabel604('芝・ダート',noteSelect604('leg','surface',l.surface,['','芝','ダート','障害','その他'],o))+
 noteLabel604('距離（m）',noteInput604('leg','distance',l.distance,{...o,max:20}))+noteLabel604('重量条件',noteSelect604('leg','condition',l.condition,['','定量','別定','ハンデ','馬齢','その他'],o))+
 notePickHtml721(l,i)+
 noteLabel604('勝ち馬番号',noteHorseSelect711('leg','top.0.number',l.top[0].number,{...o,label:'WIN '+(i+1)+' 勝ち馬番号'}))+noteLabel604('勝ち馬名',noteInput604('leg','top.0.name',l.top[0].name,{...o,suggest:'horse'}))+
 noteLabel604('騎手',noteInput604('leg','top.0.jockey',noteJockeyCanon711(l.top[0].jockey),{...o,suggest:'jockey'}))+noteLabel604('勝ち馬の人気（番人気）',noteInput604('leg','popularity',l.popularity,{...o,max:20}))+
 noteLabel604('残り票数',noteInput604('leg','remaining',l.remaining,{...o,amount:true}))+ '</div>'+noteTieHtml721(l,'leg',o)+'<div class="noteLegResult604" data-leg-result604="'+i+'"></div><small class="hint">'+esc(l.source||'手入力')+'</small></details>'
 }).join('');
 $('noteWinTotals604').innerHTML=[['winning','公式 的中票数'],['sales','公式 発売票数'],['officialPayout','公式 払戻金（100円あたり）'],['purchase','自分の購入金額（円）'],['payout','自分の払戻金額（円）'],['refund','自分の返還金額（円）']].map(([k,t])=>noteLabel604(t,noteInput604('win',k,w[k],{amount:true,placeholder:'—'}))).join('')
}
function renderNoteComments604(){
 const d=noteDay604()||newNoteDay604(noteDate604);
 $('noteComments604').innerHTML=['before','after','free'].map((k,i)=>{const t='メモ'+(i+1),key='title'+(i+1);return '<div class="noteMemo730">'+noteInput604('comment',key,d.comments[key]??t,{max:60,placeholder:t,label:t+'の見出し（編集可能）',cls:'noteMemoTitle730'})+noteArea604('comment',k,d.comments[k],{max:k==='free'?NOTE_MEMO722:NOTE_TEXT604,label:t+'の本文'})+'</div>'}).join('');
}
function renderNote604(){
 noteCountDisplay604();
 if(!$('userNotes604').open)return;
 if(!knownRaceDate(noteDate604))noteDate604=japanDay156();
 const d=noteDay604();
 $('noteDate604').value=noteDate604;for(const id of ['noteMain604','noteGrade604'])$(id).dataset.dateContext604=noteDate604;$('noteMain604').value=d?.main.name||'';$('noteGrade604').value=d?.main.grade||'';
 $('noteMainInfo604').textContent=d?.main.source?[d.main.course,d.main.number?d.main.number+'R':'',d.main.source].filter(Boolean).join('　'):'';
 $('noteSaved604').innerHTML='<option value="">開催日を選択</option>'+noteState604.days.slice().sort((a,b)=>b.date.localeCompare(a.date)).map(x=>'<option value="'+x.date+'"'+(x.date===noteDate604?' selected':'')+'>'+esc(x.date+' '+x.main.name)+'</option>').join('');
 $('noteDelete604').disabled=!d;
 renderNoteLedger604();renderNoteDetail604();renderNoteWin604();renderNoteComments604();refreshNoteMoney604();
 const dates=noteState604.days.map(x=>x.date).sort();$('notePrevDay721').disabled=!dates.some(x=>x<noteDate604);$('noteNextDay721').disabled=!dates.some(x=>x>noteDate604);
 
 if($('noteStatsPanel604').open)drawNoteStats604();if($('noteHistory604').open)drawNoteHistory604();
}
function noteChangeDate604(date,course){
 if(!knownRaceDate(date))return;
 if(noteInputErrors721.size&&!confirm('保存されていない入力があります。入力を破棄して開催日を切り替えますか？')){$('noteDate604').value=noteDate604;return false}
 noteInputErrors721.clear();hideNoteSuggest604();noteDate604=date;noteDetailNo604=0;noteMobileNo604=1;noteVenue604=NOTE_COURSES604.includes(course)?course:noteDay604()?.races.find(r=>r.course!=='未指定')?.course||'未指定';renderNote604();noteStatusText604(noteSaveError604?'保存できませんでした。再保存してください。':noteSavedRev604!==noteRev604?'保存中…':noteDay604()?'保存済みの記録を表示しています。':'記録を入力すると自動保存されます。',!!noteSaveError604);return true
}
function openNotes604(date,course){
 if(typeof noteHidden700==='function'&&noteHidden700()){jump59('mobileSettings700');return}
 $('userNotes604').open=true;if(date)noteChangeDate604(date,course);else renderNote604();
 jump59('userNotes604');
}
function noteGetPath604(obj,path){return path.split('.').reduce((a,k)=>a?.[k],obj)}
function noteSetPath604(obj,path,value){const keys=path.split('.'),k=keys.pop();const o=keys.reduce((a,b)=>a[b],obj);o[k]=value}
function noteInputEvent604(e){
 const el=e.target.closest('[data-scope604][data-field604]');if(!el)return;
 const {scope604:scope,field604:key,num604:num,index604:index}=el.dataset;
 if(el.dataset.dateContext604&&el.dataset.dateContext604!==noteDate604||scope==='row'&&el.dataset.venueContext604!==noteVenue604)return;
 
 if(scope==='row'&&(!noteCanInput721()||noteVenue604==='未指定'&&!noteGetRace604(noteDay604(),noteVenue604,+num)))return;
 const errKey=[noteDate604,noteVenue604,scope,num,index,key].join('|');
 const invalid=message=>{el.setCustomValidity(message);el.title=message;el.setAttribute?.('aria-invalid','true');noteInputErrors721.set(errKey,message);noteStatusText604(message+'（この入力は保存されていません）',true)};
 const valid=()=>{el.setCustomValidity('');el.title='';el.removeAttribute?.('aria-invalid');noteInputErrors721.delete(errKey)};
 let value=el.value;
 if(el.dataset.amount721||el.type==='number'){
  const raw=String(value).normalize('NFKC').trim(),v=raw.replace(/,/g,'');
  if(raw!==''&&(!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)||!Number.isSafeInteger(+v)||+v<0||+v>NOTE_MAX604)){invalid('0以上の整数を入力してください。');return}
  value=v===''?null:+v;
 }else if(scope==='leg'&&key==='number'||/^ties\.\d+\.rank$/.test(key))value=+value;
 
 if(typeof value==='string'&&value.length>(scope==='comment'&&/^title[123]$/.test(key)?60:scope==='comment'&&key==='free'?NOTE_MEMO722:NOTE_TEXT604))return;
 const d=noteDay604()||newNoteDay604(noteDate604);
 let obj=scope==='main'?d.main:scope==='row'?(noteGetRace604(d,noteVenue604,+num)||noteRace604(noteVenue604,+num)):scope==='leg'?d.win.legs[+index]:scope==='win'?d.win:scope==='comment'?d.comments:null;
 if(!obj)return;
 
 if(/^(top|ties)\.\d+\.number$/.test(key)){
  value=noteHorseNumber711(value);
  const [part,idx]=key.split('.');
  if(value&&['top','ties'].some(k=>(obj[k]||[]).some((h,i)=>!(k===part&&i===+idx)&&noteHorseNumber711(h.number)===value))){
   el.value=noteHorseNumber711(noteGetPath604(obj,key));valid();noteStatusText604('同じ馬番を複数の着順に選択できません。',true);return;
  }
 }
 let resetLeg721=false;
 if(scope==='leg'&&['course','number'].includes(key)){
  const course=key==='course'?value:obj.course,n=key==='number'?value:obj.number;
  if(course!=='未指定'&&n&&d.win.legs.some((l,i)=>i!==+index&&l.course===course&&l.number===n)){el.value=noteGetPath604(obj,key);valid();noteStatusText604('同じレースはWIN5に重複登録できません。',true);return}
  if(obj.name&&obj.course!=='未指定'&&obj.number>0&&obj.source&&obj.source!=='手入力'&&(course!==obj.course||n!==obj.number)){
   if(!confirm('参照済みの競馬場・Rを変更しますか？ 取り込んだレース情報・結果をクリアし、購入馬番は保持します。')){el.value=noteGetPath604(obj,key);valid();return}
   resetLeg721=true;
  }
 }

 if(/^(top|ties)\.\d+\.jockey$/.test(key)&&e.type==='change'){value=noteJockeyCanon711(value);el.value=value}
 if(['purchase','refund','payout'].includes(key)){
  const buy=key==='purchase'?value:obj.purchase,refund=key==='refund'?value:obj.refund,paid=key==='payout'?value:obj.payout;
  if(buy!==null&&refund>buy){invalid('返還金額は購入金額以下にしてください。');return}
  if(buy!==null&&buy>0&&refund===buy&&(paid??0)>0){invalid('全額返還の場合、払戻金額は0円または空欄にしてください。');return}
 }
 valid();
 if(noteGetPath604(obj,key)===value){if(!noteInputErrors721.size)noteStatusText604(noteSaveError604?'保存できませんでした。再保存してください。':noteSavedRev604===noteRev604?'自動保存済み':'保存中…',!!noteSaveError604);return;}
 if(!noteDay604())noteState604.days.push(d);
 if(scope==='row'&&!noteGetRace604(d,noteVenue604,+num))d.races.push(obj);
 if(resetLeg721){for(const k of ['name','grade','surface','distance','going','condition','official','popularity'])obj[k]='';obj.source='手入力';obj.top=[noteTop604(),noteTop604(),noteTop604()];obj.ties=[];obj.fieldNumbers=[];obj.remaining=null}
 noteSetPath604(obj,key,value);if(/^(top|ties)\.\d+\.number$/.test(key))syncNoteHorseOptions711(obj,scope,scope==='row'?num:index);
 if(scope==='main'&&['name','grade'].includes(key)){obj.source='手入力';obj.course='';obj.number=0;$('noteMainInfo604').textContent='手入力'}
 if(scope==='row'&&key==='name'&&obj.source&&obj.source!=='手入力'){obj.source='レース名を手入力で修正（結果を確認）';obj.official='';obj.fieldNumbers=[]}
 if(scope==='row'&&key==='name'||scope==='row'&&key==='grade'){
  const btn=$('noteRows604').querySelector('[data-note-detail604="'+num+'"]');if(btn)btn.textContent=(obj.name||'レース情報を入力')+(obj.grade?' '+obj.grade:'')+' ›';
  const mo=$('noteMobileRace604').querySelector('option[value="'+num+'"]');if(mo)mo.textContent=num+'R'+(obj.name?' '+obj.name:'');
  if(+num===noteMobileNo604){const title=$('noteMobileFields604').querySelector('b');if(title)title.textContent=obj.name||noteVenue604+' '+num+'R'}
 }
 if(scope==='row'){
  for(const other of $('userNotes604').querySelectorAll('[data-scope604=row][data-num604="'+num+'"][data-field604="'+key+'"]'))if(other!==el)other.value=other.dataset.amount721&&value!==null?Number(value).toLocaleString('ja-JP'):value??''
 }
 $('noteDelete604').disabled=false;
 $('noteVenueMove604').disabled=!d.races.some(r=>r.course===noteVenue604);
 $('noteVenues604').textContent=d.races.length?'記録あり：'+[...new Set(d.races.map(x=>x.course))].map(c=>(c==='未指定'?'競馬場未指定':c)+' '+d.races.filter(x=>x.course===c).length+'件').join('・'):'記録はまだありません。';
 if(!$('noteSaved604').querySelector('option[value="'+noteDate604+'"]'))$('noteSaved604').add(new Option(noteDate604+' '+d.main.name,noteDate604));
 $('noteSaved604').value=noteDate604;
 const opt=$('noteSaved604').selectedOptions[0];if(opt)opt.textContent=noteDate604+' '+d.main.name;
 noteMutated604(resetLeg721)
}

// Read-only race references. Never copy virtual tickets, stakes, simulated returns or predictions into the notebook.
const noteKey604=r=>knownRaceDate(r?.date)&&r?.course&&Number(r.raceNumber)>0?[r.date,r.course,+r.raceNumber].join('|'):'';
function noteOfficialPayout604(p){
 if(!p)return '';const lines=[];
 for(const [jp,en] of [['単勝','win'],['馬連','quinella'],['三連単','trifecta']]){
  const raw=p[jp]??p[en],entries=Array.isArray(raw)?raw:raw?[raw]:[];
  const values=entries.map(x=>({combination:String(x.combination??x.numbers??x.combo??''),amount:+(x.amount??x.yen??0)})).filter(x=>Number.isSafeInteger(x.amount)&&x.amount>0);
  if(values.length)lines.push(jp+' '+values.map(x=>(x.combination?x.combination+' ':'')+noteCurrency604(x.amount)).join(' / '))
 }
 return lines.length?'公式払戻（100円あたり）：'+lines.join('　'):''
}
function noteMeta604(r,source,field=[],results=[],payouts=null){
 const identity=h=>{const f=field.find(x=>+x.number===+h.number&&(!x.name||!h.name||norm(x.name)===norm(h.name)));return {number:String(h.number??''),name:String(h.name||f?.name||''),jockey:noteJockeyCanon711(h.jockey||f?.jockey||'')}};
 const ties=[],top=Array.from({length:3},(_,i)=>{const hs=results.filter(h=>+h.rank===i+1&&+h.number>=1&&+h.number<=18);
  for(const h of hs.slice(1))ties.push({rank:i+1,...identity(h)});
  return hs.length?identity(hs[0]):noteTop604()
 });
 const winner=results.filter(h=>+h.rank===1),fieldNumbers=/^(取込み済み出馬表|固定保存した出馬表)$/.test(source)?[...new Set(field.map(h=>+h.number).filter(n=>Number.isInteger(n)&&n>=1&&n<=18))]:[];
 return {date:r.date,course:r.course,raceNumber:+r.raceNumber||0,name:String(r.name||''),grade:noteGrade604(r.grade),surface:String(r.surface||''),distance:String(r.distance||''),going:String(r.going||''),condition:String(r.condition||r.weightCondition||''),source,top,ties,hasResults:results.some(h=>+h.rank>0),fieldNumbers,popularity:winner.length===1&&winner[0].popularity>0?String(winner[0].popularity):'',official:noteOfficialPayout604(payouts),field:field.map(x=>({number:x.number,name:x.name,jockey:x.jockey,age:x.age,sex:x.sex})).filter(x=>x.name)}
}
function noteCandidatesForDay604(date){
 const items=new Map(),scheduled=[];
 function put(v,priority){
  if(!v.name||v.date!==date||!NOTE_COURSES604.includes(v.course))return;
  const key=noteKey604(v);
  if(!key){scheduled.push(v);return}
  const old=items.get(key);
  if(!old){items.set(key,{value:v,priority});return}
  const a=old.value,compatible=norm(a.name)===norm(v.name);
  if(!compatible){items.set(key+'|'+norm(v.name),{value:v,priority});return}
  const best=priority>=old.priority?v:a,other=best===v?a:v;
  const merged={...best};
  for(const k of ['surface','distance','going','condition','official','popularity'])if(!merged[k]&&other[k])merged[k]=other[k];
  if(!merged.field.length)merged.field=other.field;if(!merged.fieldNumbers?.length)merged.fieldNumbers=other.fieldNumbers||[];
  if(!merged.hasResults&&other.hasResults){merged.top=other.top;merged.ties=other.ties;merged.hasResults=true;merged.source+='・'+other.source}
  items.set(key,{value:merged,priority:Math.max(priority,old.priority)})
 }
 // Archived results and manually registered results supply actual horse/jockey/payout information.
 for(const r of all60())if(r.date===date)put(noteMeta604(r,'内蔵・登録済み過去成績',r.runners||[],r.runners||[],r.payouts),4);
 for(const h of history)if(h.race?.date===date)put(noteMeta604(h.race,'固定保存した出馬表',h.predictions||[]),2);
 const r=raceInfo();
 if(entryRaceInfo?.fromPdf&&r.date===date&&noteKey604(r)===noteKey604(entryRaceInfo))put(noteMeta604(r,'取込み済み出馬表',horses),3);
 for(const q of raceResults)if(q.race?.date===date){
  const old=items.get(noteKey604(q.race))?.value;
  put(noteMeta604(q.race,'手入力・登録済み結果',q.field?.length?q.field:old?.field||[],q.results||[],q.payouts),5)
 }
 for(const p of planned60)if(p[0]===date)put(noteMeta604({date:p[0],grade:p[1],name:p[2],course:p[3],distance:p[4],raceNumber:p[5],surface:p[6]},'内蔵開催予定'),1);
 for(const p of races60)if(p[0]===date){
  const m=String(p[4]||'').match(/^(芝|ダート|ダ)(\d+)/),grade=String(p[1]);
  const v=noteMeta604({date:p[0],grade:/^[ⅠⅡⅢ]$/.test(grade)?'G'+grade:grade,name:p[2],course:p[3],distance:m?.[2]||'',surface:m?.[1]==='ダ'?'ダート':m?.[1]||''},'内蔵開催予定');
  if(![...items.values()].some(x=>x.value.course===v.course&&norm(x.value.name)===norm(v.name))&&!scheduled.some(x=>x.course===v.course&&norm(x.name)===norm(v.name)))scheduled.push(v)
 }
 return [...items.values()].map(x=>x.value).concat(scheduled).sort((a,b)=>NOTE_COURSES604.indexOf(a.course)-NOTE_COURSES604.indexOf(b.course)||(a.raceNumber||99)-(b.raceNumber||99)||a.name.localeCompare(b.name,'ja'))
}
function showNoteLookup604(target){
 noteLookupTarget604=target;noteCandidates604=noteCandidatesForDay604(noteDate604);
 $('noteLookupContext604').textContent=noteDate604+' のデータベースを検索'+(target==='row'?'（'+noteVenue604+' '+noteDetailNo604+'R）':'');
 $('noteRaceQuery604').value='';
 if(target==='row'){
  const existing=noteGetRace604(noteDay604(),noteVenue604,noteDetailNo604);
  if(existing?.name)$('noteRaceQuery604').value=existing.name;
 }else if(target.startsWith('leg:')){const l=noteDay604()?.win.legs[+target.split(':')[1]];if(l?.name)$('noteRaceQuery604').value=l.name}
 drawNoteChoices604();$('noteLookup604').showModal()
}
function drawNoteChoices604(){
 const q=norm($('noteRaceQuery604').value),target=noteLookupTarget604;
 const list=noteCandidates604.map((v,i)=>({v,i})).filter(({v})=>(target!=='row'||(noteVenue604==='未指定'||v.course===noteVenue604)&&(!v.raceNumber||v.raceNumber===noteDetailNo604))&&(!q||norm([v.name,v.course,v.grade,v.raceNumber+'R',v.surface,v.distance].join(' ')).includes(q)));
 $('noteRaceChoices604').innerHTML=list.slice(0,80).map(({v,i})=>'<button class="noteRaceChoice604" type="button" data-note-choice604="'+i+'"><b>'+esc(v.name+' '+v.grade)+'</b><small>'+esc([v.course,v.raceNumber?v.raceNumber+'R':'R未確定',(v.surface||v.distance?v.surface+(v.distance?v.distance+'m':''):'条件未取得'),v.source,v.hasResults?'結果あり':'結果なし'].join('　'))+'</small></button>').join('')||'<p class="hint">一致する収録レースがありません。検索語を消すか、手入力してください。</p>'
}
function fillNoteReference604(r,v){
 const different=r.name&&norm(r.name)!==norm(v.name)||/^(記録先|競馬場)を変更/.test(r.source||'');
 if(different){for(const k of ['name','grade','surface','distance','going','condition','source','official','popularity'])r[k]='';r.top=[noteTop604(),noteTop604(),noteTop604()];r.ties=[];r.fieldNumbers=[]}
 for(const k of ['name','grade','surface','distance','going','condition','source','official','popularity'])if(v[k])r[k]=v[k];
 if(v.hasResults||v.top?.some(h=>h.name||h.number)){
  // Replace the entire result together, including blanks and tied ranks. No stale horse or rider.
  r.top=v.top.map(h=>({number:noteHorseNumber711(h.number),name:String(h.name||''),jockey:noteJockeyCanon711(h.jockey)}));
  r.ties=(v.ties||[]).map(t=>({rank:t.rank,number:noteHorseNumber711(t.number),name:String(t.name||''),jockey:noteJockeyCanon711(t.jockey)}));
  r.official=v.official||'';r.popularity=v.popularity||'';
 }
 if(v.fieldNumbers?.length)r.fieldNumbers=[...v.fieldNumbers];
}
function applyNoteLookup604(v,target=noteLookupTarget604){
 if(!v||v.date!==noteDate604)return false;
 // Only the explicit lookup action can change notebook metadata. Actual amounts remain untouched.
 const d=noteDay604()||newNoteDay604(noteDate604);
 if(target==='main'){
  if(d.main.name&&norm(d.main.name)!==norm(v.name)&&!confirm('メインレースの記録を切り替えますか？'))return false;
  if(!noteDay604())noteState604.days.push(d);
  d.main={name:v.name,grade:v.grade,course:v.course,number:v.raceNumber,source:v.source};
 }else if(target==='row'){
  const n=noteDetailNo604,prior=noteGetRace604(d,noteVenue604,n);
  if(!n||v.raceNumber&&v.raceNumber!==n||noteVenue604!=='未指定'&&v.course!==noteVenue604)return false;
  if(prior&&(prior.name||prior.top.some(x=>x.name||x.jockey))&&!confirm('レース情報・結果・騎手を参照元の内容で更新しますか？ 購入額・払戻額・メモは変更しません。'))return false;
  if(!noteDay604())noteState604.days.push(d);
  let r=ensureNoteRace604(d,noteVenue604,n);
  if(noteVenue604==='未指定'&&v.course!=='未指定'){
   if(noteGetRace604(d,v.course,n)){alert('同じ競馬場・Rの記録が既にあります。競馬場を切り替えて確認してください。');return false}
   r.course=v.course;noteVenue604=v.course
  }
  fillNoteReference604(r,v)
 }else if(target.startsWith('leg:')){
  const l=d.win.legs[+target.split(':')[1]];if(!l)return false;
  if(v.raceNumber&&d.win.legs.some((x,i)=>i!==+target.split(':')[1]&&x.course===v.course&&x.number===v.raceNumber)){alert('同じレースはWIN5に重複登録できません。');return false}
  if(l.name&&!confirm('WIN5のレース情報・結果を更新しますか？ 購入馬番・購入額などは変更しません。'))return false;
  if(!noteDay604())noteState604.days.push(d);
  if(l.course!==v.course||l.number!==v.raceNumber)l.source='記録先を変更（レース情報・結果を再確認）';l.course=v.course;l.number=v.raceNumber||0;fillNoteReference604(l,v)
 }else return false;
 noteMutated604(true);return true
}
function useCurrentNote604(r=shown163()){
 if(typeof noteHidden700==='function'&&noteHidden700()){jump59('mobileSettings700');return}
 const key=noteKey604(r);
 if(!key){openNotes604();noteStatusText604('対象レースが未登録です。開催日を選んで手入力してください。');return}
 openNotes604(r.date,r.course);if(noteDate604!==r.date||noteVenue604!==r.course)return;noteDetailNo604=+r.raceNumber;noteMobileNo604=+r.raceNumber;
 const list=noteCandidatesForDay604(r.date),v=list.find(x=>noteKey604(x)===key&&norm(x.name)===norm(r.name));
 if(v)applyNoteLookup604(v,'row');else{renderNote604();noteStatusText604('収録レースの照合ができません。詳細から手入力してください。')}
 if($('noteDetail604')&&!$('noteDetail604').hidden)$('noteDetail604').scrollIntoView({block:'nearest'})
}
// Conservative normalization for notebook search only. No changes to archive or model inputs.
function noteJockeyCanon711(v){
 const val=String(v??'').trim().normalize('NFKC').replace(/^[▲△☆★◇◆◯○※]+\s*/,'').replace(/[\s\u200b\ufeff]/gu,'').replace(/^([a-z])(?:[.・･])?(?=[ァ-ヺー])/i,(_,x)=>x.toUpperCase()+'.');
 const key=val.replace(/^([A-Z])[・･]/,'$1.');
 return typeof noteJockeyAliases711==='object'&&Object.prototype.hasOwnProperty.call(noteJockeyAliases711,key)?noteJockeyAliases711[key]:key;
}
function noteJockeySearch711(v){return noteJockeyCanon711(v).replace(/[.・･]/g,'').toLowerCase()}
let noteNameCache604=null;
function noteNames604(kind){
 const canonical=kind==='jockey'?noteJockeyCanon711:v=>String(v??'').trim();
 if(noteNameCache604?.graded!==graded||noteNameCache604?.opens!==opens60){
  const a=new Set(),b=new Set();
  for(const r of all60())for(const h of r.runners||[]){if(h.jockey){const name=noteJockeyCanon711(h.jockey);if(name)a.add(name)}if(h.name)b.add(String(h.name).trim())}
  noteNameCache604={graded,opens:opens60,jockey:a,horse:b}
 }
 const set=new Set(noteNameCache604[kind]),key=kind==='jockey'?'jockey':'name';
 const add=h=>{const x=canonical(h?.[key]);if(x)set.add(x)};
 for(const h of horses)add(h);
 for(const h of history)for(const p of h.predictions||[])add(p);
 for(const r of raceResults){for(const p of r.results||[])add(p);for(const p of r.field||[])add(p)}
 return [...set]
}
function noteMatches711(kind,q){
 const normal=kind==='jockey'?noteJockeySearch711:norm,k=normal(q);
 if(!k)return [];
 return noteNames604(kind).filter(n=>normal(n).includes(k)).sort((a,b)=>+normal(b).startsWith(k)-+normal(a).startsWith(k)||a.localeCompare(b,'ja')).slice(0,14)
}
let noteSuggestActive711=-1;
function hideNoteSuggest604(){
 if(noteSuggestInput604){noteSuggestInput604.setAttribute('aria-expanded','false');noteSuggestInput604.removeAttribute('aria-controls');noteSuggestInput604.removeAttribute('aria-activedescendant')}
 noteSuggestions604?.remove();noteSuggestions604=null;noteSuggestInput604=null;noteSuggestActive711=-1
}
function keyNoteSuggest711(e){
 if(e.isComposing||e.target!==noteSuggestInput604||!noteSuggestions604)return;
 const buttons=[...noteSuggestions604.querySelectorAll('button')];if(!buttons.length)return;
 if(e.key==='Escape'){e.preventDefault();hideNoteSuggest604();return}
 if(e.key==='Enter'&&noteSuggestActive711>=0){e.preventDefault();buttons[noteSuggestActive711].click();return}
 if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
 e.preventDefault();noteSuggestActive711=e.key==='ArrowDown'?(noteSuggestActive711+1)%buttons.length:noteSuggestActive711<=0?buttons.length-1:noteSuggestActive711-1;
 buttons.forEach((b,i)=>b.setAttribute('aria-selected',String(i===noteSuggestActive711)));
 const active=buttons[noteSuggestActive711];e.target.setAttribute('aria-activedescendant',active.id);active.scrollIntoView({block:'nearest'});
}
function showNoteSuggest604(input){
 hideNoteSuggest604();const kind=input.dataset.suggest604,q=input.value.trim();
 if(!kind||!q||input.value.length>100)return;
 const found=noteMatches711(kind,q);
 if(!found.length||found.length===1&&found[0]===q)return;
 const box=document.createElement('div');box.className='noteSuggestionOverlay604';box.id='noteSuggestList711';box.setAttribute('role','listbox');box.setAttribute('aria-label','データベースの検索候補');
 for(const [i,n] of found.entries()){const b=document.createElement('button');b.type='button';b.id='noteSuggestOption711_'+i;b.setAttribute('role','option');b.setAttribute('aria-selected','false');b.tabIndex=-1;b.textContent=n;b.addEventListener('pointerdown',e=>e.preventDefault());b.onclick=()=>{input.value=n;input.dispatchEvent(new Event('input',{bubbles:true}));hideNoteSuggest604();input.focus()};box.append(b)}
 document.body.append(box);noteSuggestions604=box;noteSuggestInput604=input;input.setAttribute('aria-expanded','true');input.setAttribute('aria-controls',box.id);positionNoteSuggest604()
}
function positionNoteSuggest604(){
 const box=noteSuggestions604,input=noteSuggestInput604;if(!box||!input)return;
 if(!input.isConnected){hideNoteSuggest604();return}
 const rect=input.getBoundingClientRect(),width=Math.min(Math.max(185,rect.width),window.innerWidth-16),viewHeight=window.visualViewport?.height||window.innerHeight,viewTop=window.visualViewport?.offsetTop||0;
 box.style.width=width+'px';box.style.left=Math.max(8,Math.min(rect.left,window.innerWidth-width-8))+'px';
 const mobile=document.body.dataset.layout605==='phone',bar=mobile?$('tabBar616'):null;
 const barTop=bar?.getBoundingClientRect().top,viewportBottom=viewTop+viewHeight;
 // The fixed bottom navigation is excluded when it intersects the visible viewport.
 const viewBottom=Number.isFinite(barTop)&&barTop>viewTop&&barTop<viewportBottom?barTop:viewportBottom;
 const below=viewBottom-rect.bottom-8,above=rect.top-viewTop-8,up=below<120&&above>below;
 const room=Math.max(0,up?above:below);
 box.style.boxSizing='border-box';
 box.style.maxHeight=Math.max(0,Math.min(210,room))+'px';
 box.style.top=Math.max(viewTop+4,Math.min(viewBottom-box.offsetHeight-4,up?rect.top-box.offsetHeight-4:rect.bottom+4))+'px';
}

function notePeriodDays604(){
 const p=$('notePeriod604').value;return noteState604.days.filter(d=>p==='all'||(p==='year'?d.date.startsWith(noteDate604.slice(0,4)):p==='month'?d.date.startsWith(noteDate604.slice(0,7)):d.date===noteDate604)).sort((a,b)=>a.date.localeCompare(b.date))
}
function noteStatsLine604(name,rows){const t=noteTotal604(rows);return [name,t.recorded,t.settled,t.pending,noteCurrency604(t.gross),noteCurrency604(t.paid+t.refund),noteTotalNet721(t),notePct604(t.roi),notePct604(t.hitRate)]}
function drawNoteStats604(){
 if(!$('noteStatsPanel604').open)return;
 const ds=notePeriodDays604(),p=$('notePeriod604').value,rows=ds.flatMap(d=>d.races),wins=ds.map(d=>d.win),t=noteTotal604([...rows,...wins]);
 $('noteStatsLabel604').textContent=(p==='all'?'通算':p==='year'?noteDate604.slice(0,4)+'年':p==='month'?noteDate604.slice(0,7).replace('-','年')+'月':noteDate604)+' ／ '+ds.length+'日';
 $('noteStats604').innerHTML='<div class="noteKpis604">'+[noteKpi604('購入額',noteCurrency604(t.gross)),noteKpi604('払戻・返還',noteCurrency604(t.paid+t.refund)),noteKpi604(t.pending||t.invalid?'確定分の収支':'収支',noteTotalNet721(t),true,t.net),noteKpi604('回収率',notePct604(t.roi)),noteKpi604('購入レース等',t.recorded+'件'),noteKpi604('払戻あり率（返還のみ除く）',notePct604(t.hitRate))].join('')+'</div>'+
 grid57(['区分','購入件数','確定済','結果待ち','購入額','払戻＋返還','確定分の収支','回収率','払戻あり率'],[noteStatsLine604('通常レース',rows),noteStatsLine604('WIN5',wins),noteStatsLine604('合計',[...rows,...wins])]);
 const group=(xs,f)=>{const m=new Map();for(const x of xs){const k=f(x),v=m.get(k)||[];v.push(x);m.set(k,v)}return [...m.entries()].sort((a,b)=>a[0].localeCompare(b[0],'ja'))};
 const hdr=['区分','購入件数','収支','回収率'];
 const compact=([name,a])=>{const t=noteTotal604(a);return [name,t.recorded,noteTotalNet721(t),notePct604(t.roi)]};
 $('noteVenueStats604').innerHTML='<h4>競馬場別</h4>'+grid57(hdr,group(rows,r=>r.course).map(compact));
 $('noteGradeStats604').innerHTML='<h4>競走区分別</h4>'+grid57(hdr,[...group(rows,r=>NOTE_GRADES604.slice(1,4).includes(r.grade)?'重賞':r.grade==='L'?'L':r.grade==='OP'?'OP':r.grade||'未設定'),['WIN5',wins]].map(compact));
 const trend=new Map();for(const d of ds){const key=p==='all'||p==='year'?d.date.slice(0,7):d.date;const a=trend.get(key)||[];a.push(...d.races,d.win);trend.set(key,a)}
 let running=0;const series=[...trend].map(([k,x])=>{const z=noteTotal604(x);running+=z.net;return [k,z.net,running,z.roi,z.pending,z.invalid]});
 const max=Math.max(1,...series.flatMap(r=>[Math.abs(r[1]),Math.abs(r[2])]));
 $('noteTrend604').innerHTML='<h4>累積収支の推移（記録期間内）</h4>'+ (series.length?'<div aria-label="累積収支グラフ">'+series.map(r=>'<div class="noteTrendRow604"><span>'+esc(r[0])+'</span><div class="noteTrendTrack604" aria-hidden="true"><span style="width:'+Math.max(0,-r[2]/max*100).toFixed(2)+'%"></span><span style="width:'+Math.max(0,r[2]/max*100).toFixed(2)+'%"></span></div><b class="num604 '+noteSignClass604(r[2])+'">'+esc(noteSigned604(r[2]))+'</b></div>').join('')+'</div>'+grid57(['期間','確定分の期間収支','確定分の累積収支','回収率','結果待ち・要確認'],series.map(r=>[r[0],noteSigned604(r[1]),noteSigned604(r[2]),notePct604(r[3]),(r[4]+r[5])+'件'])):'<p class="hint">選択期間の購入記録はありません。</p>');
}
function noteHistoryEntries721(){
 const q=norm($('noteHistoryQuery604').value),j=noteJockeySearch711($('noteHistoryQuery604').value),month=$('noteSearchMonth721').value,venue=$('noteSearchVenue721').value,match=r=>norm([r.name,r.course,r.grade,r.number+'R',r.memo,r.buyNo,...r.top.flatMap(h=>[h.name,h.jockey]),...(r.ties||[]).flatMap(h=>[h.name,h.jockey])].join(' ')).includes(q)||j&&[...r.top,...(r.ties||[])].some(h=>noteJockeySearch711(h.jockey).includes(j));
 const list=[];
 for(const d of noteState604.days.slice().sort((a,b)=>b.date.localeCompare(a.date))){
  if(month&&!d.date.startsWith(month))continue;
  const wholeDayMatch=!q||norm([d.date,...Object.values(d.comments)].join(' ')).includes(q),dayMatch=wholeDayMatch||norm(d.main.name).includes(q);
  if(!venue&&dayMatch)list.push({d});
  if(venue||q){for(const r of noteOrdered604(d))if((!venue||r.course===venue)&&(wholeDayMatch||match(r)))list.push({d,r});
   for(let i=0;i<5;i++){const r=d.win.legs[i];if(r.name&&(!venue||r.course===venue)&&(wholeDayMatch||match(r)))list.push({d,r,leg:i})}}
 }
 return list
}
function drawNoteHistory604(){
 if(!$('noteHistory604').open)return;
 const found=noteHistoryEntries721();
 $('noteHistoryList604').innerHTML='<p class="hint">'+found.length+'件</p>'+found.slice(0,150).map(({d,r,leg})=>{const t=r?noteTotal604([leg===undefined?r:d.win]):noteTotal604([...d.races,d.win]),title=r?[d.date,r.course,r.number?r.number+'R':'',leg===undefined?'':'WIN '+(leg+1),r.name||'レース記録'].filter(Boolean).join(' '):d.date+' '+(d.main.name||'ノート');
 return '<div class="noteHistoryItem604"><span><b>'+esc(title)+'</b><br><small>'+esc(r&&leg===undefined?noteLine604(r).state:'購入 '+t.recorded+'件')+' ／ '+esc(noteTotalNet721(t))+(t.pending?'（結果待ちあり）':'')+'</small></span><button type="button" class="secondary" data-note-open-date604="'+d.date+'"'+(r?' data-note-open-course721="'+esc(r.course)+'" data-note-open-number721="'+r.number+'"':'')+(leg!==undefined?' data-note-open-leg721="'+leg+'"':'')+'>開く</button></div>'
 }).join('')+(found.length>150?'<p class="hint">150件まで表示しています。条件で絞り込めます。</p>':'')
}
function openNoteHistory721(b){
 if(noteChangeDate604(b.dataset.noteOpenDate604,b.dataset.noteOpenCourse721)===false)return;
 if(b.dataset.noteOpenLeg721!==undefined){$('noteWinPanel604').open=true;renderNoteWin604();const el=$('noteWinLegs604').querySelector('[data-win-leg616="'+b.dataset.noteOpenLeg721+'"]');if(el){el.open=true;el.scrollIntoView({block:'start'})}}
 else if(+b.dataset.noteOpenNumber721>0){noteDetailNo604=noteMobileNo604=+b.dataset.noteOpenNumber721;renderNote604();$('noteDetail604').scrollIntoView({block:'start'})}
 else $('notePurchase610').scrollIntoView({block:'start'});
}
// Local-only import of the user's original workbook layout. No external spreadsheet script or macro is executed.
function noteXml604(bytes){
 if(!bytes)throw Error('Excelの必要な情報が見つかりません。');
 const s=new TextDecoder('utf-8').decode(bytes);
 if(/<!DOCTYPE|<!ENTITY/i.test(s))throw Error('安全に読み込めないXMLです。');
 const d=new DOMParser().parseFromString(s,'application/xml');
 if(d.querySelector('parsererror'))throw Error('Excelの内部形式が不正です。');
 return d
}
const noteNodes604=(x,tag)=>Array.from(x.getElementsByTagNameNS('*',tag));
function noteTextXML604(node){return noteNodes604(node,'t').map(x=>x.textContent).join('')}
function noteReadXlsx604(bytes){
 if(bytes.length<22||bytes.length>12000000)throw Error('12MB以下の.xlsxを選択してください。');
 let total=0;const files=fflate.unzipSync(bytes,{filter:f=>{
  if(!/^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(f.name))return false;
  total+=f.originalSize;if(f.originalSize>16000000||total>40000000)throw Error('Excelの展開サイズが大きすぎます。');return true
 }});
 const wb=noteXml604(files['xl/workbook.xml']),rels=noteXml604(files['xl/_rels/workbook.xml.rels']);
 const relMap=new Map(noteNodes604(rels,'Relationship').filter(x=>x.getAttribute('Type')?.endsWith('/worksheet')).map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]));
 const shared=files['xl/sharedStrings.xml']?noteNodes604(noteXml604(files['xl/sharedStrings.xml']),'si').map(noteTextXML604):[];
 const base1904=['1','true'].includes(noteNodes604(wb,'workbookPr')[0]?.getAttribute('date1904'));
 const sheets=[];
 for(const sh of noteNodes604(wb,'sheet').slice(0,100)){
  const name=sh.getAttribute('name')||'',rid=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'),target=relMap.get(rid);
  if(/雛型|ひな形|入力例|テンプレート/.test(name))continue;
  const path=target?(target.startsWith('/')?target.slice(1):'xl/'+target):'';
  if(!/^xl\/worksheets\/sheet\d+\.xml$/.test(path)||!files[path])continue;
  const doc=noteXml604(files[path]),cells=new Map();
  for(const c of noteNodes604(doc,'c')){
   const ref=c.getAttribute('r');if(!/^[A-Z]{1,2}(?:[1-9]|[1-6]\d)$/.test(ref||''))continue; // Only the known template's input area.
   const t=c.getAttribute('t'),v=noteNodes604(c,'v')[0]?.textContent;
   let val=t==='s'?shared[+v]:t==='inlineStr'?noteTextXML604(c):t==='str'?v:t==='e'?null:v;
   if(val!==null&&val!==undefined)cells.set(ref,String(val))
  }
  const get=k=>String(cells.get(k)??'').trim();
  // Guard against importing unrelated worksheets.
  if(!(get('C6').includes('開催日')||/メイン競[争走]|メインレース/.test(get('E6')))||!get('D9').includes('購入番号')||!get('E9').includes('購入金額')||!get('F9').includes('払戻金額'))continue;
  const raw=get('C7');let date='';
  if(/^\d{4,6}(?:\.\d+)?$/.test(raw)){const days=Math.floor(+raw),ms=Date.UTC(base1904?1904:1899,base1904?0:11,base1904?1:30)+days*86400000;if(Number.isFinite(ms))date=new Date(ms).toISOString().slice(0,10)}
  else{const m=raw.match(/^(20\d{2})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/);if(m)date=m[1]+'-'+m[2].padStart(2,'0')+'-'+m[3].padStart(2,'0')}
  if(!knownRaceDate(date)){sheets.push({name,error:'開催日が不明'});continue}
  const d=newNoteDay604(date);
  const money=k=>{const v=get(k).normalize('NFKC').replace(/[,，円¥￥票\s]/g,'');if(!v)return null;if(!/^\d+(?:\.0+)?$/.test(v)||!noteAmountOK604(+v))throw Error(name+' の '+k+' に不正な金額・票数があります。');return +v};
  const str=(k,max=200)=>get(k).slice(0,max);
  try{
   d.main.name=str('E7',100);d.main.grade=noteGrade604(str('H7'));d.main.source='旧Excel（開催情報）';
   // The original purchase table has no per-row venue. Do not assign one by guessing the main race venue.
   for(let i=0;i<12;i++){
    const k=i+10,j=i+31,r=noteRace604('未指定',i+1);r.buyNo=str('D'+k,80);r.purchase=money('E'+k);r.payout=money('F'+k);
    r.top.forEach((h,t)=>h.jockey=noteJockeyCanon711(str('DEF'[t]+j,100)));
    if(r.buyNo||r.purchase!==null||r.payout!==null||r.top.some(h=>h.jockey)){r.source='旧Excel（競馬場未指定）';d.races.push(r)}
   }
   d.win.legs=d.win.legs.map((l,i)=>{
    const k=10+i*2,q=k+1;l.selected=str('M'+k,100);l.name=str('N'+k,100);l.grade=noteGrade604(str('O'+k));
    const c=str('P'+k).replace(/競馬場$/,'');if(NOTE_COURSES604.includes(c))l.course=c;
    const n=+get('S'+k);l.number=Number.isInteger(n)&&n>=1&&n<=12?n:0;
    l.surface=str('Q'+k);l.condition=str('R'+k);l.distance=str('U'+k,20).replace(/ｍ|m/g,'').trim();
    l.top[0]={number:noteHorseNumber711(str('O'+q,12)),name:str('N'+q,100),jockey:noteJockeyCanon711(str('P'+q,100))};l.popularity=str('S'+q,20);l.remaining=money('U'+q);
    if(l.name||l.selected||l.top[0].name)l.source='旧Excel';
    return l
   });
   d.win.winning=money('S20')??d.win.legs[4].remaining;d.win.sales=money('U20');d.win.officialPayout=money('S21');d.win.purchase=money('S23');d.win.payout=money('S24');
   d.comments.free=Array.from({length:12},(_,i)=>get('L'+(31+i))).filter(Boolean).join('\n').slice(0,NOTE_TEXT604);
   validateNoteState604({schema:1,days:[d]});sheets.push({name,day:d})
  }catch(e){sheets.push({name,error:e.message})}
 }
 if(!sheets.length)throw Error('対応する旧Excelの馬券購入表が見つかりませんでした。');
 return sheets
}
function showNoteImport604(items){
 noteImport604=items;const existing=new Set(noteState604.days.map(d=>d.date)),seen=new Set();let available=0;
 $('noteImportPreview604').hidden=false;
 $('noteImportPreview604').innerHTML='<div class="noteSection604"><h3>取込み内容の確認</h3><p class="hint">旧Excelには通常レースの競馬場が記載されていないため、「未指定」で取り込みます。登録後に競馬場を変更できます。同じ開催日の既存ノートは上書きしません。</p>'+items.map((x,i)=>{
  const duplicate=x.day&&(existing.has(x.day.date)||seen.has(x.day.date));if(x.day)seen.add(x.day.date);
  const ok=x.day&&!duplicate;if(ok)available++;
  return '<label class="noteImportRow604"><input type="checkbox" data-note-import604="'+i+'" '+(ok?'checked':'disabled')+'><span>'+esc(x.name+'　'+(x.day?x.day.date+'　'+x.day.races.length+'件 '+(duplicate?'（既存・重複のため除外）':''):x.error))+'</span></label>'
 }).join('')+'<div class="noteTools604"><button type="button" id="noteImportApply604" '+(available?'':'disabled')+'>選択したノートを取り込む</button><button type="button" class="secondary" id="noteImportCancel604">取消</button></div></div>'
}
async function applyNoteImport604(){
 const chosen=[...$('noteImportPreview604').querySelectorAll('[data-note-import604]:checked:not(:disabled)')].map(x=>noteImport604[+x.dataset.noteImport604]?.day).filter(Boolean);
 if(!chosen.length)return;
 const existing=new Set(noteState604.days.map(d=>d.date)),fresh=chosen.filter(d=>!existing.has(d.date)&&existing.add(d.date));
 if(!fresh.length)return;
 if(!confirm(fresh.length+'日分の旧Excel記録を取り込みます。現在の予想や既存ノートには影響しません。続行しますか？'))return;
 const next={schema:1,days:[...noteState604.days,...fresh]};validateNoteState604(next);noteState604=next;
 $('noteImportPreview604').hidden=true;noteImport604=[];noteDate604=fresh[0].date;noteVenue604='未指定';noteDetailNo604=0;noteMutated604(true);await flushNote604();
 if(!noteSaveError604)noteStatusText604(fresh.length+'日分を取り込み・保存しました。')
}
function noteExportRows604(){
 const dates=noteState604.days.slice().sort((a,b)=>a.date.localeCompare(b.date));
 const day=[['開催日','メインレース','グレード','通常購入額','通常払戻額','通常返還額','WIN5購入額','WIN5払戻額','WIN5返還額','合計収支','回収率(%) 精算済','未精算件数','要確認件数']];
 const purchase=[['開催日','競馬場','R','レース名','区分','購入番号','購入金額','受取払戻金額','返還金額','収支','状態','芝/ダート','距離','馬場','重量条件','1着馬番','1着馬','1着騎手','2着馬番','2着馬','2着騎手','3着馬番','3着馬','3着騎手','勝ち馬人気','参照公式払戻','参照元','メモ','同着馬']];
 const win=[['開催日','WIN','競馬場','R','レース名','区分','芝/ダート','距離','重量条件','購入馬番','勝ち馬番','勝ち馬名','騎手','勝ち馬人気','残り票数','的中票数','発売票数','公式払戻','実際の購入額','実際の払戻額','返還額','状態','同着馬']];
 const memo=[['開催日','見出し1','メモ1','見出し2','メモ2','見出し3','メモ3']];
 const watch=[['開催日','馬名','生年','メモ']];
 for(const d of dates){
  const n=noteTotal604(d.races),w=noteTotal604([d.win]),t=noteTotal604([...d.races,d.win]);
  day.push([d.date,d.main.name,d.main.grade,n.gross,n.paid,n.refund,w.gross,w.paid,w.refund,t.net,t.roi,t.pending,t.invalid]);
  for(const r of noteOrdered604(d)){const q=noteLine604(r);purchase.push([d.date,r.course,r.number,r.name,r.grade,r.buyNo,r.purchase,r.payout,r.refund,q.recorded?q.net:null,q.state,r.surface,r.distance,r.going,r.condition,...r.top.flatMap(h=>[h.number,h.name,h.jockey]),r.popularity,r.official,r.source,r.memo,(r.ties||[]).map(h=>[h.rank+'着',h.number,h.name,h.jockey].join(' ')).join('／')])}
  for(let i=0;i<5;i++){const l=d.win.legs[i],w=d.win;if(!l.name&&!l.selected&&!l.top[0].name&&!l.top[0].number&&!l.remaining&&i!==0)continue;
   if(i===0&&!l.name&&!l.selected&&!w.purchase&&!w.payout&&!w.refund&&!w.officialPayout&&!w.legs.some(x=>x.name||x.top[0].name))continue;
   win.push([d.date,i+1,l.course,l.number||null,l.name,l.grade,l.surface,l.distance,l.condition,l.selected,l.top[0].number,l.top[0].name,l.top[0].jockey,l.popularity,l.remaining,i===0?w.winning:null,i===0?w.sales:null,i===0?w.officialPayout:null,i===0?w.purchase:null,i===0?w.payout:null,i===0?w.refund:null,i===0?noteLine604(w).state:'',(l.ties||[]).map(h=>[h.rank+'着',h.number,h.name,h.jockey].join(' ')).join('／')])
  }
  memo.push([d.date,d.comments.title1||'メモ1',d.comments.before,d.comments.title2||'メモ2',d.comments.after,d.comments.title3||'メモ3',[d.comments.next,d.comments.free].filter(Boolean).join('\n\n')]);
  for(const w of d.watch)watch.push([d.date,w.name,w.birth,w.memo])
 }
 return {day,purchase,win,memo,watch}
}
const noteCleanXML604=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'');
function noteExportXlsx604(){
 const {day,purchase,win,memo,watch}=noteExportRows604(),sheets=[['開催日・収支',day],['通常レース購入',purchase],['WIN5',win],['利用者メモ',memo]],files={};if(watch.length>1)sheets.push(['旧注目馬（保存済み）',watch]);
 const add=(name,xml)=>files[name]=fflate.strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+xml);
 const M='http://schemas.openxmlformats.org/spreadsheetml/2006/main',R='http://schemas.openxmlformats.org/officeDocument/2006/relationships',P='http://schemas.openxmlformats.org/package/2006/relationships';
 add('[Content_Types].xml','<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>');
 add('_rels/.rels','<Relationships xmlns="'+P+'"><Relationship Id="rId1" Type="'+R+'/officeDocument" Target="xl/workbook.xml"/></Relationships>');
 add('xl/workbook.xml','<workbook xmlns="'+M+'" xmlns:r="'+R+'"><sheets>'+sheets.map(([n],i)=>'<sheet name="'+esc(n)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>');
 add('xl/_rels/workbook.xml.rels','<Relationships xmlns="'+P+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+R+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'</Relationships>');
 const col=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
 for(const [i,[n,rows]] of sheets.entries()){
  add('xl/worksheets/sheet'+(i+1)+'.xml','<worksheet xmlns="'+M+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+rows[0].map((x,k)=>'<col min="'+(k+1)+'" max="'+(k+1)+'" width="'+(/メモ|参照/.test(x)?42:/レース名|馬名|騎手/.test(x)?22:16)+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.map((r,j)=>'<row r="'+(j+1)+'">'+r.map((v,k)=>v==null?'':typeof v==='number'&&Number.isFinite(v)?'<c r="'+col(k)+(j+1)+'"><v>'+v+'</v></c>':'<c r="'+col(k)+(j+1)+'" t="inlineStr"><is><t xml:space="preserve">'+esc(noteCleanXML604(v))+'</t></is></c>').join('')+'</row>').join('')+'</sheetData><autoFilter ref="A1:'+col(rows[0].length-1)+rows.length+'"/></worksheet>')
 }
 const data=fflate.zipSync(files,{level:6});download('GRaSim_利用者ノート_'+japanDay156()+'.xlsx',data,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
}
function noteExportCsv604(){
 const {purchase}=noteExportRows604(),rows=[['開催日','競馬場','R・区分','レース名','グレード','購入番号','購入額','払戻額','返還額','収支','状態','メモ']];
 for(const d of noteState604.days.slice().sort((a,b)=>a.date.localeCompare(b.date))){
  for(const r of noteOrdered604(d)){const t=noteLine604(r);rows.push([d.date,r.course,r.number,r.name,r.grade,r.buyNo,r.purchase,r.payout,r.refund,t.recorded?t.net:null,t.state,r.memo])}
  if(d.win.purchase!==null||d.win.payout!==null||d.win.refund!==null){const t=noteLine604(d.win);rows.push([d.date,'','WIN5','WIN5','','',d.win.purchase,d.win.payout,d.win.refund,t.recorded?t.net:null,t.state,''])}
 }
 const cell=x=>{let s=String(x??'');if(typeof x==='string'&&/^[\s]*[=+\-@\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
 download('GRaSim_購入記録_'+japanDay156()+'.csv','\uFEFF'+rows.map(r=>r.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8')
}

function noteMoveVenue604(dest,single=0){
 const d=noteDay604();if(!d||dest===noteVenue604||!NOTE_COURSES604.includes(dest))return;
 const rows=d.races.filter(r=>r.course===noteVenue604&&(!single||r.number===single));
 if(!rows.length)return;
 if(rows.some(r=>noteGetRace604(d,dest,r.number))){alert('移動先に同じRの記録があります。上書きはできません。');return}
 if(!confirm(noteVenue604+' の '+rows.length+'件の記録を '+dest+' へ移動しますか？ 実際の購入額・払戻額は変わりません。'))return;
 for(const r of rows){r.course=dest;r.source='競馬場を変更（レース情報・結果を再確認）';r.official='';r.fieldNumbers=[]}
 noteVenue604=dest;noteDetailNo604=single||0;$('noteVenueMoveBox604').hidden=true;noteMutated604(true)
}

function noteUndoDelete721(item){noteUndo721=item;noteCountDisplay604();$('noteUndo721')?.scrollIntoView?.({block:'nearest'})}
function noteRestoreDelete721(){
 const u=noteUndo721;if(!u)return;
 if(u.kind==='day'){if(noteState604.days.some(d=>d.date===u.day.date)){alert('同じ日のノートが既にあります。復元できません。');return}noteState604.days.push(structuredClone(u.day));noteChangeDate604(u.day.date)}
 else{let d=noteState604.days.find(d=>d.date===u.date);if(d&&noteGetRace604(d,u.race.course,u.race.number)){alert('同じレースの記録が既にあります。復元できません。');return}if(!d){d=newNoteDay604(u.date);noteState604.days.push(d)}d.races.push(structuredClone(u.race));noteChangeDate604(u.date,u.race.course)}
 noteUndo721=null;noteMutated604(true)
}
function noteMoveSingle721(){
 if(noteInputErrors721.size){alert('未保存の入力を修正してから記録先を変更してください。');return}
 const d=noteDay604(),r=noteGetRace604(d,noteVenue604,noteDetailNo604),date=$('noteSingleDate721').value,course=$('noteSingleVenue604').value,n=+$('noteSingleNumber721').value;
 if(!r||!knownRaceDate(date)||!NOTE_COURSES604.includes(course)||n<1||n>12)return;
 if(date===d.date&&course===r.course&&n===r.number)return;
 let dest=noteState604.days.find(x=>x.date===date);
 if(noteGetRace604(dest,course,n)){alert('移動先に同じレースの記録があります。上書きしません。');return}
 if(!confirm('記録先を '+date+' '+course+' '+n+'R に修正しますか？ 購入番号・金額・メモは保持します。レース情報と結果は修正後に確認してください。'))return;
 if(!dest){dest=newNoteDay604(date);noteState604.days.push(dest)}
 d.races=d.races.filter(x=>x!==r);r.course=course;r.number=n;r.source='記録先を変更（レース情報・結果を再確認）';r.official='';r.fieldNumbers=[];dest.races.push(r);
 noteChangeDate604(date,course);noteDetailNo604=noteMobileNo604=n;noteMutated604(true)
}
function noteTieAction721(b,remove=false){
 const scope=remove?b.dataset.tieScope721:b.dataset.tieAdd721,index=+b.dataset.tieIndex721;
 if(scope==='row'&&(!noteCanInput721()||!noteDetailNo604))return;
 const d=ensureNoteDay604(),r=scope==='row'?ensureNoteRace604(d,noteVenue604,noteDetailNo604):d.win.legs[index];if(!r)return;
 r.ties??=[];if(remove){if(!confirm('この同着馬の記録を削除しますか？'))return;r.ties.splice(+b.dataset.tieRemove721,1)}
 else if(r.ties.length<18)r.ties.push({rank:1,...noteTop604()});noteMutated604(true)
}
function notePickAction721(b,clear=false){
 const i=clear?+b.dataset.winClear721:+b.dataset.winIndex721,l=ensureNoteDay604().win.legs[i];if(!l)return;
 const p=notePicks604(l.selected);
 if(!p.valid&&!confirm('以前の馬番入力を置き換えますか？'))return;
 if(clear){if(l.selected&&!confirm('WIN '+(i+1)+' の選択馬番をクリアしますか？'))return;p.nums.clear()}
 else{const n=+b.dataset.winPick721;if(p.nums.has(n))p.nums.delete(n);else p.nums.add(n)}
 l.selected=[...p.nums].sort((a,b)=>a-b).join(',');
 const wrap=b.closest?.('.notePickWrap721');
 if(wrap){for(const el of wrap.querySelectorAll('[data-win-pick721]'))el.setAttribute('aria-pressed',String(p.nums.has(+el.dataset.winPick721)));wrap.querySelector('.notePickText721').textContent=p.nums.size?[...p.nums].sort((a,b)=>a-b).join('・')+'（'+p.nums.size+'頭）':'未選択';noteMutated604(false)}
 else noteMutated604(true)
}
function initNotes604(){
 const root=$('userNotes604');
 root.addEventListener('toggle',()=>{if(root.open)renderNote604();else hideNoteSuggest604()});
 $('noteDate604').onchange=e=>noteChangeDate604(e.target.value);
 $('noteToday604').onclick=()=>noteChangeDate604(japanDay156());
 $('notePrevDay721').onclick=()=>{const d=noteState604.days.map(x=>x.date).filter(x=>x<noteDate604).sort().pop();if(d)noteChangeDate604(d)};
 $('noteNextDay721').onclick=()=>{const d=noteState604.days.map(x=>x.date).filter(x=>x>noteDate604).sort()[0];if(d)noteChangeDate604(d)};
 $('noteUndo721').onclick=noteRestoreDelete721;
 $('noteSaved604').onchange=e=>{if(e.target.value)noteChangeDate604(e.target.value)};
 $('noteVenue604').onchange=e=>{if(noteInputErrors721.size&&!confirm('保存されていない入力を破棄して競馬場を切り替えますか？')){e.target.value=noteVenue604;return}noteInputErrors721.clear();hideNoteSuggest604();noteVenue604=e.target.value;noteDetailNo604=0;noteMobileNo604=1;$('noteVenueMoveBox604').hidden=true;renderNote604();noteStatusText604(noteSaveError604?'保存できませんでした。再保存してください。':'記録を入力すると自動保存されます。',!!noteSaveError604)};
 const mobileRace711=n=>{if(!Number.isInteger(n)||n<1||n>12)return;if(noteInputErrors721.size&&!confirm('保存されていない入力を破棄してレースを切り替えますか？')){$('noteMobileRace604').value=noteMobileNo604;return}noteInputErrors721.clear();hideNoteSuggest604();noteMobileNo604=n;if(noteDetailNo604)noteDetailNo604=n;renderNoteMobile604();renderNoteDetail604();refreshNoteMoney604();for(const tr of $('noteRows604').rows||[])tr.classList.toggle('noteActive604',+tr.dataset.num604===noteDetailNo604)};
 $('noteMobileRace604').onchange=e=>mobileRace711(+e.target.value);
 $('notePrevRace711').onclick=()=>mobileRace711(noteMobileNo604-1);
 $('noteNextRace711').onclick=()=>mobileRace711(noteMobileNo604+1);
 $('noteMobileList604').onclick=()=>{const show=$('noteLedgerWrap604').classList.toggle('mobileVisible604');$('noteMobileList604').textContent=show?'12R一覧を閉じる':'12R一覧を表示';$('noteMobileList604').setAttribute('aria-expanded',String(show))};
 $('noteVenueMove604').onclick=()=>{$('noteVenueDest604').innerHTML=NOTE_COURSES604.filter(c=>c!==noteVenue604).map(c=>'<option>'+c+'</option>').join('');$('noteVenueMoveBox604').hidden=false};
 $('noteVenueMoveCancel604').onclick=()=>$('noteVenueMoveBox604').hidden=true;
 $('noteVenueMoveApply604').onclick=()=>noteMoveVenue604($('noteVenueDest604').value);
 $('noteRetry604').onclick=()=>queueNoteSave604();
 $('noteCurrent604').onclick=()=>useCurrentNote604(raceInfo());
 $('noteResultJump604').onclick=()=>useCurrentNote604(shown163());
 $('noteTop604').onclick=e=>{e.preventDefault();openNotes604()};
 $('noteGuide604').onclick=e=>{e.preventDefault();openNotes604()};
 $('noteLookupMain604').onclick=()=>showNoteLookup604('main');
 $('noteLookupClose604').onclick=()=>$('noteLookup604').close();
 $('noteRaceQuery604').oninput=drawNoteChoices604;
 $('noteRaceChoices604').onclick=e=>{const b=e.target.closest('[data-note-choice604]');if(b&&applyNoteLookup604(noteCandidates604[+b.dataset.noteChoice604]))$('noteLookup604').close()};
 $('noteLookup604').addEventListener('click',e=>{if(e.target===$('noteLookup604')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}});
 $('noteDelete604').onclick=()=>{const d=noteDay604();if(d&&confirm(d.date+' の利用者ノート（購入記録・WIN5・メモ）を削除しますか？ 予想対決・予想履歴・結果データには影響しません。')){noteUndoDelete721({kind:'day',day:structuredClone(d)});noteState604.days=noteState604.days.filter(x=>x!==d);noteDetailNo604=0;noteMutated604(true)}};
 $('noteWinPanel604').addEventListener('toggle',()=>{if($('noteWinPanel604').open){renderNoteWin604();refreshNoteMoney604()}});
 $('noteStatsPanel604').addEventListener('toggle',drawNoteStats604);$('notePeriod604').onchange=drawNoteStats604;
 $('noteHistory604').addEventListener('toggle',drawNoteHistory604);$('noteHistoryQuery604').oninput=drawNoteHistory604;$('noteSearchMonth721').onchange=drawNoteHistory604;$('noteSearchVenue721').onchange=drawNoteHistory604;
 $('noteXlsx604').onclick=()=>{try{noteExportXlsx604()}catch(e){alert('Excel出力に失敗しました：'+e.message)}};
 $('noteCsv604').onclick=noteExportCsv604;
 $('noteImportBtn604').onclick=()=>$('noteImportFile604').click();
 $('noteImportFile604').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>12000000)throw Error('12MB以下の.xlsxを選択してください。');const items=noteReadXlsx604(new Uint8Array(await f.arrayBuffer()));showNoteImport604(items)}catch(err){alert('取込みできませんでした：'+err.message)}finally{e.target.value=''}};
 root.addEventListener('input',e=>{if(e.isComposing)return;noteInputEvent604(e);if(e.target.dataset.suggest604)showNoteSuggest604(e.target)});
 root.addEventListener('compositionend',e=>{noteInputEvent604(e);if(e.target.dataset.suggest604)showNoteSuggest604(e.target)});
 root.addEventListener('change',e=>{if(e.target.tagName==='SELECT'||e.target.dataset.suggest604==='jockey')noteInputEvent604(e)});
 root.addEventListener('focusin',e=>{if(e.target.dataset.amount721)e.target.value=e.target.value.replace(/,/g,'');if(e.target.dataset.suggest604)showNoteSuggest604(e.target)});
 root.addEventListener('focusout',e=>{if(e.target.dataset.amount721&&!e.target.getAttribute('aria-invalid')&&e.target.value!==''){const v=Number(e.target.value.normalize('NFKC').replace(/,/g,''));if(Number.isFinite(v))e.target.value=v.toLocaleString('ja-JP')}});
 root.addEventListener('keydown',keyNoteSuggest711);
 root.addEventListener('focusout',e=>{if(e.target===noteSuggestInput604)setTimeout(()=>{if(document.activeElement!==noteSuggestInput604&&!noteSuggestions604?.contains(document.activeElement))hideNoteSuggest604()},180)});
 root.addEventListener('click',e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-note-detail604')){if(!noteCanInput721()||noteVenue604==='未指定'&&!noteGetRace604(noteDay604(),noteVenue604,+b.dataset.noteDetail604))return;noteDetailNo604=+b.dataset.noteDetail604;noteMobileNo604=noteDetailNo604;renderNoteMobile604();refreshNoteMoney604();renderNoteDetail604();for(const tr of $('noteRows604').rows||[])tr.classList.toggle('noteActive604',+tr.dataset.num604===noteDetailNo604);$('noteDetail604').scrollIntoView({block:'nearest'})}
  else if(b.hasAttribute('data-note-close-detail604')){noteDetailNo604=0;renderNoteDetail604()}
  else if(b.hasAttribute('data-note-search604'))showNoteLookup604(b.dataset.noteSearch604);
  else if(b.hasAttribute('data-note-move-single604'))noteMoveSingle721();
  else if(b.hasAttribute('data-tie-add721'))noteTieAction721(b);
  else if(b.hasAttribute('data-tie-remove721'))noteTieAction721(b,true);
  else if(b.hasAttribute('data-win-pick721'))notePickAction721(b);
  else if(b.hasAttribute('data-win-clear721'))notePickAction721(b,true);
  else if(b.hasAttribute('data-note-delete-row604')){
   const d=noteDay604(),n=+b.dataset.noteDeleteRow604;if(d&&noteGetRace604(d,noteVenue604,n)&&confirm(noteVenue604+' '+n+'R の購入記録とレースメモを削除しますか？')){noteUndoDelete721({kind:'row',date:d.date,race:structuredClone(noteGetRace604(d,noteVenue604,n))});d.races=d.races.filter(r=>r.course!==noteVenue604||r.number!==n);noteDetailNo604=0;noteMutated604(true)}
  }
  else if(b.hasAttribute('data-note-open-date604'))openNoteHistory721(b);
  else if(b.id==='noteImportApply604')applyNoteImport604().catch(err=>alert('取込みできませんでした：'+err.message));
  else if(b.id==='noteImportCancel604'){$('noteImportPreview604').hidden=true;noteImport604=[]}
 });
 document.addEventListener('pointerdown',e=>{if(noteSuggestions604&&!noteSuggestions604.contains(e.target)&&e.target!==noteSuggestInput604)hideNoteSuggest604()});
 window.addEventListener('resize',positionNoteSuggest604);document.addEventListener('scroll',e=>{if(noteSuggestions604&&!noteSuggestions604.contains(e.target))positionNoteSuggest604()},true);window.visualViewport?.addEventListener('resize',positionNoteSuggest604);
 noteCountDisplay604()
}


// Archive-only pace features, strictly pre-race. Shared by training and browser.
const modes605=['スロー','平均','ハイ'];
const mean605=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
const soft605=a=>{const m=Math.max(...a),x=a.map(v=>Math.exp(v-m)),s=x.reduce((a,b)=>a+b,0);return x.map(v=>v/s)};
function eligible605(r){return +r.distance>=1200&&!(/直線/.test(r.layout||'')||(r.course==='新潟'&&r.surface==='芝'&&+r.distance===1000))&&['芝','ダート'].includes(r.surface)}
function lap605(r){
 if(!eligible605(r)||typeof r.laps!=='string')return -1;
 const x=r.laps.split(/\s*-\s*/).map(Number),d=+r.distance,odd=d%200;
 if(x.length!==Math.ceil(d/200)||x.some(v=>!Number.isFinite(v)||v<4||v>25))return -1;
 const t=String(r.runners.find(h=>+h.rank===1)?.time||'').match(/^(\d+):(\d+(?:\.\d+)?)$/);
 if(!t||Math.abs(x.reduce((s,v)=>s+v,0)-(+t[1]*60+ +t[2]))>.25)return -1;
 // Use actual first 600 m, proportionally splitting the boundary furlong if necessary.
 let left=600,early=0;
 for(let i=0;i<x.length&&left>0;i++){const len=i===0&&odd?odd:200;early+=x[i]*Math.min(left,len)/len;left-=len}
 const delta=early-x.slice(-3).reduce((s,v)=>s+v,0);
 return delta>.8?0:delta<-.8?2:1;
}
function observe605(ix,r){
 const hs=r.runners.filter(h=>+h.rank>0&&!/取消|除外|中止|失格/.test(h.status||'')),n=r.runners.filter(h=>!/取消|除外/.test(h.status||'')).length,day=Date.parse(r.date)/86400000,pace=lap605(r);
 if(n<3||!Number.isFinite(day))return;
 for(const h of hs){const key=identity603(h,r.date);if(!key)continue;const c=+(h.corners||[])[0],role=eligible605(r)&&c>=1&&c<=n?(c===1?0:(c-1)/(n-1)<=.33?1:(c-1)/(n-1)<=.70?2:3):-1;let a=ix.get(key);if(!a)ix.set(key,a=[]);a.push([day,r.surface,+r.distance,role,pace,1-(+h.rank-1)/(n-1)]);}
}
function field605(ix,r,hs){
 const day=Date.parse(r.date)/86400000,n=hs.length;
 const profiles=hs.map(h=>{
  const a=ix.get(identity603(h,r.date))||[],style=[.25,.25,.25,.25],pw=[0,0,0],ps=[0,0,0],pc=[0,0,0];let sw=0,fw=0,f=0,f2=0,seen=0;
  for(const [d,s,dist,role,p,res] of a){if(d>=day)continue;const w=2**(-(day-d)/240)*(s===r.surface?1:.25)*Math.exp(-Math.abs(dist-r.distance)/850);fw+=w;f+=w*res;f2+=w*res*res;if(role>=0){style[role]+=w;sw+=w;seen++}if(p>=0){pw[p]+=w;ps[p]+=w*res;pc[p]++}}
  const avg=fw?f/fw:.5,conf=sw/(sw+1),s=style.map(v=>v/(sw+1)),perf=ps.map((v,i)=>(v-pw[i]*avg)/(pw[i]+2));
  return {s,conf,seen,perf,paceCount:pc,stability:fw?Math.max(0,Math.min(1,1-2*Math.sqrt(Math.max(0,f2/fw-avg*avg))))*fw/(fw+2):0,form:(avg-.5)*fw/(fw+2),gate:(+h.gate||4.5)/8};
 });
 const p=profiles,avg=j=>mean605(p.map(a=>a.s[j])),lead=avg(0),front=avg(1),cov=mean605(p.map(a=>a.conf));
 const x=[r.surface==='ダート'?1:0,Math.log(+r.distance/1600),n/18,...[lead,front,avg(2),avg(3)],Math.max(...p.map(a=>a.s[0])),p.filter(a=>a.s[0]>.35).length/n,cov,mean605(p.map(a=>a.s[0]*a.gate)),r.grade==='L'?1:0,r.grade==='OP'?1:0];
 return {x,profiles,cov};
}
function offsets605(f,q){
 const swing=q[0]-q[2];return f.profiles.map(a=>[(a.s[0]+a.s[1]-a.s[2]-a.s[3])*swing*a.conf, a.perf.reduce((v,x,i)=>v+x*q[i],0),a.conf*(a.s[0]+a.s[1]-.5),a.conf,a.stability,a.form,a.conf*(a.s[0]+a.s[1]-.5)*(a.gate-.5)].map(v=>v*f.cov));
}

// Forecast and a deliberately isolated win-probability challenger.
let paceMemo605=null;
function predict605(rows,r){
 const through=Math.min(2026,+String(r.date).slice(0,4)-1),m=fit605.pace[through],o=fit605.offset[through];
 if(!m||!o||!eligible605(r)||rows.length<5||!knownRaceDate(r.date))return rows;
 if(paceMemo605?.date!==r.date){
  const ix=new Map();for(const race of archive60){if(race.date>=r.date)break;observe605(ix,race)}paceMemo605={date:r.date,ix};
 }
 const f=field605(paceMemo605.ix,r,rows),z=f.x.map((x,i)=>(x-m.mu[i])/m.sd[i]),q=soft605(m.b.map((b,i)=>dot58(b,z)+m.bias[i]));
 const v=offsets605(f,q),mu=v[0].map((_,j)=>mean605(v.map(x=>x[j]))),shift=v.map(x=>clamp(dot58(o.b,x.map((a,j)=>clamp((a-mu[j])/o.scale[j],-5,5))),-.45,.45));
 const p=soft605(rows.map((h,i)=>Math.log(Math.max(1e-15,h.win/100))+shift[i]));
 rows.pace605={through,q,coverage:f.cov,known:f.profiles.filter(x=>x.seen>0).length,n:rows.length};
 rows.forEach((h,i)=>h.factors.pace605={through,prob:p[i]*100,style:f.profiles[i].s,observed:f.profiles[i].seen,paceCount:f.profiles[i].paceCount,perf:f.profiles[i].perf,conf:f.profiles[i].conf,shift:shift[i]});
 return rows;
}
function drawPace605(data=scores()){
 const a=data.pace605,el=$('pace605Panel');if(!el)return;
 $('paceLead605').textContent=a?modes605[a.q.indexOf(Math.max(...a.q))]+' '+pct(Math.max(...a.q)*100)+(a.known<Math.ceil(a.n/2)?'（履歴少）':''):'対象外';
 $('paceStrip605').innerHTML=a?modes605.map((name,i)=>'<div><span>'+name+'</span><b>'+pct(a.q[i]*100)+'</b><i style="--pace-width:'+100*a.q[i]+'%"></i></div>').join(''):'<p class="hint">開催日・距離が確認できる5頭以上の対象競走で表示します。</p>';
 if(!el.open)return;
 $('paceCoverage605').textContent=a?'先頭コーナーの過去記録あり：'+a.known+'/'+a.n+'頭。データの薄い馬は中立に近づけます。勝率補正は比較用で、本予想・専門家の印・架空馬券には反映しません。':'内蔵ラップで学習したモデルの対象外です。';
 $('paceRows605').innerHTML=a?grid57(['馬番・馬名','過去走','脚質傾向','本予想','展開補正候補'],data.slice().sort((x,y)=>x.number-y.number).map(h=>{const p=h.factors.pace605;return [h.number+' '+h.name,p.observed,p.observed?['逃げ','先行','差し','追込'][p.style.indexOf(Math.max(...p.style))]:'不明',pct(h.win),pct(p.prob)]})):'';
}
function freeze605(record,data){
 const f=data.pace605;if(!f||f.through!==2026||!record.race.date?.startsWith('2027-')||!game515.official(record))return null;
 const x={edition:'P605',through:2026,group:isOpen60(record.race.grade)?'open':'graded',q:f.q.slice(),known:f.known,values:data.map(h=>[+h.number,h.win,h.factors.pace605.prob])};
 return validForward605({...record,forward605:x})?x:null
}
function validForward605(h){
 const f=h.forward605;if(f==null)return true;
 if(f.edition!=='P605'||f.through!==2026||!h.race?.date?.startsWith('2027-')||!game515.official(h)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||f.group!==(isOpen60(h.race.grade)?'open':'graded')||!Array.isArray(h.predictions)||!Array.isArray(f.values)||f.values.length!==h.predictions.length||f.values.length<5||!Array.isArray(f.q)||f.q.length!==3||!f.q.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||Math.abs(f.q.reduce((s,x)=>s+x,0)-1)>1e-6||!Number.isInteger(f.known)||f.known<0||f.known>f.values.length)return false;
 const nums=new Set();
 for(const v of f.values){if(!Array.isArray(v)||v.length!==3||!Number.isInteger(v[0])||nums.has(v[0])||!v.slice(1).every(x=>Number.isFinite(x)&&x>=0&&x<=100.000001))return false;nums.add(v[0]);const p=h.predictions.find(x=>+x.number===v[0]),q=p?.factors?.pace605;if(!q||q.through!==2026||!Number.isFinite(p.win)||!Number.isFinite(q.prob)||Math.abs(p.win-v[1])>1e-5||Math.abs(q.prob-v[2])>1e-5)return false;}
 return [1,2].every(j=>Math.abs(f.values.reduce((s,v)=>s+v[j],0)-100)<1e-4);
}
function drawForward605(){
 const root=$('future605');if(!root?.open)return;
 const first=new Map();for(const h of history){if(!h.forward605||!validForward605(h))continue;const k=game515.key(h.race),p=first.get(k);if(!p||Date.parse(h.recordedAt)<Date.parse(p.recordedAt))first.set(k,h)}
 const groups={graded:[],open:[]};let pending=0,excluded=0;
 for(const h of first.values()){const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);if(!r){pending++;continue}if(r.excluded){excluded++;continue}groups[h.forward605.group].push({h,r})}
 $('status605').textContent='初回固定予想 '+first.size+'戦 ／ 結果待ち '+pending+'戦 ／ 比較対象外 '+excluded+'戦';
 $('futureBody605').innerHTML=Object.entries(groups).map(([g,items])=>'<h4>'+ (g==='graded'?'重賞':'L・OP')+'</h4>'+grid57(headers603,['本予想','展開補正候補'].map((n,i)=>metricLine603(n,items.map(({h,r})=>comparable603(h.forward605.values,r,i+1)))))).join('');
}
function drawBack605(){
 if(!$('back605').open)return;
 const groups=['重賞','L','OP','全区分'];
 const pm=fit605.paceMetrics.filter(r=>r[0]>=2023),wm=fit605.winMetrics;
 $('paceBack605').innerHTML=grid57(['区分','戦数','基準的中率','展開予測的中率','基準対数損失','展開対数損失'],groups.map((name,g)=>{const a=[0,1].map(k=>{const rows=pm.filter(r=>r[1]===g&&r[2]===k);return [3,4,5].map(j=>rows.reduce((s,r)=>s+r[j],0))});return [name,a[0][0],percent57(a[0][1],a[0][0]),percent57(a[1][1],a[1][0]),(a[0][2]/a[0][0]).toFixed(4),(a[1][2]/a[1][0]).toFixed(4)]}));
 $('winBack605').innerHTML=groups.slice(0,3).map((name,g)=>'<h4>'+name+(g===0?'（内蔵成績・参考基準）':'')+'</h4>'+grid57(headers603,[0,1].map(i=>metricLine603(i?'展開補正候補':'比較基準',wm.filter(r=>r[1]===g&&r[2]===0&&r[3]===i).map(r=>r.slice(4)))))).join('');
}

// Device-adaptive layout; move existing nodes (not duplicate controls/IDs).
let heavyData605=null,editorData605=null,matchData605=null;
function refreshAnalysis605(data=scores()){
 if(data!==heavyData605){panel58(data);explain57(data);heavyData605=data;const group=$('researchGroup605');group.hidden=[...group.querySelectorAll('.researchGroupBody605>details')].every(e=>e.hidden)}
 if(activeTab==='ability')$('resultCaption').textContent=data.lab158?'先着できそうな相手の割合（100点満点）です。':'競走内容・適性の評価（100点満点）です。';
 drawPower603(data);drawPace605(data);if($('ratingPanel750')?.open)drawRating750();if($('current750')?.open)void drawCurrent750();drawUser608(data);if($('current608').open)drawModel608(data);if($('bloodPanel609').open)drawBlood609(data);if($('pedSupplement750').open)drawPedSupplement750();if($('rankPanel609').open)drawRank609(data);drawBlood613(data);if($('nextCurrent614').open)drawCurrent614(data);if($('current615').open)drawCurrent615(data);if(typeof drawCurrent701==='function'&&$('current701').open)drawCurrent701(data);if($('integrateCurrent612').open)drawCurrent612(data);
}
function refreshEditor605(data=scores()){
 if(editorData605!==data){renderEditors(data);editorData605=data}
}
// Separate normal race-day workflows from the developer's technical workspace.
// User-facing forecast and a direct, accessible mark-entry form.
// All numbers come from the existing prediction engines; no model is modified.
function drawRaceInsights607(rows){
 const root=$('raceInsights607');if(!root)return;
 const n=rows.length,conf=n>=3&&rows[0]?.factors?.ml?confidence154(rows):null;
 const pace=rows.pace605,flow=rows.flow155;
 const bib=h=>'<span class="horse-number-bib '+(JRA_FRAME_CLASS[Number(h.gate)]||'frame-none')+'">'+esc(String(h.number))+'</span>';
 const meanings={S:'本命に評価が特に集中',A:'本命に評価が集中',B:'標準的な見立て',C:'混戦の見立て',D:'判断材料が少ない'};
 $('confidence607').innerHTML=conf?'<div class="confidenceLead607"><b class="confidenceBadge607" data-level="'+conf.level+'">'+conf.level+'</b><strong>'+meanings[conf.level]+'</strong></div>':'<p>このレースの信頼度は算出対象外です。</p>';
 const q=pace?.q||flow?.prob,labels=['スロー','平均','ハイ'];
 if(q){
  const k=q.indexOf(Math.max(...q)),known=pace?pace.known:flow.known;
  $('pace607').innerHTML='<div class="paceHeadline607"><strong>'+labels[k]+'ペース</strong><b>'+pct(100*q[k])+'</b></div><div class="paceBars607">'+q.map((x,i)=>'<div '+(i===k?'class="favored607"':'')+'><span>'+labels[i]+'</span><span class="paceTrack607"><i style="width:'+100*x+'%"></i></span><b>'+pct(100*x)+'</b></div>').join('')+'</div>';
 }else $('pace607').innerHTML='<p>開催日・距離・出走頭数などが算出条件を満たさないため、ペース予測は表示できません。</p>';
 if(flow){
  $('pace607').insertAdjacentHTML('beforeend','<div class="paceTargets607"><h5>ペース別の有力馬</h5>'+flow.leaders.map((num,i)=>{const h=rows.find(x=>+x.number===+num),r=flow.runners.find(x=>+x.number===+num);return h&&r?'<div><b>'+labels[i]+'</b><span class="lineupHorse607">'+bib(h)+'<span>'+esc(h.name)+'</span></span><strong>'+pct(r.scenario[i])+'</strong></div>':''}).join('')+'</div>');
 }
 const roles=['逃げ','先行','差し','追込','自在','不明'];
 if(straight155(raceInfo())){
  $('lineup607').innerHTML='<p>直線競走のため、コーナーでの想定隊列は表示しません。</p>';
 }else if(n&&(flow||pace)){
  const groups=Object.fromEntries(roles.map(r=>[r,[]]));
  const map=new Map((flow?.runners||[]).map(r=>[+r.number,r]));
  for(const h of rows.slice().sort((a,b)=>a.number-b.number)){
   const p=h.factors?.pace605;
   let role=map.get(+h.number)?.role;
   if(!role&&p?.observed>0&&Array.isArray(p.style))role=roles[p.style.indexOf(Math.max(...p.style))];
   groups[roles.includes(role)?role:'不明'].push(h);
  }
  const known=n-groups['不明'].length;
  $('lineup607').innerHTML='<div class="lineupGroups607">'+roles.map((r,i)=>'<div class="lineupRow607" data-role="'+i+'"><b>'+r+'</b><div>'+ (groups[r].length?groups[r].map(h=>'<span class="lineupHorse607">'+bib(h)+'<span>'+esc(h.name)+'</span></span>').join(''):'<span class="none607">該当なし</span>')+'</div></div>').join('')+'</div>';
 }else $('lineup607').innerHTML='<p>判定に必要なデータがそろうと、脚質ごとの馬番・馬名を表示します。</p>';
}
const markSlots607=[['◎','本命'],['○','対抗'],['▲','単穴'],['△','連下 1'],['△','連下 2'],['△','連下 3']];
let triangleSlots607=['','',''];
function syncMarkForm607(){
 const form=$('markForm607');if(!form)return;
 const ordered=horses.slice().sort((a,b)=>a.number-b.number),id=h=>String(h.id);
 const triangles=ordered.filter(h=>h.mark==='△').map(id);
 // Retain the currently visible optional slots while the race data is unchanged.
 triangleSlots607=triangleSlots607.map(x=>triangles.includes(x)?x:'');
 for(const v of triangles)if(!triangleSlots607.includes(v)){const i=triangleSlots607.indexOf('');if(i>=0)triangleSlots607[i]=v}
 const picked=markSlots607.map(([m],i)=>i<3?(ordered.find(h=>h.mark===m)?id(ordered.find(h=>h.mark===m)):''):triangleSlots607[i-3]);
 for(const [i,select] of [...form.querySelectorAll('select')].entries()){
  select.disabled=!ordered.length;
  const v=picked[i]||'';
  select.replaceChildren(new Option(i<3?'馬を選んでください':'指定なし（任意）',''));
  for(const h of ordered){
   const option=new Option(h.number+'番 '+h.name+(h.mark&&id(h)!==v?'（'+h.mark+'）':''),id(h));
   option.disabled=!!h.mark&&id(h)!==v;select.add(option);
  }
  select.value=v;select.dataset.current=v;
  select.closest('label').classList.toggle('chosen607',!!v);
 }
 const ok=validateUserPredictionMarks(false);
 $('markProgress607').textContent=ordered.length?(ok?'必須の3つの印がそろいました':picked.slice(0,3).filter(Boolean).length+' / 3 個の必須印を入力済み'):'出馬表を取り込むと印を入力できます。';
 $('markProgress607').dataset.ready=String(ok);
}
function initMarkForm607(){
 const form=$('markForm607');
 form.innerHTML=markSlots607.map(([m,label],i)=>'<label class="markSlot607" data-mark="'+m+'"><span class="markSlotTitle607"><b>'+symbol512(m)+'</b><strong>'+label+'</strong><small>'+(i<3?'必須':'任意')+'</small></span><select id="markSlot607_'+i+'" aria-label="'+m+' '+label+'の馬"></select></label>').join('');
 form.addEventListener('change',e=>{
  const select=e.target;if(select.tagName!=='SELECT')return;
  const i=Number(select.id.split('_').at(-1)),m=markSlots607[i][0];
  const previous=horses.find(h=>String(h.id)===select.dataset.current&&h.mark===m),next=horses.find(h=>String(h.id)===select.value);
  if(next&&next!==previous&&next.mark){syncMarkForm607();$('markEntryNotice607').textContent='その馬には他の印が付いています。先に該当する印を解除してください。';return}
  if(previous)previous.mark='';
  if(next)next.mark=m;
  if(i>=3)triangleSlots607[i-3]=next?String(next.id):'';
  $('markEntryNotice607').textContent='';setStatus('predictionStatus','');$('markResetStatus').textContent='';
  refreshMarks605();save();
 });
}


// Pre-race opponent-adjusted development features. Read only dated prior results.
function form608(index,r,h){
 const key=identity603(h,r.date),day=day603(r.date),a=(key?index.get(key)?.runs:[])||[];
 const valid=a.filter(x=>x.day<day&&Number.isFinite(x.perf)).sort((x,y)=>y.day-x.day).slice(0,8);
 const recent=valid.slice(0,2),older=valid.slice(2,6);
 const avg=xs=>{let w=0,v=0;for(const x of xs){const k=2**(-(day-x.day)/300)*(x.surface===r.surface?1:.45)*Math.exp(-Math.abs(r.distance-x.distance)/1200);w+=k;v+=k*x.perf;}return {w,v:w?v/w:0}};
 const a1=avg(recent),a2=avg(older),confidence=Math.min(a1.w,a2.w)/(Math.min(a1.w,a2.w)+1.5);
 const raw=recent.length>=2&&older.length>=2?a1.v-a2.v:null;
 const trend=raw===null?0:Math.max(-1.5,Math.min(1.5,raw))*confidence;
 const days=valid.length?day-valid[0].day:null;
 const age=+h.age,young=age>=2&&age<=3;
 return {n:valid.length,recent:recent.length,older:older.length,raw,confidence,trend,days,features:[trend,trend*(young?1:0),trend*(age>=6?1:0),a1.v*a1.w/(a1.w+2),confidence,days==null?0:Math.min(1,Math.max(0,(days-60)/240)),days==null?0:+(days<=21)]};
}
const featureNames608=['地力候補との確率差','展開候補との確率差','能力変化（縮小）','若馬の能力変化','高齢馬の能力変化','直近の対戦内容','変化判定の材料','内蔵競走出走間隔','内蔵競走短間隔','確率の集中度'];
function input608(h,form){
 const p=Math.max(1e-12,h.win/100),q=h.factors.power603?.prob,pace=h.factors.pace605?.prob;
 return [Number.isFinite(q)?Math.log(Math.max(1e-12,q/100)/p):0,Number.isFinite(pace)?Math.log(Math.max(1e-12,pace/100)/p):0,...form.features,Math.log(p)];
}

// This release preserves the official model, expert marks and game settlement.
// Challengers are estimated on pre-race information only and frozen separately.
function predict608(rows,r){
 const through=Math.min(2026,+String(r.date).slice(0,4)-1),ms=fit608.models[through];
 if(!rows.length||!rows.power603||!memo603?.index)return rows;
 const forms=rows.map(h=>form608(memo603.index,r,h));
 rows.forEach((h,i)=>h.factors.form608=forms[i]);
 if(!ms||rows.length<5)return rows;
 const X=rows.map((h,i)=>input608(h,forms[i]));
 if(X.some(a=>a.some(v=>!Number.isFinite(v))))return rows;
 const mean=featureNames608.map((_,j)=>X.reduce((s,a)=>s+a[j],0)/X.length);
 const probabilities=ms.map(m=>soft605(X.map((a,i)=>Math.log(Math.max(1e-15,rows[i].win/100))+.5*Math.tanh(m.b.reduce((s,b,k)=>s+b*clamp((a[m.columns[k]]-mean[m.columns[k]])/m.scale[k],-5,5),0)/.5))));
 rows.form608={through,n:rows.length,known:forms.filter(x=>x.raw!==null).length,training:ms[0].n};
 rows.forEach((h,i)=>Object.assign(h.factors.form608,{through,growth:probabilities[0][i]*100,blend:probabilities[1][i]*100}));
 return rows;
}
const labels608=['本予想','対戦地力補正','展開補正','勾配ブースティング','統合','順位学習','条件別補正','能力変化補正','地力・展開・能力変化の統合'];
function freeze608(rec,data){
 if(!rec.race.date?.startsWith('2027-')||data.form608?.through!==2026||!game515.official(rec)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(rec.game?.postTime||''))return null;
 const f={edition:'F608',through:2026,known:data.form608.known,values:data.map(h=>[+h.number,h.win,h.factors.power603?.prob??h.win,h.factors.pace605?.prob??h.win,h.factors.form608.growth,h.factors.form608.blend])};
 return validForward608({...rec,forward608:f})?f:null
}
function validForward608(h){
 const f=h.forward608;if(f==null)return true;
 if(f.edition!=='F608'||f.through!==2026||!h.race?.date?.startsWith('2027-')||!game515.official(h)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||!Array.isArray(f.values)||!Array.isArray(h.predictions)||f.values.length!==h.predictions.length||f.values.length<5||!Number.isInteger(f.known)||f.known<0||f.known>f.values.length)return false;
 const nums=new Set();
 for(const v of f.values){
  if(!Array.isArray(v)||v.length!==6||!Number.isInteger(v[0])||nums.has(v[0])||!v.slice(1).every(x=>Number.isFinite(x)&&x>=0&&x<=100.000001))return false;
  nums.add(v[0]);const p=h.predictions.find(x=>+x.number===v[0]),q=p?.factors?.form608;
  if(!p||q?.through!==2026)return false;
  const ref=[p.win,p.factors.power603?.prob??p.win,p.factors.pace605?.prob??p.win,q.growth,q.blend];
  if(!ref.every((x,i)=>Number.isFinite(x)&&Math.abs(x-v[i+1])<1e-5))return false
 }
 return [1,2,3,4,5].every(i=>Math.abs(f.values.reduce((s,v)=>s+v[i],0)-100)<1e-4)
}
function first608(){
 const first=new Map();
 for(const h of history){
  if(!h.forward608||!validForward608(h))continue;
  const k=game515.key(h.race),old=first.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(k,h);
 }
 return [...first.values()]
}
const modes608=[0,1,2,7,8],headers608=['方式','戦数','単勝的中率','上位3頭に勝馬','勝率1位の3着内','単勝回収率','Brier*','対数損失'];
function metric608(name,records){
 const a=Array.from({length:7},(_,i)=>records.reduce((s,r)=>s+(r[i]||0),0)),n=a[0];
 return [name,n,...[1,2,3].map(i=>n?pct(100*a[i]/n):'—'),n?pct(a[4]/n):'—',n?(a[5]/n).toFixed(5):'—',n?(a[6]/n).toFixed(5):'—']
}
function scopeNames608(k,scope){
 if(k>=3&&k<=6&&['L','OP'].includes(scope))return ['重賞で学習','重賞＋L','内蔵全区分','近走共通特徴'][k-3];
 return labels608[k]
}
function drawBack608(){
 if(!$('back608').open)return;
 const scope=$('backScope608').value,year=$('backYear608').value;
 const modes=['重賞','L','OP'].includes(scope)?[0,1,2,3,4,5,6,7,8]:modes608;
 const a=fit608.rows.filter(x=>x[1]===scope&&(!year||+year===x[0]));
 $('backSummary608').innerHTML=grid57(headers608,modes.map(k=>metric608(scopeNames608(k,scope),a.filter(x=>x[2]===k).map(x=>x.slice(3)))));
 $('backYears608').innerHTML=grid57(['年度',...headers608],Array.from(new Set(a.map(r=>r[0]))).flatMap(y=>modes608.map(k=>[y,...metric608(scopeNames608(k,scope),a.filter(x=>x[0]===y&&x[2]===k).map(x=>x.slice(3)))])));
 const keys=year==='2026'?'確認期間':year===''?'全検証':null,interval=keys?fit608.intervals.filter(r=>r[0]===keys&&r[1]===scope):[];
 $('backCI608').innerHTML=interval.length?grid57(['候補−本予想','単勝的中率差 95%区間','回収率差 95%区間','対数損失差 95%区間'],interval.map(([_,s,k,ci])=>[labels608[k],ci[0].map(x=>signed608(x,2)).join(' ～ '),ci[3].map(x=>signed608(x,2)).join(' ～ '),ci[5].map(x=>signed608(x,5)).join(' ～ ')])):'<p>この条件・年度では区間を表示しません。</p>';
 $('decision608').innerHTML=grid57(['競走区分','2024〜2025年の対数損失最良','2026年の採用判定'],fit608.decisions.map(([g,k,ok])=>[g,k?labels608[k]:'本予想',ok?'採用条件達成（実戦再確認）':'本予想を維持']));
}
function signed608(x,d=1){return Number.isFinite(x)?(x>=0?'+':'')+x.toFixed(d):'—'}
function forwardMetric608(h,r,k){
 const a=h.forward608.values.slice().sort((x,y)=>y[k]-x[k]||x[0]-y[0]),pick=a[0][0],p=a.find(x=>x[0]===r.winner)[k]/100;
 return [1,+(pick===r.winner),+a.slice(0,3).some(x=>x[0]===r.winner),+r.top3.has(pick),pick===r.winner?r.payout:0,a.reduce((s,x)=>s+(x[k]/100-+(x[0]===r.winner))**2,0),-Math.log(Math.max(1e-15,p))]
}
function drawForward608(){
 if(!$('future608').open)return;
 const scope=$('forwardScope608').value,a=first608().filter(h=>scope60(scope,h.race.grade));let pending=0,excluded=0;
 const done=[];
 for(const h of a){
  const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);
  if(!r){pending++;continue}if(r.excluded){excluded++;continue}done.push({h,r});
 }
 $('futureCount608').textContent='初回固定予想 '+a.length+'戦 ／ 検証済み '+done.length+'戦 ／ 結果待ち '+pending+'戦 ／ 対象外 '+excluded+'戦';
 $('futureReview608').textContent=done.length>=100?'最初の見直し目安の100戦に到達しました。区分別の件数・年度の安定性・高額的中への依存も確認してください。':'100戦は最初の見直しの目安です。あと'+Math.max(0,100-done.length)+'戦（少数の結果でモデルを自動切替しません）。';
 const display=items=>grid57(headers608,modes608.map((m,i)=>metric608(labels608[m],items.map(({h,r})=>forwardMetric608(h,r,i+1)))));
 $('futureBody608').innerHTML=display(done);
 $('futureGroups608').innerHTML=['重賞','L','OP','芝','ダート'].map(k=>'<h4>'+k+'</h4>'+display(done.filter(({h})=>k==='重賞'?h.race.grade.startsWith('G'):h.race.grade===k||h.race.surface===k))).join('');
 // Compare the latest candidate to the baseline using paired per-race differences; no odds.
 if(done.length>=20){
  const base=done.map(({h,r})=>forwardMetric608(h,r,1)),last=done.map(({h,r})=>forwardMetric608(h,r,5));
  const diff=last.map((x,i)=>x[6]-base[i][6]),r=pairedCI608(diff);
  $('futureDelta608').textContent='統合候補−本予想：対数損失差 '+signed608(diff.reduce((a,b)=>a+b,0)/diff.length,5)+' ／ 参考95%区間 '+r.map(x=>signed608(x,5)).join(' ～ ')+'（負が改善）。'
 }else $('futureDelta608').textContent='20戦未満では差の区間推定を保留します。';
}
function pairedCI608(values){
 let s=608,draw=[];for(let j=0;j<1500;j++){let t=0;for(let i=0;i<values.length;i++){s=(Math.imul(1664525,s)+1013904223)>>>0;t+=values[Math.floor(s/4294967296*values.length)]}draw.push(t/values.length)}
 draw.sort((a,b)=>a-b);return [draw[37],draw[1462]]
}
function drawModel608(rows=scores()){
 if(!$('current608').open)return;
 const a=rows.form608;
 $('currentStatus608').textContent=a?'判定可能 '+a.known+' / '+a.n+'頭、候補の学習対象 '+a.training+'戦（'+a.through+'年まで）。':'学習候補の算出条件を満たしていません。';
 $('currentBody608').innerHTML=a?grid57(['馬番・馬名','本予想','能力変化補正','統合候補','近2走 / 比較走','能力変化（参考指数）'],rows.slice().sort((x,y)=>y.win-x.win||x.number-y.number).map(h=>{const f=h.factors.form608;return [h.number+' '+h.name,pct(h.win),pct(f.growth),pct(f.blend),f.recent+' / '+f.older,f.raw===null?'未判定':signed608(f.trend,3)]})):'';
 const m=fit608.models[a?.through||2026][1];
 $('coeff608').innerHTML=grid57(['特徴量','統合候補の係数'],m.columns.map((k,i)=>[featureNames608[k],signed608(m.b[i],4)]));
}
function saved608(h){
 const f=h.forward608;if(!f)return '';
 return fold154('保存時の能力変化・統合候補',grid57(['馬番・馬名',...modes608.map(k=>labels608[k])],f.values.map(x=>[x[0]+' '+(h.predictions.find(p=>+p.number===x[0])?.name||''),...x.slice(1).map(pct)])))
}
// Data audit is intentionally on demand; never modify embedded or user data.
let auditMemo608=null;
function audit608(){
 if(!$('archiveAudit608').open)return;
 if(auditMemo608?.archive===archive60){$('auditBody608').innerHTML=auditMemo608.html;return}
 const r=archive60,years=[...new Set(r.map(x=>x.date.slice(0,4)))].sort().reverse(),key=x=>[x.date,x.course,x.grade,String(x.surface).replace('ダート','ダ')+x.distance].join('|');
 const cal=new Map(),actual=new Map(),seen=new Set();let dup=0,missing=0;
 for(const x of r){const k=x.id||[x.date,x.course,x.raceNumber].join('|');if(seen.has(k))dup++;seen.add(k);if(x.date.startsWith('2026'))actual.set(key(x),(actual.get(key(x))||0)+1)}
 for(const [d,g,n,c,ds] of races60.filter(x=>x[0].startsWith('2026'))){const k=[d,c,isOpen60(g)?g:'G'+g,ds.replace('ダート','ダ')].join('|');cal.set(k,(cal.get(k)||0)+1)}
 let extra=0;for(const [k,v] of cal)missing+=Math.max(0,v-(actual.get(k)||0));for(const [k,v] of actual)extra+=Math.max(0,v-(cal.get(k)||0));
 const quality=rs=>[rs.length,rs.reduce((n,x)=>n+x.runners.length,0),rs.filter(x=>!x.laps).length,rs.filter(x=>!x.payouts?.['単勝']?.some(y=>+y.yen>0)).length,rs.reduce((n,x)=>n+x.runners.filter(y=>!y.name||!y.jockey||!y.age||!y.sex).length,0)];
 const rows=years.flatMap(y=>['重賞','L','OP'].map(g=>[y,g,...quality(r.filter(x=>x.date.startsWith(y)&&(g==='重賞'?x.grade.startsWith('G'):x.grade===g)))]));
 const last=r.at(-1)?.date||'—',plan=races60.filter(x=>x[0].startsWith('2027')),l=plan.filter(x=>isOpen60(x[1]));
 const html='<p><b>内蔵 '+r.length.toLocaleString('ja-JP')+'戦・'+r.reduce((s,x)=>s+x.runners.length,0).toLocaleString('ja-JP')+'頭分。</b> 最終日 '+esc(last)+'。識別子重複 '+dup+'件。</p><p>2026年の内蔵日程 '+[...cal.values()].reduce((s,v)=>s+v,0)+'戦と成績 '+[...actual.values()].reduce((s,v)=>s+v,0)+'戦を開催日・場・格・芝ダ・距離で比較：未収録 '+missing+'戦、日程側にない成績 '+extra+'戦。これは内蔵データ同士の照合であり、外部全成績との完全照合ではありません。</p><p>2027年の収録日程：重賞 '+(plan.length-l.length)+'戦、L・OP '+l.length+'戦（'+esc(l.at(-1)?.[0]||'未収録')+'まで）。格付け申請・夏秋番組は確定時に更新。</p>'+grid57(['年','区分','戦数','登録馬','ラップ欠損戦','単勝欠損戦','基本項目欠損馬'],rows)+'<p>ラップ欠損・出走取消等の欠損は推測で補完しません。集計は内蔵データのみで、利用者の手入力結果・ノートとは独立しています。</p>';
 auditMemo608={archive:archive60,html};$('auditBody608').innerHTML=html
}

const bib608=h=>'<span class="horse-number-bib '+(JRA_FRAME_CLASS[+h.gate]||'frame-none')+'">'+esc(String(h.number))+'</span>';
function drawHighlights608(rows){
 const root=$('highlights608Body');if(!root)return;
 const known=h=>h.factors.dataN+h.factors.older>0;
 const best=(a,fn)=>a.filter(x=>Number.isFinite(fn(x))).sort((x,y)=>fn(y)-fn(x)||x.number-y.number)[0];
 const horse=h=>'<span class="highlightHorse608">'+bib608(h)+'<b>'+esc(h.name)+'</b></span>';
 const card=(label,theme,h,empty='評価材料不足')=>'<div class="highlight608" data-kind="'+theme+'"><b class="highlightLabel608">'+label+'</b><div>'+(h?horse(h):'<span class="quiet610">'+esc(empty)+'</span>')+'</div></div>';
 const ability=best(rows.filter(known),h=>h.abilityScore),fit=best(rows.filter(known),h=>h.factors.experts.suitability);
 const growth=best(rows.filter(h=>h.factors.form608?.raw!=null&&h.factors.form608.confidence>=.12&&h.factors.form608.trend>.08),h=>h.factors.form608.trend);
 const flow=rows.flow155,pace=rows.pace605;
 const k=pace?pace.q.indexOf(Math.max(...pace.q)):flow?flow.prob.indexOf(Math.max(...flow.prob)):-1;
 let paceHorse=null;
 if(flow&&k>=0&&flow.known>=Math.ceil(rows.length*.6)){
  const x=flow.runners.filter(x=>x.runs?.length>0).map(x=>({h:rows.find(h=>+h.number===x.number),d:x.scenario[k]-x.exact})).sort((a,b)=>b.d-a.d||a.h.number-b.h.number)[0];
  if(x&&x.d>=.1)paceHorse=x.h;
 }
 if(!paceHorse&&pace&&k>=0){
  const x=rows.map(h=>({h,p:h.factors.pace605})).filter(x=>x.p?.paceCount?.[k]>=2&&x.p.perf?.[k]>.04).sort((a,b)=>b.p.perf[k]-a.p.perf[k]||a.h.number-b.h.number)[0];
  if(x)paceHorse=x.h;
 }
 const uncertainty=rows.filter(h=>!known(h)).sort((a,b)=>a.number-b.number);
 const warning=uncertainty.length?'<div class="highlight608" data-kind="warning"><b class="highlightLabel608">評価注意</b><div><div class="warnHorses608">'+uncertainty.map(horse).join('')+'</div></div></div>':card('評価注意','warning',null,'該当馬なし');
 root.innerHTML=rows.length?card('能力上位','ability',ability)+
 card('適性上位','fit',fit)+
 card('上昇傾向','growth',growth,'該当馬なし')+
 card('展開注目','pace',paceHorse,'該当馬なし')+warning:'<p>出馬表PDFを取り込むと表示します。</p>';
}
function drawPaceDetail608(rows){
 const flow=rows.flow155,pace=rows.pace605,root=$('paceDetail608Body');
 if(flow){
  const rs=flow.runners.slice().sort((a,b)=>rows.find(h=>h.number===b.number).win-rows.find(h=>h.number===a.number).win||a.number-b.number);
  root.innerHTML='<p>そのペースになった場合の勝率です。3列はそれぞれ別の展開で、同じ馬の合計は100%にはなりません。</p><div class="paceTable608"><div class="paceHeader608"><span>馬番・馬名</span><span>スロー</span><span>平均</span><span>ハイ</span></div>'+rs.map(x=>{const h=rows.find(t=>+t.number===x.number),max=Math.max(...x.scenario);return '<div class="paceLine608"><span>'+bib608(h)+esc(h.name)+'</span>'+x.scenario.map((v,i)=>'<span class="'+(v===max?'max608':'')+'">'+pct(v)+'</span>').join('')+'</div>'}).join('')+'</div>';
 }else if(pace){
  root.innerHTML='<p>同じペースの内蔵競走が2走以上ある場合のみ、過去の成績傾向を表示します。勝率ではありません。</p><div class="paceTable608"><div class="paceHeader608"><span>馬番・馬名</span><span>スロー</span><span>平均</span><span>ハイ</span></div>'+rows.slice().sort((a,b)=>a.number-b.number).map(h=>{const p=h.factors.pace605;return '<div class="paceLine608"><span>'+bib608(h)+esc(h.name)+'</span>'+[0,1,2].map(i=>{const n=p?.paceCount?.[i]||0,v=p?.perf?.[i]||0;return '<span class="'+(n>=2&&v>.04?'max608':'')+'">'+(n<2?'—':v>.04?'良好':v<-.04?'低め':'標準')+(n>=2?'<small>'+n+'走</small>':'')+'</span>'}).join('')+'</div>'}).join('')+'</div>';
 }else root.innerHTML='<p>算出に必要なレース条件・過去走がないため、表示できません。</p>';
}
let userView608=null;
function drawUser608(rows){
 if(userView608===rows)return;userView608=rows;drawRaceInsights607(rows);drawHighlights608(rows);drawTickets610(rows);if($('paceDetail608').open)drawPaceDetail608(rows)
}
function drawTickets610(rows){
 const root=$('ticketPreview610');if(!rows.length){root.textContent='出馬表PDFを取り込むと表示します。';return}
 const best=[...rows].sort((a,b)=>b.win-a.win||a.number-b.number)[0],{pairs,triples}=combos153(rows);
 const combination=(x,sep)=>x?.line.split(sep).map(n=>{const h=rows.find(y=>+y.number===+n);return h?bib608(h):esc(n)}).join('<span class="ticketSep610">'+sep+'</span>')||'—';
 root.innerHTML='<div class="ticketRow610"><b>単勝</b><div>'+bib608(best)+' <strong>'+esc(best.name)+'</strong></div></div><div class="ticketRow610"><b>馬連</b><div>'+combination(pairs[0],'-')+'</div></div><div class="ticketRow610"><b>三連単</b><div>'+combination(triples[0],'→')+'</div></div>';
}
function clock610(){
 const d=new Date(),parts=new Intl.DateTimeFormat('ja-JP',{timeZone:'Asia/Tokyo',year:'numeric',month:'numeric',day:'numeric',weekday:'short',hour:'numeric',minute:'2-digit',hourCycle:'h23'}).formatToParts(d);
 const f=Object.fromEntries(parts.map(x=>[x.type,x.value]));
 const date='今日は'+f.year+'年'+f.month+'月'+f.day+'日('+f.weekday+')です。',time='現在、'+Number(f.hour)+'時'+f.minute+'分です。';
 if($('todayDate610').textContent!==date)$('todayDate610').textContent=date;
 const changed=$('todayTime610').textContent!==time;if(changed)$('todayTime610').textContent=time;return changed;
}
let predictionSaving610=false;
function predictionState610(){
 const r=raceInfo(),imported=!!entryRaceInfo?.fromPdf&&horses.length>0,key=raceKey(r);
 const result=raceResults.find(x=>x.raceKey===key||sameRaceCore(x.race,r));
 const prev515=game515.latest().get(game515.key(r));
 const prev=prev515||history.filter(x=>x.raceKey===key||sameRaceCore(x.race,r)).sort((a,b)=>String(b.recordedAt).localeCompare(a.recordedAt))[0];
 const ready=horses.length>=3&&validateUserPredictionMarks(false);
 const saved=!!prev&&raceKey(prev.race)===key&&String(prev.race.going||'')===String(r.going||'')&&String(prev.race.surface||'')===String(r.surface||'')&&Array.isArray(prev.predictions)&&prev.predictions.length===horses.length&&horses.every(h=>{
  const old=prev.predictions.find(x=>+x.number===+h.number);
  return !!old&&norm(old.name)===norm(h.name)&&(old.userMark||'')===(h.mark||'')&&['gate','sex','age','jockey','weight','bodyWeight','bodyWeightChange','sire609','dam609','damsire609'].every(f=>old[f]===undefined||String(old[f]??'')===String(h[f]??''))&&(!Array.isArray(old.entryPastRuns)||!Array.isArray(h.entryPastRuns)||JSON.stringify(old.entryPastRuns)===JSON.stringify(h.entryPastRuns));
 });
 const locked=!!prev515&&game515.official(prev515)&&Date.now()>=game515.start(r,prev515.game.postTime);
 const preview=entryDraft.length>0;
 const eligible=imported&&ready&&!preview&&!result&&!locked&&!saved&&!predictionSaving610;
 const practice=imported&&Date.now()>=game515.start(r,entryRaceInfo?.postTime||'');
 return {r,key,imported,result,prev,prev515,ready,saved,locked,eligible,practice,preview};
}
function setText610(id,value){const el=$(id);if(el&&el.textContent!==value)el.textContent=value;}
function step608(){
 const root=$('flowStatus608');if(!root)return;
 const q=predictionState610(),preview=q.preview;
 const noteOff=typeof noteHidden700==='function'&&noteHidden700();
 const step=predictionSaving610?3:preview||!q.imported?1:q.result?5:q.locked||q.saved?4:!q.ready?2:3;
 const msg=[
  preview?'出馬表の内容を確認しましょう':'出馬表PDFを取り込みましょう',
  'あなたの予想を入力しましょう',
  predictionSaving610?'予想を保存しています…':q.prev?'変更した予想を固定保存しましょう':'予想を固定保存しましょう',
  'レース終了後に結果を登録しましょう',
  noteOff?'収支を確認しましょう':'収支と競馬記録を確認しましょう'
 ];
 const help=[
  preview?'馬番・馬名とレース情報を確認し、「確認して出走馬を登録」を押してください。':'JRA公式HPの印刷用出馬表をPDFで保存し、取り込み画面で選択します。',
  'AI予想を参考に、◎・○・▲を各1頭、△を最大3頭選びます。',
  predictionSaving610?'保存が終わるまでお待ちください。':(q.prev?'以前の固定予想は履歴に残ります。':'任意の△も確認してください。')+' 下のボタンを1回押すと、AIとあなたの予想を確定します。'+(q.practice?' 締切後は参考対決として記録します。':''),
  q.locked?'発走締切後は、固定保存済みの予想・買い目は変わりません。着順と払戻金を登録してください。':'予想は固定保存済みです。レースが終わったら1〜5着と単勝・馬連・三連単の払戻金を登録します。',
  '結果登録が完了しました。'+(noteOff?'収支を確認しましょう。':'収支を確認し、利用者ノートに記録しましょう。')+'大切な記録を守るため、JSONバックアップも作成してください。'
 ];
 const buttons=[preview?'出馬表の確認・登録へ':'出馬表取り込みへ','自分の予想を入力する',predictionSaving610?'保存中…':q.prev?'変更した予想を固定保存する':'予想を固定保存する','レース結果入力へ','このレースの馬券収支を見る'];
 setText610('stepText608',msg[step-1]);setText610('stepHelp610',help[step-1]);setText610('stepButton608',buttons[step-1]);setText610('stepCounter610',step+' / 5');
 $('stepButton608').dataset.target=['entryImportPanel','userMarks607','fix59','resultEntryPanel','game515'][step-1];
 $('stepButton608').disabled=predictionSaving610&&step===3;
 $('stepBackup616').hidden=step!==5;$('stepNext610').hidden=step!==5;$('stepFinish610').hidden=step!==5;
 const signature=step+'|'+(step===5?'complete':'');
 if(root.dataset.phase610!==signature){
  root.dataset.phase610=signature;root.dataset.step=String(step);
  $('stepPills608').innerHTML=['取込','予想','固定保存','結果','収支'].map((v,i)=>'<span class="'+(i+1<step||step===5?'done608':i+1===step?'active608':'')+'" '+(i+1===step?'aria-current="step"':'')+'>'+(i+1<step||step===5?'✓ ':'')+v+'</span>').join('');
 }
 const button=$('savePredictionBtn');
 button.disabled=!q.eligible;
 for(const select of $('markForm607').querySelectorAll('select'))select.disabled=predictionSaving610||preview||!horses.length;
 $('resetMarksBtn').disabled=predictionSaving610||preview||!horses.some(h=>!!h.mark);
 setText610('savePredictionBtn',predictionSaving610?'保存中…':q.result?'結果登録済み':q.locked?'固定保存済み・締切済み':q.saved?'✓ 固定保存済み':q.prev?'変更した予想を固定保存する':'予想を固定保存する');
 let state=preview?'新しい出馬表の確認・登録を先に行ってください。':q.result?'結果登録済みのレースです。固定予想は変更できません。':q.locked?'発走締切後のため、固定保存済みの予想と買い目は変更できません。':q.saved?'✓ AIと利用者予想は固定保存済みです。':!q.imported?'JRA出馬表PDFを取り込んでください。':!q.ready?'◎・○・▲を各1頭選ぶと固定保存できます。':q.practice?'発走締切後の保存は参考対決です。':q.prev?'変更した印で保存できます。以前の予想は履歴に残ります。':'△は任意です。これでよければ固定保存してください。';
 if(predictionSaving610)state='AIとあなたの予想を保存しています。';
 const settled=!preview&&!predictionSaving610&&(q.saved||q.locked||!!q.result);
 button.hidden=settled;
 if(settled&&$('predictionStatus').classList.contains('ok'))setStatus('predictionStatus','');
 if(q.saved&&!q.locked&&!q.result&&!preview&&!predictionSaving610)state='✓ 予想を固定保存しました。'+(q.prev?.game?'（'+(q.prev.game.official?'年間対決':'参考対決')+'）':'');
 setText610('fixedState610',state);$('fix59').dataset.saved=String(settled);
 $('afterSave610').hidden=preview||!(q.saved||q.locked||q.result)||predictionSaving610;
 setText610('afterSave610',q.result?'このレースの馬券収支を見る':'レース結果入力へ');
}
function currentResult610(){
 if(busy163)return;
 if(focus163&&key163(focus163)!==key163(raceInfo()))route163(raceInfo());
 else jump59('resultEntryPanel');
 const action=$('manualResultStartBtn');if(!action.hidden&&!$('resultActions163').hidden)action.focus({preventScroll:true});
}
function currentGame610(){leagueView515.draw(raceInfo());jump59('raceView515')}
function guideAction610(){
 const step=Number($('flowStatus608').dataset.step);
 if(step===3){jump59('fix59');return savePrediction();}
 if(step===2){editMarks59();return;}
 if(step===4){currentResult610();return;}
 if(step===5){currentGame610();return;}
 jump59(entryDraft.length?'entryPreview':'entryImportPanel');
}
function init608(){
 const selector=$('textSize608');
 let size='normal';try{const saved=localStorage.getItem('grasim_text608');if(['small','normal','large'].includes(saved))size=saved}catch{}
 function apply(v){if(!['small','normal','large'].includes(v))v='normal';document.body.dataset.text608=v;selector.value=v;try{localStorage.setItem('grasim_text608',v)}catch{}requestAnimationFrame(sizeHorseRanking)}
 apply(size);selector.onchange=()=>apply(selector.value);
 $('stepButton608').onclick=guideAction610;$('stepBackup616').onclick=()=>{jump59('backupPanel610');$('exportBtn').focus({preventScroll:true})};$('stepNext610').onclick=()=>jump59('entryImportPanel');$('afterSave610').onclick=()=>predictionState610().result?currentGame610():currentResult610();
 $('paceDetail608').addEventListener('toggle',()=>{if($('paceDetail608').open&&appReady)drawPaceDetail608(scores())});
 $('current608').addEventListener('toggle',()=>{if($('current608').open&&appReady)drawModel608()});
 $('back608').addEventListener('toggle',drawBack608);$('backScope608').onchange=$('backYear608').onchange=drawBack608;
 $('future608').addEventListener('toggle',drawForward608);$('forwardScope608').onchange=drawForward608;
 $('archiveAudit608').addEventListener('toggle',()=>{if(appReady)audit608()});
}

function organize606(){
 const appendix=$('devAppendix606'),current=$('devCurrent606'),metrics=$('devMetrics606'),data=$('devData606'),analysis=$('analysis605');
 const research=$('researchGroup605'),group=research.querySelector('.researchGroupBody605');
 const primary=['conf154','pace605Panel','flow155','power158','why57','ml58Table'];
 const secondary=['power603Panel','win159','research157','new160','new161','new162','odds58Panel'];
 for(const id of primary)current.append($(id));
 for(const id of secondary)group.append($(id));
 current.append(research,$('openNote60'));
 // The combinations forecast is relevant to the race-day workflow, unlike model diagnostics.
 analysis.prepend($('todayClock610'),$('cal156'),$('raceInsights607'),$('highlights608'));$('nav605').after($('digest5151'));current.append($('read153'));$('expertPredictionPanel').after($('bloodPanel609'));$('horseRankingTable').after($('ratingPanel750'));initMarkForm607();
 const v=$('verification59');
 const moved=['forward154','forward162','forward161','forward160','forward159','forward158','forward157','forward155','period59','personalWrap153','future602','future603','future605','back605','back603','hist602','seg602','cal602','test60','bt57'];
 for(const id of moved)metrics.append($(id));
 const stats=v.querySelector('.verification-stats'),table=$('verificationRows').closest('.table-wrap'),cal=$('winCalibration').closest('.two-col');
 $('devActual606').append(stats,table,cal,$('comparisonPanel'));
 // Keep the result-registration status in the user-facing area.
 const tips=[...v.children].filter(e=>e.matches('p.hint,p.lead158,h4.subheading158'));
 for(const e of tips){
  if(e.textContent.startsWith('Brier Score'))$('devActual606').append(e);
  else if(e.textContent.startsWith('競走区分を選ぶと'))e.textContent='競走区分を選ぶと、5人の印の成績を絞り込めます。';
  else if(e.textContent.startsWith('重賞のモデル比較'))e.textContent='固定保存した予想と登録した結果から、5人の的中成績を振り返れます。';
  else if(e.matches('h4.subheading158'))e.remove();
 }
 // Archive search stays normal; internal data audits and export tools move to the appendix.
 data.append($('archivePolicy'),$('audit161'),$('openAudit60').closest('details'));
 for(const id of ['learningExportBtn','runs59'])$('devExports606').append($(id));
 const backup=$('backupGuide'),learn=[...backup.querySelectorAll('.backup-guide-section')].find(x=>x.querySelector('h4')?.textContent.includes('学習用の過去走'));
 if(learn)$('devExportsHelp606').append(learn);
 $('backupPanel610').append(backup);
 current.prepend($('modelPolicyPanel'));current.append($('factorRows').closest('details'));
 // Retain the original IDs and event handlers; no prediction or persistence logic is changed.
 appendix.open=false;current.open=false;metrics.open=false;data.open=false;
}

function initLayout605(){
 const main=document.querySelector('main'),aside=$('side59'),center=$('central59'),grid=center.querySelector('.grid'),header=$('pageTop511'),actions=$('darkModeToggle').parentElement;
 const analysis=$('analysis605'),work=$('work605'),selector=$('device605'),nodes=['conf154','pace605Panel','flow155','power158','read153','why57','power603Panel','ml58Table','win159','research157','new160','new161','new162','odds58Panel'].map($);
 const research=$('researchGroup605'),group=research.querySelector('.researchGroupBody605');
 const secondary=new Set(['power603Panel','win159','research157','new160','new161','new162','odds58Panel']);
 for(const el of nodes)(secondary.has(el.id)?group:analysis).append(el);
 analysis.append(research);
 for(const id of ['resultEntryPanel','game515','verification59','userNotes604','dataManagement','backupPanel610'])work.append($(id));
 center.append($('editor59'));const policy=$('modelPolicyPanel'),backup=$('backupGuide');
 const src=$('src156'),notes=document.createElement('details');notes.id='calInfo605';notes.innerHTML='<summary>収録範囲・注記</summary>';src.before(notes);notes.append(src);
 const originalAction=document.createComment('theme');actions.before(originalAction);
 const support=$('support605');support.hidden=true;aside.prepend($('guide59'));organize606();
 initShell616();
 // Keep all main prediction and race information open. Only ancillary cards fold.
 const guide=$('guide59');let guideOpen=layout616==='wide';
 try{const v=localStorage.getItem('grasim_guide606');if(v)guideOpen=v!=='closed'}catch{}
 guide.open=guideOpen;
 guide.querySelector('summary').addEventListener('click',()=>setTimeout(()=>{try{localStorage.setItem('grasim_guide606',guide.open?'open':'closed')}catch{}},0));
 $('modelPolicyPanel').open=false;$('backupGuide').open=false;
 $('entryImportPanel').open=!entryRaceInfo?.fromPdf;
 $('pace605Panel').open=false;
 $('resultEntryPanel').open=true;expandData512(false);
 const analysisOpen=()=>{if(!appReady)return;refreshAnalysis605();};
 for(const el of nodes)el.addEventListener('toggle',()=>{if(el.open)analysisOpen()});
 $('editor59').addEventListener('toggle',()=>{if($('editor59').open&&appReady)refreshEditor605()});
 $('verification59').addEventListener('toggle',()=>{if($('verification59').open&&appReady)renderVerification()});
 for(const id of ['devAppendix606','devMetrics606','devFuture616','devRecord616','devActual606','devSaved606'])$(id).addEventListener('toggle',()=>{if($(id).open&&appReady&&$('devAppendix606').open)renderVerification()});
 $('devScope606').onchange=()=>{$('verifyScope60').value=$('devScope606').value;renderVerification()};

 $('future605').addEventListener('toggle',drawForward605);$('back605').addEventListener('toggle',drawBack605);
 $('pace605Panel').addEventListener('toggle',()=>{if($('pace605Panel').open&&appReady)drawPace605()});
 $('backupPanel610').addEventListener('toggle',()=>{if($('backupPanel610').open&&appReady)renderBackupInfo()});clock610();setInterval(()=>{if(clock610()&&appReady)step608()},1000);document.addEventListener('visibilitychange',()=>{if(appReady&&!document.hidden)step608()});
 $('top510').onclick=e=>{e.preventDefault();top700()};
}

// Mark changes do not invalidate race probabilities, analysis or result history.
function refreshMarks605(){
 $('resetMarksBtn').disabled=!horses.some(h=>!!h.mark);updateMarks59();renderExpertPanel(scores());
}

function snapshot(){return {app:'GRaSim',version:'8.0.0',dataSchemaVersion:11,entryArchive621,activeEntry621,openArchive60:{version:"2026.12.2",count:opens60.length},resultDrafts:resultDrafts163,userNotes604:structuredClone(noteState604),graded,lastCounts,savedAt:new Date().toISOString(),lastBackupAt,race:raceInfo(),entryRaceInfo,horses,history,raceResults,horseRecords};}
function applySnapshot(d){clearDraft57();if(!d||!Array.isArray(d.horses))throw Error('バックアップ形式が正しくありません');resultDrafts163=d.resultDrafts||[];if(d.userNotes604!==undefined)replaceNoteState604(d.userNotes604);graded=mergeEmbedded(d.graded||[]);lastCounts=d.lastCounts||null;refreshArchive();const r=d.race||{};entryRaceInfo=d.entryRaceInfo||r;$('raceName').value=r.name||'';$('raceDate').value=r.date||'';$('raceNumber').value=r.raceNumber??'';$('grade').value=r.grade??'';$('surface').value=r.surface||'芝';$('course').value=r.course||'東京';$('distance').value=r.distance||2000;$('going').value=r.going??'良';horses=d.horses.map((h,i)=>({id:h.id??i+1,gate:num(h.gate,1),number:num(h.number,i+1),name:String(h.name||'馬'+(i+1)),sex:String(h.sex||''),age:h.age??'',jockey:String(h.jockey||''),...pedigreeFields609(h),weight:h.weight==null?null:num(h.weight),bodyWeight:h.bodyWeight==null?null:num(h.bodyWeight),bodyWeightChange:String(h.bodyWeightChange||''),style:String(h.style||''),reference58:+h.reference58>=1&&+h.reference58<=9999?+h.reference58:null,refTime58:h.refTime58||null,pop:num(h.pop,0),last:num(h.last,0),second:num(h.second,0),third:num(h.third,0),fourth:num(h.fourth,0),margin:h.margin==null?null:num(h.margin),agari:h.agari==null?null:num(h.agari),odds:num(h.odds,0),mark:marks.includes(h.mark)?h.mark:'',pastRuns:Array.isArray(h.pastRuns)?h.pastRuns:[],...(Array.isArray(h.entryPastRuns)?{entryPastRuns:h.entryPastRuns.map(r=>({...r}))}:{})}));
 restoreEntries621(d);history=Array.isArray(d.history)?d.history:[];raceResults=Array.isArray(d.raceResults)?d.raceResults:[];horseRecords=Array.isArray(d.horseRecords)?d.horseRecords:[];lastBackupAt=d.lastBackupAt||null;for(const old of history){if(old.results&&!old.raceKey&&old.race){const k=raceKey(old.race);old.raceKey=k;if(!raceResults.some(x=>x.raceKey===k)){raceResults.push({id:uid(),race:old.race,raceKey:k,recordedAt:old.recordedAt||new Date().toISOString(),source:'legacy-import',results:Object.entries(old.results).map(([number,rank])=>({number:Number(number),rank:Number(rank),name:(old.predictions||[]).find(p=>Number(p.number)===Number(number))?.name||''}))});}}}const gamesByRace=game515.latest();for(const rr of raceResults){delete rr.gameResult;game515.book(rr,gamesByRace)}render();}
let persistedGraded=null,persistedDelta601=null;
async function dbSave(data,resetArchive=false,writeNotes=false){return new Promise((resolve,reject)=>{if(!('indexedDB'in window)){try{const {userNotes604:notes,...rest}=data;localStorage.setItem('jra_gr_sim_v1',JSON.stringify({...rest,graded:browserAddedRaces(data.graded),gradedStorage601:'delta'}));if(writeNotes)localStorage.setItem('grasim_private_notes604',JSON.stringify(notes));resolve();}catch(e){reject(e)}return;}const req=indexedDB.open('JRA_Graded_Simulator',1);req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('state'))db.createObjectStore('state');};req.onerror=()=>reject(req.error);req.onsuccess=()=>{const db=req.result,tx=db.transaction('state','readwrite');const store=tx.objectStore('state'),{graded:source,userNotes604:notes,...main}=data;
 const bundle=!resetArchive&&source===persistedGraded&&persistedDelta601?persistedDelta601:browserAddedRaces(source);
 try{
  if(resetArchive){store.delete('preRestoreBackup')}
  if(resetArchive||bundle!==persistedDelta601)store.put(bundle,'graded5');
  if(writeNotes)store.put(notes,'userNotes604');
  delete main.resultDrafts;store.put(resultDrafts163,'drafts163');  store.put({...main,gradedCount:bundle.length,gradedStorage601:'delta'},'current');
 }catch(e){tx.abort();db.close();reject(e);return}
 tx.oncomplete=()=>{persistedGraded=source;persistedDelta601=bundle;db.close();resolve()};
 tx.onabort=tx.onerror=()=>{db.close();reject(tx.error||Error('保存中断'))};};});}
async function dbLoad(){
 if(!('indexedDB'in window)){const d=JSON.parse(localStorage.getItem('jra_gr_sim_v1')||'null'),n=JSON.parse(localStorage.getItem('grasim_private_notes604')||'null');if(n){validateNoteState604(n);if(d)d.userNotes604=n;else replaceNoteState604(n)}return d;}
 return new Promise((resolve,reject)=>{
  const req=indexedDB.open('JRA_Graded_Simulator',1);
  req.onerror=()=>reject(req.error||Error('保存データを開けません'));
  req.onblocked=()=>reject(Error('別のタブでデータベースが開かれています'));
  req.onupgradeneeded=()=>{const db=req.result;if(!db.objectStoreNames.contains('state'))db.createObjectStore('state')};
  req.onsuccess=()=>{
   const db=req.result,tx=db.transaction('state','readonly'),store=tx.objectStore('state');
   const get=store.get('current'),extra=store.get('graded5'),drafts=store.get('drafts163'),notes=store.get('userNotes604');
   tx.oncomplete=()=>{
    draftDb163=db;db.onversionchange=()=>{db.close();draftDb163=null};
    try{
     const d=get.result||null;if(d&&drafts.result)d.resultDrafts=drafts.result;if(notes.result){validateNoteState604(notes.result);if(d)d.userNotes604=notes.result;else replaceNoteState604(notes.result)}
     if(d&&d.gradedCount!==undefined){
      if(!Array.isArray(extra.result)||extra.result.length!==d.gradedCount)throw Error('保存済み重賞の件数が一致しません');
      d.graded=extra.result;if(d.gradedStorage601==='delta')persistedDelta601=extra.result;
     }
     resolve(d);
    }catch(e){reject(e)}
   };
   tx.onabort=()=>{db.close();reject(tx.error||Error('保存データを読み取れません'))};
  };
 });
}
async function dbSaveArchive(data){if(!('indexedDB'in window))throw Error('IndexedDBが利用できないため、自動退避を作成できません。');return new Promise((resolve,reject)=>{const req=indexedDB.open('JRA_Graded_Simulator',1);req.onerror=()=>reject(req.error||Error('DBを開けません'));req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains('state'))req.result.createObjectStore('state')};req.onsuccess=()=>{const db=req.result;const tx=db.transaction('state','readwrite');tx.objectStore('state').put(data,'preRestoreBackup');tx.oncomplete=()=>{db.close();resolve(true)};tx.onerror=()=>{const e=tx.error;db.close();reject(e||Error('自動退避に失敗しました'))};};});}
async function dbLoadArchive(){if(!('indexedDB'in window))return null;return new Promise((resolve,reject)=>{const req=indexedDB.open('JRA_Graded_Simulator',1);req.onerror=()=>reject(req.error||Error('DBを開けません'));req.onsuccess=()=>{const db=req.result,tx=db.transaction('state','readonly'),q=tx.objectStore('state').get('preRestoreBackup');q.onsuccess=()=>resolve(q.result||null);q.onerror=()=>reject(q.error||Error('退避データを読み取れません'));tx.oncomplete=()=>db.close();};});}
function renderBackupInfo(){const el=$('backupSummary');if(!el)return;const archive=archiveIndex621();refreshRaceArchive621(archive);const raceSet=new Set(archive.map(x=>x.key));const runners=new Set();for(const e of entryArchive621)for(const p of e.horses)runners.add(raceArchiveKey621(e.race)+':'+p.number);for(const h of history)for(const p of h.predictions||[])runners.add(`${raceArchiveKey621(h.race)||h.raceKey||raceKey(h.race||{})}:${p.number}`);for(const r of raceResults)for(const p of r.results||[])runners.add(`${raceArchiveKey621(r.race)||r.raceKey||raceKey(r.race||{})}:${p.number}`);el.innerHTML=`<strong>最終バックアップ：</strong>${lastBackupAt?new Date(lastBackupAt).toLocaleString('ja-JP'):'まだ作成されていません'}${lastCounts?"<br>前回の書き出し　"+esc(String(lastCounts)):""}<br><strong>現在の保存データ：</strong>登録レース ${raceSet.size}件 ／ 出馬表履歴 ${entryArchive621.length}件 ／ 出走馬記録 ${runners.size}件 ／ 予想履歴 ${history.length}件 ／ 結果 ${raceResults.length}件 ／ 結果下書き ${resultDrafts163.length}件 ／ 馬マスター ${horseRecords.length}件 ／ 利用者ノート ${noteState604.days.length}日 ／ 重賞 ${graded.length}件 ／ L・OP ${opens60.length}件<br><small>JSON復元は利用者データと追加・修正した重賞を置き換えます。利用者ノートを含むJSONではノートも置き換え、旧形式ではノートを保持します。内蔵の重賞は不足分を自動補完し、L・OPの過去成績はアプリの内蔵データから読み込みます。</small>`;}
async function save(){try{await dbSave(snapshot());return true;}catch(e){setStatus('entryStatus','保存できませんでした：'+e.message,'err');return false;}}
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
async function savePrediction(){
 if(predictionSaving610)return false;
 const q=predictionState610(),info=q.r,key=q.key,prev515=q.prev515;
 if(!q.eligible){step608();return false;}
 predictionSaving610=true;setStatus('predictionStatus','保存しています…');step608();
 let record=null,committed=false;
 try{
  const data=scores(),fourParty=generateExpertPredictions(data);record={id:uid(),race:info,raceKey:key,recordedAt:new Date().toISOString(),modelVersion:predictionMode58(info.date)+(data.blood613?.applied?' ＋血統系統補正 B613':''),archiveVersion:embeddedMeta?.version,archiveCutoff:info.date,recent601:data.recent601||null,recent602:data.recent602||null,openArchiveVersion601:isOpen60(info.grade)?'2026.12.2':null,fourParty,lab162:data.lab162||null,lab161:data.lab161||null,lab160:data.lab160||null,lab159:data.lab159||null,lab158:data.lab158||null,lab157:data.lab157||null,flow155:data.flow155||null,lab154:bundle154(data),topLines153:keepTop153(data),predictions:data.map(h=>({number:h.number,name:h.name,gate:h.gate,sex:h.sex,age:h.age,jockey:h.jockey,...pedigreeFields609(horses.find(x=>+x.number===+h.number)),weight:h.weight,bodyWeight:h.bodyWeight,bodyWeightChange:h.bodyWeightChange,style:h.style,win:h.win,place:h.place,abilityScore:h.abilityScore,finalScore:h.finalScore,pastRuns:h.pastRuns||[],...(Array.isArray(h.entryPastRuns)?{entryPastRuns:h.entryPastRuns}:{}),reference58:h.reference58??null,refTime58:h.refTime58||null,factors:h.factors,userMark:h.mark||'',expertMarks:{upside:fourParty.experts.upside.marks[String(h.number)]||'',ability:fourParty.experts.ability.marks[String(h.number)]||'',suitability:fourParty.experts.suitability.marks[String(h.number)]||'',pace:fourParty.experts.pace.marks[String(h.number)]||''}}))};record.entryArchiveId621=entryLink621(info);record.game=game515.freeze(record,entryRaceInfo);record.forward602=freeze602(record,data);record.forward603=freeze603(record,data);record.forward605=freeze605(record,data);record.forward608=freeze608(record,data);record.pdfPedigree609=!!entryRaceInfo?.fromPdf&&sameRaceCore(info,entryRaceInfo);record.forward609=freeze609(record,data);record.forward612=freeze612(record,data);record.forward613=freeze613(record,data);record.forward614=freeze614(record,data);record.forward615=freeze615(record,data);record.forward701=typeof freeze701==='function'?freeze701(record,data):null;record.forward730=typeof freeze730==='function'?freeze730(record,data):null;record.forward740=typeof freeze740==='function'?freeze740(record,data):null;record.forward760=typeof freeze760==='function'?freeze760(record,data):null;record.forward770=typeof freeze770==='function'?freeze770(record):null;record.forward780=typeof freeze780==='function'?freeze780(record):null;record.forward790=freeze790(record);record.forward800=typeof freeze800==='function'?freeze800(record):null;
  if(prev515&&game515.official(prev515)&&!game515.official(record)){setStatus('predictionStatus','締切または参加条件を確認できないため、保存済みの年間対決を維持しました。','err');return false;}
  history.push(structuredClone(record));
  if(!await save()){
   history=history.filter(x=>x.id!==record.id);
   if(raceKey(raceInfo())===key)setStatus('predictionStatus','保存できませんでした。空き容量を確認して、もう一度押してください。','err');
   return false;
  }
  committed=true;
  if(raceKey(raceInfo())===key)setStatus('predictionStatus','');
  renderVerification();leagueView515.draw(info);renderBackupInfo();return true;
 }catch(err){
  if(record&&!committed)history=history.filter(x=>x.id!==record.id);
  if(raceKey(raceInfo())===key)setStatus('predictionStatus',committed?'予想は保存済みです。表示を更新するには再読み込みしてください。':'保存処理に失敗しました。もう一度お試しください。','err');
  return committed;
 }finally{predictionSaving610=false;step608();}
}
function evaluate(pred,res){
 const map=new Map(res.results.map(x=>[Number(x.number),x])),ps=pred.predictions||[],winners=res.results.filter(x=>Number(x.rank)===1),winner=winners[0]||null;
 const topKnown=[1,2,3].every(k=>res.results.some(x=>+x.rank===k)||res.results.filter(x=>+x.rank>0&&+x.rank<k).length>=k),allObserved=ps.length>0&&topKnown&&res.results.every(x=>ps.some(p=>+p.number===+x.number&&(!x.name||!p.name||norm(x.name)===norm(p.name))));
 if(allObserved)for(const p of ps)if(!map.has(+p.number))map.set(+p.number,{rank:null,status:'圏外'});
 const active=ps.filter(p=>!/取消|除外/.test(map.get(+p.number)?.status||''));const bW=winners.length&&allObserved?active.reduce((sum,p)=>sum+Math.pow(Number(p.win||0)/100-(Number(map.get(Number(p.number)).rank)===1?1:0),2),0)/Math.max(1,active.length):null;
 const observed=active.filter(p=>map.has(Number(p.number))),bP=allObserved&&observed.length?observed.reduce((sum,p)=>sum+Math.pow(Number(p.place||0)/100-((Number(map.get(Number(p.number)).rank)>0&&Number(map.get(Number(p.number)).rank)<=3)?1:0),2),0)/observed.length:null;
 const top=[...ps].sort((a,b)=>b.win-a.win||a.number-b.number)[0],top3=[...ps].sort((a,b)=>b.place-a.place||a.number-b.number).slice(0,3).filter(x=>active.includes(x));
 const hit=!!(top&&winners.some(w=>Number(top.number)===Number(w.number))),placeTested=top3.filter(p=>map.has(Number(p.number))).length,placeHits=top3.filter(p=>map.has(Number(p.number))&&(Number(map.get(Number(p.number)).rank)>0&&Number(map.get(Number(p.number)).rank)<=3)).length;
 const topWinner=top?map.get(Number(top.number)):null,firstKnownPayout=Number(winners.find(w=>Number(w.winPayout)>0)?.winPayout||0),winPayout=hit?Number(topWinner?.winPayout||0):firstKnownPayout;return {bW,bP,top,winner,winnerNames:winners.map(w=>w.name).filter(Boolean).join('・'),hit,placeHits,placeTested,allObserved,winPayout:winPayout>0&&!/取消|除外/.test(topWinner?.status||'')?winPayout:null};
}
$('verifyScope60').onchange=renderVerification;
function renderVerification(){
 step608();leagueView515.draw();const dev=$('devAppendix606').open;
 if(!$('verification59').open&&!dev)return;
 $('devScope606').value=$('verifyScope60').value;
 if(dev){personal153();live154();drawForward602();drawForward603();drawForward605();drawForward608();drawForward609();drawForward612();drawFuture613();drawFuture614();drawFuture615();if(typeof drawFuture701==='function')drawFuture701();if(typeof drawFuture730==='function')drawFuture730();if(typeof drawQuality740==='function')drawQuality740();if(typeof drawFuture760==='function')drawFuture760();if(typeof drawFuture770==='function')drawFuture770();if(typeof drawFuture780==='function')drawFuture780();if(typeof drawFuture790==='function')drawFuture790();if(typeof drawFuture791==='function')drawFuture791();if(typeof drawFuture800==='function')drawFuture800();if(typeof drawCurrent780==='function')drawCurrent780();if(typeof drawCurrent790==='function')drawCurrent790();if(typeof refresh710==='function')refresh710();}

 const latestByModelRace=new Map();for(const h of history){const k=(h.raceKey||raceKey(h.race||{})),old=latestByModelRace.get(k);if(!old||String(h.recordedAt)>String(old.recordedAt))latestByModelRace.set(k,h);}
 const matched=[];for(const h of latestByModelRace.values()){if(!scope60($('verifyScope60').value,h.race?.grade))continue;const rr=raceResults.find(r=>r.raceKey===h.raceKey);if(rr){const ev=evaluate(h,rr);if(ev.allObserved)matched.push({h,rr,ev})};}
 const n=matched.length;$('metricRaces').textContent=n;const testedTop=matched.filter(x=>!x.rr.results.some(y=>+y.number===+x.ev.top?.number&&/取消|除外/.test(y.status||'')));const hit=testedTop.length?testedTop.filter(x=>x.ev.hit).length/testedTop.length*100:null;$('metricWinHit').nextElementSibling.textContent=testedTop.length+'レース（勝率1位の取消・除外を除く）';$('metricWinHit').textContent=hit===null?'—':pct(hit);
 const bw=matched.filter(x=>x.ev.bW!==null),bp=matched.filter(x=>x.ev.bP!==null);$('metricBrier').textContent=bw.length?fmt(bw.reduce((s,x)=>s+x.ev.bW,0)/bw.length,4):'—';$('metricPlaceBrier').textContent=bp.length?fmt(bp.reduce((s,x)=>s+x.ev.bP,0)/bp.length,4):'—';
 const roiRows=matched.filter(x=>x.ev.winPayout!==null),roiStake=roiRows.length*100,roiReturn=roiRows.reduce((sum,x)=>sum+(x.ev.hit?x.ev.winPayout:0),0),roi=roiStake?roiReturn/roiStake*100:null;$('metricROI').textContent=roi===null?'—':pct(roi);$('metricROIN').textContent=`${roiRows.length}レース・各100円固定（払戻取得済み）`;
 $('verificationRows').innerHTML=matched.slice().reverse().map(x=>`<tr><td>${esc((x.h.race?.name||'レース')+' '+(x.h.race?.grade||''))}</td><td>${new Date(x.h.recordedAt).toLocaleString('ja-JP')}</td><td>${esc(x.ev.top?.name||'—')}</td><td>${esc(x.ev.winnerNames||x.ev.winner?.name||'—')}</td><td>${!testedTop.includes(x)?'対象外':x.ev.hit?'的中':'不的中'}</td><td>${x.ev.placeHits}/${x.ev.placeTested}頭</td><td>${x.ev.winPayout===null?'—':x.ev.hit?pct(x.ev.winPayout):'0.0%'}</td><td>${x.ev.bW===null?'—':fmt(x.ev.bW,4)}</td><td>${x.ev.bP===null?'—':fmt(x.ev.bP,4)}</td></tr>`).join('')||'<tr><td colspan="9" class="empty">予想を固定保存し、同じレースの確定結果を登録すると検証結果が表示されます。</td></tr>';
 const groups59=[['2027年以降',testedTop.filter(x=>x.h.race.date>='2027')],['2026年まで',testedTop.filter(x=>knownRaceDate(x.h.race.date)&&x.h.race.date<'2027')]];
 $('period59').hidden=!testedTop.length;
 $('timing59').innerHTML=grid57(['開催期間','レース','的中','勝率1位の的中率','単勝回収率','払戻件数'],groups59.map(([name,list])=>{
 const paid=list.filter(x=>x.ev.winPayout!==null),hits=list.filter(x=>x.ev.hit).length;
 return [name,list.length,hits,percent57(hits,list.length),percent57(sum57(paid.map(x=>x.ev.hit?x.ev.winPayout:0)),100*paid.length),paid.length]}));
 const calibration=(kind,bounds)=>{const bins=bounds.slice(0,-1).map((lo,i)=>({lo,hi:bounds[i+1],n:0,pred:0,actual:0}));for(const x of matched){if(!x.h.predictions?.some(p=>p.factors?.ml||p.factors?.open60)||!x.ev.allObserved)continue;const map=new Map(x.rr.results.map(r=>[Number(r.number),r]));for(const p of x.h.predictions||[]){const r=map.get(Number(p.number))||{rank:null};if(/取消|除外/.test(r.status||''))continue;const value=Number(p[kind]||0),bin=bins.find((b,i)=>value>=b.lo&&(value<b.hi||(i===bins.length-1&&value<=b.hi)));if(!bin)continue;bin.n++;bin.pred+=value;bin.actual+=(kind==='win'?Number(r.rank)===1:(Number(r.rank)>0&&Number(r.rank)<=3))?100:0;}}return `<div class="table-wrap small-table"><table style="min-width:360px"><thead><tr><th>予想範囲</th><th>件数</th><th>平均予想</th><th>実績率</th><th>差</th></tr></thead><tbody>${bins.map(b=>{const avg=b.n?b.pred/b.n:0,actual=b.n?b.actual/b.n:0;return `<tr><td>${b.lo}–${b.hi}%</td><td>${b.n}</td><td>${b.n?pct(avg):'—'}</td><td>${b.n?pct(actual):'—'}</td><td>${b.n?`${actual-avg>0?'+':''}${fmt(actual-avg,1)}pt`:'—'}</td></tr>`}).join('')}</tbody></table></div>`;};
 $('winCalibration').innerHTML=calibration('win',[0,5,10,15,20,30,50,100]);$('placeCalibration').innerHTML=calibration('place',[0,20,40,60,80,100]);renderFourPartyStats(matched);
 const latest=matched.slice().sort((a,b)=>String(b.rr.recordedAt).localeCompare(String(a.rr.recordedAt)))[0];if(!latest){$('comparisonPanel').innerHTML='';return;}
 const actual=new Map(latest.rr.results.map(x=>[Number(x.number),x])),ps=[...(latest.h.predictions||[])].sort((a,b)=>b.win-a.win);
 $('comparisonPanel').innerHTML=`<h3 style="font-size:13px;margin:0 0 7px">🔍 直近の馬別比較：${esc(latest.h.race.name)} <span class="pill">${ps.length}頭</span></h3><div class="table-wrap"><table style="min-width:700px"><thead><tr><th>予想順位</th><th>馬番</th><th>馬名</th><th>予想勝率</th><th>予想複勝率</th><th>能力</th><th>実着順</th><th>結果</th></tr></thead><tbody>${ps.map((p,i)=>{const r=actual.get(Number(p.number));return `<tr><td>${i+1}</td><td>${p.number}</td><td class="horse">${esc(p.name)}</td><td>${pct(p.win)}</td><td>${pct(p.place)}</td><td>${fmt(p.abilityScore,1)}</td><td>${r?.rank??'—'}</td><td>${r?(Number(r.rank)===1?'1着':Number(r.rank)>0&&Number(r.rank)<=3?'複勝圏':r.status||'圏外'):'圏外'}</td></tr>`}).join('')}</tbody></table></div>`;
}
// Only one snapshot per field. Keep outcome labels separate from pre-race inputs.
function trainingRows59(){
 const latest=new Map();
 for(const h of history){
  if(!knownRaceDate(h.race?.date)||!h.race.name||!h.predictions?.length)continue;
  const key=raceKey(h.race);
  if(!latest.has(key)||latest.get(key).recordedAt<h.recordedAt)latest.set(key,h);
 }
 const rows=[];
 const cutoff157=[...latest.values()].map(h=>h.race.date).sort().at(-1);
 const runIndex157=cutoff157?liveIndex57(cutoff157,isOpen60(raceInfo().grade)):null;
 for(const [key,h] of latest){
  const result=raceResults.find(x=>x.raceKey===key);
  const seen=new Set();
  for(const p of h.predictions){
   if(!Array.isArray(p.entryPastRuns)||seen.has(p.number))continue;
   seen.add(p.number);
   const dates=new Set(),runs=[];
   for(const x of usable157(p,h.race,runIndex157)){
    if(!knownRaceDate(x.date)||x.date>=h.race.date||dates.has(x.date)||!(x.rank>0&&x.rank<=18))continue;
    dates.add(x.date);
    const {date,course,raceName,distance,going,surface,rank,fieldSize,weight,margin,pass,agari,time,jockey,entrySlot}=x;
    runs.push({date,course,raceName,distance,going,surface,rank,fieldSize,weight,margin,pass,agari,time,jockey,entrySlot});
   }
   const outcome=result?.results.find(a=>+a.number===+p.number&&norm(a.name)===norm(p.name));
   const {number,gate,name,sex,age,jockey,weight}=p;
   rows.push({raceKey:key,race:h.race,saved:h.recordedAt,source:'entryPDF',horse:{number,gate,name,sex,age,jockey,weight,...pedigreeFields609(p)},runs,omitted:p.entryPastRuns.length-runs.length,outcome:outcome?{rank:outcome.rank||null,status:outcome.status||''}:null});
  }
 }
 return rows;
}
$('runs59').onclick=()=>{
 const rows=trainingRows59();
 if(!rows.length){alert('PDFから取り込んだ実際のレースで予想を固定保存すると出力できます。');return}
 download('GRaSim_runs_'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify(training154(rows)),'application/json');
};
function exportLearningCsv(){const rows=[['race_date','race_name','grade','course','distance','surface','going','model_version','horse_number','horse_name','sex','age','jockey','weight','style','ability_score','win_probability','place_probability','finish_rank','is_winner','is_top3','result_jockey','result_weight','result_time','result_margin','result_agari','result_pass','result_body_weight','expert_A','expert_B','expert_C','expert_D','user_mark','graded_runs','graded_older_runs','ability_long_weight','expert_version','ml_train_end','reference_odds','odds_recorded_at']];for(const h of history){const rr=raceResults.find(r=>r.raceKey===h.raceKey);if(!rr)continue;const map=new Map(rr.results.map(x=>[Number(x.number),x]));for(const p of h.predictions||[]){const r=map.get(Number(p.number));rows.push([h.race.date,h.race.name,h.race.grade,h.race.course,h.race.distance,h.race.surface,h.race.going,h.modelVersion,p.number,p.name,p.sex,p.age,p.jockey,p.weight,p.style,p.abilityScore,p.win,p.place,r?.rank??'',/取消|除外/.test(r?.status||'')?'':r?.rank===1?1:0,/取消|除外/.test(r?.status||'')?'':(r?.rank||999)<=3?1:0,r?.jockey||'',r?.weight??'',r?.time||'',r?.margin||'',r?.agari??'',r?.pass||'',r?.bodyWeight||'',...panelists.map(([k])=>p.expertMarks?.[k]??h.fourParty?.experts?.[k]?.marks?.[p.number]??'未実施'),p.userMark||'',p.factors?.keys?.length??'',p.factors?.older??'',p.factors?.weights?.[0]??'',h.fourParty?.version||'',p.factors?.ml?.through??'',p.reference58??'',p.refTime58??'']);}}if(rows.length===1){alert('予想と結果が紐付いた検証データがまだありません。');return;}const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');download('GRaSim_learning_dataset_'+new Date().toISOString().slice(0,10)+'.csv','\uFEFF'+csv,'text/csv;charset=utf-8');}
$('sampleBtn').onclick=()=>{if(confirm('現在の編集内容をサンプルデータに戻しますか？（保存済みの予想履歴・結果は保持されます）')){seed();save()}};$('saveBtn').onclick=()=>save().then(ok=>alert(ok?'出馬表・予想・登録済みの結果をこのブラウザに保存しました。':'保存できませんでした。JSONバックアップを作成してください。'));$('exportBtn').onclick=async()=>{await flushNote604();lastBackupAt=new Date().toISOString();lastCounts=counts();const data=snapshot();data.lastBackupAt=lastBackupAt;download('GRaSim_backup_'+new Date().toISOString().slice(0,10)+'.json',JSON.stringify({...data,openRaces:opens60}),'application/json');await save();renderBackupInfo();};$('learningExportBtn').onclick=exportLearningCsv;$('restoreFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const d=JSON.parse(await f.text());if(!d||d.app!=='GRaSim'||!Array.isArray(d.horses)||!Array.isArray(d.history)||!Array.isArray(d.raceResults))throw Error('GRaSimの完全なバックアップ形式ではありません');checkBackup(d);if(!confirm(`バックアップを復元します。L・OPの内蔵記録は維持し、重賞は${graded.length}件から${mergeEmbedded(d.graded||[]).length}件になります（内蔵データを自動補完）。現在の出走馬${horses.length}頭・出馬表履歴${entryArchive621.length}件・予想履歴${history.length}件・結果${raceResults.length}件・結果下書き${resultDrafts163.length}件は置き換わります。復元する出馬表履歴は${d.entryArchive621?.length??'旧形式（現在の出馬表のみ移行）'}、下書きは${d.resultDrafts?.length||0}件です。利用者ノートは${d.userNotes604!==undefined?noteState604.days.length+'日 → '+d.userNotes604.days.length+'日（置き換え）':'旧形式のため現在の記録を保持'}。復元前に現在データをアプリ内へ自動退避し、JSONファイルもダウンロードします。続行しますか？`))return;await flushNote604();const safety=snapshot();safety.preRestoreCreatedAt=new Date().toISOString();await dbSaveArchive(safety);download('GRaSim_pre_restore_'+new Date().toISOString().replace(/[:.]/g,'-')+'.json',JSON.stringify(safety,null,2),'application/json');await installBackup(d,safety);render();renderVerification();alert('復元しました。復元直前のデータはアプリ内にも退避済みです。データ管理欄の「復元前バックアップから戻す」で復旧できます。');}catch(err){alert('復元に失敗しました：'+err.message)}finally{e.target.value=''}};$('restoreSafetyBtn').onclick=async()=>{if(!confirm('復元前に自動退避したデータで、現在の登録レース履歴・予想・結果と利用者ノート（含まれている場合）を置き換えます。実行前に現在データも自動退避します。続行しますか？'))return;try{const archived=await dbLoadArchive();if(!archived)throw Error('復元前バックアップが見つかりません');checkBackup(archived);await flushNote604();const current=snapshot();current.preRestoreCreatedAt=new Date().toISOString();await dbSaveArchive(current);await installBackup(archived,current);render();renderVerification();alert('復元前バックアップから復旧しました。');}catch(err){alert('復旧に失敗しました：'+err.message)}};$('clearBtn').onclick=async()=>{
 if(!confirm('保存済みの登録レースの出馬表履歴・予想履歴・現在の出馬表・結果・下書き・追加重賞・復元前の自動退避を削除します。利用者ノートは削除しません（各ノートから個別に削除できます）。内蔵レース'+archive60.length.toLocaleString()+'件は残ります。必要なデータはJSONバックアップしてから実行してください。削除しますか？'))return;
 const main=document.querySelector('main'),old=snapshot();
 main.inert=true;
 try{
  applySnapshot({app:'GRaSim',horses:[],history:[],raceResults:[],horseRecords:[],graded:[],race:{}});
  await dbSave(snapshot(),true);
  if('indexedDB'in window){try{localStorage.removeItem('jra_gr_sim_v1')}catch(e){}}
  refreshArchive();render();setStatus('entryStatus','予想・結果の利用者データを削除しました。内蔵レースと利用者ノートは保持されています。','ok');
 }catch(e){
  applySnapshot(old);setStatus('entryStatus','削除に失敗しました：'+e.message,'err');alert('削除できませんでした：'+e.message);
 }finally{main.inert=false}
};
$('resetMarksBtn').onclick=async()=>{
 if(!horses.some(h=>!!h.mark)||!confirm('今回のレースの利用者予想をすべてリセットしますか？ 固定保存済みの予想と専門家の印は保持されます。'))return;
 horses.forEach(h=>{h.mark=''});setStatus('predictionStatus','');refreshMarks605();
 const ok=await save();
 setStatus('markResetStatus',ok?'利用者予想をリセットしました。':'画面上の印をリセットしました。保存できなかったためJSONバックアップを取得してください。',ok?'ok':'err');
};
function expandData512(open){
 $('dataBody512').hidden=!open;
 $('toggleData512').setAttribute('aria-expanded',String(open));
}
$('toggleData512').onclick=()=>expandData512($('dataBody512').hidden);
function jump59(target){
 if(target==='pageTop511'){top700();return}
 if(target==='userNotes604'&&typeof noteHidden700==='function'&&noteHidden700())target='mobileSettings700';
 if(target==='dataManagement')expandData512(true);
 const box=$(target);if(!box)return;revealView616(box);
 for(let p=box;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 scrollTarget750(box);
 const focus=target==='dataManagement'?$('toggleData512'):box.querySelector('summary,h2,h3')||box;if(focus.tagName!=='BUTTON')focus.tabIndex=-1;focus.focus({preventScroll:true});
}
const small59=matchMedia('(max-width: 1000px), (pointer: coarse)');
function japanDay156(){return new Date(Date.now()+32400000).toISOString().slice(0,10)}
$('btYear60').onchange=$('btType60').onchange=compare60;compare60();
function calendar156(){
 const root=$('cal156'),yr=$('yr156'),mo=$('mo156'),first=+races60[0][0].slice(0,4),last=+races60.at(-1)[0].slice(0,4);
 const pad=x=>String(x).padStart(2,'0');
 let day='',view='',annualYear=0;
 const index={};
 for(const r of races60)(index[r[0].slice(0,7)]??=[]).push(r);
 root.open=false;
 const gradePending=['根岸S','オーシャンS','キーンランドC','みやこS','武蔵野S'];
 const stamp=d=>Number(d.slice(8))+'('+'日月火水木金土'[new Date(d+'T00:00:00Z').getUTCDay()]+')';
 const label156=g=>isOpen60(g)?'<span class="grade156 type'+g+'">'+g+'</span>':'<span class="grade156 g'+('ⅠⅡⅢ'.indexOf(g)+1)+'">G'+g+'</span>';
 const line=r=>{
  const [d,g,n,c,dist]=r,flag=d.startsWith('2027')&&gradePending.includes(n);
  return '<li'+(d===day?' aria-current="date"':'')+'><time datetime="'+d+'">'+stamp(d)+'</time>'+label156(g)+'<span>'+esc(n)+(flag?'※':'')+(g==='Ⅰ'?' <span class="trophy610" aria-hidden="true">🏆</span>':'')+'</span><small>'+esc(c)+' '+esc(dist)+'m</small></li>';
 };
 const accepts=r=>scope60($('calScope60').value,isOpen60(r[1])?r[1]:'G'+r[1]);
 const showMonth=k=>'<ol>'+(index[k]||[]).filter(accepts).map(line).join('')+'</ol>';
 function annual(){
  if(!$('year156').open)return;
  const year=+yr.value;if(year===annualYear)return;annualYear=year;
  $('all156').innerHTML=Array.from({length:12},(_,i)=>{const k=year+'-'+pad(i+1);return '<h5>'+(i+1)+'月</h5>'+showMonth(k)}).join('');
 }
 function show(key){
  view=key;const y=+key.slice(0,4),m=+key.slice(5),today=day.slice(0,7),a=(index[key]||[]).filter(accepts),all=races60.filter(r=>accepts(r)&&r[0].startsWith(String(y)));
  yr.innerHTML=Array.from({length:Math.max(last,y,+day.slice(0,4))-first+1},(_,i)=>'<option value="'+(first+i)+'">'+(first+i)+'年</option>').join('');
  if(y<first)yr.add(new Option(y+'年',y));
  yr.value=y;mo.value=m;
  $('prev156').disabled=key<=first+'-01';$('next156').disabled=key>=Math.max(last,+day.slice(0,4))+'-12';
  $('now156').textContent=y+'年'+m+'月　'+(a.length?a.length+'戦':index[key]?'該当なし':'未収録')+(a.some(t=>t[0]===day)?'　🔸本日開催':'');
  const notify=$('renew156'),need=(key>=last+'-12'||today>=last+'-12');
  notify.hidden=!need;
  const target=Math.max(last+1,+day.slice(0,4)+Number(day.slice(5,7)==='12'),y+Number(m===12));
  notify.textContent=need?target+'年の開催日程を追加するため、年末にGRaSimの更新を依頼してください。':'';
  $('line156').innerHTML=a.length?showMonth(key):index[key]?'<p>この月の収録分に該当するレースはありません。</p>':'<p>この月の日程は未収録です。JRA公式HPでご確認ください。</p>';
  const annualBox=$('year156');annualBox.hidden=!all.length;annualBox.open=false;annualYear=0;$('all156').innerHTML='';
  annualBox.querySelector('summary').textContent=y+'年の収録一覧　'+all.length+'戦';
  const link=y===2026?'https://www.jra.go.jp/datafile/seiseki/replay/2026/jyusyo.html':y===2027?'https://www.jra.go.jp/keiba/program/2027/':'https://www.jra.go.jp/datafile/seiseki/replay/jyusyo.html';
  $('src156').innerHTML=(all.length?'<div>'+['Ⅰ','Ⅱ','Ⅲ','L','OP'].filter(g=>all.some(t=>t[1]===g)).map(g=>label156(g)+' '+all.filter(t=>t[1]===g).length+'戦').join('　')+'（収録分）</div>':'')+
  (y===2027?'<p>※ GⅡ昇格申請中の5戦はGⅢで掲載。11月29日のキャピタルSはGⅢ申請中のため件数に含めていません。<a href="https://www.jra.go.jp/news/202611/111701.html" target="_blank" rel="noopener noreferrer">申請状況 ↗</a></p>':'')+
  '<p>'+(y===2027?'L・OPは5月30日まで収録。6月以降のL・OPは日程追加待ちです。':'')+'日本時間。日程や格付けの変更は<a href="'+link+'" target="_blank" rel="noopener noreferrer">JRA公式HP ↗</a>でご確認ください。</p>';
 }
 function refresh(){
  const now=japanDay156();if(day===now)return;
  const follow=!day||day.slice(0,7)!==now.slice(0,7);day=now;
  if(follow)show(now.slice(0,7));else{
   root.querySelectorAll('li[aria-current]').forEach(t=>t.removeAttribute('aria-current'));
   root.querySelectorAll('time[datetime="'+day+'"]').forEach(t=>t.parentElement.setAttribute('aria-current','date'));
   $('now156').textContent=$('now156').textContent.replace('　🔸本日開催','')+(root.querySelector('#line156 li[aria-current]')?'　🔸本日開催':'');
  }
 }
 mo.innerHTML=Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'月</option>').join('');
 $('calScope60').onchange=yr.onchange=mo.onchange=()=>show(yr.value+'-'+pad(mo.value));
 function move(delta){const date=new Date(view+'-01T00:00:00Z');date.setUTCMonth(date.getUTCMonth()+delta);show(date.toISOString().slice(0,7))}
 $('year156').ontoggle=annual;
 $('prev156').onclick=()=>move(-1);$('next156').onclick=()=>move(1);$('today156').onclick=()=>{refresh();show(day.slice(0,7))};
 refresh();setInterval(refresh,30000);addEventListener('pageshow',refresh);document.addEventListener('visibilitychange',refresh);
}
calendar156();

function editMarks59(){
 if(!horses.length){jump59('entryImportPanel');return}
 jump59('userMarks607');const el=[...$('markForm607').querySelectorAll('select')].find(x=>!x.value)||$('markSlot607_0');el?.focus({preventScroll:true});
}
function updateMarks59(){
 syncMarkForm607();step608();
}
$('savePredictionBtn').onclick=()=>{void savePrediction()};$('horseSortMode').onchange=()=>render();
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===b));render()});['raceName','raceDate','raceNumber','grade','surface','course','distance','going'].forEach(id=>$(id).addEventListener('change',()=>{render();save()}));
init602();init603();initNotes604();initLayout605();initRaceArchive621();init608();init609();init612();init613();init614();init615();init701();init710();init713();init720();init730();init740();init750();init760();init770();init780();init790();init791();init800();
let appReady=false;
(async()=>{
 const main=document.querySelector('main'),notice=$('startupNotice');
 try{
  const [[pack,openPack],d]=await Promise.all([packs601(),dbLoad()]);
  if(typeof startup790!=='undefined')startup790.stage(74,'収録レースの件数と整合性を確認中…');
  await new Promise(resolve=>setTimeout(resolve,0));
  readEmbeddedGraded(pack);opens60=openPack;
  archive60=embeddedGraded.concat(opens60).sort((a,b)=>a.date.localeCompare(b.date)||a.raceNumber-b.raceNumber);
  if(opens60.length!==1847||starts(opens60)!==25129||new Set(archive60.map(keyOf)).size!==archive60.length)throw Error('内蔵レースの件数・識別情報を確認してください。');
  $('openAudit60').innerHTML=grid57(['年','L','OP','合計','登録馬'],Array.from({length:15},(_,i)=>{const y=2026-i,q=opens60.filter(r=>r.date.startsWith(y+'-')),l=q.filter(r=>r.grade==='L').length;return [y,y<2019?'—':l,q.length-l,q.length,starts(q)]}));
  if(typeof startup790!=='undefined')startup790.stage(82,'保存済みの予想・利用者ノートを復元中…');
  await new Promise(resolve=>setTimeout(resolve,0));
  if(d){checkBackup(d);applySnapshot(d);if(d.gradedStorage601==='delta')persistedGraded=graded}else{graded=mergeEmbedded([]);refreshArchive();seed()}
  const needsSave=!d||d.gradedStorage601!=='delta'||d.entryArchive621===undefined;let startupWarning='';
  if(typeof startup790!=='undefined')startup790.stage(94,needsSave?'端末への保存を確認中…':'表示を準備中…');
  await new Promise(resolve=>setTimeout(resolve,0));
  if(needsSave){
   try{
    await dbSave(snapshot());
    $('archiveStatus').textContent='内蔵重賞を自動登録しました。';
   }catch(e){
    // The embedded dataset remains usable in memory. Never claim the save succeeded.
    startupWarning='内蔵重賞を読み込みましたが、ブラウザへの保存に失敗しました。利用者データのJSONバックアップを取得してください。';
    $('archiveStatus').textContent=startupWarning;
   }
  }
  if(d)setStatus('entryStatus','前回の保存データを読み込みました。','ok');
  if(typeof startup790!=='undefined')startup790.done(startupWarning);else {notice.hidden=!startupWarning;if(startupWarning)notice.textContent=startupWarning;}
  main.inert=false;main.removeAttribute('aria-busy');appReady=true;if(entryRaceInfo?.fromPdf)$('entryImportPanel').open=false;
 }catch(e){
  const errorMessage='起動を中止しました：'+e.message+'。ページを再読み込みしてください。';
  if(typeof startup790!=='undefined')startup790.fail(errorMessage);else{notice.textContent=errorMessage;notice.setAttribute('role','alert');}
  main.removeAttribute('aria-busy');
  console.error(e);
 }
})();
