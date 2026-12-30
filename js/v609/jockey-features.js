// Historical-only jockey and horse-condition features. Same implementation at training and runtime.
const norm609=s=>String(s||'').normalize('NFKC').replace(/\s+/g,'').replace(/．/g,'.');
const identity609=(h,date)=>{const a=+h.age,y=+String(date).slice(0,4),s=String(h.sex||'').normalize('NFKC'),g=s==='牝'?'F':/^(牡|騙|せ|セ|騸)$/.test(s)?'M':'';return Number.isInteger(a)&&a>=2&&a<=20&&y>=1900&&h.name&&g?norm609(h.name)+'|'+(y-a)+'|'+g:null};
const date609=d=>Date.parse(d)/86400000;
const jockey609=s=>{const t=norm609(s);return t.length>=2&&t.length<=20&&!/[0-9]|kg/.test(t)?t:''};
const context609=r=>r.surface+'|'+(r.distance<=1400?'短':r.distance<=1800?'中短':r.distance<=2200?'中':'長');
const clip609=(v,a,b)=>Math.max(a,Math.min(b,v));
function index609(){return {horses:new Map(),jockey:new Map(),context:new Map(),venue:new Map(),pair:new Map(),recent:new Map(),trip:new Map()}}
function dec609(m,k,d,half=730){
 const z=k&&m.get(k);if(!z)return [0,0,0,0,0];const w=2**(-Math.max(0,d-z[0])/half);return [z[1]*w,z[2]*w,z[3]*w,z[4]*w,z[5]*w]
}
function add609(m,k,d,v,win,place,half=730){if(!k)return;const [n,s,w,p]=dec609(m,k,d,half);m.set(k,[d,n+1,s+v,w+win,p+place,(m.get(k)?.[5]||0)+1])}
function stat609(m,k,d,half=730,prior=0,shrink=8){
 const [n,s,w,p]=dec609(m,k,d,half);return {n,mu:(s+shrink*prior)/(n+shrink),wins:w,places:p,count:m.get(k)?.[5]||0}
}
function horsePrior609(ix,r,h){return stat609(ix.horses,identity609(h,r.date),date609(r.date),365,.5,4).mu}
function jockeyFeatures609(ix,r,h){
 const d=date609(r.date),j=jockey609(h.jockey),k=identity609(h,r.date),ctx=context609(r),g=stat609(ix.jockey,j,d,730,0,25),c=stat609(ix.context,j&&j+'|'+ctx,d,730,g.mu,18),v=stat609(ix.venue,j&&j+'|'+r.course+'|'+r.surface,d,730,g.mu,20),t=stat609(ix.recent,j,d,120,g.mu,18),pair=stat609(ix.pair,j&&k&&j+'|'+k,d,450,g.mu,8),horse=stat609(ix.horses,k,d,365,.5,4),trip=stat609(ix.trip,k&&k+'|'+ctx,d,365,horse.mu,5);
 const rate=g.n?g.wins/g.n:null,place=g.n?g.places/g.n:null;
 return {jockey:j,starts:g.count,weighted:g.n,win:rate,place,adjusted:g.mu,context:c.mu,contextStarts:c.count,venue:v.mu,venueStarts:v.count,recent:t.mu,pair:pair.mu,pairStarts:pair.count,trip:trip.mu,tripStarts:trip.count,horse:horse.mu,
   x:[g.mu,c.mu-g.mu,v.mu-g.mu,t.mu-g.mu,pair.mu-g.mu,g.n/(g.n+25),trip.mu-horse.mu,trip.n/(trip.n+5),horse.mu-.5]};
}
function update609(ix,batch){
 // Batch by day; never observe one same-day race while evaluating another.
 const pending=[];
 for(const r of batch){const a=r.runners.filter(h=>Number(h.rank)>0||/^(?:中止|競走中止|失格)$/.test(String(h.status||'')));if(a.length<3)continue;
  const vals=a.map(h=>horsePrior609(ix,r,h)),avg=vals.reduce((s,v)=>s+v,0)/vals.length,d=date609(r.date);if(!Number.isFinite(d))continue;
  for(let i=0;i<a.length;i++){const h=a[i],rank=+h.rank;if(!rank)continue;const k=identity609(h,r.date),j=jockey609(h.jockey),ctx=context609(r);
   const value=clip609((a.length-rank)/(a.length-1),0,1),expected=clip609(.5+vals[i]-avg,.05,.95),res=value-expected;
   pending.push({d,k,j,ctx,r,value,res,win:+(rank===1),place:+(rank<=3)})
  }
 }
 for(const {d,k,j,ctx,r,value,res,win,place} of pending){
  add609(ix.horses,k,d,value,win,place,365);add609(ix.trip,k&&k+'|'+ctx,d,value,win,place,365);
  add609(ix.jockey,j,d,res,win,place);add609(ix.context,j&&j+'|'+ctx,d,res,win,place);add609(ix.venue,j&&j+'|'+r.course+'|'+r.surface,d,res,win,place);add609(ix.recent,j,d,res,win,place,120);add609(ix.pair,j&&k&&j+'|'+k,d,res,win,place,450)
 }
}
const featureNames609=['騎手補正済み成績','距離・芝ダ別騎手補正','競馬場別騎手補正','近況騎手補正','コンビ補正','騎手の観測量','距離・芝ダ別馬適性','適性の観測量','対戦基準馬の成績','相対斤量','馬齢','牝馬','相対枠番'];
function rowFeatures609(ix,r,field,h){
 const jf=jockeyFeatures609(ix,r,h),weights=field.map(x=>+x.weight).filter(x=>x>=40&&x<=70),avg=weights.length?weights.reduce((s,v)=>s+v,0)/weights.length:0;
 return {jf,x:[...jf.x,avg&&+h.weight>=40&&+h.weight<=70?(+h.weight-avg)/3:0,clip609((+h.age||4)-4,-2,6)/4,h.sex==='牝'?1:0,(+h.gate>=1&&+h.gate<=8)?(+h.gate-4.5)/4:0]}
}
if(typeof module!=='undefined'&&module.exports)module.exports={index609,jockeyFeatures609,update609,rowFeatures609,identity609};
