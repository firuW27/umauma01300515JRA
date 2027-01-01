/* R760 independent 2027 prospective verification. Final coefficients frozen at 2026. */
const research760=(()=>{
 const sum=a=>a.reduce((s,v)=>s+v,0),clip=(x,a,b)=>Math.max(a,Math.min(b,x)),sig=x=>1/(1+Math.exp(-x));
 const validP=(a,n)=>Array.isArray(a)&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=1.00000001)&&Math.abs(sum(a)-n)<1e-5;
 function infer(w,p,X){
  const n=w.length;if(n<5||n>18||p.length!==n||X.length!==n||!validP(w,1)||!validP(p,3)||!X.every(x=>Array.isArray(x)&&x.length===25&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=2)))return null;
  const mean=X[0].map((_,j)=>sum(X.map(x=>x[j]))/n),a=[];
  for(const [kind,base] of [['win',w],['place',p]]){
   const m=fit760[kind],z=X.map(x=>x.map((v,j)=>clip((v-mean[j])/m.scale[j],-3,3)));
   const l=base.map((v,i)=>(kind==='win'?Math.log(Math.max(1e-15,v)):Math.log(clip(v,1e-10,1-1e-10)/(1-clip(v,1e-10,1-1e-10))))+fit760.cap*Math.tanh(sum(z[i].map((x,j)=>x*m.b[j]))/fit760.cap));
   if(kind==='win'){const m=Math.max(...l),v=l.map(x=>Math.exp(x-m)),s=sum(v);a.push(v.map(x=>x/s))}
   else{let lo=-50,hi=50;for(let k=0;k<42;k++){const mid=(lo+hi)/2;if(sum(l.map(x=>sig(x+mid)))<3)lo=mid;else hi=mid}a.push(l.map(x=>sig(x+(lo+hi)/2)))}
  }
  return validP(a[0],1)&&validP(a[1],3)?a:null
 }
 let memo=null;
 function index(r){
  const stamp=JSON.stringify(history.filter(h=>h.race?.date<r.date&&h.pdfPedigree609&&game515.official(h)).map(h=>[h.id,h.recordedAt]));
  if(memo?.date===r.date&&memo.archive===archive60&&memo.stamp===stamp)return memo;
  const cat=catalog609(r.date);memo={date:r.date,archive:archive60,stamp,cat,ix:Stallion760.build(archive60,cat.map,r.date)};return memo
 }
 function freeze(rec,rows,prior){
  if(!fit760.gate.win&&!fit760.gate.place||!research730.official(rec)||!rec.pdfPedigree609||rows.length!==rec.predictions.length||!rows.every((h,i)=>+h.number===+rec.predictions[i].number)||prior.some(h=>research730.official(h)&&game515.key(h.race)===game515.key(rec.race)))return null;
  const r=rec.race,{cat,ix}=index(r),field=rows.map(h=>horses.find(x=>+x.number===+h.number)||h),exclude=new Set(field.map(h=>identity609(h,r.date)).filter(Boolean));
  const X=field.map(h=>{const k=identity609(h,r.date),p=pedigreeFields609(h),old=cat.map.get(k),conflict=cat.conflict.has(k)||!!(old&&!compatiblePed611(p,old,true));
   return Stallion760.features(ix,r,h,conflict?{}:mergePed611(p,old||{},true).p,exclude)
  });
  if(X.filter(x=>x[7]>0||x[15]>0||x[18]>0||x[21]>0||x[24]>0).length<2)return null;
  const f={edition:fit760.edition,id:fit760.id,through:2026,features:X.map((x,i)=>[+rows[i].number,...x])};
  const ps=rec.predictions,q=infer(ps.map(p=>p.win/100),ps.map(p=>p.place/100),X);if(!q)return null;
  f.values=ps.map((p,i)=>[+p.number,p.win,p.place,q[0][i]*100,q[1][i]*100]);
  return valid({...rec,forward760:f})?f:null
 }
 function valid(h){
  const f=h.forward760;if(f==null)return true;
  try{
   const ps=h.predictions,n=ps.length,ns=ps.map(p=>+p.number);
   if(f.edition!==fit760.edition||f.id!==fit760.id||f.through!==2026||!research730.official(h)||!h.pdfPedigree609||n<5||n>18||new Set(ns).size!==n||ns.some(x=>!Number.isInteger(x)||x<1||x>18)||!Array.isArray(f.features)||f.features.length!==n||!Array.isArray(f.values)||f.values.length!==n)return false;
   if(!f.features.every((x,i)=>Array.isArray(x)&&x.length===26&&x[0]===ns[i]&&x.slice(1).every(v=>Number.isFinite(v)&&Math.abs(v)<=2)))return false;
   const X=f.features.map(x=>x.slice(1));
   if(X.filter(x=>x[7]>0||x[15]>0||x[18]>0||x[21]>0||x[24]>0).length<2)return false;
   const q=infer(ps.map(p=>p.win/100),ps.map(p=>p.place/100),X);if(!q)return false;
   return f.values.every((v,i)=>Array.isArray(v)&&v.length===5&&v[0]===ns[i]&&v.slice(1).every((x,j)=>Number.isFinite(x)&&x>=0&&x<=100.000001&&Math.abs(x-[ps[i].win,ps[i].place,q[0][i]*100,q[1][i]*100][j])<1e-5))
  }catch{return false}
 }
 function collect(hs,results){
  const first=research730.first(hs),rows=[];let missing=0,pending=0,excluded=0;
  for(const h of first.records){
   if(!h.forward760||!valid(h)){missing++;continue}
   const rr=results.filter(r=>r?.race&&game515.key(r.race)===game515.key(h.race)).sort((a,b)=>(Date.parse(b.updatedAt||b.recordedAt)||0)-(Date.parse(a.updatedAt||a.recordedAt)||0))[0];
   let r;try{r=result602(h,rr)}catch{excluded++;continue}if(!r){pending++;continue}
   if(r.excluded||['grade','surface','distance'].some(k=>String(rr.race[k]??'')!==String(h.race[k]??''))){excluded++;continue}
   rows.push({date:h.race.date,payout:r.payout,key:game515.key(h.race),m:[0,1].map(i=>research730.metric(h.forward760.values,r,i))})
  }
  return {rows,official:first.records.length,reference:first.reference,missing,pending,excluded}
 }
 return {infer,freeze,valid,collect}
})();
function freeze760(rec,rows){try{return research760.freeze(rec,rows,history)}catch(e){console.warn('R760研究候補の保存を見送りました。正式予想は維持します。',e);return null}}
function validForward760(h){return research760.valid(h)}
function saved760(h){
 if(!h.forward760||!validForward760(h))return '';
 return fold154('固定時の種牡馬研究候補 R760',grid57(['馬番・馬名','現行勝率','現行3着内率','候補勝率','候補3着内率'],h.forward760.values.map((v,i)=>[v[0]+' '+h.predictions[i].name,...v.slice(1).map(pct)])))
}
function drawFuture760(){
 if(!$('future760')?.open)return;
 const c=research760.collect(history,raceResults),rs=c.rows,n=rs.length,days=new Set(rs.map(r=>r.date)).size;
 let html='<p>過去検証の勝率・3着内率審査を通過した研究候補 '+esc(fit760.id)+'。2026年末までの係数を固定し、2027年の初回発走前の公式保存（PDF、評価材料あり）に同時記録します。既存の公式AI・専門家・固定済み記録は一切変更しません。</p><p>初回公式 '+c.official+'戦 ／ 候補未保存 '+c.missing+'戦 ／ 結果待ち '+c.pending+'戦 ／ 対象外 '+c.excluded+'戦 ／ 検証済 '+n+'戦（'+days+'開催日）</p>';
 if(n){
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length,m=[0,1].map(i=>rs[0].m[i].map((_,j)=>mean(rs.map(r=>r.m[i][j]))));
  html+=grid57(['方式','1着率','本命3着内率','単勝回収率','勝率対数損失','勝率Brier','3着内対数損失','3着内Brier','3着内TOP3平均的中数'],m.map((a,i)=>[i?'R760候補':'現行AI',pct(a[0]*100),pct(a[1]*100),pct(a[2]),...a.slice(3,7).map(x=>x.toFixed(4)),a[7].toFixed(3)]));
  const ci=research730.paired(rs,1);if(ci)html+='<p>開催日単位の95%区間（候補−現行）：勝率対数損失 '+ci[0].map(x=>x.toFixed(4)).join('〜')+' ／ 3着内対数損失 '+ci[1].map(x=>x.toFixed(4)).join('〜')+' ／ 単勝回収率 '+ci[2].map(x=>x.toFixed(2)).join('〜')+'pt。</p>';
 }
 html+='<p>200戦以上、60開催日以上、両半期50戦以上を見直しの目安とします。少数の高配当や遡及検証だけで正式採用しません。</p>';
 $('futureBody760').innerHTML=html
}
