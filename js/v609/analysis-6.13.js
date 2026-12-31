// GRaSim 6.0.9 challenger: previous results only, no popularity/odds, no future results.
const labels609=['現行予想','騎手・条件補正（勝馬学習）','騎手・条件補正（上位着順学習）'];
const pedName609=s=>{const t=String(s||'').normalize('NFKC').trim().replace(/\s+/g,' ');return t.length>=2&&t.length<=80&&!/[<>\n\r]|\d{4}[.\/-]\d|kg|人気|馬体重/.test(t)?t:''};
function parseBlood609(lines){
 const father=lines.map(x=>x.text).map(t=>String(t).normalize('NFKC').trim()).find(t=>/^父\s*[^母]/.test(t));
 const mother=lines.map(x=>x.text).map(t=>String(t).normalize('NFKC').trim()).find(t=>/^母\s*[^父]/.test(t));
 const m=mother?.match(/^母\s*(.*?)\s*\(([^()]+)\)\s*$/);
 return {sire609:pedName609(father?.replace(/^父\s*/,'')),dam609:pedName609(m?m[1]:mother?.replace(/^母\s*/,'')),damsire609:pedName609(m?.[2])};
}
const pedigreeFields609=h=>({sire609:pedName609(h?.sire609),dam609:pedName609(h?.dam609),damsire609:pedName609(h?.damsire609)});
let memoJ609=null;
function jockeyIndex609(date){
 if(memoJ609?.date===date&&memoJ609.archive===archive60)return memoJ609.ix;
 const ix=index609();let i=0;while(i<archive60.length&&archive60[i].date<date){let j=i+1;while(j<archive60.length&&archive60[j].date===archive60[i].date)j++;update609(ix,archive60.slice(i,j));i=j}
 memoJ609={date,archive:archive60,ix};return ix
}
// CC0 public catalog and previous, local PDF observations remain separate.
// The retrieval date is a strict prediction-time cutoff, even for immutable pedigree facts.
const pedFields611=['sire609','dam609','damsire609'];
const pedAvailable611=p=>pedFields611.some(f=>!!p?.[f]);
const pedPublic611=new Map(),pedAliases611=new Map();
for(const h of pedigreeCatalog609.entries||[]){
 const k=identity609(h,h.date);if(k)pedPublic611.set(k,h);
 for(const f of pedFields611){
  const id=h.parentIds?.[f];if(!id)continue;
  for(const label of h.aliases?.[f]||[h[f]]){
   const n=norm609(label);if(!n)continue;
   if(!pedAliases611.has(n))pedAliases611.set(n,id);
   else if(pedAliases611.get(n)!==id)pedAliases611.set(n,null);
  }
 }
}
function pedKey611(label,id,useAliases=true){
 const n=norm609(label);if(!n)return '';
 if(id)return id;
 return useAliases&&pedAliases611.has(n)?pedAliases611.get(n)||'':'name:'+n;
}
function compatiblePed611(a,b,useAliases=true){
 return pedFields611.every(f=>{
  if(!a?.[f]||!b?.[f])return true;
  const x=pedKey611(a[f],a.parentIds?.[f],useAliases),y=pedKey611(b[f],b.parentIds?.[f],useAliases);
  return x&&y?x===y:norm609(a[f])===norm609(b[f])&&!(a.parentIds?.[f]&&b.parentIds?.[f]&&a.parentIds[f]!==b.parentIds[f]);
 });
}
function mergePed611(a,b,useAliases=true){
 const p={...pedigreeFields609(a),parentIds:{...a?.parentIds}};let filled=false;
 for(const f of pedFields611){
  if(!p[f]&&b?.[f]){p[f]=b[f];if(b.parentIds?.[f])p.parentIds[f]=b.parentIds[f];filled=true}
  else if(p[f]&&b?.[f]&&!p.parentIds[f]&&b.parentIds?.[f]&&compatiblePed611({[f]:p[f]},{[f]:b[f],parentIds:{[f]:b.parentIds[f]}},useAliases))p.parentIds[f]=b.parentIds[f];
 }
 return {p,filled};
}
function catalog609(date){
 const map=new Map(),conflict=new Set(),useAliases=pedigreeCatalog609.retrievedAt<date;
 const put=(h,d,source)=>{
  const k=identity609(h,d);if(!k||conflict.has(k))return;
  const p={...pedigreeFields609(h),parentIds:source==='Wikidata'?{...h.parentIds}:{},source,qid:source==='Wikidata'?h.qid:undefined};
  if(!pedAvailable611(p))return;
  const old=map.get(k);
  if(old&&!compatiblePed611(old,p,useAliases)){map.delete(k);conflict.add(k);return}
  if(!old){map.set(k,p);return}
  const merged=mergePed611(old,p,useAliases).p;
  map.set(k,{...merged,qid:old.qid||p.qid,source:old.source===source?source:'Wikidata・過去PDF'});
 };
 for(const h of pedigreeCatalog609.entries||[]){if(h.observedAt<date)put(h,h.date,'Wikidata')}
 for(const rec of history){
  if(!rec.race?.date||rec.race.date>=date||!rec.pdfPedigree609||!game515.official(rec))continue;
  for(const h of rec.predictions||[])put(h,rec.race.date,'過去PDF')
 }
 return {map,conflict}
}
function bloodEvidence609(rows,r){
 const cat=catalog609(r.date),current=new Set(rows.map(h=>identity609(h,r.date))),sire=new Map(),damSire=new Map(),context=context609(r),useAliases=pedigreeCatalog609.retrievedAt<r.date;
 const add=(map,p,f,k,res,ctx)=>{
  const key=pedKey611(p[f],p.parentIds?.[f],useAliases);if(!key)return;
  const z=map.get(key)||{horses:new Set(),n:0,sum:0,cn:0,cs:0};z.horses.add(k);z.n++;z.sum+=res;
  if(ctx){z.cn++;z.cs+=res}map.set(key,z)
 };
 if(cat.map.size){for(const a of archive60){
  if(a.date>=r.date)break;
  const starters=a.runners.filter(h=>+h.rank>0);if(starters.length<3)continue;
  const ctx=context609(a)===context;
  for(const h of starters){
   const k=identity609(h,a.date);if(!k||current.has(k))continue;const p=cat.map.get(k);if(!p)continue;
   const res=(starters.length-h.rank)/(starters.length-1)-.5;
   add(sire,p,'sire609',k,res,ctx);add(damSire,p,'damsire609',k,res,ctx)
  }
 }}
 const info=(m,p,f)=>{
  const z=m.get(pedKey611(p[f],p.parentIds?.[f],useAliases));
  if(!z)return {horses:0,n:0,condition:0,score:null};
  return {horses:z.horses.size,n:z.n,condition:z.cn,score:z.horses.size>=8&&z.cn>=15?z.cs/(z.cn+20):null}
 };
 const values=rows.map(h=>{
  const k=identity609(h,r.date),cur=horses.find(x=>+x.number===+h.number),p=pedigreeFields609(cur),hasPdf=pedAvailable611(p),old=cat.map.get(k),publicEntry=pedPublic611.get(k);
  const mismatch=cat.conflict.has(k)||!!(old&&!compatiblePed611(p,old,useAliases));
  const evalPed=mismatch?{}:mergePed611(p,old,useAliases).p;
  const merged=mismatch?{p,filled:false}:mergePed611(p,old,useAliases);
  let display=merged.p,source=mismatch?'照合不一致（要確認）':hasPdf?(merged.filled?'出馬表・'+old.source:'出馬表'):(old?.source||'未取得'),late=false;
  // Historical display may show data collected later, but must never affect its scores.
  if(!mismatch&&publicEntry&&publicEntry.observedAt>=r.date){
   if(compatiblePed611(display,publicEntry)){
    const later=mergePed611(display,publicEntry);
    if(later.filled){display=later.p;late=true;source=(source==='未取得'?'':source+'・')+'Wikidata（後日収録）'}
   }else source='照合不一致（要確認）';
  }
  return {...pedigreeFields609(display),source,sourceQid:publicEntry?.qid||old?.qid||null,afterCutoff:late,
   sire:info(sire,evalPed,'sire609'),damsire:info(damSire,evalPed,'damsire609')};
 });
 return {known:cat.map.size,conflicts:cat.conflict.size,values}
}
function rankProb609(base,X,m){
 const mean=m.b.map((_,j)=>X.reduce((s,a)=>s+a[j],0)/X.length),l=X.map((a,i)=>Math.log(Math.max(1e-12,base[i]))+.5*Math.tanh(m.b.reduce((s,b,j)=>s+b*clip609((a[j]-mean[j])/m.scale[j],-5,5),0)/.5)),max=Math.max(...l),p=l.map(x=>Math.exp(x-max)),den=p.reduce((s,x)=>s+x,0);return p.map(x=>x/den)
}
function placePL609(p){
 const a=p.slice();
 for(let i=0;i<p.length;i++)for(let j=0;j<p.length;j++){if(i===j)continue;const q=p[i]*p[j]/Math.max(1e-12,1-p[i]);a[j]+=q;for(let k=0;k<p.length;k++)if(k!==i&&k!==j)a[k]+=q*p[k]/Math.max(1e-12,1-p[i]-p[j])}
 return a.map(x=>Math.min(1,x))
}
function predict609(rows,r){
 if(!rows.length||!/^20\d\d-\d\d-\d\d$/.test(r.date||'')||r.date<'2013-01-01')return rows;
 const ix=jockeyIndex609(r.date),field=rows.map(h=>horses.find(x=>+x.number===+h.number)||h),extra=field.map(h=>rowFeatures609(ix,r,field,h)),blood=bloodEvidence609(rows,r);
 rows.forEach((h,i)=>{h.factors.jockey609=extra[i].jf;h.factors.blood609=blood.values[i]});
 rows.blood609={known:blood.known,conflicts:blood.conflicts,field:blood.values.filter(pedAvailable611).length};
 const year=Math.min(2026,+r.date.slice(0,4)-1),models=rankFit609.models[year];if(!models||rows.length<5||!rows.form608)return rows;
 const X=rows.map((h,i)=>[...input608(h,h.factors.form608),...extra[i].x]);if(X.some(x=>x.length!==models[0].b.length||x.some(v=>!Number.isFinite(v))))return rows;
 const probs=models.map(m=>rankProb609(rows.map(h=>h.win/100),X,m)),places=probs.map(placePL609);
 rows.forEach((h,i)=>h.factors.rank609={through:year,win:probs[0][i]*100,place:places[0][i]*100,rankWin:probs[1][i]*100,rankPlace:places[1][i]*100});
 const evidence=blood.values.map(p=>[p.sire.score,p.damsire.score].filter(Number.isFinite)),eligible=evidence.filter(a=>a.length).length;
 if(eligible>=2){const log=probs[1].map((v,i)=>Math.log(Math.max(1e-12,v))+clip609(.6*(evidence[i].length?evidence[i].reduce((s,x)=>s+x,0)/evidence[i].length:0),-.12,.12)),z=log.map(Math.exp),sum=z.reduce((s,x)=>s+x,0),p=z.map(v=>v/sum),pl=placePL609(p);rows.forEach((h,i)=>Object.assign(h.factors.rank609,{bloodWin:p[i]*100,bloodPlace:pl[i]*100}))}
 rows.rank609={through:year,training:models[0].n,bloodEligible:eligible};return rows
}
function freeze609(rec,rows){
 if(!rec.race.date?.startsWith('2027-')||!rec.game?.official||!game515.official(rec)||rows.rank609?.through!==2026)return null;
 const f={edition:'F609',through:2026,values:rows.map(h=>[+h.number,h.win,h.place,h.factors.rank609.win,h.factors.rank609.place,h.factors.rank609.rankWin,h.factors.rank609.rankPlace]),...(rows.rank609.bloodEligible>=2?{blood:rows.map(h=>[+h.number,h.factors.rank609.bloodWin,h.factors.rank609.bloodPlace])}:{})};
 return validForward609({...rec,forward609:f})?f:null
}
function validForward609(h){
 const f=h.forward609;if(f==null)return true;
 if(f.edition!=='F609'||f.through!==2026||!h.race?.date?.startsWith('2027-')||!game515.official(h)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||!Array.isArray(f.values)||!Array.isArray(h.predictions)||f.values.length!==h.predictions.length||f.values.length<5)return false;
 const ns=new Set();for(const x of f.values){if(!Array.isArray(x)||x.length!==7||!Number.isInteger(x[0])||ns.has(x[0])||x.slice(1).some(v=>!Number.isFinite(v)||v<0||v>100.00001))return false;ns.add(x[0]);const p=h.predictions.find(a=>+a.number===x[0]),q=p?.factors?.rank609;if(q?.through!==2026||![p.win,p.place,q.win,q.place,q.rankWin,q.rankPlace].every((v,i)=>Number.isFinite(v)&&Math.abs(v-x[i+1])<1e-4))return false}
 if(f.blood!==undefined){if(!Array.isArray(f.blood)||f.blood.length!==f.values.length||new Set(f.blood.map(v=>v[0])).size!==f.blood.length)return false;for(const x of f.blood){const q=h.predictions.find(p=>+p.number===x[0])?.factors?.rank609;if(!Array.isArray(x)||x.length!==3||!ns.has(x[0])||![q?.bloodWin,q?.bloodPlace].every((v,i)=>Number.isFinite(v)&&Number.isFinite(x[i+1])&&Math.abs(v-x[i+1])<1e-4&&v>=0&&v<=100.00001))return false}if([1,2].some(i=>Math.abs(f.blood.reduce((s,v)=>s+v[i],0)-(i===1?100:300))>1e-3))return false}
 return [1,2,3,4,5,6].every(i=>Math.abs(f.values.reduce((s,v)=>s+v[i],0)-(i%2?100:300))<1e-3)
}
const signed609=(x,d=2)=>Number.isFinite(x)?(x>=0?'+':'')+x.toFixed(d):'—';
const rate609=v=>v==null?'—':pct(v*100);
function drawBlood609(rows=scores()){
 const ordered=rows.slice().sort((a,b)=>a.number-b.number),a=rows.blood609;
 if($('bloodPanel609').open)$('bloodBody609').innerHTML=a?'<p>血統取得 '+a.field+' / '+rows.length+'頭</p>'+grid57(['馬番・馬名','父','母','母父','情報源'],ordered.map(h=>{const p=h.factors.blood609||{};return [h.number+' '+h.name,p.sire609||'未取得',p.dam609||'未取得',p.damsire609||'未取得',p.source||'未取得']}))+(ordered.some(h=>h.factors.blood609?.afterCutoff)?'<p>後日収録した血統は表示のみで、当時の予想補正には使いません。</p>':'')+(ordered.some(h=>h.factors.blood609?.source?.includes('不一致'))?'<p>照合不一致の血統は元の出馬表を確認してください。外部値で上書きしません。</p>':''):'<p>出馬表を取り込むと表示します。</p>';
 if($('jockeyPanel610').open)$('jockeyBody610').innerHTML=a?grid57(['馬番・馬名','騎手','内蔵競走数','勝率（加重）','3着内率（加重）'],ordered.map(h=>{const j=h.factors.jockey609||{};return [h.number+' '+h.name,h.jockey||'—',j.starts??'—',rate609(j.win),rate609(j.place)]}))+'<p>内蔵の重賞・L・OPの過去成績を、新しいものほど重く集計しています。一般競走を含む公式通算成績ではありません。</p>':'<p>出馬表を取り込むと表示します。</p>';
}
function drawRank609(rows=scores()){
 if(!$('rankPanel609').open)return;const a=rows.rank609;
 $('rankCurrent609').innerHTML=a?'<p>候補学習 '+a.training+'戦（'+a.through+'年まで）</p>'+grid57(['馬番・馬名','本予想勝率','順位学習勝率','順位学習3着内率','騎手補正参考値'],rows.slice().sort((a,b)=>b.factors.rank609.rankWin-a.factors.rank609.rankWin||a.number-b.number).map(h=>[h.number+' '+h.name,pct(h.win),pct(h.factors.rank609.rankWin),pct(h.factors.rank609.rankPlace),signed609(h.factors.jockey609.adjusted*100)+'pt']))+(a.bloodEligible>=2?'<p>血統補正の検証候補（ルールベース、小幅補正のみ）</p>'+grid57(['馬番・馬名','補正勝率','補正3着内率'],rows.map(h=>[h.number+' '+h.name,pct(h.factors.rank609.bloodWin),pct(h.factors.rank609.bloodPlace)])):'<p>血統補正候補：必要な血統成績が不足しています。</p>'):'<p>現在の競走では学習候補を算出できません。</p>';
}
function metricRank609(name,a){const n=a[0];return [name,n,...[1,2,3].map(k=>n?pct(100*a[k]/n):'—'),n?pct(a[4]/n):'—',...a.slice(5,8).map(v=>n?(v/n).toFixed(5):'—'),n?(a[8]/n).toFixed(2):'—']}
const heads609=['方式','戦数','単勝的中率','上位3頭に勝馬','本命3着内率','仮想単勝回収率','勝率Brier','対数損失','3着内Brier','上位3頭の実3着内数'];
function drawRankBack609(){
 if(!$('rankBack609').open)return;
 const year=$('rankYear609').value,scope=$('rankScope609').value,a=rankFit609.summary.find(x=>x.year===year&&x.scope===scope);
 $('rankBackBody609').innerHTML=a?grid57(heads609,a.m.map((m,i)=>metricRank609(labels609[i],m))):'対象なし';
 const ci=rankFit609.ci2026[1];$('rankCI609').textContent='2026年全区分：上位着順学習−現行の対数損失差 95%区間 '+signed609(ci[0][6],4)+' ～ '+signed609(ci[1][6],4)+'。単勝回収率差 '+signed609(ci[0][4],1)+' ～ '+signed609(ci[1][4],1)+'pt。2024〜2026年の的中率・回収率も確認し、現行モデルを維持。';
}
function drawForward609(){
 if(!$('rankFuture609').open)return;
 const seen=new Map();for(const h of history){if(!h.forward609||!validForward609(h))continue;const k=game515.key(h.race),old=seen.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))seen.set(k,h)}
 let pending=0,excluded=0,done=0;const bloodPairs=[];const sums=Array.from({length:3},()=>Array(9).fill(0));
 for(const h of seen.values()){const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);if(!r){pending++;continue}if(r.excluded){excluded++;continue}done++;if(h.forward609.blood){const ranked=h.forward609.values.slice().sort((x,y)=>y[5]-x[5]||x[0]-y[0]),b=h.forward609.blood.slice().sort((x,y)=>y[1]-x[1]||x[0]-y[0]);bloodPairs.push([(ranked[0][0]===r.winner)?1:0,(b[0][0]===r.winner)?1:0,-Math.log(Math.max(1e-15,ranked.find(x=>x[0]===r.winner)[5]/100)),-Math.log(Math.max(1e-15,b.find(x=>x[0]===r.winner)[1]/100))])}
  for(let k=0;k<3;k++){const col=1+2*k,a=h.forward609.values.slice().sort((x,y)=>y[col]-x[col]||x[0]-y[0]),pick=a[0][0],v=[1,+(pick===r.winner),+a.slice(0,3).some(x=>x[0]===r.winner),+r.top3.has(pick),pick===r.winner?r.payout:0,a.reduce((s,x)=>s+(x[col]/100-+(x[0]===r.winner))**2,0),-Math.log(Math.max(1e-15,a.find(x=>x[0]===r.winner)[col]/100)),a.reduce((s,x)=>s+(x[col+1]/100-+r.top3.has(x[0]))**2,0)/a.length,a.slice(0,3).filter(x=>r.top3.has(x[0])).length];v.forEach((x,i)=>sums[k][i]+=x)}
 }
 $('rankFutureCount609').textContent='初回固定 '+seen.size+'戦 ／ 検証済 '+done+'戦 ／ 結果待ち '+pending+'戦 ／ 対象外 '+excluded+'戦';
 $('rankFutureBody609').innerHTML=grid57(heads609,sums.map((m,i)=>metricRank609(labels609[i],m)))+'<p>血統補正検証：'+bloodPairs.length+'戦'+(bloodPairs.length?' ／ 順位学習の的中 '+pct(100*bloodPairs.reduce((a,b)=>a+b[0],0)/bloodPairs.length)+'、血統補正 '+pct(100*bloodPairs.reduce((a,b)=>a+b[1],0)/bloodPairs.length)+'。対数損失差 '+signed609(bloodPairs.reduce((a,b)=>a+b[3]-b[2],0)/bloodPairs.length,4):'（評価材料を蓄積中）')+'</p>';
}
function drawPedCatalog611(){
 const c=pedigreeCatalog609.counts;
 const ratio=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—';
 $('pedStats611').innerHTML='<p>収録日：'+esc(pedigreeCatalog609.retrievedAt)+' ／ 内蔵 '+c.matched.toLocaleString('ja-JP')+'頭相当（全'+c.target.toLocaleString('ja-JP')+'頭相当の'+ratio(c.matched,c.target)+'）</p>'+
  grid57(['項目','収録数'],[['父',c.sire],['母',c.dam],['母父',c.damsire],['3項目すべて',c.complete],['父父まで収録',c.paternalGrand??'—'],['母父父まで収録',c.maternalSireGrand??'—'],['追加系統の親子関係',c.ancestorEdges??'—'],['対応する延べ出走記録',c.historyRows.toLocaleString('ja-JP')+' / '+c.horseRows.toLocaleString('ja-JP')+'（'+ratio(c.historyRows,c.horseRows)+'）']])+
  grid57(['競走期間','対象馬','血統収録馬','割合'],c.windows.map(w=>[w.from+'～2026年',w.target,w.matched,ratio(w.matched,w.target)]));
 drawPedSearch611();
}
function drawPedSearch611(){
 const q=norm609($('pedSearch611').value),root=$('pedSearchResult611');
 if(!q){root.textContent='馬名を入力すると、内蔵血統と出典を確認できます。';return}
 const found=pedigreeCatalog609.entries.filter(h=>norm609(h.name).includes(q)),rows=found.slice(0,50);
 root.innerHTML=found.length?'<p>'+found.length+'件'+(found.length>50?'（先頭50件）':'')+'</p><div class="table-wrap grid57"><table><thead><tr><th>馬名</th><th>生年</th><th>父</th><th>母</th><th>母父</th><th>父父</th><th>父母</th><th>母父父</th><th>母父母</th><th>出典</th></tr></thead><tbody>'+rows.map(h=>'<tr><td>'+esc(h.name)+'</td><td>'+esc(h.birthDate.slice(0,4))+'</td>'+pedFields611.map(f=>'<td>'+esc(h[f]||'未取得')+'</td>').join('')+[pedigreeCatalog609.ancestors?.[h.parentIds.sire609]?.sire,pedigreeCatalog609.ancestors?.[h.parentIds.sire609]?.dam,pedigreeCatalog609.ancestors?.[h.parentIds.damsire609]?.sire,pedigreeCatalog609.ancestors?.[h.parentIds.damsire609]?.dam].map(z=>'<td>'+(z?.qid?'<a href="https://www.wikidata.org/wiki/'+esc(z.qid)+'" target="_blank" rel="noopener">'+esc(z.label)+'</a>':'未取得')+'</td>').join('')+'<td>'+(/^Q\d+$/.test(h.qid)?'<a href="https://www.wikidata.org/wiki/'+h.qid+'" target="_blank" rel="noopener">'+h.qid+'</a>':'—')+'</td></tr>').join('')+'</tbody></table></div>':'<p>該当する内蔵血統はありません。</p>';
}
function init609(){
 $('pedCatalog611').addEventListener('toggle',()=>{if($('pedCatalog611').open)drawPedCatalog611()});$('pedSearch611').addEventListener('input',drawPedSearch611);
 for(const id of ['bloodPanel609','jockeyPanel610'])$(id).addEventListener('toggle',()=>{if(appReady&&$(id).open)drawBlood609()});
 $('rankPanel609').addEventListener('toggle',()=>{if(appReady&&$('rankPanel609').open)drawRank609()});
 $('rankBack609').addEventListener('toggle',drawRankBack609);$('rankYear609').onchange=$('rankScope609').onchange=drawRankBack609;
 $('rankFuture609').addEventListener('toggle',drawForward609);
}
function previewBlood609(){
 if(entryDraftDiagnostics.source!=='pdf'||!entryDraft.length)return;
 const n=entryDraft.filter(h=>h.sire609||h.damsire609).length;
 const node=document.createElement('details');node.id='previewBlood609';node.className='fold57';node.innerHTML='<summary>血統情報の確認（'+n+'/'+entryDraft.length+'頭）</summary><p>PDFの記載を取り込みます。誤りがあれば修正できます。未取得は空欄のままで構いません。登録後、血統分析欄で内蔵データと照合します。</p><div class="table-wrap"><table><thead><tr><th>馬番・馬名</th><th>父</th><th>母</th><th>母父</th></tr></thead><tbody>'+entryDraft.map((h,i)=>'<tr><td>'+h.number+' '+esc(h.name)+'</td>'+['sire609','dam609','damsire609'].map((k,j)=>'<td><input class="cell-input" data-ped-i="'+i+'" data-ped-k="'+k+'" aria-label="'+esc(h.name)+'の'+['父','母','母父'][j]+'" value="'+esc(h[k]||'')+'" maxlength="80"></td>').join('')+'</tr>').join('')+'</tbody></table></div>';
 $('entryPreview').append(node);node.querySelectorAll('input').forEach(el=>el.addEventListener('change',()=>{const h=entryDraft[+el.dataset.pedI];if(h)h[el.dataset.pedK]=pedName609(el.value);el.value=h?.[el.dataset.pedK]||''}));
}
function savedRank609(h){
 const f=h.forward609;if(!f)return '';
 return fold154('保存時の騎手・着順学習候補',grid57(['馬番・馬名','現行勝率','現行3着内','勝馬学習勝率','勝馬学習3着内','順位学習勝率','順位学習3着内'],f.values.map(x=>[x[0]+' '+(h.predictions.find(p=>+p.number===x[0])?.name||''),...x.slice(1).map(pct)]))+(f.blood?grid57(['馬番','血統補正勝率','血統補正3着内'],f.blood.map(x=>[x[0],pct(x[1]),pct(x[2])])):''))
}
