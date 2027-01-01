/* R740 is a separate prospective track. It never replaces R730 or official marks. */
const research740=(()=>{
 const total=a=>a.reduce((s,x)=>s+x,0),mean=a=>a.length?total(a)/a.length:0,clip=(x,a,b)=>Math.max(a,Math.min(b,x));
 function infer(ps,X){
  const n=ps.length;if(n<5||n>18||X.length!==n||!X.every(x=>Array.isArray(x)&&x.length===25&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=10)))return null;
  const w=ps.map(p=>p.win/100);if(!w.every(x=>Number.isFinite(x)&&x>=0&&x<=1)||Math.abs(total(w)-1)>1e-5)return null;
  const m=X[0].map((_,j)=>mean(X.map(x=>x[j]))),adjust=(a,model)=>fit740.cap*Math.tanh(total(model.cols.map((c,i)=>clip((a[c]-m[c])/model.scale[i],-3,3)*model.b[i]))/fit740.cap);
  const log=w.map((p,i)=>Math.log(Math.max(1e-15,p))+adjust(X[i],fit740.win)),max=Math.max(...log),v=log.map(x=>Math.exp(x-max)),s=total(v);
  const eb=ps.map(p=>Number.isFinite(p.factors?.experts?.suitability)?p.factors.experts.suitability/12:-1e6);
  const ep=eb.map((x,i)=>x+adjust(X[i],fit740.expertB));
  const pick=(a)=>ps.map((p,i)=>[+p.number,a[i]]).sort((x,y)=>y[1]-x[1]||x[0]-y[0])[0][0];
  // Place-link intercept is common within a race, and cannot change the ranking.
  return {w:v.map(x=>x/s*100),b:eb.some(x=>x>-1e5)?pick(ep):null}
 }
 function freeze(rec,rows,prior){
  if(!research730.official(rec)||!rec.pdfPedigree609||rows.length!==rec.predictions.length||!rows.every((h,i)=>+h.number===+rec.predictions[i].number)||prior.some(h=>research730.official(h)&&game515.key(h.race)===game515.key(rec.race)))return null;
  const d=currentFactors740(rows,rec.race),X=d.map(x=>x.features),q=infer(rec.predictions,X);
  if(!q||d.filter(x=>x.form.n||x.jockey.all.score!==null||x.blood.some(b=>b.all.score!==null)).length<2)return null;
  return {edition:fit740.edition,id:fit740.id,through:2026,values:rec.predictions.map((p,i)=>[+p.number,q.w[i],X[i],[+(d[i].form.n>0),+(d[i].form.speed.n>0),...d[i].blood.map(b=>+(b.all.score!==null)),+(d[i].jockey.all.score!==null),+d[i].conflict]]),expertB:q.b}
 }
 function valid(h){
  const f=h.forward740;if(f==null)return true;
  try{
   const ps=h.predictions;
   if(f.edition!==fit740.edition||f.id!==fit740.id||f.through!==2026||!research730.official(h)||!h.pdfPedigree609||!Array.isArray(f.values)||f.values.length!==ps.length||new Set(ps.map(p=>+p.number)).size!==ps.length||ps.some(p=>!Number.isInteger(+p.number)||+p.number<1||+p.number>18))return false;
   if(!f.values.every((v,i)=>Array.isArray(v)&&v.length===4&&v[0]===+ps[i].number&&Number.isFinite(v[1])&&v[1]>=0&&v[1]<=100.000001&&Array.isArray(v[3])&&v[3].length===7&&v[3].every(x=>x===0||x===1)))return false;
   const q=infer(ps,f.values.map(v=>v[2]));return !!q&&q.b===f.expertB&&q.w.every((x,i)=>Math.abs(x-f.values[i][1])<1e-5)
  }catch{return false}
 }
 function collect(hs,results){
  const first=research730.first(hs),covered=[],evaluated=[];let pending=0,excluded=0;
  const pick=(ps,k)=>ps.slice().sort((a,b)=>b[k]-a[k]||+a.number-+b.number)[0]?.number;
  for(const h of first.records){
   if(!h.forward740||!valid(h))continue;covered.push(h);
   const rr=results.filter(r=>r?.race&&game515.key(r.race)===game515.key(h.race)).sort((a,b)=>(Date.parse(b.updatedAt||b.recordedAt)||0)-(Date.parse(a.updatedAt||a.recordedAt)||0))[0];
   let res;try{res=result602(h,rr)}catch{excluded++;continue}if(!res){pending++;continue}
   if(res.excluded||!rr||['grade','surface','distance'].some(k=>String(rr.race[k]??'')!==String(h.race[k]??''))){excluded++;continue}
   const a=h.predictions,vs=h.forward740.values,b=vs.map(v=>({number:v[0],win:v[1]})),k0=+pick(a,'win'),k1=+pick(b,'win'),eb0=a.filter(p=>p.expertMarks?.suitability==='◎'),eb1=h.forward740.expertB;
   const calc=(p,k)=>{const w=p.find(x=>+x.number===res.winner)?.win/100;return [+(k===res.winner),+res.top3.has(k),k===res.winner?res.payout:0,-Math.log(Math.max(1e-15,w)),total(p.map(x=>(x.win/100-(+x.number===res.winner))**2))]};
   const ex=n=>[+(n===res.winner),+res.top3.has(n),n===res.winner?res.payout:0];
   evaluated.push({date:h.race.date,key:game515.key(h.race),pay:res.payout,m:[calc(a,k0),calc(b,k1)],ex:eb0.length===1&&eb1?[ex(+eb0[0].number),ex(eb1)]:null});
  }
  return {first: first.records,reference:first.reference,covered,evaluated,pending,excluded}
 }
 return {infer,freeze,valid,collect,mean}
})();
function freeze740(rec,rows){try{return research740.freeze(rec,rows,history)}catch(e){console.warn('R740 検証候補を保存できませんでした。正式予想は維持します。',e);return null}}
function validForward740(h){return research740.valid(h)}
let diagnosticsPromise740=null;
function load740(){if(!diagnosticsPromise740)diagnosticsPromise740=fetch('data/models/research-diagnostics-7.4.0.json').then(r=>{if(!r.ok)throw Error('読込失敗');return r.json()}).then(d=>{if(d.schema!==1||d.rows?.length!==501||d.featureNames?.length!==25)throw Error('形式不一致');return d}).catch(e=>{diagnosticsPromise740=null;throw e});return diagnosticsPromise740}
const axis740={
 course:r=>r.course,surface:r=>r.surface,distance:r=>Factors740.band(r.distance),grade:r=>r.grade,going:r=>r.going||'不明',
 n:r=>r.n<=9?'5〜9頭':r.n<=13?'10〜13頭':r.n<=16?'14〜16頭':'17〜18頭',
 age:r=>r.topMeta.age?String(r.topMeta.age)+'歳':'不明',
 style:r=>({前:'前方',中:'中団',後:'後方'}[r.topMeta.style]||'不明'),
 rest:r=>r.topMeta.rest==null?'不明':r.topMeta.rest<=28?'28日以下':r.topMeta.rest<=60?'29〜60日':r.topMeta.rest<=120?'61〜120日':'121日以上',
 change:r=>r.topMeta.change==null?'不明':r.topMeta.change>=200?'200m以上延長':r.topMeta.change<=-200?'200m以上短縮':'同程度'
};
const f740=(v,d=4)=>Number.isFinite(v)?v.toFixed(d):'—',p740=v=>Number.isFinite(v)?(v*100).toFixed(2)+'%':'—',roi740=v=>Number.isFinite(v)?v.toFixed(2)+'%':'—';
async function drawDiagnostics740(){
 if(!$('diagnostics740')?.open)return;
 const root=$('diagnosticsBody740');root.textContent='検証記録を読み込んでいます…';
 try{
  const d=await load740(),y=$('year740').value,axis=$('axis740').value,rows=d.rows.filter(r=>y==='all'||r.date.startsWith(y)),s=d.summary[y],mean=research740.mean,group=new Map();
  for(const r of rows){const k=axis740[axis](r)||'不明';if(!group.has(k))group.set(k,[]);group.get(k).push(r)}
  const aiM=v=>[p740(v[0]),p740(v[1]),roi740(v[2]),f740(v[3]),f740(v[4]),f740(v[5]),f740(v[6]),f740(v[7],3)];
  let html='<h4>25因子による研究候補</h4><p>'+s.n+'戦（'+s.days+'開催日）／ 前年末までに学習、評価年で検証。血統カタログは後日収録のため遡及検証です。</p>'+grid57(['方式','単勝的中率','本命3着内率','単勝回収率','勝率対数損失','勝率Brier','3着内対数損失','3着内Brier','3着内TOP3平均的中頭数'],s.m.map((v,i)=>[i?'25因子候補':'現行AI',...aiM(v)]));
  html+='<p>勝率対数損失差 95%区間 '+s.ci.map(v=>f740(v[3])).join('〜')+' ／ 同一高配当3戦除外後の回収率 現行 '+roi740(s.trim[0])+'・候補 '+roi740(s.trim[1])+'。勝率候補は過去審査'+(d.gate.win?'通過':'未通過')+'、3着内率は'+(d.gate.place?'通過':'未通過')+'。正式採用は保留。</p>';
  html+='<h4>現行AIの弱点分析（予想1位基準）</h4>'+grid57(['条件','戦数','1着率','3着内率','単勝回収率','予想1位の平均勝率','勝率誤差※','勝馬の平均予想順位','少数標本'],[...group].sort((a,b)=>a[0].localeCompare(b[0],'ja',{numeric:true})).map(([k,a])=>{
   const hit=mean(a.map(r=>r.metric[0][0])),prob=mean(a.map(r=>r.pTop));return [k,a.length,p740(hit),p740(mean(a.map(r=>r.metric[0][1]))),roi740(mean(a.map(r=>r.metric[0][2]))),p740(prob),f740(100*(hit-prob),2)+'pt',f740(mean(a.map(r=>r.winnerRank)),2),a.length<30?'30戦未満':'参考']
  }))+'<p>※実際の1着率−平均予想勝率。原因の断定ではなく探索的な分析です。間隔・距離変更は内蔵対象競走との比較であり、完全な全出走歴ではありません。</p>';
  html+='<h4>予想1位が3着内に入らなかったレース（予想勝率上位10戦）</h4>'+grid57(['日・競馬場・R','AI1位馬番','勝馬番','1位勝率','勝馬の予想順位','勝馬の予想勝率'],rows.filter(r=>!r.metric[0][1]).sort((a,b)=>b.pTop-a.pTop).slice(0,10).map(r=>[r.id,r.top,r.winner,p740(r.pTop),r.winnerRank,p740(r.pWinner)]));
  html+='<h4>専門家ごとの独立研究（◎単勝）</h4>'+grid57(['専門家','方式','◎勝率','◎3着内率','◎単勝回収率','過去審査'],s.expert.flatMap((v,i)=>v.map((m,j)=>['専門家'+'ABCD'[i],j?'候補':'現行',p740(m[0]),p740(m[1]),roi740(m[2]),j?(d.gate.experts[i]?'通過':'未通過'):'—'])));
  const starts=rows.reduce((a,r)=>a+r.n,0),counts=['父','母','母父'].map((x,k)=>[x,rows.reduce((a,r)=>a+r.parentCoverage[k],0)]);
  html+='<h4>研究因子の観測量</h4>'+grid57(['材料','頭数（延べ）','充足率'],[...counts,...['speed','form','jockey'].map((k,i)=>[['条件補正タイム','近走','騎手'][i],rows.reduce((a,r)=>a+r.coverage[k],0)])].map(([k,n])=>[k,n+' / '+starts,p740(n/starts)]));
  html+='<p>速度は同条件の過去レース中央値との比較、上がり・終盤順位変化は観測された相対値。血統特性は他の産駒の実績です。払戻は評価のみに用い、人気・オッズは使用していません。2027年の既存候補は固定し、新しい勝率候補と専門家B候補を別枠で実戦検証します。</p>';
  root.innerHTML=html
 }catch(e){root.textContent='検証データを読み込めませんでした。ファイルの配置を確認してください。';console.warn(e)}
}
function pairCI740(rs){
 const dates=new Map();for(const r of rs){const a=dates.get(r.date)||[0,0,0];a[0]++;a[1]+=r.m[1][3]-r.m[0][3];a[2]+=r.m[1][2]-r.m[0][2];dates.set(r.date,a)}
 const blocks=[...dates.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(x=>x[1]);if(blocks.length<30)return null;
 let seed=740;const out=[[],[]];for(let k=0;k<2000;k++){const s=[0,0,0];for(let j=0;j<blocks.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const a=blocks[Math.floor(seed/4294967296*blocks.length)];for(let i=0;i<3;i++)s[i]+=a[i]}out[0].push(s[1]/s[0]);out[1].push(s[2]/s[0])}
 return out.map(a=>{a.sort((x,y)=>x-y);return [a[49],a[1949]]})
}
let qualityRun740=0;
async function drawQuality740(){
 const root=$('qualityBody740');if(!$('futureQuality740')?.open||!root)return;
 const run=++qualityRun740,c=research740.collect(history,raceResults),rs=c.evaluated,mean=research740.mean,p=c.covered.flatMap(h=>h.forward740.values),n=p.length;
 let html='<p>新規研究候補 '+esc(fit740.id)+'。2026年までの勝率759戦、専門家B '+fit740.expertB.n+'戦で学習（全馬のB評価材料が揃うレース）。初回発走前の公式保存時だけ記録し、既存記録に遡及しません。</p><p>初回公式 '+c.first.length+'戦 ／ 新候補保存 '+c.covered.length+'戦 ／ 未保存 '+(c.first.length-c.covered.length)+'戦 ／ 結果待ち '+c.pending+'戦 ／ 対象外 '+c.excluded+'戦 ／ 検証済 '+rs.length+'戦。</p>';
 const labels=['近走材料','条件補正タイム','父の材料','母の材料','母父の材料','騎手の材料','血統照合不一致'];
 const historyRaw=c.first.flatMap(h=>h.predictions||[]);
 if(historyRaw.length){html+='<h4>固定時の出馬表の項目入力状況</h4>'+grid57(['項目','取得数','割合'],[['騎手',h=>!!h.jockey],['父',h=>!!h.sire609],['母',h=>!!h.dam609],['母父',h=>!!h.damsire609],['過去走',h=>!!h.pastRuns?.length||!!h.entryPastRuns?.length]].map(([k,fn])=>{const q=historyRaw.filter(fn).length;return [k,q+' / '+historyRaw.length,p740(q/historyRaw.length)]}))}
 if(n){
  let past=null;try{past=await load740()}catch{}
  const oldN=past?.rows.reduce((a,r)=>a+r.n,0)||0,oldCounts=oldN?[...['form','speed'].map(k=>past.rows.reduce((a,r)=>a+r.coverage[k],0)),...Array.from({length:3},(_,k)=>past.rows.reduce((a,r)=>a+r.parentCoverage[k],0)),past.rows.reduce((a,r)=>a+r.coverage.jockey,0),null]:[];
  html+='<h4>記録時の研究材料の充足率</h4>'+grid57(['材料','記録数','実戦','過去比較（遡及）','差'],labels.map((label,i)=>{const v=p.filter(x=>x[3][i]===1).length,b=oldCounts[i]==null?null:oldCounts[i]/oldN;return [label,v+' / '+n,p740(v/n),b==null?'—':p740(b),b==null?'—':f740((v/n-b)*100,1)+'pt']}))+'<p>母の材料など、欠損率の変化を監視します。30戦未満では傾向の判断を控えます。</p>'
 }
 if(rs.length){
  const row=(a,k,src)=>[p740(mean(a.map(r=>r[src][k][0]))),p740(mean(a.map(r=>r[src][k][1]))),roi740(mean(a.map(r=>r[src][k][2])))];
  const loss=i=>mean(rs.map(r=>r.m[i][3]));const brier=i=>mean(rs.map(r=>r.m[i][4]));
  html+='<h4>同一レースの単勝100円換算比較</h4>'+grid57(['方式','戦数','的中率','3着内率','単勝回収率','勝率対数損失','Brier'],[0,1].map(k=>[k?'新25因子候補':'現行AI',rs.length,...row(rs,k,'m'),f740(loss(k)),f740(brier(k))]));
  const trimmed=rs.slice().sort((a,b)=>b.pay-a.pay||a.key.localeCompare(b.key)).slice(3),ci=pairCI740(rs),days=new Set(rs.map(r=>r.date)).size,h1=rs.filter(r=>r.date<'2027-07-01'),h2=rs.filter(r=>r.date>='2027-07-01');
  if(trimmed.length)html+='<p>共通高配当3戦を除いた回収率：現行 '+roi740(mean(trimmed.map(r=>r.m[0][2])))+' ／ 候補 '+roi740(mean(trimmed.map(r=>r.m[1][2])))+'。</p>';
  if(ci)html+='<p>開催日単位2,000回・対応95%区間（候補−現行）：勝率対数損失 '+ci[0].map(x=>f740(x)).join('〜')+' ／ 回収率 '+ci[1].map(x=>f740(x,2)).join('〜')+'pt。</p>';
  html+='<p>開催日 '+days+'日 ／ 上半期 '+h1.length+'戦・下半期 '+h2.length+'戦。審査目安：200戦、60日、各半期50戦以上。</p>';
  const ex=rs.filter(r=>r.ex);
  if(ex.length)html+=grid57(['専門家B','戦数','◎勝率','◎3着内率','◎単勝回収率'],[0,1].map(k=>[k?'独立候補':'現行',ex.length,...row(ex,k,'ex')]));
  html+='<p>'+ (rs.length<200?'200戦以上を採用審査の最低目安とします。':'標本数の目安に到達。年度終了後、両半期と高配当依存、期間別損失・区間を確認してください。')+' 正式採用は自動で行いません。</p>';
 }
 if(!n)html+='<p>出馬表から新たな対象レースを予想・発走前に固定保存すると、材料と成績の記録が始まります。</p>';
 if(run===qualityRun740&&$('futureQuality740')?.open)root.innerHTML=html
}
function init740(){
 $('diagnostics740').addEventListener('toggle',drawDiagnostics740);$('year740').onchange=$('axis740').onchange=drawDiagnostics740;
 $('futureQuality740').addEventListener('toggle',drawQuality740)
}

function saved740(h){
 if(!h.forward740||!validForward740(h))return '';
 const f=h.forward740;return fold154('保存時の25因子研究候補（'+esc(f.id)+'）',grid57(['馬番','名前','現行 勝率','独立候補 勝率','専門家B候補'],f.values.map((v,i)=>[v[0],h.predictions[i].name,pct(h.predictions[i].win),pct(v[1]),f.expertB===v[0]?'◎':'—'])));
}
