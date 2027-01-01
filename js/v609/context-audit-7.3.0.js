/* Read-only race-context experiment. Lazy-loaded report; no official score,
   expert, wager, snapshot or user data writes. */
const contextAudit720=(()=>{
 const periods=['all','2025','2026'],axes=['surface','distance','grade','age','going'],
  metrics=['勝率1位の1着率','勝率1位の3着内率','単勝回収率','勝率 対数損失','勝率 Brier','3着内率 対数損失','3着内率 Brier','3着内予想TOP3 平均的中頭数'];
 const finite=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isFinite);
 const interval=a=>Array.isArray(a)&&a.length===2&&a.every(v=>finite(v,8))&&a[0].every((v,i)=>v<=a[1][i]);
 function validSummary(s,n,ci){
  return s?.n===n&&Number.isInteger(s.days)&&s.days>0&&s.days<=n&&Array.isArray(s.metrics)&&s.metrics.length===3&&s.metrics.every(a=>finite(a,8))&&(ci?interval(s.deltaCI)&&interval(s.commonCI):s.deltaCI===null&&s.commonCI===null)&&(n>3?finite(s.trimROI,3):s.trimROI===null);
 }
 function validate(d){
  if(d?.schema!==1||d.edition!=='C720'||d.aligned!==1013||d.features!==82||d.through!==2026||d.adopted!==false||!d.axes||!axes.every(k=>typeof d.axes[k]==='string')||!Array.isArray(d.terms)||d.terms.length!==16||d.terms.some(x=>!axes.includes(x.axis)||typeof x.group!=='string'))throw Error('条件適応データ形式');
  if(!Array.isArray(d.training)||d.training.length!==2)throw Error('学習件数形式');
  for(const [year,train,test] of [[2025,258,248],[2026,506,253]]){
   const q=d.training.find(x=>x.year===year);
   if(!q||q.train!==train||q.test!==test||axes.some(k=>{const c=q.support?.[k];return !c||Object.values(c).some(n=>!Number.isSafeInteger(n)||n<0)||Object.values(c).reduce((s,n)=>s+n,0)!==train||!Number.isInteger(q.applied?.[k])||q.applied[k]<0||q.applied[k]>test}))throw Error('条件件数形式');
  }
  for(const y of periods){
   const n={all:501,2025:248,2026:253}[y],s=d.summary?.[y];
   if(!validSummary(s,n,true))throw Error('集計形式');
   for(const k of axes){
    const a=d.breakdown?.[y]?.[k];
    if(!Array.isArray(a)||!a.length||new Set(a.map(x=>x.label)).size!==a.length||a.some(x=>typeof x.label!=='string'||!Number.isInteger(x.n)||x.n<1||!validSummary(x,x.n,false)||!Number.isInteger(x.supported)||x.supported<0||x.supported>x.n)||a.reduce((s,x)=>s+x.n,0)!==n)throw Error('条件内訳形式');
   }
  }
  for(const k of ['win','place']){
   const c=d.checks?.[k];if(!Array.isArray(c)||c.length!==(k==='win'?8:6)||c.some(x=>typeof x.name!=='string'||typeof x.pass!=='boolean')||d.gate?.[k]!==c.every(x=>x.pass))throw Error('採用条件形式');
  }
  return d;
 }
 const signed=(x,d=4)=>(x>0?'+':'')+x.toFixed(d);
 function fmt(x,i,diff=false){
  if(i<2)return (diff?signed(100*x,2):(100*x).toFixed(2))+(diff?' pt':'%');
  if(i===2)return (diff?signed(x,2):x.toFixed(2))+(diff?' pt':'%');
  return diff?signed(x):x.toFixed(4);
 }
 function render(d,y,axis,metric){
  if(!periods.includes(y))y='all';if(!axes.includes(axis))axis='surface';if(!Number.isInteger(metric)||metric<0||metric>7)metric=2;
  const s=d.summary[y];
  $('contextMetrics720').innerHTML=grid57(['評価指標','現行AI','条件共通候補','条件適応候補','現行との差95%区間','共通候補との差95%区間'],metrics.map((k,i)=>[k,...s.metrics.map(a=>fmt(a[i],i)),s.deltaCI.map(a=>fmt(a[i],i,true)).join('〜'),s.commonCI.map(a=>fmt(a[i],i,true)).join('〜')]));
  const g=d.breakdown[y][axis];
  $('contextGroups720').innerHTML=grid57([d.axes[axis],'戦数','材料あり','現行AI','条件共通候補','条件適応候補','現行との差','標本'],g.map(a=>[a.label,a.n,a.supported,...a.metrics.map(m=>fmt(m[metric],metric)),fmt(a.metrics[2][metric]-a.metrics[0][metric],metric,true),a.n<30?'少数':a.n<100?'参考':'継続検証']));
  const sp=d.training.filter(a=>y==='all'||String(a.year)===y);
  $('contextSupport720').innerHTML=grid57(['評価年','条件軸','学習条件','前年までの戦数','収縮率'],sp.flatMap(a=>axes.flatMap(k=>Object.entries(a.support[k]).map(([label,n])=>[a.year,d.axes[k],label,n,label==='不明'||n<30?'0%（補正なし）':(100*n/(n+80)).toFixed(1)+'%']))));
  $('contextTerms720').innerHTML=grid57(['条件軸','関連する特徴量群'],axes.map(a=>[d.axes[a],d.terms.filter(x=>x.axis===a).map(x=>x.group).join('、')]));
  $('contextGate720').innerHTML=grid57(['対象','過去検証の条件','判定'],Object.entries(d.checks).flatMap(([k,c])=>c.map(x=>[k==='win'?'勝率':'3着内率',x.name,x.pass?'通過':'未通過'])))+
  grid57(['対象','過去検証','正式採用'],['win','place'].map(k=>[k==='win'?'勝率':'3着内率',d.gate[k]?'全基準通過・実戦待ち':'基準未通過','現行維持']))+
  '<p class="hint">全501戦の高配当3戦共通除外後の単勝回収率：現行 '+esc(d.summary.all.trimROI[0].toFixed(2))+'% ／ 条件共通 '+esc(d.summary.all.trimROI[1].toFixed(2))+'% ／ 条件適応 '+esc(d.summary.all.trimROI[2].toFixed(2))+'%。</p>';
  $('contextMethod720').innerHTML=grid57(['項目','内容'],[
   ['対象','2023〜2026年の照合1,013戦、評価は2025年248戦・2026年253戦'],
   ['学習','2025年の評価は2024年258戦、2026年は2024〜2025年506戦'],
   ['条件','芝ダ、距離、格、登録全馬の年齢構成、馬場状態。ハンデ区分は確認できないため推測しない'],
   ['構造','条件共通の既存82特徴量を基礎に、5軸と特徴量群の16個の相互作用を小さく追加'],
   ['確率','勝率合計100%、3着内率合計300%を維持'],
   ['過学習対策','共通係数固定・L2正則化・補正上限・条件別の学習件数による収縮'],
   ['入力','人気・払戻・今回の着順等を特徴量にしない。払戻金は評価のみ'],
   ['留意点','2026年末の血統カタログを遡及利用。確定馬場と予想時の馬場が異なる場合がある。過去のデータでの遡及比較であり実戦の保証はない'],
   ['運用','2027年の初回公式予想を固定保存すると、研究候補も同時に保存し実戦比較へ。正式予想は変更しない']]);
  $('contextStatus720').textContent=(y==='all'?'2025〜2026年':y+'年')+' ／ '+s.n+'戦（'+s.days+'開催日） ／ 本予想は現行維持';
 }
 return {axes,metrics,validate,render};
})();
let contextLoad720=null,contextData720=null,contextRequest720=0;
function loadContext720(){
 if(!contextLoad720)contextLoad720=fetch('data/models/context-audit-7.2.0.json').then(r=>{if(!r.ok)throw Error('読込失敗');return r.json()}).then(contextAudit720.validate).catch(e=>{contextLoad720=null;throw e});
 return contextLoad720;
}
async function refreshContext720(){
 if(!$('contextAudit720')?.open||!$('devMetrics606')?.open||!$('devAppendix606')?.open)return;
 const id=++contextRequest720;
 try{
  if(!contextData720){$('contextStatus720').textContent='条件別検証を読み込み中…';contextData720=await loadContext720()}
  if(id!==contextRequest720||!$('contextAudit720').open||!$('devMetrics606').open||!$('devAppendix606').open)return;
  contextAudit720.render(contextData720,$('contextYear720').value,$('contextAxis720').value,Number($('contextMetric720').value));$('contextBody720').hidden=false;
 }catch(e){
  if(id!==contextRequest720)return;
  $('contextBody720').hidden=true;$('contextStatus720').textContent='条件別検証を表示できません。ファイルの配置を確認し、項目を開き直してください。';console.warn('GRaSim context audit',e);
 }
}
function init720(){
 const labels=['芝・ダート','距離','競走区分','年齢構成','馬場状態'];
 $('contextAxis720').innerHTML=contextAudit720.axes.map((k,i)=>'<option value="'+k+'">'+esc(labels[i])+'</option>').join('');
 $('contextMetric720').innerHTML=contextAudit720.metrics.map((k,i)=>'<option value="'+i+'">'+esc(k)+'</option>').join('');$('contextMetric720').value='2';
 for(const id of ['contextYear720','contextAxis720','contextMetric720'])$(id).onchange=refreshContext720;
 for(const id of ['contextAudit720','devMetrics606','devAppendix606'])$(id).addEventListener('toggle',()=>{if($(id).open)refreshContext720()});
}
