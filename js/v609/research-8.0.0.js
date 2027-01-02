/* R800: separate frozen research candidate; never used by official predictions. */
const research800=(()=>{
 const release='2027-01-02',names=['現行AI','血統条件統合','成長分析候補'],sum=a=>a.reduce((s,v)=>s+v,0),mean=a=>sum(a)/a.length,clip=(v,a,b)=>Math.max(a,Math.min(b,v)),sig=v=>1/(1+Math.exp(-v));
 const eligible=h=>research730.official(h)&&h.race.date>=release&&h.race.date<='2027-12-31'&&Date.parse(h.recordedAt)>=Date.parse(release+'T00:00:00+09:00');
 const validP=(a,n)=>a.every(v=>Number.isFinite(v)&&v>=0&&v<=1.00000001)&&Math.abs(sum(a)-n)<1e-5;
 function infer(w,p,X,model=fit800){
  if(w.length<5||w.length>18||p.length!==w.length||!validP(w,1)||!validP(p,3)||X.length!==w.length||!X.every(x=>x.length===61&&x.every(v=>Number.isFinite(v)&&Math.abs(v)<=2)))return null;
  const av=X[0].map((_,j)=>mean(X.map(x=>x[j])));
  const out=['win','place'].map((kind,i)=>{const m=model.models[kind],l=X.map((x,k)=>{const u=model.cap*Math.tanh(sum(m.cols.map((j,t)=>clip((x[j]-av[j])/m.scale[t],-3,3)*m.b[t]))/model.cap);const q=clip(p[k],1e-10,1-1e-10);return (i?Math.log(q/(1-q)):Math.log(Math.max(w[k],1e-15)))+u});
   if(!i){const mx=Math.max(...l),e=l.map(x=>Math.exp(x-mx)),s=sum(e);return e.map(x=>x/s)}
   let lo=-50,hi=50;for(let j=0;j<42;j++){const mid=(lo+hi)/2;if(sum(l.map(x=>sig(x+mid)))<3)lo=mid;else hi=mid}return l.map(x=>sig(x+(lo+hi)/2))
  });
  return validP(out[0],1)&&validP(out[1],3)?out:null;
 }
 function calc(h,extra){const f=h.forward790,ps=h.predictions,X=f.features.map((x,i)=>[...x.slice(1),...extra[i].slice(1)]),q=infer(ps.map(x=>x.win/100),ps.map(x=>x.place/100),X);return q?ps.map((x,i)=>[+x.number,100*q[0][i],100*q[1][i]]):null}
 let memo=null;
 function current(r,hs){const entries=typeof entryArchive621==='undefined'?[]:entryArchive621,stamp=JSON.stringify([r.date,entries.filter(e=>e.race?.date<r.date).map(e=>[e.id,e.registeredAt])]),end=r.date<'2027-01-01'?r.date:'2027-01-01';
  if(!memo||memo.archive!==archive60||memo.stamp!==stamp||memo.end!==end){const cat=Pedigree790.catalog(r.date,entries);memo={archive:archive60,stamp,end,cat,ix:Growth800.build(archive60,cat.map,end)}}
  return Growth800.field(memo.ix,r,hs,Pedigree790.forField(memo.cat,r,hs));
 }
 function freeze(h){
  if(!eligible(h)||!h.forward790||!validForward790(h)||history.some(x=>research730.official(x)&&game515.key(x.race)===game515.key(h.race)))return null;
  const a=current(h.race,h.predictions),features=a.map((x,i)=>[+h.predictions[i].number,...x.X]),evidence=a.map((x,i)=>[+h.predictions[i].number,...x.evidence]),values=calc(h,features);
  if(!values)return null;const f={edition:fit800.edition,id:fit800.id,through:2026,features,evidence,values};
  return valid({...h,forward800:f})?f:null;
 }
 function valid(h){const f=h.forward800;if(f==null)return true;try{
  if(!eligible(h)||!h.forward790||!validForward790(h)||f.edition!==fit800.edition||f.id!==fit800.id||f.through!==2026)return false;
  const ns=h.predictions.map(x=>+x.number),n=ns.length;
  const vectors=(x,isCount)=>Array.isArray(x)&&x.length===n&&x.every((a,i)=>Array.isArray(a)&&a.length===4&&a[0]===ns[i]&&a.slice(1).every(v=>isCount?Number.isInteger(v)&&v>=0&&v<=60000:Number.isFinite(v)&&Math.abs(v)<=1));
  if(!vectors(f.features,false)||!vectors(f.evidence,true))return false;
  for(let i=0;i<n;i++)for(let j=1;j<=3;j++)if((+h.predictions[i].age<4||f.evidence[i][j]<(j===1?2:4))&&f.features[i][j]!==0)return false;
  const a=calc(h,f.features);return !!a&&Array.isArray(f.values)&&f.values.length===n&&f.values.every((v,i)=>Array.isArray(v)&&v.length===3&&v[0]===ns[i]&&v.slice(1).every((x,j)=>Number.isFinite(x)&&x>=0&&x<=100.000001&&Math.abs(x-a[i][j+1])<1e-5))
 }catch{return false}}
 function collect(hs,results){
  const first=research730.first(hs),records=first.records.filter(eligible),ok=records.filter(h=>h.forward800&&valid(h)),byKey=new Map(ok.map(h=>[game515.key(h.race),h]));
  const c=research790.collect(ok,results);
  const rows=c.rows.map(r=>{const f=byKey.get(r.key).forward800,v=r.values.map((x,i)=>[x[0],x[1],x[2],x[5],x[6],...f.values[i].slice(1)]);return {...r,values:v,m:[0,1,2].map(i=>research730.metric(v,r.result,i)),covered:f.evidence.some(x=>x.slice(1).some((v,j)=>v>=(j?4:2)))}})
  return {...c,rows,missing:records.length-ok.length+c.missing,eligible:records.length,preRelease:first.records.length-records.length};
 }
 const aggregate=rows=>rows.length?names.map((_,i)=>rows[0].m[i].map((_,j)=>mean(rows.map(r=>r.m[i][j])))):null;
 return {release,names,infer,current,freeze,valid,collect,aggregate};
})();
function freeze800(h){try{return research800.freeze(h)}catch(e){console.warn('成長分析の研究候補は未保存。正式予想には影響しません。',e);return null}}
function validForward800(h){return research800.valid(h)}
function saved800(h){if(!h.forward800||!validForward800(h))return '';return fold154('固定保存時の成長分析候補 R800',grid57(['馬番・馬名','勝率','3着内率','本人の年齢帯変化','父の年齢帯変化','母父の年齢帯変化'],h.forward800.values.map((v,i)=>[v[0]+' '+h.predictions[i].name,pct(v[1]),pct(v[2]),...h.forward800.features[i].slice(1).map(x=>(100*x).toFixed(2))])))}
function table800(m,n){return grid57(['方式','戦数','単勝的中率','本命3着内率','単勝回収率','勝率対数損失','3着内対数損失'],m.map((a,i)=>[research800.names[i],n,pct(100*a[0]),pct(100*a[1]),pct(a[2]),a[3].toFixed(5),a[5].toFixed(5)]))}
let report800=null;
async function drawAudit800(){const root=$('auditBody800');if(!$('audit800')?.open)return;try{
 if(!report800)report800=fetch('data/models/growth-report-8.0.0.json').then(r=>{if(!r.ok)throw Error('read');return r.json()}).then(a=>{if(a.schema!==1||a.n!==501)throw Error('schema');return a}).catch(e=>{report800=null;throw e});
 const a=await report800;if(!$('audit800').open)return;const s=a.stats;
 root.innerHTML='<p>同一馬の2〜3歳と4歳以上を、同じ芝・ダート、同じ競走格（重賞／L・OP）で各2走以上比較。着順を相対化し、本人・父産駒・母父産駒の成績変化3因子を追加。父・母父は現出走馬を集計から除外し、各4頭以上で縮小推定します。年齢帯の比較ができる現役継続馬に偏るため、絶対的な成長能力ではありません。</p><p>対象 '+s.races+'戦・'+s.starts+'走、比較可能な馬×条件 '+s.matchedHorseContexts+'組。4頭以上の種牡馬等×条件 '+s.usableGroups+'区分。2025・2026年の評価 '+a.n+'戦・'+a.starts+'走、本人／父／母父の成長材料 '+a.evidence.join('／')+'走（重複あり）。</p>'+table800(a.summary['全体'].m,a.n)+'<h4>年別・条件別・高配当の影響</h4>'+grid57(['区分','戦数','現行回収率','血統統合','成長候補','現行損失','血統統合','成長候補'],Object.entries(a.summary).filter(([k,v])=>k!=='全体'&&v.n).map(([k,v])=>[k,v.n,...v.m.map(x=>pct(x[2])),...v.m.map(x=>x[3].toFixed(5))]))+'<h4>開催日単位95%区間（成長候補−比較対象）</h4>'+grid57(['比較','勝率対数損失差','3着内対数損失差','回収率差(pt)'],Object.entries(a.ci).map(([k,v])=>[k,...v.map((x,j)=>x.map(y=>y.toFixed(j===2?2:5)).join('〜'))]))+'<p>前年末までで学習した年別検証ですが、既検証期間と年末血統カタログを遡及利用しています。成長因子による上積みは未確認。正式採用は保留し、未知レースでの比較を継続します。</p>';
 }catch(e){root.textContent='成長分析の検証資料を読み込めません。';console.warn(e)}}
