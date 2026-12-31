// Supplement direct blood features with the verified ancestors of the sire
// and maternal sire. The four lineage groups are regularized and evaluated
// only using race records strictly before the target day.
const extraBloodNames613=['父父・能力調整','父父・距離芝ダ','父父・馬場','父母・能力調整','父母・距離芝ダ','父母・馬場','母父父・能力調整','母父父・距離芝ダ','母父父・馬場','母父母・能力調整','母父母・距離芝ダ','母父母・馬場'];
function ancestorKeys613(p,anc,keyFor){
 const [s,d]=[keyFor(p?.sire609,p?.parentIds?.sire609),keyFor(p?.damsire609,p?.parentIds?.damsire609)];
 const a=anc?.[s],b=anc?.[d];
 return [a?.sire,a?.dam,b?.sire,b?.dam].map((z,i)=>z?.qid?'A'+i+'|'+z.qid:'')
}
function index613(ped,anc){const ix=index612(ped);ix.anc=anc;return ix}
function update613(ix,batch,keyFor){
 const pend=[];
 for(const r of batch){
  const a=r.runners.filter(h=>+h.rank>0||/^(?:中止|競走中止|失格)$/.test(String(h.status||'')));if(a.length<3)continue;
  const vals=a.map(h=>horsePrior609(ix.base,r,h)),avg=vals.reduce((s,x)=>s+x,0)/vals.length,d=date609(r.date);
  if(!Number.isFinite(d))continue;
  for(let i=0;i<a.length;i++){
   const h=a[i],k=identity609(h,r.date),j=jockey609(h.jockey),rank=+h.rank;if(!k||!rank)continue;
   const raw=clip609((a.length-rank)/(a.length-1),0,1)-.5,res=raw+.5-clip609(.5+vals[i]-avg,.05,.95);
   const last=ix.last.get(k),tags=groupKeys612(r,h,last),parents=parentKeys612(ix.ped.get(k),keyFor),anc=ancestorKeys613(ix.ped.get(k),ix.anc,keyFor);
   const style=styleFrom612(last),going=going612(r);
   pend.push({k,j,d,rank,raw,res,tags,parents,anc,style,going,newStyle:actualStyle612(h,a.length),distance:+r.distance,win:+(rank===1),place:+(rank<=3)});
  }
 }
 // All features for a day are computed before any same-day result is committed.
 for(const x of pend){
  for(let p=0;p<3;p++)if(x.parents[p])for(let t=0;t<(p===2?2:7);t++)if(x.tags[t])addGroup612(ix,x.parents[p]+'|'+x.tags[t],x.k,x.raw,x.res);
  for(const p of x.anc)if(p)for(const t of x.tags.slice(0,3))if(t)addGroup612(ix,p+'|'+t,x.k,x.raw,x.res);
  if(x.j&&x.style)add609(ix.jstyle,x.j+'|'+x.style,x.d,x.res,x.win,x.place,730);
  if(x.j&&x.going)add609(ix.jgoing,x.j+'|'+x.going,x.d,x.res,x.win,x.place,730);
 }
 for(const x of pend){const old=ix.last.get(x.k);ix.last.set(x.k,{distance:x.distance,jockey:x.j,styles:[x.newStyle,...(old?.styles||[])].filter(Boolean).slice(0,3)})}
 update609(ix.base,batch);ix.days++
}
function bloodFeatures613(ix,r,h,p,exclude,keyFor,direct){
 const z=direct||bloodFeatures612(ix,r,h,p,exclude,keyFor),tags=groupKeys612(r,h,ix.last.get(identity609(h,r.date))).slice(0,3),keys=ancestorKeys613(p,ix.anc,keyFor);
 const x=[],lineage=keys.map(k=>{
  const a=statGroup612(ix,k&&k+'|'+tags[0],exclude,8,20,40);
  const v=tags.slice(1).map(t=>statGroup612(ix,k&&t&&k+'|'+t,exclude,6,12,50));
  x.push(a.res,...v.map(b=>a.ok&&b.ok?b.res-a.res:0));return {all:a,detail:v}
 });
 return {...z,expanded:[...z.x,...x],lineage,eligible:z.eligible||lineage.some(l=>l.all.ok)}
}
