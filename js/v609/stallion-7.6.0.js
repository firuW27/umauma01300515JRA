/* Independent stallion database & research input. No official model mutation.
   Observations are limited to completed, uniquely ranked races. */
const Stallion760=(()=>{
 const dist=['短距離','マイル','中距離','長距離'],surfs=['芝','ダート'],keys=['all',...dist,...surfs,...surfs.flatMap(s=>dist.map(d=>s+'・'+d)),'良','道悪','2〜3歳','4歳以上'];
 const band=d=>+d>0?(d<=1400?dist[0]:d<=1800?dist[1]:d<=2200?dist[2]:dist[3]):'';
 const clip=(x,a,b)=>Math.max(a,Math.min(b,x)),mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
 const parentFields=['sire609','damsire609'];const aliases=new Map(),labels=new Map(),ownIds=new Map(),parentSet=new Set();
 const put=(raw,id)=>{const k=norm609(raw);if(!k||!id)return;if(!aliases.has(k))aliases.set(k,id);else if(aliases.get(k)!==id)aliases.set(k,null)};
 for(const [id,p] of Object.entries(pedigreeCatalog609.parents||{})){if(p?.[0])labels.set(id,p[0]);for(const n of [p?.[0],...(p?.[1]||[])])put(n,id)}
 for(const e of pedigreeCatalog609.entries||[]){
  if(e.qid){put(e.name,e.qid);const k=identity609(e,e.date);if(k){if(ownIds.has(k)&&ownIds.get(k)!==e.qid)ownIds.set(k,null);else ownIds.set(k,e.qid)}}
  for(const f of parentFields){const id=e.parentIds?.[f];if(id&&e[f]){parentSet.add(id);labels.set(id,labels.get(id)||e[f]);for(const n of [e[f],...(e.aliases?.[f]||[])])put(n,id)}}
 }
 function parent(label,id){
  if(!label)return '';if(id&&/^Q\d+$/.test(id))return id;
  const n=norm609(label);if(!n)return '';return aliases.has(n)?aliases.get(n)||'':'name:'+n;
 }
 const ids=p=>parentFields.map(f=>parent(p?.[f],p?.parentIds?.[f]));
 const group=(role,id,k)=>id&&k?role+'|'+id+'|'+k:'';
 const pair=(a,b)=>a&&b?a+'+'+b:'';
 const create=ped=>({ped,base:index609(),g:new Map(),counts:{races:0,starts:0,matched:0},hold:[0,0],names:new Map(labels),seen:new Set(),pairs:new Set(),own:new Map()});
 function add(ix,key,h,raw,res,ag,gain,hold,rank){
  if(!key)return;let m=ix.g.get(key);if(!m)ix.g.set(key,m=new Map());let z=m.get(h);if(!z)m.set(h,z=Array(11).fill(0));
  z[0]++;z[1]+=res;z[2]+=+(rank===1);z[3]+=+(rank<=3);
  if(ag!==null){z[4]++;z[5]+=ag}if(gain!==null){z[6]++;z[7]+=gain}if(hold!==null){z[8]++;z[9]+=hold}z[10]+=raw;
 }
 function tags(r,h){const d=band(r.distance),s=surfs.includes(r.surface)?r.surface:'',g=r.going==='良'?'良':/^(稍重|重|不良)$/.test(r.going||'')?'道悪':'',a=+h.age>=2&&+h.age<=3?'2〜3歳':+h.age>=4?'4歳以上':'';return ['all',d,s,s&&d?s+'・'+d:'',g,a].filter(Boolean)}
 function update(ix,batch){
  const pending=[];
  for(const r of batch){
   const a=r.runners.filter(h=>Number.isInteger(+h.rank)&&+h.rank>0&&!/中止|除外|取消|失格|落馬/.test(h.status||''));
   if(a.length<3||new Set(a.map(h=>+h.rank)).size!==a.length||a.some(h=>+h.rank>a.length))continue;
   const n=a.length,pri=a.map(h=>horsePrior609(ix.base,r,h)),avg=mean(pri);
   const ag=a.map(h=>h.agari!=null&&h.agari!==''&&+h.agari>=28&&+h.agari<=60?+h.agari:null),valid=ag.filter(x=>x!==null);
   ix.counts.races++;
   for(let i=0;i<n;i++){
    const h=a[i],k=identity609(h,r.date);if(!k)continue;
    const p=ix.ped.get(k),z=ids(p),raw=(n-h.rank)/(n-1)-.5,res=raw+.5-clip(.5+pri[i]-avg,.05,.95);
    const agi=valid.length>=5&&ag[i]!==null?(valid.filter(x=>x>ag[i]).length+.5*(valid.filter(x=>x===ag[i]).length-1))/(valid.length-1)-.5:null;
    const last=String(h.corners?.at(-1)??''),pos=/^\d+$/.test(last)&&+last>=1&&+last<=n?+last:null;
    const gain=pos===null?null:(pos-h.rank)/(n-1);
    // Observable retention of a forward position, not a personality trait.
    const hold=pos!==null&&pos<=Math.ceil(n/3)?+(h.rank<=pos+1):null;
    ix.counts.starts++;ix.counts.matched+=+(z.some(Boolean));pending.push({r,h,k,p,z,raw,res,agi,gain,hold,ts:tags(r,h)})
   }
  }
  for(const x of pending){
   const {r,h,k,p,z,raw,res,agi,gain,hold,ts}=x;
   if(hold!==null){ix.hold[0]++;ix.hold[1]+=hold}
   for(let i=0;i<2;i++)if(z[i]){
    ix.seen.add(z[i]);if(!ix.names.has(z[i]))ix.names.set(z[i],p[parentFields[i]]);
    for(const t of ts)add(ix,group(i,z[i],t),k,raw,res,agi,gain,hold,h.rank)
   }
   const pr=pair(...z);if(pr){ix.pairs.add(pr);for(const t of ts.slice(0,4))add(ix,group('P',pr,t),k,raw,res,agi,gain,hold,h.rank)}
   const o=ownIds.get(k);if(o){ix.own.set(o,k);for(const t of ts)add(ix,group('O',o,t),k,raw,res,agi,gain,hold,h.rank)}
  }
  update609(ix.base,batch);
 }
 function stat(ix,k,exclude=new Set(),own=false){
  const m=ix.g.get(k),z=Array(11).fill(0);let horses=0,ah=0,gh=0,hh=0;
  if(m)for(const [id,a] of m){if(exclude.has(id))continue;horses++;ah+=+(a[4]>0);gh+=+(a[6]>0);hh+=+(a[8]>0);a.forEach((v,i)=>z[i]+=v)}
  const level=(h,n)=>own?n>=3?1:0:h>=4&&n>=8?2:h>=2&&n>=4?1:0;
  const l=level(horses,z[0]),al=level(ah,z[4]),gl=level(gh,z[6]),hl=level(hh,z[8]);
  return {h:horses,n:z[0],w:z[2],p:z[3],l,s:l?z[1]/(z[0]+24):null,an:z[4],ah,al,a:al?z[5]/(z[4]+24):null,gn:z[6],gh,gl,g:gl?z[7]/(z[6]+24):null,hn:z[8],hh,hl,t:hl?z[9]/z[8]:null,hits:z[9],raw:z[0]?z[10]/z[0]:null};
 }
 function profile(ix,role,id,exclude=new Set()){
  const out={};for(const k of keys){const s=stat(ix,group(role,id,k),exclude,role==='O');if(s.n)out[k]=s}return out;
 }
 function badges(p,holdBase){
  if(!p)return [];
  const b=[],best=Math.max(0,...dist.map(k=>p[k]?.s??0)),add=(k,kind)=>{const v=p[k],cut=dist.includes(k)?Math.max(v?.l===2?.04:.03,best*.65,best-.045):v?.l===2?.04:.03;if(v?.s!=null&&v.s>=cut)b.push({label:k,kind,level:v.l,n:v.n,h:v.h,score:v.s})};
  dist.forEach(d=>add(d,({短距離:'short',マイル:'mile',中距離:'middle',長距離:'long'})[d]));
  surfs.forEach(s=>add(s,s==='芝'?'turf':'dirt'));add('道悪','wet');add('2〜3歳','young');add('4歳以上','mature');
  const a=p.all;
  if(a?.a!=null&&a.a>=.05)b.push({label:'瞬発力参考',kind:'burst',level:a.al,n:a.an,h:a.ah,score:a.a});
  if(a?.g!=null&&a.g>=.04)b.push({label:'終盤上昇',kind:'gain',level:a.gl,n:a.gn,h:a.gh,score:a.g});
  if(a?.t!=null&&Number.isFinite(holdBase)&&a.hn>=8&&a.t>=holdBase+.07)b.push({label:'粘り',kind:'hold',level:a.hl,n:a.hn,h:a.hh,score:a.t-holdBase});
  return b
 }
 const get=(ix,role,id,k,exclude)=>stat(ix,group(role,id,k),exclude);
 function features(ix,r,h,p,exclude){
  const [s,d]=ids(p),t=tags(r,h),ctx=r.surface&&band(r.distance)?r.surface+'・'+band(r.distance):'',pr=pair(s,d),out=[];
  for(const [role,id] of [[0,s],[1,d]]){
   const a=get(ix,role,id,'all',exclude),distance=get(ix,role,id,band(r.distance),exclude),surface=get(ix,role,id,r.surface,exclude),c=get(ix,role,id,ctx,exclude);
   out.push(a.s??0,distance.s??0,surface.s??0,c.s??0,a.a??0,a.g??0,a.t==null?0:a.t-(ix.hold[0]?ix.hold[1]/ix.hold[0]:.5),a.l/2);
  }
  const pa=get(ix,'P',pr,'all',exclude),pc=get(ix,'P',pr,ctx,exclude);
  out.push(pa.s??0,pc.s??0,pa.l/2);
  // Own racing record of a stallion, linked by exact QID, separated from the progeny record.
  for(const id of [s,d]){
   const a=stat(ix,group('O',id,'all'),exclude,true),c=stat(ix,group('O',id,ctx),exclude,true);
   out.push(a.s??0,c.s??0,a.l?1:0)
  }
  return out
 }
 const featureNames=[...['父','母父'].flatMap(x=>['総合','距離','芝ダ','今回条件','上がり','終盤上昇','粘り','材料'].map(y=>x+'・'+y)), '配合総合','配合今回条件','配合材料',...['父','母父'].flatMap(x=>['自身総合','自身今回条件','自身材料'].map(y=>x+'・'+y))];
 function build(archive,ped,date){const ix=create(ped);let i=0;while(i<archive.length&&archive[i].date<date){let j=i+1;while(j<archive.length&&archive[j].date===archive[i].date)j++;update(ix,archive.slice(i,j));i=j}return ix}
 function exportDB(ix){
  const extra=[...parentSet].filter(id=>ix.own.has(id));const data={};for(const id of [...new Set([...ix.seen,...extra])].sort()){const a=profile(ix,0,id),b=profile(ix,1,id),o=profile(ix,'O',id);data[id]={name:ix.names.get(id)||id,sire:a,damsire:b,own:o}}
  const combinations={};for(const id of [...ix.pairs].sort()){const a=profile(ix,'P',id);if(a.all?.l)combinations[id]=a}
  return {schema:1,asOf:'2026-12-27',catalogDate:'2026-12-30',counts:{...ix.counts,stallions:Object.keys(data).length,sire:Object.values(data).filter(x=>x.sire.all).length,damsire:Object.values(data).filter(x=>x.damsire.all).length,own:Object.values(data).filter(x=>x.own.all).length,pairs:ix.pairs.size,pairsEvidence:Object.keys(combinations).length},combinations,holdBase:ix.hold[0]?ix.hold[1]/ix.hold[0]:null,data}
 }
 return {band,keys,ids,parent,create,update,stat,profile,badges,features,featureNames,build,exportDB,group,pair,aliases}
})();
