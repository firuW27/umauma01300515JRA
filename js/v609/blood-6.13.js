// Limited adoption: 60% blend of the race-specific blood candidate and existing
// primary prediction. Official performances, capability scores, expert marks,
// user marks and past official snapshots are not rewritten.
const labels613=['血統補正なし','直接血統モデル','系統拡張モデル'];
const applyDate613=r=>/^2027-\d\d-\d\d$/.test(r.date||'')&&r.date>fit613.catalogDate;
function predict613(rows,r){
 if(!rows.length||!applyDate613(r)||rows.length<5)return rows;
 const base=rows.map(h=>h.win/100),place=rows.map(h=>h.place/100);
 const sums=(p,n)=>p.every(x=>Number.isFinite(x)&&x>=0&&x<=1.00000001)&&Math.abs(p.reduce((s,x)=>s+x,0)-n)<1e-5;
 if(base.some(x=>x<=0)||!sums(base,1)||!sums(place,3))return rows;
 const {ix,cat,keyFor}=indexFor612(r.date),field=rows.map(h=>horses.find(x=>+x.number===+h.number)||h);
 const exclude=new Set(field.map(h=>identity609(h,r.date)).filter(Boolean)),kind=fit613.selected;
 const obs=field.map((h,i)=>{
  const k=identity609(h,r.date),p=pedigreeFields609(h),old=cat.map.get(k);
  const conflict=cat.conflict.has(k)||!!(old&&!compatiblePed611(p,old,true)),evalPed=conflict?{}:mergePed611(p,old,true).p;
  const z=bloodFeatures613(ix,r,h,evalPed,exclude,keyFor,rows[i].factors.i612?.blood);
  return {conflict,source:conflict?'不一致':old?.source||(pedAvailable611(p)?'出馬表':'未取得'),ped:evalPed,
   z,eligible:kind==='direct'?z.groups.some(g=>g.all.ok)||z.pair.all.ok:z.eligible}
 });
 const evidence=obs.filter(z=>z.eligible).length,lineage=obs.filter(x=>x.z.lineage.some(y=>y.all.ok)).length;
 const model=fit613.models[2026]?.[kind],X=obs.map(x=>kind==='direct'?x.z.x:x.z.expanded);
 const ok=!!model&&evidence>=2&&X.every(x=>x.length===model.b.length&&x.every(Number.isFinite));
 const raw=ok?candidateProb612(base,X,model):base,pl=ok?placePL609(raw):place;
 const applied=ok&&sums(raw,1)&&sums(pl,3),alpha=applied?fit613.alpha:0;
 rows.blood613={edition:'B613',kind:kind==='none'?'none':kind,through:2026,alpha,applied,evidence,lineage,conflicts:obs.filter(z=>z.conflict).length};
 rows.forEach((h,i)=>{
  const z=obs[i],w=base[i]*100,p=place[i]*100,cw=(applied?raw[i]:base[i])*100,cp=(applied?pl[i]:place[i])*100;
  h.factors.blood613={baseWin:w,basePlace:p,candidateWin:cw,candidatePlace:cp,eligible:z.eligible,conflict:z.conflict,features:X[i],pedigree:z.ped,lineage:z.z.lineage.map(t=>({n:t.all.n,horses:t.all.horses,ok:t.all.ok})),source:z.source};
  // Preserve all original probabilities exactly on a no-evidence race.
  if(applied){h.win=(1-alpha)*w+alpha*cw;h.place=(1-alpha)*p+alpha*cp}
 });
 return rows
}
function freeze613(rec,rows){
 const a=rows.blood613;if(!a||!applyDate613(rec.race)||!game515.official(rec)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(rec.game?.postTime||''))return null;
 const f={...a,catalogDate:fit613.catalogDate,values:rows.map(h=>{const z=h.factors.blood613;return [+h.number,z.baseWin,z.basePlace,h.win,h.place,z.candidateWin,z.candidatePlace]})};
 return validForward613({...rec,forward613:f})?f:null
}
function validForward613(h){
 const f=h.forward613;if(f==null)return true;
 if(f.edition!=='B613'||f.through!==2026||f.catalogDate!=='2026-12-30'||!applyDate613(h.race||{})||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||'')||!['direct','expanded','none'].includes(f.kind)||typeof f.applied!=='boolean'||f.alpha!==(f.applied ? 0.6 : 0)||!Array.isArray(h.predictions)||!Array.isArray(f.values)||f.values.length!==h.predictions.length||f.values.length<5||![f.evidence,f.lineage,f.conflicts].every(v=>Number.isInteger(v)&&v>=0&&v<=f.values.length)||f.applied&&(f.evidence<2||f.kind==='none'))return false;
 const ns=new Set();for(const v of f.values){
  if(!Array.isArray(v)||v.length!==7||!Number.isInteger(v[0])||ns.has(v[0])||v.slice(1).some(x=>!Number.isFinite(x)||x<0||x>100.000001))return false;
  const p=h.predictions.find(x=>+x.number===v[0]),z=p?.factors?.blood613;if(!z||![z.baseWin,z.basePlace,p.win,p.place,z.candidateWin,z.candidatePlace].every((x,i)=>Number.isFinite(x)&&Math.abs(x-v[i+1])<1e-5))return false;
  if(Math.abs(v[3]-((1-f.alpha)*v[1]+f.alpha*v[5]))>1e-5||Math.abs(v[4]-((1-f.alpha)*v[2]+f.alpha*v[6]))>1e-5)return false;
  ns.add(v[0])
 }
 if(h.predictions.filter(p=>p.factors?.blood613?.eligible===true).length!==f.evidence)return false;
 return [1,2,3,4,5,6].every(i=>Math.abs(f.values.reduce((s,v)=>s+v[i],0)-(i%2?100:300))<1e-3)
}
function drawBlood613(rows=scores()){
 const a=rows.blood613,el=$('bloodApplied613');el.hidden=!a;
 if(a)el.textContent=a.applied?'血統分析を反映済み（評価材料 '+a.evidence+' / '+rows.length+'頭）':'血統の評価材料不足：競走成績中心の予想';
 if($('bloodPanel609').open){
  const root=$('bloodExplanation613');
  root.innerHTML=a?.applied?'<p><b>血統をAI予想に反映しています。</b> 血統系統に十分な過去成績がある場合だけ、勝率・3着内率を小幅に補正します。</p>':a?'<p>血統の評価材料が不足しているため、今回の予想は補正していません。</p>':'<p>血統補正は2027年の対象競走に適用します。</p>';
  if(a)root.innerHTML+=grid57(['馬番・馬名','血統の評価材料','補正前勝率','AI予想勝率'],rows.map(h=>[h.number+' '+h.name,h.factors.blood613.conflict?'照合不一致':h.factors.blood613.eligible?'あり':'少ない',pct(h.factors.blood613.baseWin),pct(h.win)]))
 }
 if($('bloodCurrent613').open)drawCurrent613(rows);
}
function drawCurrent613(rows=scores()){
 if(!$('bloodCurrent613').open)return;const a=rows.blood613;
 $('bloodCurrentBody613').innerHTML=a?'<p>血統評価材料 '+a.evidence+' / '+rows.length+'頭 ／ 系統材料 '+a.lineage+'頭 ／ 照合不一致 '+a.conflicts+'頭 ／ '+(a.applied?'採用補正あり（混合比率60%）':'補正なし')+'</p>'+grid57(['馬番・馬名','補正前勝率','候補勝率','AI勝率','補正前3着内率','AI3着内率'],rows.map(h=>{const z=h.factors.blood613;return [h.number+' '+h.name,pct(z.baseWin),pct(z.candidateWin),pct(h.win),pct(z.basePlace),pct(h.place)]})):'<p>2027年の対象競走で比較します。</p>';
}
function drawBack613(){
 if(!$('bloodBack613').open)return;const year=$('bloodYear613').value,scope=$('bloodScope613').value,a=fit613.summary.find(x=>x.year===year&&x.scope===scope);
 $('bloodBackStatus613').textContent=a?'比較 '+a.m[0][0]+'戦 ／ 直接血統適用 '+a.coverage[0]+'戦 ／ 系統拡張適用 '+a.coverage[1]+'戦':'該当レースなし';
 $('bloodBackBody613').innerHTML=a?grid57(heads609,a.m.map((m,i)=>[labels613[i],m[0],...m.slice(1,5).map(pct),...m.slice(5,8).map(v=>v.toFixed(5)),m[8].toFixed(2)])):'';
 const ci=fit613.ci[year];$('bloodBackCI613').textContent=ci&&scope==='全体'?'系統拡張−補正なし（レース単位95%区間）：対数損失 '+signed609(ci[0][1][6],4)+'〜'+signed609(ci[1][1][6],4)+' ／ 仮想単勝回収率 '+signed609(ci[0][1][4],1)+'〜'+signed609(ci[1][1][4],1)+'pt':'';
}
function drawFuture613(){
 if(!$('bloodFuture613').open)return;const first=new Map();
 for(const h of history){if(!applyDate613(h.race||{})||!game515.official(h)||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(h.game?.postTime||''))continue;const k=game515.key(h.race),old=first.get(k);if(!old||Date.parse(h.recordedAt)<Date.parse(old.recordedAt))first.set(k,h)}
 const scope=$('bloodForwardScope613').value,selected=[...first.values()].filter(h=>scope60(scope,h.race.grade)),sums=[Array(9).fill(0),Array(9).fill(0)];let missing=0,pending=0,excluded=0,done=0,applied=0,checked=0;
 for(const h of selected){
  const f=h.forward613;if(!f||!validForward613(h)){missing++;continue}checked++;
  const rr=raceResults.find(x=>x.raceKey===h.raceKey)||raceResults.find(x=>sameRaceInfo(x.race,h.race)),r=result602(h,rr);
  if(!r){pending++;continue}if(r.excluded){excluded++;continue}
  done++;if(f.applied)applied++;for(let k=0;k<2;k++)metricRow612(f.values,r,k).forEach((x,i)=>sums[k][i]+=x);
 }
 $('bloodFutureStatus613').textContent='初回公式固定 '+selected.length+'戦 ／ 比較記録なし '+missing+'戦 ／ 結果待ち '+pending+'戦 ／ 対象外 '+excluded+'戦 ／ 検証済 '+done+'戦（血統反映 '+applied+'戦）';
 $('bloodFutureBody613').innerHTML=grid57(heads609,sums.map((x,i)=>metricRank609(i?'血統反映後のAI予想':'補正前の予想',x)))+'<p>'+ (done<100?'100戦以上を最初の見直し目安とします。少数レースだけで再学習・自動変更しません。':'100戦以上の記録あり。年度・競走区分別の確率誤差、回収率、外れ値依存を確認してから、人が採用継続を判断します。')+'</p>';
}
function saved613(h){
 const f=h.forward613;if(!f)return '';
 return fold154('保存時の血統補正（本予想）','<p>'+(f.applied?'血統反映あり':'血統反映なし')+' ／ 評価材料 '+f.evidence+'頭</p>'+grid57(['馬番・馬名','補正前勝率','AI勝率','補正前3着内率','AI3着内率'],f.values.map(v=>[v[0]+' '+(h.predictions.find(p=>+p.number===v[0])?.name||''),pct(v[1]),pct(v[3]),pct(v[2]),pct(v[4])])))
}
function init613(){
 $('bloodCurrent613').addEventListener('toggle',()=>{if(appReady&&$('bloodCurrent613').open)drawCurrent613()});
 $('bloodPanel609').addEventListener('toggle',()=>{if(appReady&&$('bloodPanel609').open)drawBlood613()});
 $('bloodBack613').addEventListener('toggle',drawBack613);$('bloodYear613').onchange=$('bloodScope613').onchange=drawBack613;
 $('bloodFuture613').addEventListener('toggle',drawFuture613);$('bloodForwardScope613').onchange=drawFuture613
}