function drawFuture800(){const root=$('futureBody800');if(!$('future800')?.open)return;try{
 const c=research800.collect(history,raceResults),rs=c.rows.sort((a,b)=>a.date.localeCompare(b.date)||a.key.localeCompare(b.key)),n=rs.length,days=new Set(rs.map(x=>x.date)).size,half=[rs.filter(x=>x.date<'2027-07-01'),rs.filter(x=>x.date>='2027-07-01')];
 let h='<p>2027年1月2日以降に発走前の初回公式固定保存をした対象レースでのみ検証。結果の入力から候補を再計算しません。検証済 '+n+'戦（'+days+'開催日）／未保存 '+c.missing+'戦／結果待ち '+c.pending+'戦／除外 '+c.excluded+'戦。</p>';
 if(n){h+=table800(research800.aggregate(rs),n);const months=[...new Set(rs.map(x=>x.date.slice(0,7)))];h+='<h4>月別・年間累計</h4>'+grid57(['月','戦数','現行回収率','血統統合','成長候補','累計戦数','現行累計','血統統合','成長候補'],months.map(m=>{const a=rs.filter(x=>x.date.startsWith(m)),b=rs.filter(x=>x.date.slice(0,7)<=m);return [m,a.length,...research800.aggregate(a).map(x=>pct(x[2])),b.length,...research800.aggregate(b).map(x=>pct(x[2]))]}));
  const cohorts=[['芝',rs.filter(x=>x.surface==='芝')],['ダート',rs.filter(x=>x.surface==='ダート')],['成長材料あり',rs.filter(x=>x.covered)],['成長材料なし',rs.filter(x=>!x.covered)]];
  h+='<h4>条件別・材料別</h4>'+grid57(['区分','戦数','現行回収率','血統統合','成長候補','現行損失','血統統合','成長候補'],cohorts.filter(x=>x[1].length).map(([k,a])=>{const m=research800.aggregate(a);return [k,a.length,...m.map(x=>pct(x[2])),...m.map(x=>x[3].toFixed(5))]}));
  for(const i of [0,1]){const ci=research730.paired(rs,2,i);if(ci)h+='<p>'+research800.names[i]+'との差95%区間：勝率対数損失 '+ci[0].map(x=>x.toFixed(5)).join('〜')+'、回収率 '+ci[2].map(x=>x.toFixed(2)).join('〜')+'pt。</p>'}
  if(n>10){const q=rs.slice().sort((a,b)=>b.payout-a.payout||a.key.localeCompare(b.key));h+='<h4>高額払戻の影響</h4>'+grid57(['除外数','戦数','現行回収率','血統統合','成長候補'],[3,10].map(k=>[k,n-k,...research800.aggregate(q.slice(k)).map(x=>pct(x[2]))]))}
 }
 h+='<p>採用審査の最低目安：200戦・60開催日・両半期各50戦（現在 '+half[0].length+'／'+half[1].length+'戦）。成長因子の上積みを確認するため、現行AI・血統統合候補の両方と比較します。正式予想は自動変更しません。</p>';root.innerHTML=h;
 }catch(e){root.textContent='成長分析の実戦検証を表示できません。';console.warn(e)}}
function init800(){ $('audit800').addEventListener('toggle',drawAudit800);$('future800').addEventListener('toggle',drawFuture800);const b=$('registryBody750');if(b)b.insertAdjacentHTML('beforeend','<p>R800：成長分析3因子を追加した研究候補。未知レースで上積み確認まで正式採用は保留。</p>')}
