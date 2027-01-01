// The candidates are intentionally isolated from all official probabilities,
// competition marks, tickets and user records. Only first pre-start snapshots
// qualify for prospective comparison.
const ids614=['ability','suitability','pace','upside'],labels614=['現行AI予想','母系拡張候補','血統・騎手統合候補'];
const date614=r=>/^2027-\d\d-\d\d$/.test(r?.date||'')&&r.date>fit614.catalogDate;
const normalize614=a=>{const s=a.reduce((x,y)=>x+y,0);return a.map(x=>x/s)};
function correction614(x,m){return m.cap*Math.tanh(m.b.reduce((s,b,i)=>s+b*Math.max(-5,Math.min(5,x[m.cols[i]]/m.scale[i])),0)/m.cap)}
function probability614(p,X,m){const l=p.map((v,i)=>Math.log(Math.max(1e-12,v))+correction614(X[i],m)),max=Math.max(...l);return normalize614(l.map(v=>Math.exp(v-max)))}
function topCombo614(rows,p,q){
 const a=combos153(rows.map((h,i)=>({number:h.number,win:p[i]*100,conditional153:q[i]})));
 return [a.pairs[0],a.triples[0]].map(x=>[x.line.replace(/→/g,'-'),x.v])
}
function predict614(rows,r){
 if(!date614(r)||!rows.blood613||rows.length<5)return rows;
 const {ix,cat,keyFor}=indexFor612(r.date),field=rows.map(h=>horses.find(x=>+x.number===+h.number)||h),exclude=new Set(field.map(h=>identity609(h,r.date)).filter(Boolean)),m=fit614.models[2026];
 const obs=field.map((h,i)=>{
  const k=identity609(h,r.date),p=pedigreeFields609(h),old=cat.map.get(k),conflict=cat.conflict.has(k)||!!(old&&!compatiblePed611(p,old,true)),ped=conflict?{}:mergePed611(p,old,true).p;
  const b=bloodFeatures614(ix,r,h,ped,exclude,keyFor),j=rows[i].factors.i612?.jockey||jockeyExtra612(ix,r,h);
  return {b,j,x:vector614(b,j)}
 });
 const blood=obs.filter(z=>z.b.eligible).length,maternal=obs.filter(z=>z.b.maternalEligible).length,jockey=obs.filter(z=>z.j.eligible).length,
  X=obs.map(z=>z.x),base=normalize614(rows.map(h=>h.factors.blood613.baseWin/100)),basePlace=rows.map(h=>h.factors.blood613.basePlace/100),
  current=rows.map(h=>h.win/100),currentPlace=rows.map(h=>h.place/100),cond=normalize614(rows.map(h=>h.conditional153));
 if(!X.every(x=>x.length===60&&x.every(Number.isFinite))||![base,basePlace,current,currentPlace,cond].every(x=>x.every(v=>Number.isFinite(v)&&v>=0))||cond.some(x=>x<=0)||cond.some(x=>x>=1))return rows;
 const bloodOK=blood>=2,jointOK=bloodOK&&jockey>=2,blend=(a,b)=>a.map((v,i)=>(1-fit614.alpha)*v+fit614.alpha*b[i]);
 const probs=[['blood',bloodOK],['joint',jointOK]].map(([k,ok])=>{if(!ok)return [current,currentPlace];const q=probability614(base,X,m[k]);return [blend(base,q),blend(basePlace,placePL609(q))]});
 const experts={},scores={};
 for(const [i,id] of ids614.entries()){
  const s=rows.map((h,j)=>{const v=h.factors.experts?.[id];return Number.isFinite(v)?jointOK?Math.max(0,Math.min(100,v+12*correction614(X[j],m.experts[i]))):v:null});
  scores[id]=s;experts[id]=expertMarksFromScores(rows.map((h,j)=>({number:h.number,score:s[j]})))
 }
 const q1=jointOK?blend(cond,probability614(cond,X,m.order)):cond;
 rows.next614={edition:'B614',catalogDate:fit614.catalogDate,through:2026,blood,maternal,jockey,bloodOK,jointOK,experts,combos:[topCombo614(rows,current,cond),topCombo614(rows,current,q1)]};
 rows.forEach((h,i)=>{h.factors.v614={p:probs.flatMap(z=>[z[0][i]*100,z[1][i]*100]),scores:Object.fromEntries(ids614.map(id=>[id,scores[id][i]])),evidence:[obs[i].b.eligible,obs[i].b.maternalEligible,obs[i].j.eligible]}});
 if(typeof captureBlood730==='function')captureBlood730(rows,r,X);
 return typeof predict701==='function'?predict701(rows,r,X,jointOK,cond):rows
}
function freeze614(rec,rows){
 const a=rows.next614;if(!a||!date614(rec.race)||!game515.official(rec)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rec.game?.postTime||''))return null;
 const f={...a,values:rows.map(h=>[+h.number,h.win,h.place,...h.factors.v614.p])};
 return validForward614({...rec,forward614:f})?f:null
}
function validForward614(h){
 const f=h.forward614;if(f==null)return true;
 if(f.edition!=='B614'||f.catalogDate!=='2026-12-31'||f.through!==2026||!date614(h.race)||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||!Array.isArray(f.values)||!Array.isArray(h.predictions)||f.values.length!==h.predictions.length||f.values.length<5)return false;
 const n=f.values.length,ns=new Set(),counts=[f.blood,f.maternal,f.jockey];if(counts.some(x=>!Number.isInteger(x)||x<0||x>n)||f.bloodOK!==(f.blood>=2)||f.jointOK!==(f.bloodOK&&f.jockey>=2))return false;
 const observed=[0,0,0];
 for(const v of f.values){
  if(!Array.isArray(v)||v.length!==7||!Number.isInteger(v[0])||ns.has(v[0])||v.slice(1).some(x=>!Number.isFinite(x)||x<0||x>100.000001))return false;
  const p=h.predictions.find(x=>+x.number===v[0]),z=p?.factors?.v614,ref=z&&Array.isArray(z.p)?[p.win,p.place,...z.p]:[];
  if(ref.length!==6||ref.some((x,i)=>!Number.isFinite(x)||Math.abs(x-v[i+1])>1e-5)||!Array.isArray(z.evidence)||z.evidence.length!==3||z.evidence.some(x=>typeof x!=='boolean'))return false;
  z.evidence.forEach((x,i)=>observed[i]+=+x);ns.add(v[0]);
  if(!f.bloodOK&&(Math.abs(v[1]-v[3])>1e-5||Math.abs(v[2]-v[4])>1e-5)||!f.jointOK&&(Math.abs(v[1]-v[5])>1e-5||Math.abs(v[2]-v[6])>1e-5))return false;
 }
 if(observed.some((x,i)=>x!==counts[i])||![1,2,3,4,5,6].every(i=>Math.abs(f.values.reduce((s,v)=>s+v[i],0)-(i%2?100:300))<1e-3))return false;
 for(const id of ids614){
  const m=f.experts?.[id];if(!m||Object.keys(m).length!==n||[...ns].some(k=>!['','◎','○','▲','△'].includes(m[k])))return false;
  const marks=Object.values(m);if(!['◎','○','▲'].every(x=>marks.filter(v=>v===x).length===1)||marks.filter(v=>v==='△').length>3)return false;
  const scores=h.predictions.map(p=>({number:p.number,score:p.factors?.v614?.scores?.[id]}));
  if(scores.some(s=>s.score!==null&&(!Number.isFinite(s.score)||s.score<0||s.score>100)))return false;
  const derived=expertMarksFromScores(scores);if([...ns].some(k=>m[k]!==derived[k]))return false
 }
 if(!Array.isArray(f.combos)||f.combos.length!==2||f.combos.some(a=>!Array.isArray(a)||a.length!==2||a.some((v,i)=>{if(!Array.isArray(v)||v.length!==2||typeof v[0]!=='string'||!Number.isFinite(v[1])||v[1]<=0||v[1]>100)return true;const a=v[0].split('-').map(Number);return a.length!==i+2||new Set(a).size!==a.length||a.some(k=>!ns.has(k))||i===0&&a[0]>=a[1]})))return false;
 return f.jointOK||JSON.stringify(f.combos[0])===JSON.stringify(f.combos[1])
}
const rate614=x=>pct(100*x),num614=x=>Number.isFinite(x)?x.toFixed(5):'—';
function metricGrid614(a){return grid57(['方式','単勝的中率','1位3着内率','単勝回収率','勝率Brier','対数損失','3着内Brier'],a.map((v,i)=>[labels614[i],rate614(v[0]),rate614(v[1]),pct(v[2]),...v.slice(3).map(num614)]))}
function expertGrid614(a){return grid57(['専門家','現行◎勝率','候補◎勝率','現行◎3着内','候補◎3着内','現行◎回収率','候補◎回収率'],a.map((v,i)=>['専門家'+'ABCD'[i],rate614(v[0][0]),rate614(v[1][0]),rate614(v[0][1]),rate614(v[1][1]),pct(v[0][2]),pct(v[1][2])]))}
function comboGrid614(a){return grid57(['方式','馬連的中率','馬連回収率','三連単的中率','三連単回収率'],a.map((v,i)=>[i?'着順補正候補':'現行着順予想',rate614(v[0]),pct(v[1]),rate614(v[2]),pct(v[3])]))}
function drawBack614(){
 if(!$('nextBack614').open)return;const a=fit614.summary[$('nextYear614').value];
 $('nextBackBody614').innerHTML='<p>'+a.n+'戦（母系材料 '+a.coverage[2]+'戦、統合候補適用 '+a.coverage[1]+'戦）。各方式の勝率1位・各買い目を1点100円とした仮想検証です。年間対決の買い方・収支とは別です。</p><h4>AI本予想との比較</h4>'+metricGrid614(a.main)+'<h4>専門家の独立候補</h4>'+expertGrid614(a.experts)+'<h4>2・3着の条件付き順位学習</h4>'+comboGrid614(a.combo)+'<h4>単勝の安定性：高配当依存と連敗</h4>'+grid57(['方式','最大資金減少（円）','最長連敗','上位1配当除外後','上位3配当除外後'],a.risk.map((r,i)=>[labels614[i],r[0],r[1],pct(a.trimROI[0][i]),pct(a.trimROI[1][i])]))+'<p>資金減少・連敗は収録順。全方式の最大払戻額が大きい同じレースを除外。開催日単位のペア・ブートストラップ（2,000回）による現行との差の95%区間：母系 '+a.ci[0][0].toFixed(1)+'〜'+a.ci[1][0].toFixed(1)+'pt、統合 '+a.ci[0][1].toFixed(1)+'〜'+a.ci[1][1].toFixed(1)+'pt。</p>';
}
function drawCurrent614(rows=scores()){
 if(!$('nextCurrent614').open)return;const a=rows.next614;
 $('nextCurrentBody614').innerHTML=!a?'<p>2027年の対象競走で候補を計算します。</p>':'<p>血統 '+a.blood+'頭／母系 '+a.maternal+'頭／騎手 '+a.jockey+'頭。材料不足時は現行に戻します。本予想・対決の印は変わりません。</p>'+grid57(['馬番・馬名','現行勝率','母系候補','統合候補','A候補','B候補','C候補','D候補'],rows.map(h=>[h.number+' '+h.name,pct(h.win),pct(h.factors.v614.p[0]),pct(h.factors.v614.p[2]),...ids614.map(id=>a.experts[id][h.number]||'-')]))+grid57(['方式','馬連1位','三連単1位'],a.combos.map((c,i)=>[i?'着順候補':'現行',c[0][0]+'（'+pct(c[0][1])+'）',c[1][0].replace(/-/g,'→')+'（'+pct(c[1][1])+'）']))
}
function metric614(v,r,k){
 const col=1+2*k,p=v.slice().sort((a,b)=>b[col]-a[col]||a[0]-b[0])[0][0],actual=v.find(a=>a[0]===r.winner),w=+(p===r.winner);
 return [w,+r.top3.has(p),w*r.payout,v.reduce((s,a)=>s+(a[col]/100-+(a[0]===r.winner))**2,0),-Math.log(Math.max(1e-15,actual[col]/100)),v.reduce((s,a)=>s+(a[col+1]/100-+r.top3.has(a[0]))**2,0)/v.length]
}
function drawFuture614(){
 if(!$('nextFuture614').open)return;
 const first=new Map();for(const h of history){if(!date614(h.race)||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||''))continue;const k=game515.key(h.race),old=first.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(k,h)}
 const a=Array.from({length:3},()=>Array(6).fill(0)),ex=ids614.map(()=>[Array(3).fill(0),Array(3).fill(0)]),comb=[Array(4).fill(0),Array(4).fill(0)];let n=0,pending=0,excluded=0,missing=0,covered=0,maternal=0,cn=0;
 const list=[...first.values()].filter(h=>scope60($('nextScope614').value,h.race.grade)).sort((a,b)=>a.race.date.localeCompare(b.race.date)||String(a.race.raceNo||'').localeCompare(String(b.race.raceNo||''))),returns=[];
 for(const h of list){
  const f=h.forward614;if(!f||!validForward614(h)){missing++;continue}
  const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);
  if(!r){pending++;continue}if(r.excluded){excluded++;continue}
  n++;covered+=+f.jointOK;maternal+=+(f.maternal>=2);const ret=[];
  for(let i=0;i<3;i++){const v=metric614(f.values,r,i);v.forEach((x,j)=>a[i][j]+=x);ret.push(v[2])}returns.push(ret);
  ids614.forEach((id,i)=>[h.predictions.find(p=>p.expertMarks?.[id]==='◎')?.number,Object.keys(f.experts[id]).find(k=>f.experts[id][k]==='◎')].forEach((k,j)=>{const x=+k;ex[i][j][0]+=+(x===r.winner);ex[i][j][1]+=+r.top3.has(x);ex[i][j][2]+=x===r.winner?r.payout:0}));
  const winners=game515.winners(rr.results),pay=['quinella','trifecta'].map((k,i)=>{const p=rr.payouts?.[k],x=Array.isArray(p)?p:p?[p]:[];return x.length===1&&winners[i+1].length===1&&String(x[0].combination)===winners[i+1][0]&&Number.isSafeInteger(x[0].amount)&&x[0].amount>0?x[0]:null});
  if(pay.every(Boolean)){cn++;f.combos.forEach((c,i)=>pay.forEach((p,j)=>{const hit=c[j][0]===String(p.combination);comb[i][j*2]+=+hit;comb[i][j*2+1]+=hit?p.amount:0}))}
 }
 const mean=(a,n)=>a.map(v=>v.map(x=>x/n));let risk='';
 if(n>3){const ix=returns.map((r,i)=>[i,Math.max(...r)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]);const t=returns.reduce((s,r,i)=>{if(!ix.includes(i))r.forEach((x,k)=>s[k]+=x);return s},[0,0,0]);risk='<p>最大払戻上位3戦を全方式共通で除外した単勝回収率：'+t.map((x,i)=>labels614[i]+' '+pct(x/(n-3))).join(' ／ ')+'</p>'}
 $('nextFutureBody614').innerHTML='<p>初回公式固定 '+list.length+'戦／結果待ち '+pending+'戦／比較なし '+missing+'戦／対象外 '+excluded+'戦／検証済 '+n+'戦（統合 '+covered+'戦、母系 '+maternal+'戦）。</p>'+(n?metricGrid614(mean(a,n))+expertGrid614(ex.map(v=>mean(v,n)))+risk:'')+(cn?'<p>馬連・三連単の払戻照合 '+cn+'戦</p>'+comboGrid614(mean(comb,cn)):'')+'<p>'+ (n<100?'100戦以上を最初の見直し目安とします。まだ採用判断には早い段階です。':'100戦に到達しました。年度・競走条件別の検証と高配当依存を確認し、人が採用を判断します。')+'候補は自動で本予想・年間対決を変更しません。</p>'
}
function saved614(h){
 const f=h.forward614;if(!f)return '';
 return fold154('保存時の統合・専門家・着順候補','<p>本予想とは別の比較用記録。血統 '+f.blood+'頭、母系 '+f.maternal+'頭、騎手 '+f.jockey+'頭。</p>'+grid57(['馬番','現行勝率','母系候補','統合候補',...ids614.map((_,i)=>'ABCD'[i]+'候補')],f.values.map(v=>[v[0],pct(v[1]),pct(v[3]),pct(v[5]),...ids614.map(id=>f.experts[id][v[0]]||'-')])))
}
function init614(){
 $('nextCurrent614').addEventListener('toggle',()=>{if(appReady&&$('nextCurrent614').open)drawCurrent614()});$('nextBack614').addEventListener('toggle',drawBack614);$('nextYear614').onchange=drawBack614;$('nextFuture614').addEventListener('toggle',drawFuture614);$('nextScope614').onchange=drawFuture614
}
