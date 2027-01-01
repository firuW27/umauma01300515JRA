/* R770: prospectively separate measured blood effects from coverage/selection.
   Uses exactly the existing pre-start R760 features, not the display badges. */
const research770=(()=>{
 const sum=a=>a.reduce((s,v)=>s+v,0),clip=(v,a,b)=>Math.max(a,Math.min(b,v)),sig=x=>1/(1+Math.exp(-x));
 const finiteP=(a,total)=>a.every(x=>Number.isFinite(x)&&x>=0&&x<=1.00000001)&&Math.abs(sum(a)-total)<1e-5;
 const modes=['performance','availability'],flags=[7,15,18,21,24];
 function infer(w,p,X){
  const n=w.length;if(n<5||n>18||p.length!==n||X.length!==n||!finiteP(w,1)||!finiteP(p,3)||!X.every(x=>Array.isArray(x)&&x.length===25&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=2)))return null;
  const avg=X[0].map((_,j)=>sum(X.map(x=>x[j]))/n);
  const results=modes.map(mode=>['win','place'].map((kind,i)=>{
   const model=fit770.models[mode][kind],base=i?p:w;
   const z=X.map(x=>model.cols.map((j,k)=>clip((x[j]-avg[j])/model.scale[k],-3,3)));
   const l=base.map((v,j)=>(!i?Math.log(Math.max(1e-15,v)):Math.log(clip(v,1e-10,1-1e-10)/(1-clip(v,1e-10,1-1e-10))))+fit770.cap*Math.tanh(sum(z[j].map((v,k)=>v*model.b[k]))/fit770.cap));
   if(!i){const max=Math.max(...l),q=l.map(v=>Math.exp(v-max)),s=sum(q);return q.map(v=>v/s)}
   let lo=-50,hi=50;for(let k=0;k<42;k++){const mid=(hi+lo)/2;if(sum(l.map(v=>sig(v+mid)))<3)lo=mid;else hi=mid}return l.map(v=>sig(v+(hi+lo)/2))
  }));
  return results.every(a=>finiteP(a[0],1)&&finiteP(a[1],3))?results:null
 }
 function values(h){
  if(!h.forward760||!validForward760(h))return null;
  const f=h.forward760,X=f.features.map(x=>x.slice(1)),q=infer(h.predictions.map(p=>p.win/100),h.predictions.map(p=>p.place/100),X);
  return q?f.values.map((v,i)=>[v[0],q[0][0][i]*100,q[0][1][i]*100,q[1][0][i]*100,q[1][1][i]*100]):null
 }
 function freeze(h){const v=values(h);return v?{edition:fit770.edition,id:fit770.id,through:2026,values:v}:null}
 function valid(h){
  const f=h.forward770;if(f==null)return true;
  try{if(f.edition!==fit770.edition||f.id!==fit770.id||f.through!==2026||!Array.isArray(f.values))return false;const v=values(h);
   return !!v&&f.values.length===v.length&&v.every((a,i)=>Array.isArray(f.values[i])&&f.values[i].length===5&&f.values[i][0]===a[0]&&a.slice(1).every((x,j)=>Number.isFinite(f.values[i][j+1])&&f.values[i][j+1]>=0&&f.values[i][j+1]<=100.000001&&Math.abs(x-f.values[i][j+1])<1e-5));
  }catch{return false}
 }
 function collect(hs,results){
  const first=research730.first(hs),rows=[];let missing=0,pending=0,excluded=0;
  for(const h of first.records){
   if(!h.forward770||!valid(h)){missing++;continue}
   const rr=results.filter(r=>r?.race&&game515.key(r.race)===game515.key(h.race)).sort((a,b)=>(Date.parse(b.updatedAt||b.recordedAt)||0)-(Date.parse(a.updatedAt||a.recordedAt)||0))[0];let r;
   try{r=result602(h,rr)}catch{excluded++;continue}if(!r){pending++;continue}
   if(r.excluded||['grade','surface','distance'].some(k=>String(rr.race[k]??'')!==String(h.race[k]??''))){excluded++;continue}
   const f=h.forward760,vs=f.values.map((v,i)=>[...v,...h.forward770.values[i].slice(1)]),cov=f.features.filter(x=>flags.some(j=>x[j+1]>0)).length/f.features.length;
   rows.push({date:h.race.date,key:game515.key(h.race),grade:h.race.grade,surface:h.race.surface,coverage:cov,payout:r.payout,m:[0,1,2,3].map(i=>research730.metric(vs,r,i))})
  }
  return {rows,official:first.records.length,reference:first.reference,missing,pending,excluded}
 }
 const aggregate=rs=>rs.length?[0,1,2,3].map(i=>rs[0].m[i].map((_,j)=>sum(rs.map(r=>r.m[i][j]))/rs.length)):null;
 // Review conditions fixed before the 2027 prospective sample; no automated adoption.
 function judge(rs){
  const n=rs.length,days=new Set(rs.map(r=>r.date)).size,half=[rs.filter(r=>r.date<'2027-07-01'),rs.filter(r=>r.date>='2027-07-01')],cov=[rs.filter(r=>r.coverage<.5),rs.filter(r=>r.coverage>=.5)],ready=n>=200&&days>=60&&half.every(a=>a.length>=50)&&cov.every(a=>a.length>=30);
  const a=aggregate(rs),halves=half.map(aggregate),coverage=cov.map(aggregate),trim=aggregate(rs.slice().sort((a,b)=>b.payout-a.payout||a.key.localeCompare(b.key)).slice(10));
  function assess(i){
   const ci=research730.paired(rs,i,0),neg=research730.paired(rs,i,3);
   const stable=k=>ready&&halves.every(m=>m[i][k]<m[0][k])&&coverage.every(m=>m[i][k]<=m[0][k]);
   return {ci,neg,checks:[
    ['勝率の対数損失が現行・収録有無のみより改善し、半期・材料層でも安定',!!(stable(3)&&ci&&neg&&ci[0][1]<0&&neg[0][1]<0)],
    ['3着内率の対数損失が現行・収録有無のみより改善し、半期・材料層でも安定',!!(stable(5)&&ci&&neg&&ci[1][1]<0&&neg[1][1]<0)],
    ['単勝回収率100%以上・現行との差95%区間下限が0超・高額払戻10戦除外でも現行以上',!!(ready&&a&&ci&&trim&&a[i][2]>=100&&ci[2][0]>0&&trim[i][2]>=trim[0][2])]
   ]}
  }
  const primary=assess(2),secondary=assess(1);
  return {ready,n,days,half:half.map(a=>a.length),coverage:cov.map(a=>a.length),...primary,secondary}
 }
 return {infer,freeze,valid,collect,aggregate,judge}
})();
function freeze770(h){try{return research770.freeze(h)}catch(e){console.warn('血統比較候補の記録を見送りました。',e);return null}}
function validForward770(h){return research770.valid(h)}
function saved770(h){
 if(!h.forward770||!validForward770(h))return '';
 return fold154('固定時の血統効果切り分け R770',grid57(['馬番・馬名','血統成績のみ勝率','血統成績のみ3着内率','収録有無のみ勝率','収録有無のみ3着内率'],h.forward770.values.map((v,i)=>[v[0]+' '+h.predictions[i].name,...v.slice(1).map(pct)])))
}
const names770=['現行AI','R760全25因子','血統成績のみ（20因子）','収録有無のみ（5因子）'];
function comparison770(a,n){return grid57(['方式','対象戦','単勝的中率','単勝回収率','勝率対数損失','3着内対数損失'],a.map((m,i)=>[names770[i],n,pct(m[0]*100),pct(m[2]),m[3].toFixed(5),m[5].toFixed(5)]))}
let auditPromise770=null;
async function drawAudit770(){
 const root=$('auditBody770');if(!$('audit770').open)return;
 try{
  if(!auditPromise770)auditPromise770=fetch('data/models/stallion-audit-7.7.0.json').then(r=>{if(!r.ok)throw Error('read');return r.json()}).then(d=>{if(d.schema!==1||d.summary?.['全体']?.n!==501)throw Error('format');return d}).catch(e=>{auditPromise770=null;throw e});
  const a=await auditPromise770;if(!$('audit770').open)return;
  const total=a.summary['全体'],rows=[];for(const [key,v] of Object.entries(a.summary)){if(key==='全体')continue;const clean=key.replace(/^grade:|^surface:/g,'');rows.push([clean,v.n,...v.m.map(m=>pct(m[2])),...v.m.map(m=>m[3].toFixed(4))])}
  root.innerHTML='<p>2025・2026年の501戦を前年末までの学習で再検証。血統カタログは2026年末に収録しているため、収録の有無自体が競走能力・対象選定と相関する可能性があります。血統成績の20因子と、材料の有無・充足度だけの5因子を分離した対照実験です。2027年の結果はまだ使用していません。</p>'+comparison770(total.m,total.n)+
   '<p>血統成績のみでも改善したが、材料有無のみでも改善するため、R760の改善を血統の特性だけに帰属できません。評価済みの501戦を再使用した感度分析であり、独立した未知レース検証ではありません。欠損時の0も間接的に収録有無を伝え得るため、純粋な血統の因果効果とは言えません。正式採用は保留します。</p>'+
   grid57(['区分','戦数','現行回収率','R760回収率','血統のみ回収率','材料のみ回収率','現行勝率損失','R760勝率損失','血統のみ勝率損失','材料のみ勝率損失'],rows)+
   '<p>2025年用係数を2026年まで固定した確認（'+a.frozen2026.n+'戦）：現行回収率 '+pct(a.frozen2026.m[0][2])+'、R760 '+pct(a.frozen2026.m[1][2])+'。係数の更新に依存する可能性も検証を継続します。</p>';
 }catch(e){root.textContent='血統の検証レポートを読み込めません。';console.warn(e)}
}
function drawFuture770(){
 if(!$('future770')?.open)return;const c=research770.collect(history,raceResults),rs=c.rows,g=research770.judge(rs);
 let h='<p>初回発走前の公式予想と同時に、R760全因子・血統成績のみ・収録有無のみを固定します。正式AI・専門家・既存の固定予想は変更しません。</p><p>公式 '+c.official+'戦 ／ 比較候補未保存 '+c.missing+'戦 ／ 結果待ち '+c.pending+'戦 ／ 除外 '+c.excluded+'戦 ／ 検証済 '+rs.length+'戦（'+g.days+'開催日）</p>';
 if(rs.length){h+=comparison770(research770.aggregate(rs),rs.length);const cohort=[rs.filter(r=>r.coverage<.5),rs.filter(r=>r.coverage>=.5)];
  for(let i=0;i<2;i++)if(cohort[i].length)h+='<h4>血統材料'+(i?'50%以上':'50%未満')+'</h4>'+comparison770(research770.aggregate(cohort[i]),cohort[i].length);
  for(const [label,ci] of [['現行AI',g.ci],['収録有無のみ',g.neg]])if(ci)h+='<p>血統成績のみ − '+label+'（開催日単位95%区間）：勝率対数損失 '+ci[0].map(x=>x.toFixed(5)).join('〜')+' ／ 3着内対数損失 '+ci[1].map(x=>x.toFixed(5)).join('〜')+' ／ 回収率 '+ci[2].map(x=>x.toFixed(2)).join('〜')+'pt</p>';
 }
 h+='<h4>正式採用の再審査条件（自動切替なし）</h4><p>200戦・60開催日・両半期各50戦・材料50%未満／以上各30戦を最低条件とします。現在：上半期 '+g.half[0]+'戦／下半期 '+g.half[1]+'戦、材料少 '+g.coverage[0]+'戦／材料多 '+g.coverage[1]+'戦。</p>'+grid57(['条件','血統成績のみ（主比較）','R760全因子（副比較）'],g.checks.map(([name,ok],i)=>[name,g.ready?(ok?'通過':'未通過'):'データ蓄積中',g.ready?(g.secondary.checks[i][1]?'通過':'未通過'):'データ蓄積中']));
 $('futureBody770').innerHTML=h;
}
function init770(){
 $('audit770').addEventListener('toggle',drawAudit770);
 $('future770').addEventListener('toggle',drawFuture770);
 const reg=$('registryBody750');if(reg)reg.insertAdjacentHTML('beforeend','<p>R770：血統成績20因子と材料有無5因子を分離した研究候補。2027年の初回保存で比較し、正式採用は別途審査。</p>');
}
