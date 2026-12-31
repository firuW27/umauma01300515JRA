/* Read-only retrospective feature analysis, lazy loaded from bundled JSON.
 * No forecast model, saved forecasts, race results or wager records are mutated. */
const featureAudit713=(()=>{
 const periods=['all','2025','2026'],metricNames=['勝率1位の1着率','勝率1位の3着内率','単勝回収率','勝率 対数損失','勝率 Brier','3着内率 対数損失','3着内率 Brier','3着内予想TOP3 平均的中頭数'];
 const finiteArray=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
 function validate(d){
  const g=d?.groups,n=11;
  if(d?.schema!==1||d.edition!=='F713'||d.through!==2026||d.aligned!==1013||d.nFeatures!==82||d.adopted!==false||!Array.isArray(g)||g.length!==n||g.some(x=>typeof x.name!=='string'||!Array.isArray(x.features)||!x.features.length||x.features.some(f=>typeof f!=='string'))||g.reduce((s,x)=>s+x.features.length,0)!==82)throw Error('特徴量検証データ形式');
  for(const y of periods){
   const s=d.summary?.[y],count={all:501,2025:248,2026:253}[y];
   if(s?.n!==count||!Number.isInteger(s.days)||s.days<1||s.days>s.n||s.metrics?.length!==2||!s.metrics.every(a=>finiteArray(a,8))||s.deltaCI?.length!==2||!s.deltaCI.every(a=>finiteArray(a,8))||s.drop?.length!==n||!s.drop.every(a=>finiteArray(a,2))||s.dropCI?.length!==2||!s.dropCI.every(a=>Array.isArray(a)&&a.length===n&&a.every(b=>finiteArray(b,2)))||!finiteArray(s.trimROI,2))throw Error('検証統計形式');
   if(s.deltaCI[0].some((lo,i)=>lo>s.deltaCI[1][i])||s.dropCI[0].some((lo,i)=>lo.some((v,j)=>v>s.dropCI[1][i][j])))throw Error('区間形式');
  }
  if(!Array.isArray(d.coverage)||d.coverage.length!==2||d.coverage.some(x=>![2025,2026].includes(x.year)||!Number.isInteger(x.train)||!Number.isInteger(x.runners)||!finiteArray(x.nonzero,n)||x.nonzero.some(v=>v<0||v>1)))throw Error('材料形式');
  for(const k of ['win','place']){
   const c=d.checks?.[k];
   if(!Array.isArray(c)||c.length!==(k==='win'?6:4)||c.some(x=>typeof x.name!=='string'||typeof x.pass!=='boolean')||d.gate?.[k]!==c.every(x=>x.pass))throw Error('採用判定形式');
  }
  return d;
 }
 const signed=(x,digits=4)=>(x>0?'+':'')+x.toFixed(digits);
 function formatMetric(x,i,delta=false){
  if(i<2)return (delta?signed(x*100,2): (x*100).toFixed(2))+(delta?' pt':'%');
  if(i===2)return (delta?signed(x,2):x.toFixed(2))+(delta?' pt':'%');
  return delta?signed(x,4):x.toFixed(4);
 }
 function render(d,y='all',k=0){
  const s=d.summary[periods.includes(y)?y:'all'],mode=k===1?1:0;
  $('featureMetrics713').innerHTML=grid57(['評価指標','現行AI','研究用候補','差（候補−現行）','差の95%区間'],metricNames.map((name,i)=>[name,formatMetric(s.metrics[0][i],i),formatMetric(s.metrics[1][i],i),formatMetric(s.metrics[1][i]-s.metrics[0][i],i,true),s.deltaCI.map(a=>formatMetric(a[i],i,true)).join('〜')]));
  const rows=d.groups.map((g,i)=>({name:g.name,n:g.features.length,value:s.drop[i][mode],lo:s.dropCI[0][i][mode],hi:s.dropCI[1][i][mode]})).sort((a,b)=>b.value-a.value);
  $('featureGroups713').innerHTML=grid57(['特徴量群','項目数','除外による損失差','95%区間','評価の方向'],rows.map(r=>[r.name,r.n,signed(r.value,6),signed(r.lo,6)+'〜'+signed(r.hi,6),r.lo>0?'寄与の示唆':r.hi<0?'除外で改善の示唆':'不確実']));
  $('featureList713').innerHTML=grid57(['特徴量群','項目'],d.groups.map(g=>[g.name,g.features.join('、')]));
  $('featureCoverage713').innerHTML=grid57(['特徴量群','2025年 非ゼロ率','2026年 非ゼロ率'],d.groups.map((g,i)=>[g.name,...[2025,2026].map(yr=>(100*d.coverage.find(c=>c.year===yr).nonzero[i]).toFixed(1)+'%')]));
  $('featureGate713').innerHTML=grid57(['予想対象','採用の検証条件','判定'],Object.entries(d.checks).flatMap(([k,cs])=>cs.map(c=>[k==='win'?'勝率':'3着内率',c.name,c.pass?'通過':'未通過'])))+
   grid57(['対象','過去検証','本予想への反映'],['win','place'].map(k=>[k==='win'?'勝率':'3着内率',d.gate[k]?'基準通過・実戦検証待ち':'基準未通過','現行維持']))+
   '<p class="hint">全501戦の高配当3戦除外後の単勝回収率：現行 '+esc(d.summary.all.trimROI[0].toFixed(2))+'% ／ 候補 '+esc(d.summary.all.trimROI[1].toFixed(2))+'%。</p>';
  $('featureMethod713').innerHTML=grid57(['項目','内容'],[
   ['照合対象','2023〜2026年 1,013戦（2023年は材料照合、2024年は準備学習）'],
   ['評価年','2025年248戦・2026年253戦（合計501戦）'],
   ['特徴量','82項目・11群（既存競走材料・騎手・血統・交互作用）'],
   ['学習','2025年の予測は2024年258戦、2026年の予測は2024〜2025年506戦'],
   ['勝率','現行対数確率への有界補正、全頭合計100%'],
   ['3着内率','現行対数オッズへの有界補正、全頭合計300%'],
   ['過学習対策','L2正則化・補正上限・前年までの標準化・同一レース内中心化'],
   ['払戻金','学習に使わず評価だけに利用'],
   ['対象外','完走馬順などを整合できないレース、明確な上位3頭・払戻を確認できないレース'],
   ['判定','両年の誤差・的中成績、勝率候補の回収率・高配当除外の感度、対応95%区間'],
   ['次の確認','合格候補のみ未知レースで固定予想と比較。今回は研究候補の実戦保存は行わない']]);
  $('featureStatus713').textContent=(y==='all'?'2025〜2026年':y+'年')+' ／ '+s.n+'戦（'+s.days+'開催日） ／ 本予想は現行維持';
 }
 return {validate,render,formatMetric};
})();
let featureLoad713=null,featureData713=null,featureRequest713=0;
function loadFeature713(){
 if(!featureLoad713)featureLoad713=fetch('data/models/feature-audit-7.1.3.json').then(r=>{if(!r.ok)throw Error('読込失敗');return r.json()}).then(featureAudit713.validate).catch(e=>{featureLoad713=null;throw e});
 return featureLoad713;
}
async function refreshFeature713(){
 if(!$('featureAudit713')?.open||!$('devMetrics606')?.open||!$('devAppendix606')?.open)return;
 const id=++featureRequest713;
 try{
  if(!featureData713){$('featureStatus713').textContent='特徴量検証を読み込み中…';featureData713=await loadFeature713()}
  if(id!==featureRequest713||!$('featureAudit713').open||!$('devMetrics606').open||!$('devAppendix606').open)return;
  featureAudit713.render(featureData713,$('featureYear713').value,Number($('featureMetric713').value));
  $('featureBody713').hidden=false;
 }catch(e){
  if(id!==featureRequest713)return;
  $('featureBody713').hidden=true;$('featureStatus713').textContent='検証データを表示できません。ファイルの配置を確認し、この項目を開き直してください。';console.warn('GRaSim feature audit',e);
 }
}
function init713(){
 $('featureYear713').onchange=$('featureMetric713').onchange=refreshFeature713;
 for(const id of ['featureAudit713','devMetrics606','devAppendix606'])$(id).addEventListener('toggle',()=>{if($(id).open)refreshFeature713()});
}
