/* R800 chronological, paired age-group features. Only retrospective reference
   evidence from the same identified runner, same surface and broad race level.
   No odds, no current race outcomes, no imputed lineage. */
const Growth800=(()=>{
 const names=['同一馬・年齢帯変化','父産駒・年齢帯変化','母父産駒・年齢帯変化'];
 const context=r=>['芝','ダート'].includes(r.surface)&&/^(G[ⅠⅡⅢ123]|L|OP)$/.test(r.grade||'')?r.surface+'|'+(/^G/.test(r.grade)?'重賞':'L・OP'):'';
 const parents=p=>['sire609','damsire609'].map(f=>Pedigree790.parent(p?.[f],p?.parentIds?.[f]));
 const create=ped=>({ped,horse:new Map(),groups:new Map(),through:'',starts:0,races:0});
 const key=(id,ctx)=>id&&ctx?id+'|'+ctx:'';
 function paired(a){return a&&a[0]>=2&&a[2]>=2?(a[3]/a[2]-a[1]/a[0]):null}
 function update(ix,batch){
  if(!batch.length)return;
  const day=batch[0].date;if(day<=ix.through||batch.some(r=>r.date!==day))throw Error('growth order');
  for(const r of batch){
   const c=context(r),hs=Condition790.valid(r);if(!c||!hs.length)continue;
   ix.races++;
   for(const h of hs){
    const age=+h.age,id=Pedigree790.id(h,r.date),k=key(id,c);if(!k||!Number.isInteger(age)||age<2)continue;
    const a=ix.horse.get(k)||[0,0,0,0],j=age<=3?0:2;
    a[j]++;a[j+1]+=(hs.length-h.rank)/(hs.length-1);ix.horse.set(k,a);ix.starts++;
    const value=paired(a);if(value===null)continue;
    parents(ix.ped.get(id)).forEach((p,i)=>{if(!p)return;const k=key(i+'|'+p,c);let m=ix.groups.get(k);if(!m)ix.groups.set(k,m=new Map());m.set(id,value)})
   }
  }
  ix.through=day;
 }
 function build(archive,ped,date){
  const ix=create(ped);let i=0;
  while(i<archive.length&&archive[i].date<date){let j=i+1;while(j<archive.length&&archive[j].date===archive[i].date)j++;update(ix,archive.slice(i,j));i=j}
  return ix;
 }
 function stat(ix,k,exclude){let n=0,s=0;for(const [id,v] of ix.groups.get(k)||[]){if(exclude.has(id))continue;n++;s+=v}return {n,value:n>=4?s/(n+12):0}}
 function field(ix,r,hs,peds){
  if(ix.through>=r.date)throw Error('growth lookahead');
  const c=context(r),ids=hs.map(h=>Pedigree790.id(h,r.date)),ex=new Set(ids.filter(Boolean));
  return hs.map((h,i)=>{
   const id=ids[i],aa=ix.horse.get(key(id,c)),v=paired(aa),own=v===null?0:v*Math.min(aa[0],aa[2])/(Math.min(aa[0],aa[2])+4);
   const [s,m]=parents(peds?.[i]||ix.ped.get(id)),a=stat(ix,key(s?'0|'+s:'',c),ex),b=stat(ix,key(m?'1|'+m:'',c),ex);
   const eligible=Number.isInteger(+h.age)&&+h.age>=4&&!!c;
   return {X:eligible?[own,a.value,b.value]:[0,0,0],evidence:eligible?[v===null?0:Math.min(aa[0],aa[2]),a.n,b.n]:[0,0,0]};
  })
 }
 function report(ix){const n=[...ix.horse.values()].filter(a=>paired(a)!==null).length;return {races:ix.races,starts:ix.starts,matchedHorseContexts:n,horseContexts:ix.horse.size,groupCount:ix.groups.size,usableGroups:[...ix.groups.values()].filter(m=>m.size>=4).length}}
 return {names,context,create,update,build,field,report,paired};
})();
