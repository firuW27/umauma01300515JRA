/* Research/display supplement only; original B613 and R760/R780 stay frozen. */
const Pedigree790=(()=>{
 const fields=['sire609','dam609','damsire609'];
 const normalize=h=>({...h,sex:/^(せん|せん馬|せんば)$/.test(h?.sex||'')?'騙':h?.sex});
 const has=h=>fields.some(k=>!!pedName609(h?.[k]));
 const id=(h,date)=>identity609(normalize(h),date);
 const label=x=>norm609(x).toLocaleLowerCase('en-US'),aliases=new Map();
 for(const [n,q] of Stallion760.aliases){const k=label(n);if(!k||!q)continue;if(!aliases.has(k))aliases.set(k,q);else if(aliases.get(k)!==q)aliases.set(k,null)}
 const parent=(n,q)=>!n?'':q||(aliases.has(label(n))?aliases.get(label(n))||'':(label(n)?'name:'+label(n):''));
 function consistent(a,b){return ['sire609','damsire609'].every(f=>!a?.[f]||!b?.[f]||(parent(a[f],a?.parentIds?.[f])&&parent(a[f],a?.parentIds?.[f])===parent(b[f],b?.parentIds?.[f]))||(!a?.parentIds?.[f]||!b?.parentIds?.[f])&&label(a[f])===label(b[f]))}
 function merge(a,b){const m=mergePed611(a||{},b||{},true);for(const f of ['sire609','damsire609'])if(m.p[f]&&!m.p.parentIds[f]){const q=parent(m.p[f]);if(/^Q\d+$/.test(q))m.p.parentIds[f]=q}return m}
 function catalog(date,entries=[],extra=true){
  const old=catalog609(date),map=new Map(old.map),conflict=new Set(old.conflict),sources={added:0,filled:0,conflicts:0,accepted:0};
  function put(h,d,source){const k=id(h,d);if(!k||!has(h)||conflict.has(k))return;const p=pedigreeFields609(h),o=map.get(k);if(o&&!consistent(o,p)){map.delete(k);conflict.add(k);sources.conflicts++;return}const m=merge(o,p);if(!o){map.set(k,{...m.p,source});sources.added++}else if(m.filled){map.set(k,{...m.p,qid:o.qid,source:o.source+'・'+source});sources.filled++}sources.accepted++}
  if(extra)for(const h of pedigreeSupplement790.rows||[])if(h.observedAt<date)put(h,h.date,'提供出馬表');
  // Only user-confirmed PDF records registered before this race date.
  // No race results, marks, or current race outcomes are used.
  if(extra)for(const e of entries||[]){if(e.source!=='pdf'||!e.race?.date||e.race.date>=date||!Number.isFinite(Date.parse(e.registeredAt))||new Date(Date.parse(e.registeredAt)+9*3600000).toISOString().slice(0,10)>=date)continue;for(const h of e.horses||[])put(h,e.race.date,'登録PDF')}
  return {map,conflict,sources};
 }
 function forField(cat,r,hs){return hs.map(h=>{const k=id(h,r.date),p=pedigreeFields609(h),old=cat.map.get(k);return cat.conflict.has(k)||old&&!consistent(p,old)?{}:merge(p,old).p})}
 return {catalog,forField,id,parent,consistent};
})();
