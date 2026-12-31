// Same dated-prior features for the offline experiment and browser candidates.
const bloodNames612=['父・相対成績','父・能力調整','父・距離芝ダ','父・馬場','父・競馬場','父・年齢','父・競走格','父・距離変更','母父・相対成績','母父・能力調整','母父・距離芝ダ','母父・馬場','母父・競馬場','母父・年齢','母父・競走格','母父・距離変更','父×母父・能力調整','父×母父・距離芝ダ'];
const jockeyNames612=['能力補正','距離芝ダ','競馬場','近況','コンビ','得意脚質','馬場状態','乗り替わり'];
function index612(ped){return {base:index609(),ped,groups:new Map(),last:new Map(),jstyle:new Map(),jgoing:new Map(),days:0}}
function going612(r){const g=String(r.going||'').trim();return g==='良'?'良':/^(稍重|重|不良)$/.test(g)?'道悪':''}
function age612(h){return +h.age>=2&&+h.age<=3?'若馬':+h.age>=4&&+h.age<=20?'古馬':''}
function grade612(r){return /^G/.test(r.grade||'')?'重賞':/^(L|OP)$/.test(r.grade||'')?'L・OP':''}
function change612(last,r){if(!last||!Number.isFinite(+last.distance)||!Number.isFinite(+r.distance)||+last.distance<=0)return '';const d=+r.distance-+last.distance;return d>=200?'延長':d<=-200?'短縮':'維持'}
function styleFrom612(last){const xs=last?.styles||[];if(!xs.length)return '';const counts={};for(const s of xs)counts[s]=(counts[s]||0)+1;return [...xs].sort((a,b)=>counts[b]-counts[a])[0]}
function actualStyle612(h,n){const x=Number(h.corners?.[0]);return x>0&&x<=n?(x/n<=.35?'前':x/n<=.72?'中':'後'):''}
function groupKeys612(r,h,last){return ['all',context609(r),going612(r),r.course||'',age612(h),grade612(r),change612(last,r)].map((v,i)=>v?i+'|'+v:'')}
function parentKeys612(p,keyFor){const s=keyFor(p?.sire609,p?.parentIds?.sire609),d=keyFor(p?.damsire609,p?.parentIds?.damsire609);return [s?'S|'+s:'',d?'D|'+d:'',s&&d?'P|'+s+'|'+d:'']}
function addGroup612(ix,k,horse,raw,res){
 if(!k||!horse)return;let z=ix.groups.get(k);if(!z){z={n:0,raw:0,res:0,by:new Map()};ix.groups.set(k,z)}
 const a=z.by.get(horse)||[0,0,0];a[0]++;a[1]+=raw;a[2]+=res;z.by.set(horse,a);z.n++;z.raw+=raw;z.res+=res
}
function statGroup612(ix,k,exclude,minH=4,minN=8,shrink=20){
 const z=k&&ix.groups.get(k);if(!z)return {n:0,horses:0,raw:0,res:0,ok:false};
 let n=z.n,horses=z.by.size,raw=z.raw,res=z.res;
 for(const x of exclude){const a=z.by.get(x);if(!a)continue;n-=a[0];raw-=a[1];res-=a[2];horses--}
 const ok=horses>=minH&&n>=minN;return {n,horses,raw:ok?raw/(n+shrink):0,res:ok?res/(n+shrink):0,ok}
}
function update612(ix,batch,keyFor){
 const pend=[];
 for(const r of batch){
  const a=r.runners.filter(h=>+h.rank>0||/^(?:中止|競走中止|失格)$/.test(String(h.status||'')));if(a.length<3)continue;
  const vals=a.map(h=>horsePrior609(ix.base,r,h)),avg=vals.reduce((s,x)=>s+x,0)/vals.length,d=date609(r.date);
  if(!Number.isFinite(d))continue;
  for(let i=0;i<a.length;i++){
   const h=a[i],k=identity609(h,r.date),j=jockey609(h.jockey),rank=+h.rank;if(!k||!rank)continue;
   const raw=clip609((a.length-rank)/(a.length-1),0,1)-.5,res=raw+.5-clip609(.5+vals[i]-avg,.05,.95);
   const last=ix.last.get(k),tags=groupKeys612(r,h,last),parents=parentKeys612(ix.ped.get(k),keyFor);
   const style=styleFrom612(last),going=going612(r);
   pend.push({k,j,d,rank,raw,res,tags,parents,style,going,newStyle:actualStyle612(h,a.length),distance:+r.distance,win:+(rank===1),place:+(rank<=3)});
  }
 }
 // All features for a day are computed before any same-day result is committed.
 for(const x of pend){
  for(let p=0;p<3;p++)if(x.parents[p])for(let t=0;t<(p===2?2:7);t++)if(x.tags[t])addGroup612(ix,x.parents[p]+'|'+x.tags[t],x.k,x.raw,x.res);
  if(x.j&&x.style)add609(ix.jstyle,x.j+'|'+x.style,x.d,x.res,x.win,x.place,730);
  if(x.j&&x.going)add609(ix.jgoing,x.j+'|'+x.going,x.d,x.res,x.win,x.place,730);
 }
 for(const x of pend){const old=ix.last.get(x.k);ix.last.set(x.k,{distance:x.distance,jockey:x.j,styles:[x.newStyle,...(old?.styles||[])].filter(Boolean).slice(0,3)})}
 update609(ix.base,batch);ix.days++
}
function bloodFeatures612(ix,r,h,p,exclude,keyFor){
 const k=identity609(h,r.date),tags=groupKeys612(r,h,ix.last.get(k)),parents=parentKeys612(p,keyFor),x=[],groups=[];
 for(let i=0;i<2;i++){
  const g=parents[i],all=statGroup612(ix,g&&g+'|'+tags[0],exclude),details=tags.slice(1).map(t=>statGroup612(ix,g&&t&&g+'|'+t,exclude,3,6,24));
  x.push(all.raw,all.res,...details.map(v=>v.ok&&all.ok?v.res-all.res:0));groups.push({all,details});
 }
 const p0=statGroup612(ix,parents[2]&&parents[2]+'|'+tags[0],exclude,3,6,28),p1=statGroup612(ix,parents[2]&&parents[2]+'|'+tags[1],exclude,3,6,32);
 x.push(p0.res,p0.ok&&p1.ok?p1.res-p0.res:0);
 return {x,groups,pair:{all:p0,context:p1},eligible:groups.some(g=>g.all.ok)||p0.ok,condition:groups.map(g=>g.details[0]).filter(v=>v.ok),going:groups.map(g=>g.details[1]).filter(v=>v.ok)};
}
function jockeyExtra612(ix,r,h){
 const jf=jockeyFeatures609(ix.base,r,h),j=jf.jockey,d=date609(r.date),last=ix.last.get(identity609(h,r.date)),style=styleFrom612(last),going=going612(r);
 const js=stat609(ix.jstyle,j&&style&&j+'|'+style,d,730,jf.adjusted,20),jg=stat609(ix.jgoing,j&&going&&j+'|'+going,d,730,jf.adjusted,20);
 const prev=last?.jockey?stat609(ix.base.jockey,last.jockey,d,730,0,25):null;
 const sw=!!(last?.jockey&&j&&last.jockey!==j&&jf.starts>=5&&prev?.count>=5);
 const x=jf.starts>=5?[...jf.x.slice(0,5),js.count>=5?js.mu-jf.adjusted:0,jg.count>=5?jg.mu-jf.adjusted:0,sw?jf.adjusted-prev.mu:0]:Array(8).fill(0);
 return {x,eligible:jf.starts>=5,jf,style,styleN:js.count,goingN:jg.count,switchKnown:sw,previous:last?.jockey||''};
}
