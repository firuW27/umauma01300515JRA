// 2027 exploratory candidates only. Never modify the official probabilities or marks.
const labels612=['固定時の本予想','血統強化','騎手強化','血統・騎手統合'];
let memo612=null;
function indexFor612(date){
 const relevant=history.filter(h=>h.pdfPedigree609&&h.race?.date<date&&game515.official(h)).map(h=>[h.id,h.recordedAt]);
 const stamp=JSON.stringify(relevant);
 if(memo612?.date===date&&memo612.archive===archive60&&memo612.stamp===stamp)return memo612;
 const cat=catalog609(date),expanded=typeof index613==="function",next=typeof index614==="function"&&typeof maternal614!=="undefined"&&date>maternal614.date,ix=next?index614(cat.map,pedigreeCatalog609.ancestors||{},maternal614.maternal):expanded?index613(cat.map,pedigreeCatalog609.ancestors||{}):index612(cat.map),keyFor=(name,id)=>pedKey611(name,id,pedigreeCatalog609.retrievedAt<date);
 let i=0;while(i<archive60.length&&archive60[i].date<date){let j=i+1;while(j<archive60.length&&archive60[j].date===archive60[i].date)j++;(next?update614:expanded?update613:update612)(ix,archive60.slice(i,j),keyFor);i=j}
 memo612={date,archive:archive60,stamp,ix,cat,keyFor};return memo612;
}
function candidateProb612(base,X,m){
 const l=X.map((x,i)=>Math.log(Math.max(1e-12,base[i]))+.5*Math.tanh(m.b.reduce((s,b,j)=>s+b*clip609(x[j]/m.scale[j],-5,5),0)/.5)),max=Math.max(...l),v=l.map(x=>Math.exp(x-max)),sum=v.reduce((a,b)=>a+b,0);return v.map(x=>x/sum)
}
function candidateExperts612(rows){
 const out={},avg=a=>a.length?a.reduce((s,n)=>s+n,0)/a.length:0;
 for(const [id] of panelists){
  const items=rows.map(h=>{
   const z=h.factors.i612,b=z.blood,j=z.jockey,f=h.factors.form608,base=h.factors.experts?.[id];let adj=0;
   if(id==='ability')adj=4*(j.eligible&&Number.isFinite(j.jf.horse)?j.jf.horse-.5:0)+2*(Number.isFinite(f?.trend)?f.trend:0);
   else if(id==='suitability')adj=12*avg([...b.condition,...b.going].map(x=>x.res))+4*(j.x[1]+j.x[2]);
   else if(id==='pace')adj=12*(j.x[4]+j.x[5])+3*j.x[3];
   else if(id==='upside')adj=10*avg(b.groups.map(g=>g.details[5]).filter(x=>x.ok).map(x=>x.res))+4*(Number.isFinite(f?.trend)?Math.max(0,f.trend):0)+6*j.x[7];
   return {number:h.number,score:Number.isFinite(base)?clip609(base+clip609(adj,-5,5),0,100):null};
  });
  out[id]=expertMarksFromScores(items)
 }
 return out
}
function predict612(rows,r){
 // No later-collected blood data, including learned coefficients, is applied to historical races.
 if(!rows.length||!/^2027-\d\d-\d\d$/.test(r.date||'')||r.date<=fit612.catalogDate||rows.length<5)return rows;
 const cache=indexFor612(r.date),{ix,cat,keyFor}=cache;
 // The legacy challenger uses the identical historical jockey index; avoid scanning twice.
 memoJ609={date:r.date,archive:archive60,ix:ix.base};
 const field=rows.map(h=>horses.find(x=>+x.number===+h.number)||h),exclude=new Set(field.map(h=>identity609(h,r.date)).filter(Boolean));
 const obs=field.map(h=>{
  const k=identity609(h,r.date),p=pedigreeFields609(h),old=cat.map.get(k);
  const conflict=cat.conflict.has(k)||!!(old&&!compatiblePed611(p,old,true));
  const evalPed=conflict?{}:mergePed611(p,old,true).p;
  return {blood:bloodFeatures612(ix,r,h,evalPed,exclude,keyFor),jockey:jockeyExtra612(ix,r,h),conflict};
 });
 const b=obs.filter(x=>x.blood.eligible).length,j=obs.filter(x=>x.jockey.eligible).length;
 const local=[...cat.map.values()].filter(h=>h.source?.includes('過去PDF')).length;
 rows.integration612={blood:b,jockey:j,local,known:cat.map.size,conflict:obs.filter(x=>x.conflict).length,ready:false,through:2026};
 rows.forEach((h,i)=>h.factors.i612=obs[i]);
 // Comparable races require support from both information domains.
 if(b<2||j<2)return rows;
 const model=fit612.models[2026],base=rows.map(h=>h.win/100);
 if(!model||base.some(p=>!Number.isFinite(p)||p<=0))return rows;
 const X={blood:obs.map(z=>z.blood.x),jockey:obs.map(z=>z.jockey.x),combined:obs.map(z=>[...z.blood.x,...z.jockey.x])},names=['blood','jockey','combined'];
 if(names.some(k=>X[k].some(v=>v.length!==model[k].b.length||v.some(x=>!Number.isFinite(x)))))return rows;
 const probs=names.map(k=>candidateProb612(base,X[k],model[k])),places=probs.map(placePL609);
 rows.forEach((h,i)=>{h.factors.i612.p=probs.flatMap((p,k)=>[p[i]*100,places[k][i]*100])});
 rows.integration612.ready=true;rows.integration612.experts=candidateExperts612(rows);return rows
}
function freeze612(rec,rows){
 const a=rows.integration612;
 if(!a?.ready||!rec.race.date?.startsWith('2027-')||!game515.official(rec)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rec.game?.postTime||''))return null;
 const f={edition:'I612',through:2026,catalogDate:fit612.catalogDate,blood:a.blood,jockey:a.jockey,local:a.local,values:rows.map(h=>[+h.number,h.win,h.place,...h.factors.i612.p]),experts:a.experts};
 return validForward612({...rec,forward612:f})?f:null
}
function validForward612(h){
 const f=h.forward612;if(f==null)return true;
 if(f.edition!=='I612'||f.through!==2026||f.catalogDate!=='2026-12-30'||!h.race?.date?.startsWith('2027-')||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||!Array.isArray(f.values)||!Array.isArray(h.predictions)||f.values.length!==h.predictions.length||f.values.length<5||![f.blood,f.jockey].every(x=>Number.isInteger(x)&&x>=2&&x<=f.values.length)||!Number.isInteger(f.local)||f.local<0)return false;
 const ns=new Set();for(const v of f.values){
  if(!Array.isArray(v)||v.length!==9||!Number.isInteger(v[0])||ns.has(v[0])||v.slice(1).some(x=>!Number.isFinite(x)||x<0||x>100.000001))return false;
  ns.add(v[0]);const p=h.predictions.find(x=>+x.number===v[0]),ref=p&&Array.isArray(p.factors?.i612?.p)?[p.win,p.place,...p.factors.i612.p]:[];
  if(ref.length!==8||ref.some((x,i)=>!Number.isFinite(x)||Math.abs(x-v[i+1])>1e-5))return false
 }
 if(![1,2,3,4,5,6,7,8].every(i=>Math.abs(f.values.reduce((s,v)=>s+v[i],0)-(i%2?100:300))<1e-3))return false;
 const ids=['ability','suitability','pace','upside'];return ids.every(id=>{
  const m=f.experts?.[id];if(!m||Object.keys(m).length!==ns.size||[...ns].some(n=>!['','◎','○','▲','△'].includes(m[n])))return false;
  const a=Object.values(m);return ['◎','○','▲'].every(x=>a.filter(v=>v===x).length===1)&&a.filter(v=>v==='△').length<=3
 });
}
function drawHints612(rows){
 const show=(id,open,items,empty)=>{const el=$(id);if(!el||!open)return;el.innerHTML=items.length?items.map(x=>'<p><b>'+esc(x[0])+'</b>：'+esc(x[1])+'</p>').join(''):'<p>'+esc(empty)+'</p>'};
 const best=(rows,fn)=>rows.map(h=>({h,...fn(h.factors.i612)})).filter(x=>Number.isFinite(x.value)&&x.value>0&&x.n>0).sort((a,b)=>b.value-a.value||a.h.number-b.h.number)[0];
 const family=(z,kind)=>{const a=[...(z?.blood?.[kind]||[])];const p=a.sort((x,y)=>y.res-x.res)[0];return {value:p?.res,n:p?.n}};
 const blood=[];for(const [k,label] of [['condition','距離・芝ダ適性の参考'],['going','馬場状態適性の参考']]){const a=best(rows,z=>family(z,k));if(a)blood.push([label,a.h.number+'番 '+a.h.name+'（他馬の内蔵成績 '+a.n+'走）'])}
 const jockey=[];for(const [idx,label,nf] of [[4,'騎手と馬のコンビ','pairStarts'],[5,'脚質との相性','styleN']]){const a=best(rows,z=>({value:z?.jockey?.x[idx],n:idx===4?z?.jockey?.jf?.[nf]:z?.jockey?.[nf]}));if(a)jockey.push([label,a.h.number+'番 '+a.h.name+'・'+a.h.jockey+'（'+a.n+'走）'])}
 show('pedHints612',$('bloodPanel609').open,blood,rows.integration612?'現在の条件に対応する血統の参考成績が不足しています。':'2027年の出馬表から参考成績を表示します。');
 show('jockeyHints612',$('jockeyPanel610').open,jockey,rows.integration612?'コンビ・脚質別の参考成績が不足しています。':'2027年の出馬表から参考成績を表示します。');
}
function drawCurrent612(rows=scores()){
 if(!$('integrateCurrent612').open)return;const a=rows.integration612;
 $('integrateBody612').innerHTML=a?'<p>血統評価材料 '+a.blood+' / '+rows.length+'頭 ／ 騎手評価材料 '+a.jockey+' / '+rows.length+'頭 ／ 端末の過去PDF由来を含む血統 '+a.local+'頭相当（照合一致）</p>'+
  (a.ready?grid57(['馬番・馬名',...labels612],rows.map(h=>[h.number+' '+h.name,pct(h.win),pct(h.factors.i612.p[0]),pct(h.factors.i612.p[2]),pct(h.factors.i612.p[4])]))+
  '<p>各候補の3着内率</p>'+grid57(['馬番・馬名',...labels612],rows.map(h=>[h.number+' '+h.name,pct(h.place),pct(h.factors.i612.p[1]),pct(h.factors.i612.p[3]),pct(h.factors.i612.p[5])]))+
  '<p>専門家の試験候補印（公式の予想対決とは別）</p>'+grid57(['馬番・馬名','A','B','C','D'],rows.map(h=>[h.number+' '+h.name,...panelists.map(([id])=>a.experts[id]?.[h.number]||'－')])):'<p>両分野の評価材料が2頭以上そろうと4方式を比較できます。</p>'):'<p>2027年のレースで、データがそろうと候補を表示します。</p>';
}
function drawBack612(){
 if(!$('integrateBack612').open)return;
 const year=$('integrateYear612').value,scope=$('integrateScope612').value,a=fit612.summary.find(x=>x.year===year&&x.scope===scope);
 $('integrateCoverage612').textContent='既存学習データ '+fit612.source.toLocaleString('ja-JP')+'戦 ／ 並び・正解・過去特徴照合 '+fit612.aligned.toLocaleString('ja-JP')+'戦 ／ 両分野の材料あり '+fit612.common+'戦 ／ 年別検証 '+fit612.tests+'戦';
 $('integrateBackBody612').innerHTML=(a?grid57(heads609,a.m.map((m,i)=>[i===0?"検証時の基準予想":labels612[i],m[0],...m.slice(1,5).map(pct),...m.slice(5,8).map(v=>v.toFixed(5)),m[8].toFixed(2)])):'<p>該当なし</p>')+grid57(['年度','照合済み','同一条件の4方式比較対象'],fit612.coverage.map(x=>[x.year,x.aligned,x.common]));
 const ci=fit612.ci[year]||null;
 $('integrateCI612').textContent=ci&&scope==='全体'?'統合−現行の対数損失差 95%区間 '+signed609(ci[0][2][6],4)+' ～ '+signed609(ci[1][2][6],4)+' ／ 単勝回収率差 '+signed609(ci[0][2][4],1)+' ～ '+signed609(ci[1][2][4],1)+'pt（レース単位の対比較）':'95%区間は全区分の2024〜2026年または2026年を選ぶと表示します。';
}
function metricRow612(values,res,k){
 const col=1+2*k,a=values.slice().sort((x,y)=>y[col]-x[col]||x[0]-y[0]),pick=a[0][0],winner=a.find(x=>x[0]===res.winner);
 return [1,+(pick===res.winner),+a.slice(0,3).some(x=>x[0]===res.winner),+res.top3.has(pick),pick===res.winner?res.payout:0,a.reduce((s,x)=>s+(x[col]/100-+(x[0]===res.winner))**2,0),-Math.log(Math.max(1e-15,winner[col]/100)),a.reduce((s,x)=>s+(x[col+1]/100-+res.top3.has(x[0]))**2,0)/a.length,a.slice(0,3).filter(x=>res.top3.has(x[0])).length]
}
function drawForward612(){
 if(!$('integrateFuture612').open)return;
 // Pick the first eligible official pre-start record, even if that first record
 // lacked a candidate. A later recalculation never replaces an earlier one.
 const first=new Map();for(const h of history){
  if(!h.race?.date?.startsWith('2027-')||!game515.official(h)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||''))continue;
  const k=game515.key(h.race),old=first.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(k,h)
 }
 const scope=$('integrateForwardScope612').value;
 const selected=[...first.values()].filter(h=>scope60(scope,h.race.grade));let missing=0,pending=0,excluded=0,done=0;
 const sums=Array.from({length:4},()=>Array(9).fill(0)),expert=Object.fromEntries(panelists.map(([id])=>[id,[0,0,0,0,0,0,0]]));
 for(const h of selected){
  if(!h.forward612||!validForward612(h)){missing++;continue}
  const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);if(!r){pending++;continue}if(r.excluded){excluded++;continue}
  done++;for(let k=0;k<4;k++)metricRow612(h.forward612.values,r,k).forEach((x,i)=>sums[k][i]+=x);
  for(const [id] of panelists){
   const orig=h.predictions.find(p=>p.expertMarks?.[id]==='◎'),candidate=Object.entries(h.forward612.experts[id]).find(([,m])=>m==='◎'),num=candidate?+candidate[0]:null;if(!orig||!num)continue;
   const a=expert[id];a[0]++;a[1]+=+(+orig.number===r.winner);a[2]+=+(num===r.winner);a[3]+=+r.top3.has(+orig.number);a[4]+=+r.top3.has(num);a[5]+=+orig.number===r.winner?r.payout:0;a[6]+=num===r.winner?r.payout:0;
  }
 }
 $('integrateFutureCount612').textContent='初回公式固定 '+selected.length+'戦 ／ 比較候補なし '+missing+'戦 ／ 結果待ち '+pending+'戦 ／ 対象外 '+excluded+'戦 ／ 検証済 '+done+'戦';
 const percent=(v,n)=>n?pct(100*v/n):'—',roi=(v,n)=>n?pct(v/n):'—';
 $('integrateFutureBody612').innerHTML=grid57(heads609,sums.map((m,i)=>metricRank609(labels612[i],m)))+'<p>専門家の公式印と試験候補印（◎の比較）</p>'+grid57(['専門家','戦数','公式／候補 単勝的中率','公式／候補 3着内率','公式／候補 仮想単勝回収率'],panelists.map(([id,name])=>{const a=expert[id],n=a[0];return [name,n,percent(a[1],n)+' ／ '+percent(a[2],n),percent(a[3],n)+' ／ '+percent(a[4],n),roi(a[5],n)+' ／ '+roi(a[6],n)]}))+'<p>'+(done<100?'まだ採用判定に必要な実戦記録が不足しています。':'100戦以上の確認段階。モデル採用は自動化せず、年末に確率誤差・回収率・区分別の分布を再検証します。')+'</p>';
}
function saved612(h){
 const f=h.forward612;if(!f)return '';
 return fold154('保存時の血統・騎手統合候補',grid57(['馬番・馬名',...labels612],f.values.map(v=>[v[0]+' '+(h.predictions.find(p=>+p.number===v[0])?.name||''),pct(v[1]),pct(v[3]),pct(v[5]),pct(v[7])]))+grid57(['馬番','A','B','C','D'],f.values.map(v=>[v[0],...panelists.map(([id])=>f.experts[id]?.[v[0]]||'－')])) )
}
function init612(){
 $('integrateCurrent612').addEventListener('toggle',()=>{if(appReady&&$('integrateCurrent612').open)drawCurrent612()});
 $('integrateBack612').addEventListener('toggle',drawBack612);$('integrateYear612').onchange=$('integrateScope612').onchange=drawBack612;
 $('integrateFuture612').addEventListener('toggle',drawForward612);$('integrateForwardScope612').onchange=drawForward612;
 for(const id of ['bloodPanel609','jockeyPanel610'])$(id).addEventListener('toggle',()=>{if(appReady&&$(id).open)drawHints612(scores())});
}
