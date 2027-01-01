/* Multi-runner Elo research. Only completed, uniquely identified prior-date results.
   A field-relative rating is not a winning probability. Never modifies the official model. */
const Rating750=(()=>{
 const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,clip=(x,a,b)=>Math.max(a,Math.min(b,x));
 const days=(a,b)=>(Date.parse(a)-Date.parse(b))/86400000;
 const band=d=>+d>0?(d<=1400?'短距離':d<=1800?'マイル':d<=2200?'中距離':'長距離'):'';
 const ctx=r=>r.surface&&band(r.distance)?r.surface+'|'+band(r.distance):'';
 const create=()=>({horses:new Map(),counts:{races:0,starts:0,rejected:0}});
 const shrink=(s,date)=>s?1500+(s.value-1500)*Math.pow(.5,Math.max(0,days(date,s.date))/730):1500;
 function get(ix,r,h){
  const k=identity609(h,r.date),s=ix.horses.get(k),n=s?.n||0,raw=shrink(s,r.date),context=s?.contexts.get(ctx(r)),surf=s?.contexts.get(r.surface);
  const c=shrink(context,r.date),p=shrink(surf,r.date),last=s?.recent||[],trend=last.length>=3?mean(last.slice(0,2))-mean(last.slice(2,5)):0;
  // An absent observation is carried separately; no fabricated performance is displayed.
  return {key:k,n,rating:raw,context:c,surface:p,cn:context?.n||0,sn:surf?.n||0,trend,last:s?.date||null,rest:s?days(r.date,s.date):null,trendOK:last.length>=3};
 }
 function describe(ix,r,field){
  const a=field.map(h=>get(ix,r,h)),av=mean(a.map(x=>x.rating)),ac=mean(a.map(x=>x.context)),as=mean(a.map(x=>x.surface));
  return a.map(x=>({...x,features:[clip((x.rating-av)/200,-3,3),clip((x.context-ac)/200,-3,3),clip((x.surface-as)/200,-3,3),clip(x.trend/100,-3,3),Math.min(x.n,12)/12,Math.min(x.cn,8)/8,Math.min(x.sn,8)/8,x.rest===null?0:Math.min(x.rest,365)/365,+(x.trendOK)]}));
 }
 function update(ix,batch){
  const pending=[],keys=new Set();
  for(const r of batch){
   const a=r.runners.filter(h=>Number.isInteger(+h.rank)&&+h.rank>0&&!/中止|除外|取消|失格|落馬/.test(h.status||''));
   const n=a.length,ids=a.map(h=>identity609(h,r.date));
   if(n<3||new Set(a.map(h=>+h.rank)).size!==n||a.some(h=>+h.rank>n)||ids.some(k=>!k)||new Set(ids).size!==n||ids.some(k=>keys.has(k))){ix.counts.rejected++;continue}
   ids.forEach(k=>keys.add(k));
   const prior=a.map(h=>get(ix,r,h)),expect=prior.map(x=>mean(prior.filter(y=>y!==x).map(y=>1/(1+10**((y.rating-x.rating)/400)))));
   a.forEach((h,i)=>pending.push({r,x:prior[i],delta:(n-h.rank)/(n-1)-expect[i]}));
   ix.counts.races++;ix.counts.starts+=n;
  }
  for(const {r,x,delta} of pending){
   const old=ix.horses.get(x.key),contexts=old?.contexts||new Map();
   const apply=(k,prior)=>{if(!k)return;const m=contexts.get(k);contexts.set(k,{value:clip(prior+24*delta,1000,2000),n:(m?.n||0)+1,date:r.date})};
   apply(ctx(r),x.context);apply(r.surface,x.surface);
   const rating=clip(x.rating+(x.n<4?40:28)*delta,1000,2000);
   ix.horses.set(x.key,{value:rating,n:x.n+1,date:r.date,contexts,recent:[rating,...(old?.recent||[])].slice(0,5)});
  }
 }
 function build(archive,date){const ix=create();let i=0;while(i<archive.length&&archive[i].date<date){let j=i+1;while(j<archive.length&&archive[j].date===archive[i].date)j++;update(ix,archive.slice(i,j));i=j}return ix}
 return {create,get,describe,update,build,names:['相対能力','相対条件能力','相対芝ダ能力','能力変化','出走材料','条件材料','芝ダ材料','出走間隔','変化材料']};
})();
