// Fixed 2027 comparison: temporally nested, low-dimensional calibration.
// Does not modify main win/place, expert marks, snapshots, competition or notes.
const labels615=['現行AI予想','確率校正候補','順位補正＋校正候補'];
const expertIds615=['ability','suitability','pace','upside'];
const date615=r=>/^2027-\d\d-\d\d$/.test(r?.date||'')&&r.date>fit615.catalogDate;
const clip615=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const logistic615=x=>1/(1+Math.exp(-x));
const context615=r=>[1,+(['L','OP'].includes(r.grade)),+(r.surface==='ダート')];
const beta615=(t,c)=>1+c.reduce((s,x,i)=>s+x*t[i],0);
function ranks615(rows){
 const e=rows.map(()=>0);
 for(const id of expertIds615){
  const a=rows.map(h=>h.factors?.experts?.[id]),ok=a.filter(Number.isFinite);
  if(ok.length<3)continue;
  a.forEach((v,i)=>{if(Number.isFinite(v))e[i]+=(ok.filter(x=>x<v).length-ok.filter(x=>x>v).length)/(ok.length-1)/4})
 }
 return e
}
function probs615(rows,r,model=fit615.models[2026]){
 if(!date615(r)||rows.length<5||!model)return null;
 const base=rows.map(h=>h.win/100),pl=rows.map(h=>h.place/100),joint=rows.map(h=>h.factors?.v614?.p?.[2]/100);
 const sums=(a,n)=>a.every(x=>Number.isFinite(x)&&x>=0&&x<=1.00000001)&&Math.abs(a.reduce((s,x)=>s+x,0)-n)<1e-5;
 if(!sums(base,1)||!sums(pl,3)||!sums(joint,1)||base.some(x=>x<=0))return null;
 const c=context615(r),l=base.map(x=>Math.log(Math.max(1e-12,x))),lp=pl.map(x=>{const p=clip615(x,1e-8,1-1e-8);return Math.log(p/(1-p))}),e=ranks615(rows);
 const diff=joint.map((x,i)=>clip615(Math.log(Math.max(1e-12,x))-l[i],-.75,.75));
 const soft=a=>{const max=Math.max(...a),v=a.map(x=>Math.exp(x-max)),s=v.reduce((a,b)=>a+b,0);return v.map(x=>x/s)};
 return ['cal','rank'].map((key,i)=>{
  const m=model[key],w=soft(l.map((x,j)=>beta615(m.win,c)*x+(i?m.win[3]*diff[j]+m.win[4]*e[j]:0)));
  const z=lp.map((x,j)=>beta615(m.place,c)*x+(i?.5*clip615(Math.log(Math.max(1e-12,w[j]))-l[j],-.75,.75):0));
  let lo=-40,hi=40;
  for(let t=0;t<48;t++){const mid=(lo+hi)/2,v=z.reduce((s,x)=>s+logistic615(x+mid),0);if(v<3)lo=mid;else hi=mid}
  return [w,z.map(x=>logistic615(x+(lo+hi)/2))]
 })
}
function predict615(rows,r){
 if(!date615(r)||!rows.next614)return rows;
 const ans=probs615(rows,r);if(!ans)return rows;
 rows.cal615={edition:'C615',catalogDate:fit615.catalogDate,through:2026,eligible:rows.next614.jointOK};
 rows.forEach((h,i)=>{h.factors.v615={p:ans.flatMap(a=>[a[0][i]*100,a[1][i]*100])}});
 return rows
}
function freeze615(rec,rows){
 const a=rows.cal615;if(!a||!date615(rec.race)||!game515.official(rec)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rec.game?.postTime||''))return null;
 const f={...a,values:rows.map(h=>[+h.number,h.win,h.place,...h.factors.v615.p])};
 return validForward615({...rec,forward615:f})?f:null
}
function validForward615(h){
 const f=h.forward615;if(f==null)return true;
 if(f.edition!=='C615'||f.catalogDate!=='2026-12-31'||f.through!==2026||!date615(h.race)||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||typeof f.eligible!=='boolean'||!h.forward614||!validForward614(h)||f.eligible!==h.forward614.jointOK||!Array.isArray(h.predictions)||!Array.isArray(f.values)||f.values.length!==h.predictions.length||f.values.length<5)return false;
 const byNum=new Map(h.predictions.map((p,i)=>[+p.number,[p,i]])),ns=new Set(),model=probs615(h.predictions,h.race);
 if(!model||byNum.size!==f.values.length)return false;
 for(const v of f.values){
  if(!Array.isArray(v)||v.length!==7||!Number.isInteger(v[0])||ns.has(v[0])||v.slice(1).some(x=>!Number.isFinite(x)||x<0||x>100.000001))return false;
  const q=byNum.get(v[0]);if(!q)return false;const [p,i]=q,ref=p.factors?.v615?.p;
  if(!Array.isArray(ref)||ref.length!==4||[p.win,p.place,...ref].some((x,j)=>!Number.isFinite(x)||Math.abs(x-v[j+1])>1e-5)||model.flatMap(a=>[a[0][i]*100,a[1][i]*100]).some((x,j)=>Math.abs(x-v[j+3])>1e-5))return false;
  ns.add(v[0])
 }
 return [1,2,3,4,5,6].every(i=>Math.abs(f.values.reduce((s,v)=>s+v[i],0)-(i%2?100:300))<1e-3)
}
const rate615=x=>pct(100*x),num615=x=>Number.isFinite(x)?x.toFixed(5):'—';
function metricsGrid615(m){return grid57(['方式','単勝的中率','1位3着内率','単勝回収率','勝率Brier','勝率対数損失','3着内Brier','3着内対数損失','複勝圏TOP3の平均的中頭数'],m.map((v,i)=>[labels615[i],rate615(v[0]),rate615(v[1]),pct(v[2]),...v.slice(3,7).map(num615),v[7].toFixed(2)]))}
function calibrationGrid615(cal,kind){
 const a=cal[kind],ranges=[...new Set(a.flatMap(x=>x[1].map(y=>y[0]+'|'+y[1])))].sort((x,y)=>+x.split('|')[0]-+y.split('|')[0]);
 const data=ranges.map(k=>{const [lo,hi]=k.split('|').map(Number);return [Math.round(lo*100)+'〜'+Math.round(hi*100)+'%',...a.flatMap(x=>{const b=x[1].find(y=>y[0]===lo&&y[1]===hi);return b?[b[2],rate615(b[3]),rate615(b[4])]:['—','—','—']})]});
 return '<p>平均校正誤差（ECE、低いほど良好）：'+a.map((v,i)=>labels615[i]+' '+rate615(v[0])).join(' ／ ')+'</p>'+grid57(['予想確率帯',...labels615.flatMap((x,i)=>[(i===0?'現行':i===1?'校正':'順位補正')+'頭数','平均予想','実績率'])],data)
}
function drawCurrent615(rows=scores()){
 if(!$('current615').open)return;
 $('currentBody615').innerHTML=rows.cal615?'<p>本予想は変更せず、2027年の比較用確率を同時に計算します。校正候補は順位を維持し、順位補正候補は統合モデルと専門家の独立評価を小幅に利用します。</p>'+grid57(['馬番・馬名','現行勝率','校正勝率','順位補正勝率','現行3着内率','校正3着内率','順位補正3着内率'],rows.map(h=>{const v=h.factors.v615.p;return [h.number+' '+h.name,pct(h.win),pct(v[0]),pct(v[2]),pct(h.place),pct(v[1]),pct(v[3])]})):'<p>2027年の対象競走の出馬表を登録すると表示します。</p>'
}
function drawBack615(){
 if(!$('back615').open)return;
 const key=$('year615').value+'|'+$('scope615').value,a=fit615.summary[key];
 if(!a){$('backBody615').textContent='該当する比較レースが不足しています。';return}
 const g=fit615.gate,keys=['bothYearLoss','brier','hitROI','pairedConfidence'],names=['両年度の勝率・3着内対数損失改善','Brier誤差の非悪化（全期間・2026）','単勝的中・回収率の非悪化（全期間・2026）','対数損失の95%区間上限が0未満'];
 $('backBody615').innerHTML='<p>比較 '+a.n+'戦（血統・騎手統合材料あり '+a.covered+'戦、順位補正で勝率1位が変わった '+a.changed+'戦）。2024年258戦を二段目学習に使い、2025・2026年のみ評価。現行・候補の対象は同じです。区分別は診断用で、小標本での自動選択は行いません。</p>'+metricsGrid615(a.m)
 +'<h4>採用条件（全比較期間）</h4>'+grid57(['評価項目','校正候補','順位補正候補'],keys.map((k,i)=>[names[i],g.cal[k]?'○':'未達',g.rank[k]?'○':'未達']))+'<p><b>候補の公式採用は見送り。</b> 3着内と勝率を別々に検証し、2027年の成績を蓄積します。回収率は検証指標のみで、学習には使用していません。</p>'
 +'<h4>勝率の校正表</h4>'+calibrationGrid615(a.cal,'win')+'<h4>3着内率の校正表</h4>'+calibrationGrid615(a.cal,'place')
 +'<h4>高配当依存・資金減少（仮想単勝100円/戦）</h4>'+grid57(['方式','最大資金減少・円','最長連敗','上位1配当除外後','上位3配当除外後'],a.risk.map((v,i)=>[labels615[i],v[0],v[1],pct(a.trim[0][i]),pct(a.trim[1][i])]))+'<p>資金減少・連敗は収録順。全方式に同じ除外レースを適用。</p>'
 +'<h4>開催日単位の対比較95%区間（候補−現行）</h4>'+grid57(['方式','回収率差・pt','勝率対数損失差','3着内対数損失差'],[0,1].map(i=>[labels615[i+1],...[[2,2],[4,5],[6,5]].map(([k,d])=>a.ci[0][i][k].toFixed(d)+'〜'+a.ci[1][i][k].toFixed(d))]))+'<p>2,000回の開催日単位ブートストラップ。遡及データの結果であり、未知レースでの改善を保証しません。</p>'
}
const bounds615={win:[0,.05,.10,.15,.20,.30,.50,1.000001],place:[0,.10,.20,.30,.40,.60,.80,1.000001]};
function metric615(values,r,k){
 const c=1+k*2,top=values.slice().sort((a,b)=>b[c]-a[c]||a[0]-b[0])[0],p=values.find(v=>v[0]===r.winner),hit=+(top[0]===r.winner),tr=values.slice().sort((a,b)=>b[c+1]-a[c+1]||a[0]-b[0]).slice(0,3),v=values.map(a=>[a[c]/100,a[c+1]/100,+(a[0]===r.winner),+r.top3.has(a[0])]),sum=f=>v.reduce((s,x)=>s+f(x),0);
 return [hit,+r.top3.has(top[0]),hit*r.payout,sum(a=>(a[0]-a[2])**2),-Math.log(Math.max(1e-15,p[c]/100)),sum(a=>(a[1]-a[3])**2)/v.length,-sum(a=>a[3]*Math.log(clip615(a[1],1e-15,1))+(1-a[3])*Math.log(clip615(1-a[1],1e-15,1)))/v.length,tr.filter(x=>r.top3.has(x[0])).length]
}
function prospective615(){
 const first=new Map();for(const h of history){
  if(!date615(h.race)||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||''))continue;
  const k=game515.key(h.race),old=first.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(k,h)
 }
 return [...first.values()]
}
function drawFuture615(){
 if(!$('future615').open)return;
 const list=prospective615().filter(h=>scope60($('forwardScope615').value,h.race.grade)),sums=Array.from({length:3},()=>Array(8).fill(0)),cal={};
 for(const [kind,b] of Object.entries(bounds615))cal[kind]=Array.from({length:3},()=>b.slice(0,-1).map((lo,i)=>[lo,Math.min(1,b[i+1]),0,0,0]));
 let n=0,pending=0,missing=0,excluded=0,covered=0,changed=0;const returns=[],days=new Map();
 for(const h of list){
  const f=h.forward615;if(!f||!validForward615(h)){missing++;continue}
  const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);
  if(!r){pending++;continue}if(r.excluded){excluded++;continue}
  n++;covered+=+f.eligible;const v=f.values,ret=[],metrics=[];
  const pick=c=>v.slice().sort((a,b)=>b[c]-a[c]||a[0]-b[0])[0][0];changed+=+(pick(1)!==pick(5));
  for(let k=0;k<3;k++){
   const a=metric615(v,r,k);a.forEach((x,i)=>sums[k][i]+=x);ret.push(a[2]);metrics.push(a);
   for(const x of v)for(const [kind,b] of Object.entries(bounds615)){
    const val=x[1+k*2+(kind==='place'?1:0)]/100,actual=kind==='win'?+(x[0]===r.winner):+r.top3.has(x[0]),i=b.findIndex((lo,j)=>j<b.length-1&&val>=lo&&val<b[j+1]);if(i>=0){const c=cal[kind][k][i];c[2]++;c[3]+=val;c[4]+=actual}
   }
  }returns.push(ret);const d=days.get(h.race.date)||{n:0,m:Array.from({length:2},()=>Array(3).fill(0))};d.n++;[2,4,6].forEach((j,i)=>{d.m[0][i]+=metrics[1][j]-metrics[0][j];d.m[1][i]+=metrics[2][j]-metrics[0][j]});days.set(h.race.date,d)
 }
 let body='<p>初回公式固定 '+list.length+'戦／結果待ち '+pending+'戦／比較なし '+missing+'戦／対象外 '+excluded+'戦／検証済 '+n+'戦（統合材料あり '+covered+'戦、順位補正で1位変更 '+changed+'戦）。</p>';
 if(n){
  body+=metricsGrid615(sums.map(v=>v.map(x=>x/n)));
  for(const kind of Object.keys(cal)){cal[kind]=cal[kind].map(a=>{const rows=a.filter(x=>x[2]).map(x=>[x[0],x[1],x[2],x[3]/x[2],x[4]/x[2]]),total=rows.reduce((s,x)=>s+x[2],0);return [rows.reduce((s,x)=>s+x[2]*Math.abs(x[3]-x[4]),0)/Math.max(1,total),rows]});body+='<h4>'+(kind==='win'?'勝率':'3着内率')+'の校正実績</h4>'+calibrationGrid615(cal,kind)}
  if(n>3){const ix=returns.map((r,i)=>[i,Math.max(...r)]).sort((a,b)=>b[1]-a[1]).slice(0,3).map(x=>x[0]),t=returns.reduce((s,r,i)=>{if(!ix.includes(i))r.forEach((x,k)=>s[k]+=x);return s},[0,0,0]);body+='<p>共通の高配当上位3戦を除外した仮想単勝回収率：'+t.map((x,i)=>labels615[i]+' '+pct(x/(n-3))).join(' ／ ')+'</p>'}
  // Deterministic day-cluster bootstrap; only after 30 days to avoid misleading tiny-sample intervals.
  if(days.size>=30){
   const a=[...days.entries()].sort((x,y)=>x[0].localeCompare(y[0])).map(x=>x[1]),boot=Array.from({length:2},()=>Array.from({length:3},()=>[]));let seed=615;
   for(let i=0;i<2000;i++){let count=0,s=[[0,0,0],[0,0,0]];for(let j=0;j<a.length;j++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const d=a[Math.floor(seed/4294967296*a.length)];count+=d.n;d.m.forEach((v,k)=>v.forEach((x,l)=>s[k][l]+=x))}s.forEach((v,k)=>v.forEach((x,l)=>boot[k][l].push(x/count)))}
   body+='<h4>開催日単位95%区間（候補−現行）</h4>'+grid57(['方式','回収率差・pt','勝率対数損失差','3着内対数損失差'],boot.map((v,i)=>[labels615[i+1],...v.map((x,j)=>{x.sort((a,b)=>a-b);return x[49].toFixed(j?5:2)+'〜'+x[1949].toFixed(j?5:2)})]))
  }else body+='<p>95%区間は30開催日以上の検証後に表示します（現在 '+days.size+'開催日）。</p>'
 }
 body+='<p>'+ (n<100?'現在はデータ蓄積段階。100戦以上を最初の見直し目安にします。':'100戦に到達。区分別・年度推移・校正・高配当依存を確認し、人が採用判断します。')+' 本予想・専門家の公式印・年間馬券対決は自動更新しません。</p>';
 $('futureBody615').innerHTML=body
}
function saved615(h){
 const f=h.forward615;if(!f)return '';
 return fold154('保存時の確率校正・順位補正候補',grid57(['馬番','現行勝率','校正勝率','順位補正勝率','現行3着内率','校正3着内率','順位補正3着内率'],f.values.map(v=>[v[0],pct(v[1]),pct(v[3]),pct(v[5]),pct(v[2]),pct(v[4]),pct(v[6])])))
}
function init615(){
 $('current615').addEventListener('toggle',()=>{if(appReady&&$('current615').open)drawCurrent615()});
 $('back615').addEventListener('toggle',drawBack615);$('year615').onchange=$('scope615').onchange=drawBack615;
 $('future615').addEventListener('toggle',drawFuture615);$('forwardScope615').onchange=drawFuture615
}
