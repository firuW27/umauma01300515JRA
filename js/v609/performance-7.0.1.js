// M701: single predeclared candidate family. The 2025–26 evaluation passed
// for expert A only, not AI win/place or experts B,C,D. Preserve baseline
// scores/probabilities for all older validations and for paired comparisons.
const ids701=['ability','suitability','pace','upside'];
const meta701=fit701.models[2026];
const date701=r=>/^2027-\d\d-\d\d$/.test(r?.date||'')&&r.date>fit701.catalogDate;
const clip701=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const sum701=a=>a.reduce((s,v)=>s+v,0);
function sig701(x,k,model=meta701){
 return fit701.groups[k].map(g=>g.length?sum701(g.map(j=>clip701(x[j]/model.expert[k].scale[j],-3,3)))/g.length:0)
}
function score701(base,sig,k,eligible,model=meta701){
 if(!Number.isFinite(base))return null;
 if(!eligible)return base;
 const z=sum701(sig.map((v,j)=>v*model.expert[k].beta[j]));
 return clip701(base+5*Math.tanh(z/(5/12)),0,100)
}
function mix701(p,pl,q,model=meta701){
 // Conditional 2nd/3rd distribution given a winner. The learned weights
 // are zero for the release; avoid computing the cubic term in that case.
 const w=p.map((v,i)=>(1-model.win)*v+model.win*q[i]);
 if(!model.place)return [w,pl.slice()];
 const z=p.slice(),n=p.length;
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j){
  const p2=p[i]*q[j]/(1-q[i]);z[j]+=p2;
  for(let k=0;k<n;k++)if(k!==i&&k!==j)z[k]+=p2*q[k]/(1-q[i]-q[j])
 }
 return [w,pl.map((v,i)=>(1-model.place)*v+model.place*z[i])]
}
const validProb701=(a,s)=>Array.isArray(a)&&a.every(v=>Number.isFinite(v)&&v>=0&&v<=1.00000001)&&Math.abs(sum701(a)-s)<1e-5;
function predict701(rows,r,X,eligible,cond){
 if(!date701(r)||rows.length<5||!Array.isArray(X)||X.length!==rows.length||X.some(x=>x.length!==60||!x.every(Number.isFinite))||typeof eligible!=='boolean')return rows;
 const w=rows.map(h=>h.win/100),p=rows.map(h=>h.place/100);
 if(!validProb701(w,1)||!validProb701(p,3)||!validProb701(cond,1)||cond.some(x=>x<=0||x>=1))return rows;
 const [cw,cp]=mix701(w,p,cond);
 if(!validProb701(cw,1)||!validProb701(cp,3))return rows;
 rows.performance701={edition:'M701',through:2026,catalogDate:fit701.catalogDate,eligible,adoptedA:eligible&&fit701.gate.experts[0]};
 rows.forEach((h,i)=>{
  const sig=ids701.map((_,k)=>sig701(X[i],k));
  h.factors.m701={sig,scores:ids701.map((id,k)=>score701(h.factors.experts[id],sig[k],k,eligible)),cond:cond[i],p:[cw[i]*100,cp[i]*100]};
 });
 return rows
}
function freeze701(rec,rows){
 if(!rows.performance701||!game515.official(rec)||!date701(rec.race)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rec.game?.postTime||''))return null;
 const f={...rows.performance701};
 return validForward701({...rec,forward701:f})?f:null
}
function validForward701(h){
 const f=h.forward701;if(f==null)return true;
 if(f.edition!=='M701'||f.through!==2026||f.catalogDate!==fit701.catalogDate||!date701(h.race)||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||typeof f.eligible!=='boolean'||f.adoptedA!==(f.eligible&&fit701.gate.experts[0])||!Array.isArray(h.predictions)||h.predictions.length<5||!h.fourParty)return false;
 const rows=h.predictions,ns=rows.map(p=>+p.number);
 if(new Set(ns).size!==rows.length||ns.some(x=>!Number.isInteger(x)||x<1))return false;
 const w=rows.map(p=>p.win/100),pl=rows.map(p=>p.place/100),q=rows.map(p=>p.factors?.m701?.cond);
 if(!validProb701(w,1)||!validProb701(pl,3)||!validProb701(q,1)||q.some(x=>x<=0||x>=1))return false;
 // Evidence count is also recorded by B614; don't allow a no-evidence
 // forecast to claim that expert A was supplemented.
 if(!h.forward614||h.forward614.jointOK!==f.eligible)return false;
 const [a,b]=mix701(w,pl,q),eq=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x-y)<1e-5;
 for(let i=0;i<rows.length;i++){
  const p=rows[i],m=p.factors.m701;
  if(!Array.isArray(m.sig)||m.sig.length!==4||m.sig.some(z=>!Array.isArray(z)||z.length!==3||z.some(x=>!Number.isFinite(x)||Math.abs(x)>3.000001))||!Array.isArray(m.scores)||m.scores.length!==4||!Array.isArray(m.p)||m.p.length!==2||!eq(m.p[0],100*a[i])||!eq(m.p[1],100*b[i]))return false;
  for(let k=0;k<4;k++){
   const x=score701(p.factors.experts[ids701[k]],m.sig[k],k,f.eligible),y=m.scores[k];
   if(x===null?y!==null:!eq(x,y))return false
  }
 }
 for(const [k,id] of ids701.entries()){
  const marks=expertMarksFromScores(rows.map(p=>({number:p.number,score:k===0&&f.adoptedA?p.factors.m701.scores[k]:p.factors.experts[id]})));
  if(rows.some(p=>(p.expertMarks?.[id]||'')!==marks[p.number]||(h.fourParty.experts?.[id]?.marks?.[p.number]||'')!==marks[p.number]))return false
 }
 return true
}
const pc701=x=>pct(100*x),d701=(x,n=4)=>Number.isFinite(x)?x.toFixed(n):'—';
function metrics701(a){
 return '<h4>AI予想（勝率・3着以内を分離）</h4>'+grid57(['方式','勝率1位的中','1位3着内','単勝回収率','勝率対数損失','3着内対数損失','3着内TOP3平均的中頭数'],a.ai.map((x,i)=>[['現行AI','勝率混合候補','3着内混合候補'][i],pc701(x[0]),pc701(x[1]),pct(x[2]),d701(x[3]),d701(x[5]),d701(x[7],2)]))+
 '<h4>専門家別・独立補正候補</h4>'+grid57(['専門家','従来◎勝率','補正◎勝率','従来◎3着内','補正◎3着内','従来◎回収率','補正◎回収率','採用'],a.experts.map((x,i)=>['ABCD'[i],pc701(x[0][0]),pc701(x[1][0]),pc701(x[0][1]),pc701(x[1][1]),pct(x[0][2]),pct(x[1][2]),fit701.gate.experts[i]?'採用':'比較のみ']))
}
function drawBack701(){
 if(!$('back701').open)return;
 const year=$('year701').value,a=fit701.summary[year]||fit701.summary.all,ci=fit701.summary.all.expertCI[0],range=k=>ci.map(c=>d701(c[0][k]*(k===0?100:1),2)).join('〜');
 $('backBody701').innerHTML='<p>'+a.n+'戦（血統・騎手の材料あり '+a.eligible+'戦）。2024年はAI学習準備・専門家の診断。2025・2026年の501戦を共通評価し、各年の前年までで学習しています。2027年用は2026年末までで凍結。人気・オッズ・払戻金は学習に使用していません。</p>'+metrics701(a)+
 '<p>採用判定は2025・2026年の両年での非悪化、全期間の回収率、対数損失の開催日単位95%区間を確認。専門家Aのみ採用（材料ありの場合は最大5点の補正）。AIの混合係数は勝率・3着内とも0となったため変更なし。B・C・Dは比較用。</p>'+
 '<p>専門家Aの全期間の差の95%区間：◎勝率 '+range(0)+'ポイント、単勝回収率 '+range(2)+'ポイント、専門評価の対数損失 '+ci.map(c=>d701(c[0][3],5)).join('〜')+'。勝率・回収率の区間は0を含みます。遡及検証であり、未知レースでの改善や100%超えは保証されません。</p>'
}
function drawCurrent701(rows=scores()){
 if(!$('current701').open)return;
 const a=rows.performance701;
 $('currentBody701').innerHTML=!a?'<p>2027年の対象競走を登録すると、独立補正を表示します。</p>':'<p>専門家A：'+(a.adoptedA?'限定補正を反映':'材料不足のため従来評価')+'。AI本予想と専門家B〜Dは従来のままです。</p>'+grid57(['馬番・馬名','A従来点','A補正点','B候補点','C候補点','D候補点'],rows.map(h=>[h.number+' '+h.name,d701(h.factors.experts.ability,1),...h.factors.m701.scores.map(s=>d701(s,1))]))
}
function pick701(ps,k,candidate){
 const id=ids701[k];return +[...ps].sort((a,b)=>{
  const val=p=>candidate?p.factors.m701.scores[k]:p.factors.experts[id],aa=Number.isFinite(val(a))?val(a):-Infinity,bb=Number.isFinite(val(b))?val(b):-Infinity;
  return bb===aa?+a.number-+b.number:bb-aa
 })[0].number
}
function drawFuture701(){
 if(!$('future701').open)return;
 const first=new Map();
 for(const h of history){
  if(!date701(h.race)||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||''))continue;
  const k=game515.key(h.race),old=first.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(k,h)
 }
 const sums=ids701.map(()=>[Array(3).fill(0),Array(3).fill(0)]),ai=[0,0,0];let n=0,missing=0,pending=0,excluded=0,eligible=0;
 for(const h of first.values()){
  if(!h.forward701||!validForward701(h)){missing++;continue}
  const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);
  if(!r){pending++;continue}if(r.excluded){excluded++;continue}
  n++;eligible+=+h.forward701.eligible;
  const p=[...h.predictions].sort((a,b)=>b.win-a.win||a.number-b.number)[0],won=+p.number===r.winner;ai[0]+=+won;ai[1]+=+r.top3.has(+p.number);ai[2]+=won?r.payout:0;
  for(let k=0;k<4;k++)for(let j=0;j<2;j++){const x=pick701(h.predictions,k,!!j),hit=x===r.winner;sums[k][j][0]+=+hit;sums[k][j][1]+=+r.top3.has(x);sums[k][j][2]+=hit?r.payout:0}
 }
 $('futureBody701').innerHTML='<p>初回公式固定 '+first.size+'戦／比較なし '+missing+'戦／結果待ち '+pending+'戦／対象外 '+excluded+'戦／検証済 '+n+'戦（材料あり '+eligible+'戦）。</p>'+
 (n?'<h4>AI本予想</h4>'+grid57(['戦数','的中率','1位3着内率','単勝回収率'],[[n,pc701(ai[0]/n),pc701(ai[1]/n),pct(ai[2]/n)]])+
 '<h4>専門家の従来評価と補正（単勝100円/戦）</h4>'+grid57(['専門家','従来◎勝率','補正◎勝率','従来◎3着内','補正◎3着内','従来◎回収率','補正◎回収率'],sums.map((x,i)=>['ABCD'[i],pc701(x[0][0]/n),pc701(x[1][0]/n),pc701(x[0][1]/n),pc701(x[1][1]/n),pct(x[0][2]/n),pct(x[1][2]/n)])):'<p>結果を登録すると実戦成績を比較できます。</p>')+
 '<p>発走前に保存した最初の公式予想のみを対象とします。比較は架空馬券対決とは別です。'+(n<100?'100戦未満のため、判断は保留してください。':'100戦に達しました。年度・条件別の安定性を確認してください。')+'自動再学習・自動採用は行いません。</p>'
}
function saved701(h){
 if(!h.forward701)return '';
 return fold154('保存時の独立評価補正','<p>専門家A：'+(h.forward701.adoptedA?'採用':'従来評価')+'。保存時の各馬の候補評価です。</p>'+grid57(['馬番','A従来点','A補正点','B候補点','C候補点','D候補点'],h.predictions.map(p=>[p.number,d701(p.factors.experts.ability,1),...p.factors.m701.scores.map(x=>d701(x,1))])))
}
function init701(){
 $('current701').addEventListener('toggle',()=>{if(appReady&&$('current701').open)drawCurrent701()});
 $('back701').addEventListener('toggle',drawBack701);$('year701').onchange=drawBack701;
 $('future701').addEventListener('toggle',drawFuture701)
}
