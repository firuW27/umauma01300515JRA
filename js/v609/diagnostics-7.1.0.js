/* Read-only, common-cohort diagnostics. Never changes forecasts, history, or settlement. */
const diagnostics710=(()=>{
 const names=['GRaSim AI予想','専門家A','専門家B','専門家C','専門家D'];
 const ids=['ability','suitability','pace','upside'];
 const axis=[
  ['year','開催年',r=>r.date.slice(0,4)],
  ['course','競馬場',r=>r.course||'不明'],
  ['surface','芝・ダート',r=>r.surface||'不明'],
  ['distance','距離',r=>!r.distance?'不明':r.distance<=1400?'1400m以下':r.distance<=1800?'1401〜1800m':r.distance<=2200?'1801〜2200m':'2201m以上'],
  ['grade','グレード',r=>r.grade||'不明'],
  ['n','出走頭数',r=>r.n<=9?'5〜9頭':r.n<=13?'10〜13頭':r.n<=16?'14〜16頭':'17〜18頭'],
  ['pedigree','血統評価材料の充足率',r=>r.pedigree==null?'不明':r.pedigree===0?'0%':r.pedigree===r.n?'100%':r.pedigree/r.n<.5?'0%超〜50%未満':'50%以上〜100%未満']
 ];
 const top=(ps,k)=>ps.slice().sort((a,b)=>b[k]-a[k]||+a.number-+b.number)[0].number;
 const logP=p=>Math.log(Math.max(1e-15,p));
 const avg=(list,f)=>list.reduce((a,r)=>a+f(r),0)/list.length;
 const validProb=(ps,k,sum)=>ps.every(p=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=100.000001)&&Math.abs(ps.reduce((a,p)=>a+p[k],0)-sum)<.001;
 function official(h){
  return !!(h?.race&&knownRaceDate(h.race.date)&&h.race.date>='2027-01-01'&&h.race.course&&Number.isInteger(+h.race.raceNumber)&&+h.race.raceNumber>=1&&+h.race.raceNumber<=12&&/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')&&Number.isFinite(Date.parse(h.recordedAt))&&game515.official(h));
 }
 function collect(hs,results){
  const first=new Map(),refs=new Set();let pending=0,excluded=0,invalid=0;
  for(const h of hs){
   if(!official(h)){if(h?.race&&knownRaceDate(h.race.date)&&h.race.date>='2027-01-01')refs.add(game515.key(h.race));continue}
   const key=game515.key(h.race),old=first.get(key);
   if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(key,h);
  }
  const rows=[],versions=new Map();
  for(const [key,h] of first){
   const ps=h.predictions;
   if(!Array.isArray(ps)||ps.length<5||ps.length>18||new Set(ps.map(p=>+p.number)).size!==ps.length||ps.some(p=>!Number.isInteger(+p.number)||+p.number<1||+p.number>18||!p.name)||!validProb(ps,'win',100)||!validProb(ps,'place',300)){invalid++;continue}
   const picks=[+top(ps,'win')];let marksOK=true;
   for(const id of ids){
    const ms=ps.map(p=>p.expertMarks?.[id]??h.fourParty?.experts?.[id]?.marks?.[p.number]??'');
    if(ms.some(m=>!['','-','◎','○','〇','▲','△'].includes(m))||ms.filter(m=>m==='◎').length!==1||ms.filter(m=>m==='○'||m==='〇').length!==1||ms.filter(m=>m==='▲').length!==1||ms.filter(m=>m==='△').length>3){marksOK=false;break}
    picks.push(+ps[ms.indexOf('◎')].number);
   }
   if(!marksOK){invalid++;continue}
   const match=results.filter(r=>r&&((h.raceKey&&r.raceKey===h.raceKey)||(r.race&&game515.key(r.race)===key))).sort((a,b)=>(Date.parse(b.registeredAt||b.recordedAt)||0)-(Date.parse(a.registeredAt||a.recordedAt)||0));
   if(!match.length){pending++;continue}
   const rr=match[0],r=rr.race;
   if(!r||game515.key(r)!==key||(r.grade&&h.race.grade&&r.grade!==h.race.grade)||(r.distance&&h.race.distance&&Number(r.distance)!==Number(h.race.distance))||(r.surface&&h.race.surface&&r.surface!==h.race.surface)){excluded++;continue}
   let res;try{res=result602(h,rr)}catch{excluded++;continue}
   if(!res||res.excluded){excluded++;continue}
   const w=ps.find(p=>+p.number===res.winner);
   if(!w){excluded++;continue}
   const m=[ps.reduce((s,p)=>s+(p.win/100-(+p.number===res.winner?1:0))**2,0),-logP(w.win/100),avg(ps,p=>(p.place/100-Number(res.top3.has(+p.number)))**2),avg(ps,p=>-logP(res.top3.has(+p.number)?p.place/100:1-p.place/100)),ps.slice().sort((a,b)=>b.place-a.place||+a.number-+b.number).slice(0,3).filter(p=>res.top3.has(+p.number)).length];
   const version=String(h.modelVersion||'AI版不明')+' / '+String(h.fourParty?.version||'専門家版不明');
   versions.set(version,(versions.get(version)||0)+1);
   rows.push({date:h.race.date,course:String(h.race.course),surface:String(h.race.surface||''),distance:Number(h.race.distance)||null,grade:String(h.race.grade||''),n:ps.length,pedigree:ps.every(p=>typeof p.factors?.blood613?.eligible==='boolean')?ps.filter(p=>p.factors.blood613.eligible).length:null,winner:res.winner,top3:[...res.top3],payout:res.payout,picks,m,version});
  }
  return {rows,first:first.size,pending,excluded,invalid,reference:[...refs].filter(k=>!first.has(k)).length,versions};
 }
 function filtered(rows,filters){return rows.filter(r=>axis.every(([id,,f])=>!filters[id]||filters[id]==='all'||f(r)===filters[id]))}
 function groups(rows,id){const a=axis.find(x=>x[0]===id)||axis[0],m=new Map();for(const r of rows){const k=a[2](r);if(!m.has(k))m.set(k,[]);m.get(k).push(r)}return [...m].sort((a,b)=>a[0].localeCompare(b[0],'ja',{numeric:true}))}
 function wilson(k,n){if(!n)return null;const z=1.959963984540054,p=k/n,q=1+z*z/n,c=(p+z*z/(2*n))/q,d=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/q;return [Math.max(0,c-d)*100,Math.min(1,c+d)*100]}
 function stats(rows,i){
  const n=rows.length,hits=rows.filter(r=>r.picks[i]===r.winner).length,places=rows.filter(r=>r.top3.includes(r.picks[i])).length;
  // Remove the same three largest actual payouts for all five participants (stress test only).
  const trimmed=rows.slice().sort((a,b)=>b.payout-a.payout||a.date.localeCompare(b.date)).slice(3);
  return {n,hits,places,win:n?100*hits/n:null,place:n?100*places/n:null,roi:n?avg(rows,r=>r.picks[i]===r.winner?r.payout:0):null,trim:n>=4?avg(trimmed,r=>r.picks[i]===r.winner?r.payout:0):null,ci:wilson(hits,n)};
 }
 function bootstrap(rows){
  const days=new Map();for(const r of rows){if(!days.has(r.date))days.set(r.date,[0,0,0,0,0,0]);const d=days.get(r.date);d[0]++;r.picks.forEach((p,i)=>{if(p===r.winner)d[i+1]+=r.payout})}
  const a=[...days.values()];if(a.length<30)return {days:a.length,ci:null};
  const vals=names.map(()=>[]);let seed=710;
  for(let b=0;b<1000;b++){const s=[0,0,0,0,0,0];for(let j=0;j<a.length;j++){seed=(Math.imul(1664525,seed)+1013904223)>>>0;const d=a[Math.floor(seed/4294967296*a.length)];for(let k=0;k<6;k++)s[k]+=d[k]}vals.forEach((v,i)=>v.push(s[i+1]/s[0]))}
  return {days:a.length,ci:vals.map(v=>{v.sort((a,b)=>a-b);return [v[25],v[974]]})};
 }
 function validate(d){
  if(d?.schema!==1||!Array.isArray(d.rows)||d.rows.length!==501||d.rows.some(r=>!knownRaceDate(r.date)||!/^202[56]-/.test(r.date)||!Number.isInteger(r.n)||r.n<5||r.n>18||!Number.isInteger(r.pedigree)||r.pedigree<0||r.pedigree>r.n||!Number.isSafeInteger(r.payout)||r.payout<=0||!Array.isArray(r.picks)||r.picks.length!==5||!r.picks.every(p=>Number.isInteger(p)&&p>=1&&p<=18)||!Array.isArray(r.top3)||r.top3.length!==3||new Set(r.top3).size!==3||r.top3[0]!==r.winner||!Array.isArray(r.m)||r.m.length!==5||!r.m.every(Number.isFinite)))throw Error('検証用データの形式が不正です');
  return d.rows;
 }
 return {names,axis,collect,filtered,groups,stats,bootstrap,validate};
})();
let diagnosticsLoad710=null,diagnosticsRender710=0;
function load710(){
 if(!diagnosticsLoad710)diagnosticsLoad710=fetch('data/models/diagnostics-7.1.0.json').then(r=>{if(!r.ok)throw Error('読み込み失敗');return r.json()}).then(diagnostics710.validate).catch(e=>{diagnosticsLoad710=null;throw e});
 return diagnosticsLoad710;
}
function renderDiagnostics710(rows,status){
 const {axis,names,filtered,groups,stats,bootstrap}=diagnostics710;
 const filt={};for(const [id,,fn] of axis){
  const sel=$('filter710'+id),prev=sel.value;
  const values=[...new Set(rows.map(fn))].sort((a,b)=>a.localeCompare(b,'ja',{numeric:true}));
  sel.innerHTML='<option value="all">すべて</option>'+values.map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');
  sel.value=values.includes(prev)?prev:'all';filt[id]=sel.value;
 }
 const data=filtered(rows,filt),n=data.length,boot=bootstrap(data),idx=Number($('participant710').value)||0,axisId=$('axis710').value;
 const rate=v=>v===null?'—':v.toFixed(2)+'%',interval=v=>v?v.map(rate).join('〜'):'—',sample=n=>n<30?'少数':n<100?'参考':'継続検証';
 $('diagStatus710').textContent=status+' ／ 絞り込み後 '+n+'戦（'+boot.days+'開催日）';
 if(!n){$('diagSummary710').innerHTML='<p class="hint">該当する検証済みレースがありません。</p>';$('diagGroups710').innerHTML='';$('diagAccuracy710').innerHTML='';return}
 $('diagSummary710').innerHTML=grid57(['予想方式','戦数','1着件数','1着率','1着率95%区間','3着内件数','3着内率','単勝回収率','回収率95%区間※','高配当3戦除外※'],names.map((name,i)=>{const s=stats(data,i);return [name,s.n,s.hits,rate(s.win),interval(s.ci),s.places,rate(s.place),rate(s.roi),interval(boot.ci?.[i]),rate(s.trim)]}));
 const g=groups(data,axisId);
 $('diagGroups710').innerHTML=grid57([axis.find(x=>x[0]===axisId)?.[1]||'開催年','戦数','1着','1着率','3着内','3着内率','単勝回収率','標本'],g.map(([k,r])=>{const s=stats(r,idx);return [k,s.n,s.hits,rate(s.win),s.places,rate(s.place),rate(s.roi),sample(s.n)]}));
 const mean=i=>(data.reduce((a,r)=>a+r.m[i],0)/n).toFixed(4);
 $('diagAccuracy710').innerHTML=grid57(['戦数','勝率 Brier','勝率 対数損失','3着内 Brier','3着内 対数損失','3着内予想TOP3 平均的中頭数'],[[n,mean(0),mean(1),mean(2),mean(3),mean(4)]]);
 if($('dataset710').value==='live'){
  const versions=new Map();for(const r of data)versions.set(r.version,(versions.get(r.version)||0)+1);
  $('diagAccuracy710').insertAdjacentHTML('beforeend','<h4>固定保存時のモデル内訳</h4>'+grid57(['モデル','戦数'],[...versions]));
 }
}
async function refresh710(){
 if(!$('diagnostics710')?.open||!$('devAppendix606')?.open||!$('devMetrics606')?.open)return;
 const run=++diagnosticsRender710,mode=$('dataset710').value;
 try{
  if(mode==='live'){
   const v=diagnostics710.collect(history,raceResults);
   renderDiagnostics710(v.rows,'2027年以降 実戦：初回発走前保存 '+v.first+'戦・検証済み '+v.rows.length+'戦・結果待ち '+v.pending+'戦・結果対象外 '+v.excluded+'戦・予想対象外 '+v.invalid+'戦・参考のみ '+v.reference+'戦');
  }else{
   $('diagStatus710').textContent='時系列検証データを読み込み中…';
   const rows=await load710();
   if(run!==diagnosticsRender710||$('dataset710').value!==mode)return;
   renderDiagnostics710(rows,'2025〜2026年・前年末までの学習による遡及再現 501戦');
  }
 }catch(e){
  if(run!==diagnosticsRender710)return;
  $('diagStatus710').textContent='検証データを表示できません。ファイルの配置を確認し、再表示してください。';
  for(const id of ['diagSummary710','diagGroups710','diagAccuracy710'])$(id).innerHTML='';
  console.warn('GRaSim diagnostics 710',e);
 }
}
function init710(){
 for(const [id,label] of diagnostics710.axis){
  const l=document.createElement('label');l.textContent=label;
  const s=document.createElement('select');s.id='filter710'+id;s.innerHTML='<option value="all">すべて</option>';s.onchange=refresh710;l.append(s);$('diagFilters710').append(l);
 }
 $('axis710').innerHTML=diagnostics710.axis.map(([id,label])=>'<option value="'+id+'">'+esc(label)+'</option>').join('');
 $('participant710').innerHTML=diagnostics710.names.map((name,i)=>'<option value="'+i+'">'+esc(name)+'</option>').join('');
 for(const id of ['dataset710','axis710','participant710'])$(id).onchange=()=>{if(id==='dataset710'){for(const [k] of diagnostics710.axis)$('filter710'+k).value='all';for(const id of ['diagSummary710','diagGroups710','diagAccuracy710'])$(id).innerHTML=''}refresh710()};
 $('diagReset710').onclick=()=>{for(const [id] of diagnostics710.axis)$('filter710'+id).value='all';refresh710()};
 for(const id of ['diagnostics710','devMetrics606','devAppendix606'])$(id).addEventListener('toggle',()=>{if($(id).open)refresh710()});
}
