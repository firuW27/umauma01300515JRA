/* Descriptive historical pedigree factors and independent research features.
   No writes to official predictions, marks, archive, or histories. */
const Factors740=(()=>{
 const validGoing=r=>/^(良|稍重|重|不良)$/.test(r.going||'')?r.going==='良'?'良':'道悪':'';
 const band=d=>d>0?(d<=1400?'短距離':d<=1800?'マイル':d<=2200?'中距離':'長距離'):'';
 const context=r=>r.surface&&band(+r.distance)?r.surface+'・'+band(+r.distance):'';
 const age=h=>+h.age>=2&&+h.age<=3?'2〜3歳':+h.age>=4&&+h.age<=20?'4歳以上':'';
 const cutoff=r=>[context(r),r.surface||'',validGoing(r),r.course||''];
 const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
 const date=d=>Date.parse(d)/86400000,clip=(x,a=-1,b=1)=>Math.max(a,Math.min(b,x));
 const time=t=>{const a=String(t??'').match(/^(\d+):(\d\d(?:\.\d+)?)$/);return a&&+a[2]<60?+a[1]*60+ +a[2]:null};
 const section=v=>{const x=+v;return v!=null&&v!==''&&Number.isFinite(x)&&x>=28&&x<=60?x:null};
 const pos=(v,n)=>/^\d+$/.test(String(v??''))&&+v>=1&&+v<=n?+v:null;
 const style=(h,n)=>{const x=pos(h.corners?.[0],n);return x==null?'':x/n<=.35?'前':x/n<=.72?'中':'後'};
 const vals=(h,n)=>{const x=pos(h.corners?.at(-1),n);return x==null?null:clip((x-h.rank)/(n-1))};
 const median=a=>{const b=a.slice().sort((x,y)=>x-y),i=b.length>>1;return b.length?b.length%2?b[i]:(b[i-1]+b[i])*.5:null};
 const keyTime=r=>r.course&&r.surface&&+r.distance>0&&validGoing(r)?[r.course,r.surface,+r.distance,validGoing(r)].join('|'):'';
 const matchKey=(p,f)=>pedKey611(p?.[f],p?.parentIds?.[f],true);
 const parents=p=>['sire609','dam609','damsire609'].map((f,i)=>{const k=matchKey(p,f);return k?'P'+i+'|'+k:''});
 const featureNames=['相手を考慮した近走成績','対戦相手の水準','条件補正タイム','上がり相対順位','終盤の順位上昇','近走変化','休養間隔','距離変更','調整タイム材料','近走材料','父総合','父今回条件','父上がり','母総合','母今回条件','母上がり','母父総合','母父今回条件','母父上がり','血統材料','騎手能力調整','騎手今回条件','騎手前走脚質','騎手材料','継続騎乗'];
 const domains=[[0,1,2,3,5,8,9,10,13,16],[2,6,7,11,14,17,19,21],[3,4,5,9,12,15,18,22],[5,6,7,8,11,14,17,23,24]];
 function create(ped){return {ped,base:index609(),runs:new Map(),times:new Map(),groups:new Map(),counts:{races:0,starts:0,matched:0,time:0,agari:0,position:0}}}
 function add(ix,k,h,res,ag,gain,rank){if(!k||!h)return;let m=ix.groups.get(k);if(!m)ix.groups.set(k,m=new Map());let z=m.get(h);if(!z)m.set(h,z=[0,0,0,0,0,0,0,0]);z[0]++;z[1]+=res;if(ag!==null){z[2]++;z[3]+=ag}if(gain!==null){z[4]++;z[5]+=gain}z[6]+=+(rank===1);z[7]+=+(rank<=3)}
 function stat(ix,k,exclude,minH=5,minN=12){
  const m=ix.groups.get(k),s=Array(8).fill(0);let horses=0,agH=0,gainH=0;
  if(m)for(const [h,z] of m){if(exclude.has(h))continue;horses++;agH+=+(z[2]>0);gainH+=+(z[4]>0);z.forEach((x,i)=>s[i]+=x)}
  const ok=horses>=minH&&s[0]>=minN,agOK=agH>=minH&&s[2]>=minN,gainOK=gainH>=minH&&s[4]>=minN;
  return {horses,n:s[0],wins:s[6],places:s[7],score:ok?s[1]/(s[0]+24):null,ag:agOK?s[3]/(s[2]+24):null,gain:gainOK?s[5]/(s[4]+24):null,agN:s[2],gainN:s[4],agH,gainH}
 }
 function update(ix,batch){
  const pending=[],references=[];
  for(const r of batch){
   const a=r.runners.filter(h=>Number.isInteger(+h.rank)&&+h.rank>0&&!/中止|除外|取消|失格|落馬/.test(h.status||''));
   if(a.length<3||new Set(a.map(h=>+h.rank)).size!==a.length||a.some(h=>+h.rank>a.length))continue;
   const n=a.length,prior=a.map(h=>horsePrior609(ix.base,r,h)),av=mean(prior),tk=keyTime(r),ref=ix.times.get(tk),times=a.map(h=>time(h.time)),ar=a.map(h=>section(h.agari)),valid=ar.filter(x=>x!==null);
   const tm=median(times.filter(x=>x!==null).map(x=>1000*x/+r.distance));
   if(tk&&tm!==null&&times.filter(x=>x!==null).length>=Math.ceil(n*.7))references.push([tk,tm]);
   ix.counts.races++;
   for(let i=0;i<n;i++){
    const h=a[i],k=identity609(h,r.date);if(!k)continue;
    const rank=+h.rank,raw=(n-rank)/(n-1),res=raw-clip(.5+prior[i]-av,.05,.95),opp=(av*n-prior[i])/(n-1)-.5;
    const speed=ref&&ref.n>=8&&times[i]!==null?clip((ref.s/ref.n-1000*times[i]/+r.distance)/3):null;
    const ag=valid.length>=5&&ar[i]!==null?(valid.filter(x=>x>ar[i]).length+.5*(valid.filter(x=>x===ar[i]).length-1))/(valid.length-1)-.5:null;
    const gain=vals(h,n),sty=style(h,n),last=ix.runs.get(k)?.[0],j=jockey609(h.jockey),p=ix.ped.get(k);
    const tags=['all',context(r),r.surface||'',validGoing(r),r.course||'',age(h)].map((x,i)=>x?i+'|'+x:'').filter(Boolean);
    pending.push({k,r,rank,raw,res,opp,speed,ag,gain,sty,j,last,parents:parents(p),tags});
    ix.counts.starts++;ix.counts.matched+=+(!!p);ix.counts.time+=+(speed!==null);ix.counts.agari+=+(ag!==null);ix.counts.position+=+(gain!==null)
   }
  }
  // All race features on a date are read before any update.
  for(const x of pending){const {k,r,rank,raw,res,opp,speed,ag,gain,sty,j,last}=x;
   for(const p of x.parents)if(p)for(const t of x.tags)add(ix,p+'|'+t,k,res,ag,gain,rank);
   if(j){for(const t of ['all',context(r),'course:'+r.course,last?.sty?'style:'+last.sty:'',last?.j?'switch:'+(last.j===j?'same':'new'):''].filter(Boolean))add(ix,'J|'+j+'|'+t,k,res,ag,gain,rank)}
   const a=ix.runs.get(k)||[];ix.runs.set(k,[{date:r.date,distance:+r.distance,raw,res,opp,speed,ag,gain,sty,j},...a].slice(0,6))
  }
  for(const [k,t] of references){const z=ix.times.get(k)||{n:0,s:0};z.n++;z.s+=t;ix.times.set(k,z)}
  update609(ix.base,batch)
 }
 function parent(ix,p,i,r,h,exclude){
  const k=parents(p)[i],mh=i===1?2:5,mn=i===1?5:12,ch=i===1?2:4,cn=i===1?4:8;
  const get=(tag,all=false)=>stat(ix,k&&tag?k+'|'+tag:'',exclude,all?mh:ch,all?mn:cn);
  const all=get('0|all',true),labels=[context(r),r.surface||'',validGoing(r),r.course||''],conditions=labels.map((v,i)=>({label:v,stat:get(v?(i+1)+'|'+v:'')}));
  const detail=[...['芝','ダート'].flatMap(s=>['短距離','マイル','中距離','長距離'].map(d=>s+'・'+d)).map(t=>[t,get('1|'+t)]),...['芝','ダート'].map(t=>[t,get('2|'+t)]),...['良','道悪'].map(t=>[t,get('3|'+t)]),...['2〜3歳','4歳以上'].map(t=>[t,get('5|'+t)])];
  const good=detail.filter(([,z])=>z.score!==null&&z.score>=.04).sort((a,b)=>b[1].score-a[1].score).slice(0,2).map(([label,z])=>({label,score:z.score,n:z.n,horses:z.horses}));
  if(all.ag!==null&&all.ag>=.05)good.push({label:'上がり上位傾向',score:all.ag,n:all.agN,horses:all.agH});
  if(all.gain!==null&&all.gain>=.05)good.push({label:'終盤順位上昇',score:all.gain,n:all.gainN,horses:all.gainH});
  const current=conditions[0].stat; // Specific surface/distance; no speculative fallback.
  return {all,conditions,detail,good:good.slice(0,3),current}
 }
 function describe(ix,r,h,p,exclude){
  const k=identity609(h,r.date),a=ix.runs.get(k)||[],l=a[0],latest=a.slice(0,3),older=a.slice(3),j=jockey609(h.jockey);
  const avg=(arr,f)=>{const q=arr.map(x=>x[f]).filter(Number.isFinite);return {v:q.length?mean(q):null,n:q.length}};
  const form={res:avg(latest,'res'),opp:avg(latest,'opp'),speed:avg(latest,'speed'),ag:avg(latest,'ag'),gain:avg(latest,'gain'),trend:older.length&&latest.length>=2?avg(latest,'res').v-avg(older,'res').v:null,rest:l?date(r.date)-date(l.date):null,change:l&&l.distance>0?+r.distance-l.distance:null,n:latest.length};
  const blood=[0,1,2].map(i=>parent(ix,p,i,r,h,exclude));
  const get=t=>stat(ix,j&&t?'J|'+j+'|'+t:'',exclude,5,12);
  const jockey={all:get('all'),condition:get(context(r)),course:get('course:'+r.course),style:get(l?.sty?'style:'+l.sty:''),switch:get(l?.j?'switch:'+(l.j===j?'same':'new'):''),same:l?.j&&j?+(l.j===j):0};
  const v=x=>Number.isFinite(x)?x:0,features=[v(form.res.v),v(form.opp.v),v(form.speed.v),v(form.ag.v),v(form.gain.v),v(form.trend),form.rest===null?0:clip(Math.log1p(form.rest)/Math.log(181)),form.change===null?0:clip(form.change/800),form.speed.n/3,form.n/3,...blood.flatMap(b=>[v(b.all.score),v(b.current.score),v(b.all.ag)]),blood.filter(b=>b.all.score!==null).length/3,v(jockey.all.score),v(jockey.condition.score),v(jockey.style.score),jockey.all.score===null?0:1,jockey.same];
  return {blood,form,jockey,features}
 }
 return {create,update,describe,featureNames,domains,band,context,validGoing,age,time,stat,parents}
})();
let factorCache740=null;
function currentFactors740(rows,r){
 const field=rows.map(h=>horses.find(x=>+x.number===+h.number)||h);
 const stamp=JSON.stringify([r.date,history.filter(h=>h.pdfPedigree609&&h.race?.date<r.date&&game515.official(h)).map(h=>[h.id,h.recordedAt])]);
 if(!factorCache740||factorCache740.stamp!==stamp||factorCache740.archive!==archive60||factorCache740.history!==history){
  const cat=catalog609(r.date),ix=Factors740.create(cat.map);
  let i=0;while(i<archive60.length&&archive60[i].date<r.date){let j=i+1;while(j<archive60.length&&archive60[j].date===archive60[i].date)j++;Factors740.update(ix,archive60.slice(i,j));i=j}
  factorCache740={stamp,archive:archive60,history,cat,ix};
 }
 const {cat,ix}=factorCache740,exclude=new Set(field.map(h=>identity609(h,r.date)).filter(Boolean));
 return field.map((h,i)=>{
  const k=identity609(h,r.date),p=pedigreeFields609(h),old=cat.map.get(k),conflict=cat.conflict.has(k)||!!(old&&!compatiblePed611(p,old,true));
  const matched=conflict?{}:mergePed611(p,old,true).p;
  return {conflict,p:rows[i].factors?.blood609||matched,...Factors740.describe(ix,r,h,matched,exclude)}
 })
}
