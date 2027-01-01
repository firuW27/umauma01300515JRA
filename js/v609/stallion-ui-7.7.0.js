/* Lazy independent display catalogue. The public profile is retrospective reference;
   as-of forecast factors and actual official B613 contribution remain separate. */
let stallionData760=null,stallionPromise760=null,stallionReport760=null,stallionRefresh760=false,stallionError760=false;
function loadStallion760(){
 if(stallionData760)return Promise.resolve(stallionData760);
 if(!stallionPromise760)stallionPromise760=fetch('data/pedigree/stallion-7.6.0.json').then(r=>{if(!r.ok)throw Error('read');return r.json()}).then(d=>{
  if(d.schema!==1||!d.data||Object.keys(d.data).length!==d.counts?.stallions||d.asOf!=='2026-12-27')throw Error('format');
  stallionData760=d;stallionError760=false;return d
 }).catch(e=>{stallionPromise760=null;stallionError760=true;throw e});
 return stallionPromise760
}
function ensureStallion760(){
 if(stallionData760||stallionRefresh760)return;
 stallionRefresh760=true;
 loadStallion760().then(()=>{
  if($('bloodPanel609')?.open&&appReady)drawBlood609();
  if($('stallionDB760')?.open)void drawStallionDB760()
 }).catch(e=>{
  console.warn('種牡馬データベースの読込',e);
  const el=$('stallionLoad760');if(el)el.textContent='種牡馬データを読み込めません。更新ファイルの配置を確認してください。';
 }).finally(()=>{stallionRefresh760=false})
}
// Reference tags use the public, versioned DB only. Per-race private PDF
// metadata may supply a missing parent name, but cannot change its badges.
function pickStallion760(id){return id?stallionData760?.data[id]||null:null}
// Display lookup is a property of the displayed stallion NAME, never the
// runner's identity/conflict flag, the sire/damsire role, or current race form.
// We do not reuse this lookup in the prediction model.
function nameKey770(x){return norm609(x).toLocaleLowerCase('en-US')}
function stallionResolver770(){
 const keys=new Map();
 function put(name,id){const k=nameKey770(name);if(!k)return;if(!keys.has(k))keys.set(k,id||null);else if(keys.get(k)!==id)keys.set(k,null)}
 for(const [alias,id] of Stallion760.aliases)put(alias,id);
 for(const [id,p] of Object.entries(stallionData760?.data||{}))put(p.name,id);
 const cache=new Map();
 return name=>{
  const k=nameKey770(name);if(!k)return {id:'',profile:null};
  if(!cache.has(k)){
   const id=keys.has(k)?keys.get(k)||'':Stallion760.parent(name);
   cache.set(k,{id,profile:pickStallion760(id)});
  }
  return cache.get(k)
 }
}
function displayedPed770(h,r,lc){
 const key=identity609(h,r.date),own=pedigreeFields609(h),pub=pedPublic611.get(key),local=lc?.conflict.has(key)?null:lc?.map.get(key),out={};
 for(const f of ['sire609','dam609','damsire609']){
  // Preserve the name on this race card. A disagreement in the dam must
  // never suppress a clearly named sire. Fill missing names only if the
  // available identity-matched sources agree for THAT field.
  if(own[f]){out[f]=own[f];continue}
  if(pub?.[f]&&local?.[f]&&!compatiblePed611({[f]:pub[f],parentIds:{[f]:pub.parentIds?.[f]}},{[f]:local[f],parentIds:{[f]:local.parentIds?.[f]}},true))continue;
  out[f]=pub?.[f]||local?.[f]||'';
 }
 return out
}
function profilesFor770(h,r,lc,resolve){
 const p=displayedPed770(h,r,lc),a=[resolve(p.sire609),resolve(p.damsire609)];
 return {p,ids:a.map(x=>x.id),profiles:a.map(x=>x.profile)}
}
function tagsFor760(profile,role){
 if(!profile)return {badges:[],source:'',p:null};
 const primary=profile.sire,secondary=profile.damsire,base=profile.holdBase??stallionData760?.holdBase,main=Stallion760.badges(primary,base),mat=Stallion760.badges(secondary,base);
 // A maternal-grandsire badge generally describes its actual direct children;
 // if role-specific maternal evidence is used instead, put an explicit label on it.
 if(main.length)return {badges:main,source:profile.local?'産駒・端末PDF補足':'産駒傾向',p:primary};
 if(mat.length)return {badges:mat,source:profile.local?'母父実績・端末PDF補足':'母父実績からの参考',p:secondary};
 const own=Stallion760.badges(profile.own,base).map(b=>({...b,level:1}));if(own.length)return {badges:own,source:'自身の成績参考（産駒ではない）',p:profile.own};
 // If no positive performance tag clears the threshold, offer an explicitly
 // separate distribution of observed starts, not an aptitude claim.
 for(const [p,roleLabel] of [[primary,'産駒'],[secondary,'母父実績']]){
  if(!p?.all?.l)continue;
  const obs=[['短距離','short'],['マイル','mile'],['中距離','middle'],['長距離','long'],['芝','turf'],['ダート','dirt']].flatMap(([k,kind])=>{
   const z=p[k];return z?.l&&z.n/p.all.n>=.5?[{label:k+'中心',kind,level:z.l,n:z.n,h:z.h,observed:true}]:[]
  });
  if(obs.length)return {badges:obs,source:roleLabel+'の出走傾向（好走とは別）',p};
 }
 return {badges:[],source:primary?.all?.l?'顕著な好走傾向なし':primary?.all?.n?'産駒の評価材料不足':secondary?.all?.l?'母父実績で顕著な好走傾向なし':secondary?.all?.n?'母父実績の評価材料不足':'産駒実績未収録',p:primary};
}
function badge760(b,source=''){
 const label=b.kind==='hold'?'根性':b.label;
 const title=(source?source+'：':'')+(b.observed?'出走傾向（好走とは別）：':'')+(b.level===1?'少数参考：':'')+b.h+'頭・'+b.n+'走／'+label+(b.kind==='hold'?'（前方の位置維持）':b.kind==='burst'?'（上がり3F相対順位）':'');
 return '<span class="stallionTag760 tag760-'+esc(b.kind)+(b.level===1?' tag760-reference':'')+(b.observed?' tag760-observed':'')+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+esc(label)+(b.level===1?'<sup>※</sup>':'')+'</span>'
}
function factorTags760(profile,role,compact=true){
 const t=tagsFor760(profile,role);
 const filtered=compact?t.badges.filter(b=>!['young','mature'].includes(b.kind)):t.badges;
 const badges=filtered.length?filtered:t.badges;
 const html=badges.length?'<div class="stallionTags760">'+badges.map(b=>badge760(b,t.source)).join('')+'</div>':'';
 return compact?html:html+'<small class="factorState760">'+esc(t.source||'産駒実績未収録')+'</small>'
}
function stallionProfileTable760(p,simple=false){
 const fixed=['all','短距離','マイル','中距離','長距離','芝','ダート','芝・短距離','芝・マイル','芝・中距離','芝・長距離','ダート・短距離','ダート・マイル','ダート・中距離','ダート・長距離','良','道悪','2〜3歳','4歳以上'];
 const rate=(x,n)=>n?(100*x/n).toFixed(1)+'%':'—',score=x=>Number.isFinite(x)?(x>=0?'+':'')+(100*x).toFixed(1)+'pt':'—';
 const rows=fixed.filter(k=>p?.[k]?.n).map(k=>{const z=p[k];return [k==='all'?'総合':k,z.h,z.n,rate(z.w,z.n),rate(z.p,z.n),score(z.s),z.l===1?'参考':z.l===2?'評価材料あり':'材料不足']});
 return rows.length?grid57(simple?['条件','頭数','走数','1着率','3着内率','相対成績']:['条件','頭数','走数','1着率','3着内率','相対成績','材料'],simple?rows.map(r=>r.slice(0,6)):rows):simple?'':'<p>該当する実績は未収録です。</p>'
}
function stallionProfileDetails760(profile,role){
 if(!profile)return '<p>この種牡馬の実績は未収録です。</p>';
 const t=tagsFor760(profile,role),a=profile.sire?.all,mat=profile.damsire?.all,own=profile.own?.all;
 const p=t.p?.all;const pct=v=>Number.isFinite(v)?(100*v).toFixed(1)+'%':'—';
 return '<p>'+esc(profile.name)+'：'+(a?'産駒 '+a.h+'頭・'+a.n+'走':'産駒実績未収録')+' ／ '+(mat?'母父実績 '+mat.h+'頭・'+mat.n+'走':'母父実績未収録')+(profile.local?'（端末PDF補足）':'')+'</p>'+factorTags760(profile,role,false)+
 '<p>上がり3F：'+(p?.a!=null?'相対指標 '+(p.a*100).toFixed(1)+'pt（'+p.ah+'頭・'+p.an+'走）':'材料不足')+' ／ 終盤順位上昇：'+(p?.g!=null?(p.g*100).toFixed(1)+'pt（'+p.gh+'頭・'+p.gn+'走）':'材料不足')+' ／ 前方位置維持：'+(p?.t!=null?pct(p.t)+'（'+p.hh+'頭・'+p.hn+'走）':'材料不足')+'</p>'+
 '<details class="fold57"><summary>産駒の条件別成績</summary>'+stallionProfileTable760(profile.sire)+'</details><details class="fold57"><summary>母父としての産駒成績</summary>'+stallionProfileTable760(profile.damsire)+'</details><details class="fold57"><summary>種牡馬自身の競走実績</summary>'+(own?'<p>同一識別番号で照合した現役時代の内蔵競走 '+own.n+'走。産駒の特性には混ぜません。</p>':'')+stallionProfileTable760(profile.own)+'</details>'
}
function pairDetail770(ids){
 const id=ids&&Stallion760.pair(...ids),p=id?stallionData760?.combinations?.[id]:null;
 return p?.all?.l?'<details class="fold57"><summary>父×母父の組み合わせ成績</summary>'+stallionProfileTable760(p,true)+'</details>':''
}
let stallionReportPromise760=null;
function loadReport760(){if(!stallionReportPromise760)stallionReportPromise760=fetch('data/models/stallion-research-7.6.0.json').then(r=>{if(!r.ok)throw Error('read');return r.json()}).then(d=>{if(d.schema!==1||d.summary?.all?.n!==501)throw Error('format');return d}).catch(e=>{stallionReportPromise760=null;throw e});return stallionReportPromise760}
let dbRun760=0;
async function drawStallionDB760(){
 const root=$('stallionDBBody760');if(!$('stallionDB760').open)return;const run=++dbRun760;
 const old=$('stallionQuery760')?.value||'';root.textContent='種牡馬データを読み込んでいます…';
 try{
  const [d,r]=await Promise.all([loadStallion760(),loadReport760()]);if(run!==dbRun760||!$('stallionDB760').open)return;
  const a=d.counts,summary=r.summary.all,score=(x,n=4)=>x.toFixed(n);
  const metrics=[];for(const [y,s] of Object.entries(r.summary))for(let i=0;i<2;i++){const m=s.m[i];metrics.push([y==='all'?'全体':y,i?'R760候補':'現行AI',s.n,(m[0]*100).toFixed(2)+'%',(m[1]*100).toFixed(2)+'%',m[2].toFixed(2)+'%',score(m[3]),score(m[4]),score(m[5]),score(m[6])])}
  root.innerHTML='<p>2012〜2026年の照合済み成績から独立集計した参考DB。外部新規取得は行っていません。内蔵血統照合 '+a.matched+' / '+a.starts+'走 ／ '+a.stallions+'種牡馬（父として '+a.sire+'、母父として '+a.damsire+'、自身実績 '+a.own+'）。父×母父の観測組み合わせ '+a.pairs+'（評価材料あり '+a.pairsEvidence+'）。</p><label for="stallionQuery760">種牡馬名を検索</label> <input id="stallionQuery760" type="search" placeholder="種牡馬名" autocomplete="off"><div id="stallionMatches760"></div><div id="stallionDetail760"></div><h4>血統因子・配合・種牡馬自身の研究</h4><p>25因子を前年末までの結果で学習し2025・2026年を検証。血統カタログは後日収録のため遡及検証です。正式予想には反映せず、2027年の別枠実戦検証に使用します。</p>'+grid57(['年','方式','戦数','1着率','本命3着内率','単勝回収率','勝率対数損失','勝率Brier','3着内対数損失','3着内Brier'],metrics)+
  '<p>95%区間（候補−現行、開催日単位）：単勝回収率 '+score(summary.ci[0][2],2)+'〜'+score(summary.ci[1][2],2)+'pt ／ 勝率対数損失 '+score(summary.ci[0][3])+'〜'+score(summary.ci[1][3])+'。過去審査 勝率 '+(r.gate.win?'通過':'未通過')+' ／ 3着内 '+(r.gate.place?'通過':'未通過')+'。正式採用は保留。</p>';
  const list=$('stallionMatches760'),detail=$('stallionDetail760'),input=$('stallionQuery760');
  function search(){const q=norm609(input.value||'');const ids=Object.keys(d.data).filter(id=>q&&(norm609(d.data[id].name).includes(q)||id===Stallion760.parent(input.value))).slice(0,30);
   list.innerHTML=ids.length?'<label for="stallionSelect760">該当種牡馬</label> <select id="stallionSelect760">'+ids.map(id=>'<option value="'+esc(id)+'">'+esc(d.data[id].name)+'</option>').join('')+'</select>':q?'<p>該当なし</p>':'<p>種牡馬名を入力してください。</p>';
   const show=()=>{const id=$('stallionSelect760')?.value;detail.innerHTML=id?stallionProfileDetails760(d.data[id],0):''};if(ids.length){$('stallionSelect760').onchange=show;show()}else detail.innerHTML=''
  }
  input.value=old;input.oninput=search;search()
 }catch(e){if(run===dbRun760)root.textContent='種牡馬データを読み込めません。更新ファイルを確認してください。';console.warn(e)}
}
function init760(){
 $('stallionDB760').addEventListener('toggle',drawStallionDB760);
 $('future760').addEventListener('toggle',drawFuture760);
 const registry=$('registryBody750');if(registry)registry.insertAdjacentHTML('beforeend','<p>R760：種牡馬・母父・配合・種牡馬自身の研究候補。正式予想には未採用。初回公式保存時に独立実戦検証。</p>');
}
