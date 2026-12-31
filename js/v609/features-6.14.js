// Additional verified maternal branches and blood/previous-style features.
// The original 6.13 groups are maintained unchanged in the shared daily index.
const maternalNames614=['母母','母母父'].flatMap(k=>['能力調整','距離芝ダ','馬場','競馬場','年齢','競走格','距離変更','脚質'].map(s=>k+'・'+s));
const newBloodNames614=[...maternalNames614,'父・脚質','母父・脚質'];
const bloodNames614=[...bloodNames612,...extraBloodNames613,...newBloodNames614];
const names614=[...bloodNames614,...jockeyNames612,'血統能力×騎手能力','血統距離×騎手条件','血統脚質×騎手脚質','血統変化×乗替'];
const domains614={ability:[0,1,5,8,9,13,18,21,24,27,30,34,38,42,48,51,56],suitability:[2,3,4,6,7,10,11,12,14,15,16,17,19,20,22,23,25,26,28,29,31,32,33,35,36,39,40,41,43,44,49,50,54,57],pace:[37,45,46,47,51,52,53,54,58],upside:[5,7,13,15,34,36,42,44,46,47,51,55,59]};
function extraKeys614(p,mat,keyFor){
 const d=keyFor(p?.dam609,p?.parentIds?.dam609),a=mat?.[d],s=parentKeys612(p,keyFor);
 return {maternal:[a?.dam,a?.damsire].map((z,i)=>z?.qid?'M'+i+'|'+z.qid:''),style:s.slice(0,2).map((k,i)=>k?'ST'+i+'|'+k:'')}
}
function index614(ped,anc,mat){const ix=index613(ped,anc);ix.mat=mat;return ix}
function update614(ix,batch,keyFor){
 const pend=[];
 for(const r of batch){
  const a=r.runners.filter(h=>+h.rank>0||/^(?:中止|競走中止|失格)$/.test(String(h.status||'')));if(a.length<3)continue;
  const vals=a.map(h=>horsePrior609(ix.base,r,h)),avg=vals.reduce((s,x)=>s+x,0)/vals.length,d=date609(r.date);
  if(!Number.isFinite(d))continue;
  for(let i=0;i<a.length;i++){
   const h=a[i],k=identity609(h,r.date),j=jockey609(h.jockey),rank=+h.rank;if(!k||!rank)continue;
   const raw=clip609((a.length-rank)/(a.length-1),0,1)-.5,res=raw+.5-clip609(.5+vals[i]-avg,.05,.95);
   const last=ix.last.get(k),tags=groupKeys612(r,h,last),parents=parentKeys612(ix.ped.get(k),keyFor),anc=ancestorKeys613(ix.ped.get(k),ix.anc,keyFor),mat=extraKeys614(ix.ped.get(k),ix.mat,keyFor);
   const style=styleFrom612(last),going=going612(r);
   pend.push({k,j,d,rank,raw,res,tags,parents,anc,mat,style,going,newStyle:actualStyle612(h,a.length),distance:+r.distance,win:+(rank===1),place:+(rank<=3)});
  }
 }
 // All features for a day are computed before any same-day result is committed.
 for(const x of pend){
  for(let p=0;p<3;p++)if(x.parents[p])for(let t=0;t<(p===2?2:7);t++)if(x.tags[t])addGroup612(ix,x.parents[p]+'|'+x.tags[t],x.k,x.raw,x.res);
  for(const p of x.anc)if(p)for(const t of x.tags.slice(0,3))if(t)addGroup612(ix,p+'|'+t,x.k,x.raw,x.res);
  for(const p of x.mat.maternal)if(p)for(const t of [...x.tags,x.style?'style|'+x.style:''])if(t)addGroup612(ix,p+'|'+t,x.k,x.raw,x.res);
  if(x.style)for(const p of x.mat.style)if(p)addGroup612(ix,p+'|style|'+x.style,x.k,x.raw,x.res);
  if(x.j&&x.style)add609(ix.jstyle,x.j+'|'+x.style,x.d,x.res,x.win,x.place,730);
  if(x.j&&x.going)add609(ix.jgoing,x.j+'|'+x.going,x.d,x.res,x.win,x.place,730);
 }
 for(const x of pend){const old=ix.last.get(x.k);ix.last.set(x.k,{distance:x.distance,jockey:x.j,styles:[x.newStyle,...(old?.styles||[])].filter(Boolean).slice(0,3)})}
 update609(ix.base,batch);ix.days++
}
function bloodFeatures614(ix,r,h,p,exclude,keyFor,old){
 const z=old||bloodFeatures613(ix,r,h,p,exclude,keyFor),last=ix.last.get(identity609(h,r.date)),style=styleFrom612(last),tags=[...groupKeys612(r,h,last),style?'style|'+style:''],keys=extraKeys614(p,ix.mat,keyFor);
 const v=[],maternal=keys.maternal.map(k=>{
  const all=statGroup612(ix,k&&k+'|'+tags[0],exclude,5,12,40),d=tags.slice(1).map(t=>statGroup612(ix,k&&t&&k+'|'+t,exclude,4,8,45));
  v.push(all.res,...d.map(x=>all.ok&&x.ok?x.res-all.res:0));return {all,d};
 });
 const styles=keys.style.map((k,i)=>{
  const a=statGroup612(ix,k&&style&&k+'|style|'+style,exclude,6,12,35),g=z.groups[i].all;
  v.push(a.ok&&g.ok?a.res-g.res:0);return a
 });
 return {...z,full:[...z.expanded,...v],maternal,styles,eligible:z.eligible||maternal.some(x=>x.all.ok),maternalEligible:maternal.some(x=>x.all.ok)}
}
function vector614(b,j){
 const x=b.full,y=j.x,mean=ns=>ns.reduce((s,k)=>s+x[k],0)/ns.length;
 return [...x,...y,mean([1,9,18,21,24,27,30,38])*y[0],mean([2,10,19,22,25,28,31,39])*y[1],mean([37,45,46,47])*y[5],mean([7,15,36,44])*y[7]]
}
