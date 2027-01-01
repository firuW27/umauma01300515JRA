/* Research-only analytics. Existing official probabilities, saved records and marks remain untouched. */
let ratingMemo750=null,researchPromise750=null;
function ratingIndex750(date){
 if(!ratingMemo750||ratingMemo750.date!==date||ratingMemo750.archive!==archive60)
  ratingMemo750={date,archive:archive60,ix:Rating750.build(archive60,date)};
 return ratingMemo750.ix;
}
function drawRating750(){
 const el=$('ratingBody750');if(!$('ratingPanel750')?.open||!el)return;
 if(!archive60.length||!horses.length){el.textContent='出馬表を取り込むと表示します。';return}
 try{
  const r=raceInfo(),field=horses.slice().sort((a,b)=>+a.number-+b.number),a=Rating750.describe(ratingIndex750(r.date),r,field);
  const point=(n,v)=>n?Math.round(v):'—',trend=x=>!x.trendOK?'—':(x.trend>=0?'+':'')+Math.round(x.trend);
  el.innerHTML='<p>対戦相手の強さを考慮し、内蔵の重賞・L・OPの成績から能力を評価します。1500が基準。長期休養では評価を基準に近づけます。</p><div class="ratingScroll750" tabindex="0" role="region" aria-label="能力レーティング一覧"><table class="ratingTable750"><thead><tr><th>馬番</th><th>馬名</th><th>総合</th><th>今回条件</th><th>芝・ダート</th><th>近走変化</th><th>過去走</th></tr></thead><tbody>'+field.map((h,i)=>{const x=a[i];return '<tr><td><span class="gate-bib '+(JRA_FRAME_CLASS[+h.gate]||'frame-none')+'">'+esc(h.number)+'</span></td><th scope="row">'+esc(h.name)+'</th><td>'+point(x.n,x.rating)+'</td><td>'+point(x.cn,x.context)+'</td><td>'+point(x.sn,x.surface)+'</td><td class="'+(x.trendOK?(x.trend>=0?'up750':'down750'):'')+'">'+trend(x)+'</td><td>'+x.n+'走</td></tr>'}).join('')+'</tbody></table></div><p class="hint">今回条件は芝・ダートと距離区分。変化は直近2走後とその前最大3走後の評価差。3走未満は「—」。一般競走等の未収録成績は含まず、正式AI予想とは別の参考指標です。</p>';
 }catch(e){el.textContent='能力評価に使用できるデータを確認してください。';console.warn(e)}
}
const Pedigree750=(()=>{
 const fields=['sire609','dam609','damsire609'];
 const jst=t=>Number.isFinite(Date.parse(t))?new Date(Date.parse(t)+32400000).toISOString().slice(0,10):'';
 function local(date,entries){
  const map=new Map(),conflict=new Set();
  for(const e of entries){
   if(e.source!=='pdf'||!e.race?.date||e.race.date>=date||!jst(e.registeredAt)||jst(e.registeredAt)>=date)continue;
   for(const h of e.horses||[]){
    const k=identity609(h,e.race.date),p=pedigreeFields609(h);if(!k||!pedAvailable611(p)||conflict.has(k))continue;
    const old=map.get(k);if(old&&!compatiblePed611(old,p,pedigreeCatalog609.retrievedAt<date)){map.delete(k);conflict.add(k);continue}
    map.set(k,{...mergePed611(old||{},p,pedigreeCatalog609.retrievedAt<date).p,source:'過去PDF'})
   }
  }
  return {map,conflict}
 }
 function grandparents(e,date='9999-12-31'){
  if(!e?.qid)return null;
  const a=pedigreeCatalog609.ancestors||{},m=maternal614.date<date?maternal614.maternal?.[e.parentIds?.dam609]:null,p=a[e.parentIds?.sire609],d=a[e.parentIds?.dam609];
  // For each edge only a unique QID is accepted, never a same-name guess.
  const edge=(x,y)=>x&&y&&x.qid!==y.qid?null:x?.qid?x:y?.qid?y:null;
  const fatherSire=edge(p?.sire,null),fatherDam=edge(p?.dam,null),motherSire=edge(d?.sire,e.parentIds?.damsire609?{qid:e.parentIds.damsire609,label:e.damsire609}:null),motherDam=edge(d?.dam,m?.dam);
  return [fatherSire,fatherDam,motherSire,motherDam].map(x=>x?.qid&&x?.label?{qid:x.qid,label:x.label}:null)
 }
 function counts(){
  const entries=pedigreeCatalog609.entries||[],a=entries.map(e=>grandparents(e));
  return {horses:entries.length,edges:[0,1,2,3].map(i=>a.filter(x=>x?.[i]).length),four:a.filter(x=>x?.every(Boolean)).length}
 }
 function describe(h,r,localCat){
  const k=identity609(h,r.date),publicEntry=pedPublic611.get(k),e=publicEntry&&publicEntry.observedAt<r.date?publicEntry:null;
  const cur=pedigreeFields609(h),loc=localCat.map.get(k),useAliases=pedigreeCatalog609.retrievedAt<r.date;
  const conflict=localCat.conflict.has(k)||!!(loc&&!compatiblePed611(cur,loc,useAliases))||!!(e&&(!compatiblePed611(cur,e,useAliases)||loc&&!compatiblePed611(loc,e,useAliases)));
  if(conflict)return {conflict:true,p:{},grand:[]};
  const p=mergePed611(mergePed611(cur,e||{},useAliases).p,loc||{},useAliases).p;
  const fromLocal=fields.filter(f=>!cur[f]&&!e?.[f]&&!!loc?.[f]);
  return {conflict:false,p,grand:grandparents(e,r.date)||[],fromLocal};
 }
 return {local,grandparents,counts,describe}
})();
function drawPedSupplement750(){
 const box=$('pedSupplement750'),out=$('pedSupplementBody750');if(!box?.open||!out)return;
 const r=raceInfo(),f=horses.slice().sort((a,b)=>+a.number-+b.number),lc=Pedigree750.local(r.date,entryArchive621);
 const cell=x=>x?esc(x.label):'—';
 out.innerHTML='<p>内蔵血統の識別番号で祖父母を照合します。過去に保存したPDFで一致した情報も確認できます。</p><div class="ratingScroll750" tabindex="0" role="region" aria-label="祖父母と過去PDFの血統"><table class="ratingTable750"><thead><tr><th>馬番</th><th>馬名</th><th>父父</th><th>父母</th><th>母父</th><th>母母</th><th>過去PDF補足</th></tr></thead><tbody>'+f.map(h=>{const d=Pedigree750.describe(h,r,lc);return '<tr><td><span class="gate-bib '+(JRA_FRAME_CLASS[+h.gate]||'frame-none')+'">'+esc(h.number)+'</span></td><th scope="row">'+esc(h.name)+'</th>'+(d.conflict?'<td colspan="5">照合要確認</td>':[0,1,2,3].map(i=>'<td>'+cell(d.grand[i])+'</td>').join('')+'<td>'+ (d.fromLocal.length?d.fromLocal.map(k=>esc(({sire609:'父',dam609:'母',damsire609:'母父'})[k]+' '+d.p[k])).join('・'):'—')+'</td>')+'</tr>'}).join('')+'</tbody></table></div><p class="hint">既存のWikidata CC0構造化データと端末に保存済みのPDFのみを使用。対象日以降の取得情報や不一致は補いません。正式予想の入力には反映しません。</p>';
}
function load750(){if(!researchPromise750)researchPromise750=fetch('data/models/rating-research-7.5.0.json').then(r=>{if(!r.ok)throw Error('read');return r.json()}).then(x=>{if(x.schema!==1||x.name!=='R750'||x.summary?.all?.n!==501)throw Error('format');return x}).catch(e=>{researchPromise750=null;throw e});return researchPromise750}
function joint750(base,features,models){
 const n=base.length;if(n<3||n>18||models.length!==3||features.length!==n||!features.every(x=>x.length===9&&x.every(Number.isFinite))||base.some(x=>!Number.isFinite(x)||x<0)||Math.abs(base.reduce((a,b)=>a+b,0)-1)>1e-5)return null;
 const mean=features[0].map((_,j)=>features.reduce((a,x)=>a+x[j],0)/n);
 const prob=models.map(m=>{
  const l=base.map((p,i)=>Math.log(Math.max(1e-15,p))+.35*Math.tanh(features[i].reduce((sum,x,j)=>sum+Math.max(-3,Math.min(3,(x-mean[j])/m.scale[j]))*m.b[j],0)/.35));
  const max=Math.max(...l),a=l.map(x=>Math.exp(x-max)),sum=a.reduce((x,y)=>x+y,0);return a.map(x=>x/sum)
 });
 const out=[prob[0].slice(),Array(n).fill(0),Array(n).fill(0)];
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(i!==j){
  const a=prob[0][i]*prob[1][j]/prob[1].reduce((s,x,k)=>s+(k===i?0:x),0);out[1][j]+=a;
  const rest=prob[2].reduce((s,x,k)=>s+(k===i||k===j?0:x),0);for(let k=0;k<n;k++)if(k!==i&&k!==j)out[2][k]+=a*prob[2][k]/rest;
 }
 if(out.some(a=>a.some(x=>!Number.isFinite(x)||x<0)||Math.abs(a.reduce((s,x)=>s+x,0)-1)>1e-8))return null;
 return out;
}
let researchRun750=0;
async function drawCurrent750(){
 const root=$('current750Body');if(!$('current750')?.open)return;
 const run=++researchRun750,r=raceInfo();root.textContent='研究モデルを読み込んでいます…';
 if(r.date<'2027-01-01'||!entryRaceInfo?.fromPdf||!archive60.length||horses.length<5){root.textContent='2027年以降の対象レースのPDFを取り込むと表示します。';return}
 try{
  const d=await load750();if(run!==researchRun750||!$('current750').open)return;
  if(raceInfo().date!==r.date||raceInfo().name!==r.name)return;
  const ps=scores().slice().sort((a,b)=>+a.number-+b.number),f=ps.map(p=>horses.find(h=>+h.number===+p.number)||p),a=Rating750.describe(ratingIndex750(r.date),r,f);
  const q=joint750(ps.map(p=>p.win/100),a.map(x=>x.features),d.final);if(!q)throw Error('invalid probability');
  const peak=Math.max(...ps.map(p=>p.win/100)),bin=d.summary.all.calibration.win.find(x=>x[0]==='official'&&peak>=x[1]&&peak<x[2]);
  const calibration=bin&&bin[3]>=30?'<p>現行AIの最高勝率と同じ確率帯（過去501戦の全出走馬対象）：観測 '+bin[3]+'頭、平均予測 '+pct750(bin[4])+'、実際の1着率 '+pct750(bin[5])+'。本レース個別の確率を保証するものではありません。</p>':'<p>現行AIの最高勝率帯の過去観測は少数のため、校正の判断を控えます。</p>';
  root.innerHTML='<p>2026年末までの学習係数を使用。実戦対決・公式予想には反映されず、固定保存もしない研究値です。</p>'+calibration+grid57(['馬番・馬名','現行勝率','候補1着','候補2着','候補3着','候補3着内'],ps.map((p,i)=>[p.number+' '+p.name,fmt750(p.win,2)+'%',...q.map(x=>pct750(x[i])),pct750(q.reduce((s,x)=>s+x[i],0))]));
 }catch(e){if(run===researchRun750)root.textContent='着順確率を計算できません。出馬表を確認してください。';console.warn(e)}
}
const fmt750=(x,n=4)=>Number.isFinite(x)?x.toFixed(n):'—',pct750=x=>Number.isFinite(x)?(100*x).toFixed(2)+'%':'—';
async function drawResearch750(){
 const root=$('research750Body');if(!$('research750Panel')?.open)return;
 root.textContent='検証データを読み込んでいます…';
 try{
  const d=await load750(),s=d.summary.all,mode=['現行AI','同一勝率を用いるPL基準','R750 着順別候補'],p=Pedigree750.counts();
  const metrics=(year,s)=>s.m.map((m,i)=>[year,mode[i],s.n,pct750(m[0]),pct750(m[1]),fmt750(m[2],2)+'%',fmt750(m[3]),fmt750(m[4]),fmt750(m[5]),fmt750(m[6]),fmt750(m[7],3),i?fmt750(s.joint[i-1]):'—']);
  let html='<p>2024年からの前年末までのデータで学習し、2025・2026年の'+s.n+'戦で検証。人気・オッズは不使用。単勝払戻は評価のみ。時系列Eloの9因子と正式AIの基礎勝率から、1着・2着・3着それぞれの条件付き確率を学習しました。各着順の確率合計は1、3着内率合計は3。正式AI・専門家印には未採用です。回収率と勝率対数損失等の改善が確認されないため、採用保留とします。PLはPlackett–Luce（プラケット・ルース）順位モデルの略です。</p>'+grid57(['年','モデル','戦数','1着率','本命3着内','単勝回収率','勝率対数損失','勝率Brier','3着内対数損失','3着内Brier','3着内上位3頭平均的中数','着順同時対数損失'],[...metrics('2025',d.summary['2025']),...metrics('2026',d.summary['2026']),...metrics('全体',s)]);
  html+='<p>開催日単位のブートストラップ95%区間（候補−現行、着順同時のみPL基準との差）：</p>'+grid57(['指標','差の下限','差の上限'],['勝率対数損失','3着内対数損失','着順同時対数損失','単勝回収率差(pt)'].map((x,i)=>[x,fmt750(s.ci[0][i]),fmt750(s.ci[1][i])]));
  html+='<p>内蔵結果の能力集計：'+d.archive.races+'戦、'+d.archive.starts+'走。対象外 '+d.archive.rejected+'戦。検証時の過去走材料あり '+s.covered+' / '+s.starts+'走（'+pct750(s.covered/s.starts)+'）。</p><h4>確率校正の観測（2025〜2026年）</h4><p>確率帯ごとの平均予測・実際の頻度。30頭未満は参考。評価年で確率を再学習していません。</p>';
  for(const [k,title] of Object.entries({win:'1着',place:'3着内',second:'2着',third:'3着'}))html+='<details class="fold57"><summary>'+title+'の確率校正</summary>'+grid57(['方式','予測帯','頭数','平均予測','実際','差','材料'],s.calibration[k].map(([l,lo,hi,n,a,b])=>[l==='official'?'現行':'候補',fmt750(lo*100,0)+'〜'+fmt750(Math.min(1,hi)*100,0)+'%',n,pct750(a),pct750(b),a==null?'—':fmt750(100*(b-a),2)+'pt',n<30?'少数':'参考']))+'</details>';
  html+='<h4>血統の補足データ</h4>'+grid57(['項目','照合頭数'],[['父父',p.edges[0]],['父母',p.edges[1]],['母父',p.edges[2]],['母母',p.edges[3]],['祖父母4頭',p.four],['内蔵血統の対象',p.horses]])+'<p>既存のCC0識別番号付き血統から祖父母を照合した件数です。新規外部収集や新規馬の追加ではありません。端末内の過去PDFを別集計で補足表示します。</p>';
  root.innerHTML=html;
 }catch(e){root.textContent='検証データが読み込めません。更新ファイルの配置を確認してください。';console.warn(e)}
}
function init750(){
 $('ratingPanel750').addEventListener('toggle',drawRating750);
 $('current750').addEventListener('toggle',drawCurrent750);
 $('pedSupplement750').addEventListener('toggle',drawPedSupplement750);
 $('bloodPanel609').addEventListener('toggle',drawPedSupplement750);
 $('research750Panel').addEventListener('toggle',drawResearch750);
 $('registryBody750').innerHTML=grid57(['モデル','用途','状態'],[['正式AI','勝率・3着内率・競走能力','運用中'],['専門家A〜D','独立予想・対決','運用中'],['R730','2027年初回固定の独立検証','固定・継続'],['R740','25因子勝率・専門家B独立検証','固定・継続'],['R750','時系列能力・着順別確率','研究のみ・正式予想に未採用']])+'<p>固定済み予想と既存2027年検証候補は更新しません。未知レースで評価し、正式採用は別途判断します。</p>';
}
