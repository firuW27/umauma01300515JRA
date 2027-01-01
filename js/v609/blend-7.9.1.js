/* R791: one fixed-weight research comparison, derived from immutable R790
   pre-race data. No new fitted coefficients, no change to the official AI,
   experts, marks, virtual tickets, or the backup schema. */
const Blend791=(()=>{
 const names=['現行AI','血統条件統合','50:50統合候補'];
 const release='2027-01-02';
 const values=v=>v.map(a=>[a[0],a[1],a[2],a[5],a[6],(a[1]+a[5])/2,(a[2]+a[6])/2]);
 const aggregate=rows=>rows.length?names.map((_,i)=>rows[0].m[i].map((_,j)=>rows.reduce((s,r)=>s+r.m[i][j],0)/rows.length)):null;
 function collect(history,results){
  const c=research790.collect(history,results),eligible=c.rows.filter(r=>r.date>=release&&r.date<='2027-12-31');
  return {...c,preRelease:c.rows.length-eligible.length,rows:eligible.map(r=>{
   const v=values(r.values);return {...r,values:v,m:[0,1,2].map(i=>research730.metric(v,r.result,i))};
  })};
 }
 return {release,names,values,collect,aggregate};
})();
function comparison791(m,n){
 return grid57(['方式','対象戦','単勝的中率','本命3着内率','単勝回収率','勝率対数損失','3着内対数損失'],m.map((a,i)=>[Blend791.names[i],n,pct(a[0]*100),pct(a[1]*100),pct(a[2]),a[3].toFixed(5),a[5].toFixed(5)]));
}
let blendReport791=null;
async function drawAudit791(){
 const root=$('auditBody791');if(!$('audit791')?.open)return;
 try{
  if(!blendReport791)blendReport791=fetch('data/models/blend-report-7.9.1.json').then(r=>{if(!r.ok)throw Error('read');return r.json()}).then(x=>{if(x.schema!==1||x.model!=='R791-50-50'||x.weight!==.5||x.n!==501)throw Error('schema');return x}).catch(e=>{blendReport791=null;throw e});
  const a=await blendReport791;if(!$('audit791').open)return;
  root.innerHTML='<p>現行AIと血統条件統合候補の勝率・3着内率を各50%ずつ平均する固定方式。混合比率の最適化は行いません。2025・2026年501戦（既検証期間・年末血統遡及利用）の再比較で、未知レースの証明ではありません。</p>'+comparison791(a.summary['全体'].m,a.n)+
  '<h4>年・条件・高額払戻除外別の比較</h4>'+grid57(['区分','戦数','現行回収率','血統統合','50:50候補','現行損失','血統統合','50:50候補'],Object.entries(a.summary).filter(([k,z])=>k!=='全体'&&z.n).map(([k,z])=>[k,z.n,...z.m.map(m=>pct(m[2])),...z.m.map(m=>m[3].toFixed(5))]))+
  '<h4>開催日単位の95%区間（候補−比較対象）</h4>'+grid57(['比較対象','勝率対数損失差','3着内対数損失差','単勝回収率差(pt)'],Object.entries(a.ci).map(([k,v])=>[k,...v.map((a,j)=>a.map(x=>x.toFixed(j===2?2:5)).join('〜'))]))+
  '<p>2026年単独の回収率および血統統合候補との確率精度比較では優位といえないため、正式採用は保留。発走前の固定記録で2027年の実戦検証を行います。</p>';
 }catch(e){root.textContent='検証レポートを読めません。';console.warn(e)}
}
function drawFuture791(){
 const panel=$('future791'),root=$('futureBody791');if(!panel?.open)return;
 try{
  const c=Blend791.collect(history,raceResults),rs=c.rows.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.key.localeCompare(b.key)),n=rs.length,days=new Set(rs.map(x=>x.date)).size,halves=[rs.filter(r=>r.date<'2027-07-01'),rs.filter(r=>r.date>='2027-07-01')];
  let h='<p>2027年1月2日以降の初回発走前公式固定保存済みR790から、結果と独立した固定50:50式で算出します。正式AI・架空馬券は変えません。検証済 '+n+'戦（'+days+'開催日）、R790未保存 '+c.missing+'戦、結果待ち '+c.pending+'戦、除外 '+c.excluded+'戦。</p>';
  if(n){
   h+=comparison791(Blend791.aggregate(rs),n);
   const months=[...new Set(rs.map(x=>x.date.slice(0,7)))];
   h+='<h4>月別・年間累計</h4>'+grid57(['月','当月戦数','現行回収率','血統統合','50:50候補','累計戦数','現行累計','血統統合','50:50候補'],months.map(m=>{const a=rs.filter(x=>x.date.slice(0,7)===m),b=rs.filter(x=>x.date.slice(0,7)<=m);return [m,a.length,...Blend791.aggregate(a).map(x=>pct(x[2])),b.length,...Blend791.aggregate(b).map(x=>pct(x[2]))]}));
   for(const i of [0,1]){const ci=research730.paired(rs,2,i);if(ci)h+='<p>'+Blend791.names[i]+'との差（95%区間）：勝率対数損失 '+ci[0].map(x=>x.toFixed(5)).join('〜')+'、単勝回収率 '+ci[2].map(x=>x.toFixed(2)).join('〜')+'pt。</p>'}
   if(n>10){const q=rs.slice().sort((a,b)=>b.payout-a.payout||a.key.localeCompare(b.key));h+='<h4>高額払戻の影響</h4>'+grid57(['除外数','対象戦','現行回収率','血統統合','50:50候補'],[3,10].map(k=>[k,n-k,...Blend791.aggregate(q.slice(k)).map(x=>pct(x[2]))]))}
  }
  h+='<p>採用審査の最低目安：200戦・60開催日・両半期各50戦（現在 '+halves[0].length+' / '+halves[1].length+'戦）。条件別成績と不確実性も確認し、自動採用はしません。</p>';
  root.innerHTML=h;
 }catch(e){root.textContent='実戦検証を表示できません。';console.warn(e)}
}
function savedBlend791(h){
 if(!h.forward790||!validForward790(h)||h.race?.date<Blend791.release||h.race?.date>'2027-12-31')return '';
 return fold154('固定保存値からの50:50研究候補',grid57(['馬番・馬名','統合勝率','統合3着内率'],Blend791.values(h.forward790.values).map((v,i)=>[v[0]+' '+h.predictions[i].name,pct(v[5]),pct(v[6])])));
}
function init791(){
 initFactor791();
 $('audit791').addEventListener('toggle',drawAudit791);
 $('future791').addEventListener('toggle',drawFuture791);
 const b=$('registryBody750');if(b)b.insertAdjacentHTML('beforeend','<p>R791：現行AI・血統条件統合の固定50:50候補。新たな学習や正式採用はせず、実戦の比較対象として管理します。</p>');
}
