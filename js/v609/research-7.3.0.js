// R730: fixed 2026 coefficients, independent of official predictions,
// first eligible pre-start record only. No retraining or automatic promotion.
const research730=(()=>{
 const fit=researchFit730,ids=['ability','suitability','pace','upside'],labels=['現行AI','条件共通候補','条件適応候補'];
 const sum=a=>a.reduce((s,v)=>s+v,0),mean=a=>sum(a)/a.length,clip=(x,a,b)=>Math.max(a,Math.min(b,x)),logit=p=>Math.log(clip(p,1e-10,1-1e-10)/(1-clip(p,1e-10,1-1e-10))),sigmoid=x=>1/(1+Math.exp(-x));
 const date=r=>/^2027-\d\d-\d\d$/.test(r?.date||'')&&knownRaceDate(r.date)&&['GⅠ','GⅡ','GⅢ','L','OP'].includes(r.grade);
 const official=h=>!!(date(h?.race)&&h.race.course&&Number.isInteger(+h.race.raceNumber)&&+h.race.raceNumber>=1&&+h.race.raceNumber<=12&&/^([01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')&&Number.isFinite(Date.parse(h.recordedAt))&&game515.official(h));
 const finiteVector=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6);
 const validProb=(a,n)=>Array.isArray(a)&&a.every(x=>Number.isFinite(x)&&x>=0&&x<=1.00000001)&&Math.abs(sum(a)-n)<1e-5;
 function context(r,field,coeff=fit){
  const surface=['芝','ダート'].includes(r.surface)?r.surface:'不明',dist=+r.distance,
   distance=dist>0?(dist<=1400?'1400m以下':dist<=1800?'1401〜1800m':dist<=2200?'1801〜2200m':'2201m以上'):'不明',
   grade=['GⅠ','GⅡ','GⅢ'].includes(r.grade)?'重賞':['L','OP'].includes(r.grade)?'L・OP':'不明',
   ages=field.map(h=>+h.age),age=ages.length&&ages.every(v=>Number.isInteger(v)&&v>=2&&v<=20)?(ages.every(v=>v<=3)?'2〜3歳のみ':'その他'):'不明',
   going=r.going==='良'?'良':['稍重','重','不良'].includes(r.going)?'稍重・重・不良':'不明';
  const categories={surface,distance,grade,age,going},codes={surface:surface==='芝'?1:surface==='ダート'?-1:0,distance:dist>0?clip((dist-1800)/1000,-1,1):0,grade:grade==='重賞'?1:grade==='L・OP'?-1:0,age:age==='2〜3歳のみ'?1:age==='その他'?-1:0,going:going==='稍重・重・不良'?1:going==='良'?-1:0};
  const weights=Object.fromEntries(Object.keys(categories).map(a=>{const n=coeff.context.support[a]?.[categories[a]]||0;return [a,categories[a]!=='不明'&&n>=coeff.minN?codes[a]*n/(n+coeff.shrink):0]}));
  return {categories,weights};
 }
 function probabilities(logits,kind){
  if(kind==='win'){const m=Math.max(...logits),a=logits.map(v=>Math.exp(v-m)),s=sum(a);return a.map(v=>v/s)}
  let low=-50,high=50;for(let i=0;i<42;i++){const mid=(low+high)/2;if(sum(logits.map(x=>sigmoid(x+mid)))<3)low=mid;else high=mid}
  return logits.map(x=>sigmoid(x+(low+high)/2));
 }
 function infer(w,p,X,r,field,coeff=fit){
  if(!validProb(w,1)||!validProb(p,3)||X.length!==field.length||X.length!==w.length||X.length!==p.length||X.length<5||X.length>18||!X.every(x=>finiteVector(x,82)))return null;
  const means=X[0].map((_,j)=>mean(X.map(x=>x[j]))),ctx=context(r,field,coeff),out=[];
  for(const [kind,original] of [['win',w],['place',p]]){
   const m=coeff.common[kind],z=X.map(x=>x.map((v,j)=>clip((v-means[j])/m.scale[j],-3,3)));
   const logits=original.map((v,i)=>(kind==='win'?Math.log(Math.max(1e-15,v)):logit(v))+coeff.commonCap*Math.tanh(sum(z[i].map((x,j)=>x*m.b[j]))/coeff.commonCap));
   const adapt=logits.map((v,i)=>v+coeff.contextCap*Math.tanh(sum(coeff.terms.map(([axis,group],j)=>ctx.weights[axis]*mean(coeff.groups[group].map(k=>z[i][k]))*coeff.context[kind][j]))/coeff.contextCap));
   const c=probabilities(logits,kind),a=probabilities(adapt,kind);if(!validProb(c,kind==='win'?1:3)||!validProb(a,kind==='win'?1:3))return null;
   out.push([c,a]);
  }
  return {context:ctx.categories,weights:ctx.weights,values:field.map((h,i)=>[+h.number,w[i]*100,p[i]*100,out[0][0][i]*100,out[1][0][i]*100,out[0][1][i]*100,out[1][1][i]*100])};
 }
 function freeze(rec,rows,prior){
  if(!official(rec)||!rec.pdfPedigree609||!rows.research730||prior.some(h=>official(h)&&game515.key(h.race)===game515.key(rec.race)))return null;
  const f=structuredClone(rows.research730);
  return valid({...rec,forward730:f})?f:null;
 }
 function valid(h){
  const f=h.forward730;if(f==null)return true;
  try{
   const ps=h.predictions,n=ps.length,ns=ps.map(p=>+p.number);
   if(f.edition!==fit.edition||f.id!==fit.id||f.through!==2026||!official(h)||!h.pdfPedigree609||n<5||n>18||new Set(ns).size!==n||ns.some(x=>!Number.isInteger(x)||x<1||x>18)||!Array.isArray(f.features)||f.features.length!==n||!Array.isArray(f.values)||f.values.length!==n)return false;
   if(!f.features.every((x,i)=>Array.isArray(x)&&x.length===83&&x[0]===ns[i]&&finiteVector(x.slice(1),82)))return false;
   const calc=infer(ps.map(p=>p.win/100),ps.map(p=>p.place/100),f.features.map(x=>x.slice(1)),h.race,ps);
   if(!calc||JSON.stringify(calc.context)!==JSON.stringify(f.context)||JSON.stringify(calc.weights)!==JSON.stringify(f.weights))return false;
   return f.values.every((v,i)=>Array.isArray(v)&&v.length===7&&v[0]===ns[i]&&v.slice(1).every((x,j)=>Number.isFinite(x)&&x>=0&&x<=100.000001&&Math.abs(x-calc.values[i][j+1])<1e-5));
  }catch{return false}
 }
 function first(hs){
  const m=new Map(),reference=new Set();for(const h of hs){if(!date(h?.race))continue;const k=game515.key(h.race);if(!official(h)){reference.add(k);continue}
   const old=m.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))m.set(k,h)
  }
  return {records:[...m.values()],reference:[...reference].filter(k=>!m.has(k)).length};
 }
 const pick=(values,col)=>values.slice().sort((a,b)=>b[col]-a[col]||a[0]-b[0])[0][0];
 const logP=p=>-Math.log(Math.max(1e-15,p));
 function metric(v,r,i){
  const wc=1+2*i,pc=wc+1,top=pick(v,wc),hit=top===r.winner,top3=v.slice().sort((a,b)=>b[pc]-a[pc]||a[0]-b[0]).slice(0,3);
  return [+hit,+r.top3.has(top),hit?r.payout:0,logP(v.find(x=>x[0]===r.winner)[wc]/100),sum(v.map(x=>(x[wc]/100-+(x[0]===r.winner))**2)),mean(v.map(x=>logP(r.top3.has(x[0])?x[pc]/100:1-x[pc]/100))),mean(v.map(x=>(x[pc]/100-+r.top3.has(x[0]))**2)),top3.filter(x=>r.top3.has(x[0])).length];
 }
 function collect(hs,rs){
  const {records,reference}=first(hs),rows=[];let missing=0,pending=0,excluded=0;
  for(const h of records){
   if(!h.forward730||!valid(h)){missing++;continue}
   const rr=rs.filter(x=>x?.race&&game515.key(x.race)===game515.key(h.race)).sort((a,b)=>(Date.parse(b.updatedAt||b.recordedAt)||0)-(Date.parse(a.updatedAt||a.recordedAt)||0))[0];
   const r=result602(h,rr);if(!r){pending++;continue}if(r.excluded){excluded++;continue}
   // If the declared racing conditions or the registered runner list have changed,
   // do not silently compare mismatched races. Actual going may differ, and is noted.
   if(['grade','surface','distance'].some(k=>String(rr.race[k]??'')!==String(h.race[k]??''))){excluded++;continue}
   const ps=h.predictions,expert=ids.map(id=>{const a=ps.filter(p=>p.expertMarks?.[id]==='◎');if(a.length!==1)return null;const n=+a[0].number;return [+(n===r.winner),+r.top3.has(n),n===r.winner?r.payout:0]});
   let challenger=null;
   if(h.forward701&&typeof validForward701==='function'&&validForward701(h)&&typeof pick701==='function')challenger=ids.map((_,i)=>{const n=pick701(ps,i,true);return [+(n===r.winner),+r.top3.has(n),n===r.winner?r.payout:0]});
   rows.push({date:h.race.date,key:game515.key(h.race),grade:h.race.grade,surface:h.race.surface,payout:r.payout,goingChanged:rr.race.going!==h.race.going,m:[0,1,2].map(i=>metric(h.forward730.values,r,i)),expert,challenger});
  }
  return {rows,official:records.length,reference,missing,pending,excluded};
 }
 function aggregate(rows){return rows.length?[0,1,2].map(i=>rows[0].m[i].map((_,j)=>mean(rows.map(r=>r.m[i][j])))):null}
 function paired(rows,i,base=0){
  const dates=new Map();for(const r of rows){const x=dates.get(r.date)||[0,0,0,0];x[0]++;x[1]+=r.m[i][3]-r.m[base][3];x[2]+=r.m[i][5]-r.m[base][5];x[3]+=r.m[i][2]-r.m[base][2];dates.set(r.date,x)}
  const blocks=[...dates.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(x=>x[1]);if(blocks.length<30)return null;
  let seed=730;const d=[[],[],[]];for(let b=0;b<2000;b++){const s=[0,0,0,0];for(let j=0;j<blocks.length;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const a=blocks[Math.floor(seed/4294967296*blocks.length)];for(let k=0;k<4;k++)s[k]+=a[k]}for(let k=0;k<3;k++)d[k].push(s[k+1]/s[0])}
  return d.map(v=>{v.sort((a,b)=>a-b);return [v[49],v[1949]]});
 }
 function judge(rows,i){
  const n=rows.length,days=new Set(rows.map(r=>r.date)).size,half=[rows.filter(r=>r.date<'2027-07-01'),rows.filter(r=>r.date>='2027-07-01')],a=aggregate(rows),b=half.map(aggregate),ci=paired(rows,i),againstCommon=i===2?paired(rows,i,1):null;
  const trim=aggregate(rows.slice().sort((a,b)=>b.payout-a.payout||a.key.localeCompare(b.key)).slice(3)),ready=n>=200&&days>=60&&half.every(x=>x.length>=50);
  if(!a||!ready)return {ready:false,days,half:half.map(x=>x.length),ci,againstCommon,win:[],place:[]};
  const both=(col,less)=>b.every(x=>less?x[i][col]<=x[0][col]:x[i][col]>=x[0][col]);
  const win=[['両半期の対数損失・Brierが現行以下',both(3,true)&&both(4,true)],['両半期の的中率が現行以上',both(0,false)],['全期間・高配当3戦共通除外後の回収率が現行以上',a[i][2]>=a[0][2]&&trim[i][2]>=trim[0][2]],['勝率対数損失差95%区間上限が0未満',!!ci&&ci[0][1]<0]];
  const place=[['両半期の対数損失・Brierが現行以下',both(5,true)&&both(6,true)],['両半期の3着内TOP3平均的中頭数が現行以上',both(7,false)],['3着内対数損失差95%区間上限が0未満',!!ci&&ci[1][1]<0]];
  if(i===2){win.push(['条件共通候補に対する勝率損失差95%区間上限が0未満',!!againstCommon&&againstCommon[0][1]<0]);place.push(['条件共通候補に対する3着内損失差95%区間上限が0未満',!!againstCommon&&againstCommon[1][1]<0])}
  return {ready,days,half:half.map(x=>x.length),ci,againstCommon,win,place};
 }
 return {fit,ids,labels,date,official,finiteVector,context,infer,freeze,valid,first,metric,collect,aggregate,paired,judge};
})();
function captureBase730(rows,r,X){
 if(!research730.date(r)||!X.every(x=>research730.finiteVector(x,23)))return;
 rows.base730=X.map((x,i)=>[+rows[i].number,...x.slice(0,9),...x.slice(10)]);
}
function captureBlood730(rows,r,X){
 if(!research730.date(r)||!X.every(x=>research730.finiteVector(x,60)))return;
 rows.blood730=X.map((x,i)=>[+rows[i].number,...x]);
}
function predict730(rows,r){
 try{
  if(!research730.date(r)||!rows.base730||!rows.blood730||rows.length<5)return rows;
  const X=rows.map((h,i)=>{
   const a=rows.base730[i],b=rows.blood730[i];return a?.[0]===+h.number&&b?.[0]===+h.number?[...a.slice(1),...b.slice(1)]:[];
  });
  const q=research730.infer(rows.map(h=>h.win/100),rows.map(h=>h.place/100),X,r,rows);if(q)rows.research730={edition:researchFit730.edition,id:researchFit730.id,through:2026,features:X.map((x,i)=>[+rows[i].number,...x]),...q};
 }catch(e){console.warn('研究候補の比較を見送りました。',e)}
 return rows;
}
function freeze730(rec,rows){try{return research730.freeze(rec,rows,history)}catch(e){console.warn('研究候補を保存できませんでした。正式予想は維持します。',e);return null}}
function validForward730(h){return research730.valid(h)}
function saved730(h){
 if(!h.forward730||!validForward730(h))return '';
 return fold154('固定時の研究候補（'+esc(h.forward730.id)+'）',grid57(['馬番','現行 勝率','現行 3着内','共通 勝率','共通 3着内','適応 勝率','適応 3着内'],h.forward730.values.map(v=>[v[0],...v.slice(1).map(pct)])));
}
function drawFuture730(){
 if(!$('future730')?.open)return;
 const c=research730.collect(history,raceResults),rs=c.rows,n=rs.length,a=research730.aggregate(rs),days=new Set(rs.map(r=>r.date)).size;
 const milestone=[30,50,100,200].find(x=>n<x),fmt=(x,d=4)=>Number.isFinite(x)?x.toFixed(d):'—';
 const rates=x=>[pct(x[0]*100),pct(x[1]*100),pct(x[2]),fmt(x[3]),fmt(x[4]),fmt(x[5]),fmt(x[6]),fmt(x[7],2)];
 let content='<p><b>2027年・事前固定検証</b>　モデル '+esc(researchFit730.id)+' ／ 学習759戦（2024〜2026年）／ 82特徴量・16条件相互作用。係数は変更しません。</p><p>初回公式固定 '+c.official+'戦 ／ 候補未保存 '+c.missing+'戦 ／ 結果待ち '+c.pending+'戦 ／ 対象外 '+c.excluded+'戦 ／ 検証済 '+n+'戦（'+days+'開催日）／ 参考対決のみ '+c.reference+'戦</p><p>'+(milestone?'次の確認目安：'+milestone+'戦':'200戦の確認目安達成。半期別・開催日数の条件も確認します。')+'</p>';
 if(!n){$('researchBody730').innerHTML=content+'<p>2027年の出馬表を登録し、発走前に予想を固定保存して、結果と払戻を登録すると比較が始まります。過去の予想にはさかのぼって候補を追加しません。</p>';return}
 const headers=['方式','対象戦数','単勝的中率','本命3着内率','単勝回収率','勝率対数損失','勝率Brier','3着内対数損失','3着内Brier','3着内TOP3平均的中頭数'];
 content+=grid57(headers,a.map((v,i)=>[research730.labels[i],n,...rates(v)]));
 for(const [name,list] of [['1〜6月',rs.filter(r=>r.date<'2027-07-01')],['7〜12月',rs.filter(r=>r.date>='2027-07-01')],['重賞',rs.filter(r=>!['L','OP'].includes(r.grade))],['L・OP',rs.filter(r=>['L','OP'].includes(r.grade))]]){
  const m=research730.aggregate(list);if(m)content+='<h4>'+name+'</h4>'+grid57(['方式','戦数','1着率','回収率','勝率対数損失','3着内対数損失'],m.map((v,i)=>[research730.labels[i],list.length,pct(v[0]*100),pct(v[2]),fmt(v[3]),fmt(v[5])]));
 }
 const same=rs.filter(r=>r.expert.every(Boolean)),pairs=same.filter(r=>r.challenger?.every(Boolean)),expertRows=[];
 const ev=(x,k,src)=>{const v=x.map(r=>r[src][k]);return v.length?[v.length,pct(v.reduce((s,a)=>s+a[0],0)/v.length*100),pct(v.reduce((s,a)=>s+a[1],0)/v.length*100),pct(v.reduce((s,a)=>s+a[2],0)/v.length)]:[0,'—','—','—']};
 for(let i=0;i<4;i++){expertRows.push(['専門家'+'ABCD'[i]+' 正式',...ev(same,i,'expert')]);if(pairs.length){expertRows.push(['　同一対象・正式',...ev(pairs,i,'expert')],['　独立補正候補',...ev(pairs,i,'challenger')])}}
 content+='<h4>専門家A〜Dの◎成績（同じレース・単勝100円換算）</h4>'+grid57(['専門家','戦数','◎勝率','◎3着内率','◎単勝回収率'],expertRows);
 content+='<h4>採用のための実戦確認（自動採用なし）</h4><p>審査の最低目安：200戦、60開催日、各半期50戦以上。過去検証の採用判定は両候補とも未通過。2027年終了後に過去・実戦の両方を確認します。</p>';
 for(const i of [1,2]){
  const j=research730.judge(rs,i);
  content+='<h4>'+research730.labels[i]+'</h4><p>1〜6月 '+j.half[0]+'戦 ／ 7〜12月 '+j.half[1]+'戦。'+(j.ready?'実戦基準の確認が可能（正式採用ではありません）':'サンプル不足・判定保留')+'</p>';
  if(j.ci)content+='<p>開催日単位の対応95%区間（候補−現行）：勝率対数損失 '+j.ci[0].map(x=>fmt(x)).join('〜')+' ／ 3着内対数損失 '+j.ci[1].map(x=>fmt(x)).join('〜')+' ／ 単勝回収率差 '+j.ci[2].map(x=>fmt(x,2)).join('〜')+'ポイント</p>';
  if(j.ready){const w=j.win.filter(x=>x[1]).length,p=j.place.filter(x=>x[1]).length;content+='<p><b>勝率 '+w+'/'+j.win.length+'項目：'+(w===j.win.length?'実戦基準通過':'未通過')+' ／ 3着内率 '+p+'/'+j.place.length+'項目：'+(p===j.place.length?'実戦基準通過':'未通過')+'</b>。正式採用は保留です。</p>'+grid57(['評価','基準','判定'],[...j.win.map(x=>['勝率',x[0],x[1]?'通過':'未通過']),...j.place.map(x=>['3着内率',x[0],x[1]?'通過':'未通過'])]);}
 }
 content+='<p>予想先の勝率と3着内率の合計は100%・300%。結果の単勝払戻は評価専用です。出走取消・除外・同着・出走馬照合不一致などは共通除外。確定馬場が保存時と異なる記録 '+rs.filter(x=>x.goingChanged).length+'戦も含みます。利用者が参加したレースのみの比較で全JRA競走を代表するものではありません。</p>';
 $('researchBody730').innerHTML=content;
}
function init730(){$('future730').addEventListener('toggle',()=>{if($('future730').open&&appReady)drawFuture730()})}
