/* Canonical UI dictionary. Statistical keys remain unchanged; labels are display-only. */
const Factor791=(()=>{
 const items=[
  {kind:'short',label:'短距離',group:'距離適性',text:'1,400m以下で相対的な好走傾向。'},
  {kind:'mile',label:'マイル',group:'距離適性',text:'1,400m超〜1,800mで相対的な好走傾向。'},
  {kind:'middle',label:'中距離',group:'距離適性',text:'1,800m超〜2,200mで相対的な好走傾向。'},
  {kind:'long',label:'長距離',group:'距離適性',text:'2,200m超で相対的な好走傾向。'},
  {kind:'turf',label:'芝',group:'馬場適性',text:'芝で相対的な好走傾向。'},
  {kind:'dirt',label:'ダート',group:'馬場適性',text:'ダートで相対的な好走傾向。'},
  {kind:'wet',label:'道悪巧者',group:'馬場適性',text:'稍重・重・不良の馬場で相対的な好走傾向。'},
  {kind:'burst',label:'瞬発力',group:'競走特性',text:'上がり3ハロン（最後の600m）のタイムが同じレースの他馬に比べ優秀な傾向。実際の加速度を測ったものではありません。'},
  {kind:'gain',label:'末脚',group:'競走特性',text:'最終コーナーからゴールまでに順位を上げる傾向。'},
  {kind:'hold',label:'勝負根性',group:'競走特性',text:'レース終盤まで前方にいた馬がゴールまで位置を保つ傾向。気性や精神力を直接測ったものではありません。'},
  {kind:'young',label:'早熟傾向',group:'成長特性',text:'2〜3歳時に相対的な好走傾向。若いうちの実績を示す参考です。'},
  {kind:'mature',label:'晩成型',group:'成長特性',text:'4歳以上で相対的な好走傾向。古馬での実績を表す表示名で、個体の成長曲線やピーク年齢を判定したものではありません。'},
  {kind:'sustained',label:'成長持続',group:'成長特性',text:'早熟傾向と晩成型の両方に該当。2〜3歳と4歳以上の両方で相対的な好走傾向があります。同じ産駒が年齢とともに成長し続けたことを示すものではありません。'}
 ];
 const byKind=new Map(items.map(x=>[x.kind,x]));
 const centers=new Set(['short','mile','middle','long','turf','dirt']);
 const label=b=>{
  const k=byKind.get(b.kind);
  return k?k.label+(b.observed&&centers.has(b.kind)?'中心':''):String(b.label||'');
 };
 // Consolidate only the displayed age flags, from the same selected evidence source.
 // Never merge sample sizes: horses may be present in both age bands.
 const displayBadges=badges=>{
  const young=badges.find(b=>b.kind==='young'&&!b.observed),mature=badges.find(b=>b.kind==='mature'&&!b.observed);
  if(!young||!mature)return badges.slice();
  const merged={kind:'sustained',level:Math.min(young.level,mature.level),ageEvidence:[young,mature]};
  return badges.flatMap(b=>b===young?[merged]:b===mature?[]:[b]);
 };
 // A single dictionary is shared by table badges, detail badges and the guide.
 const badge=(b,source='')=>{
  const name=label(b),info=byKind.get(b.kind);
  const samples=b.ageEvidence?b.ageEvidence.map((x,i)=>(i?'4歳以上':'2〜3歳')+'：'+x.h+'頭・'+x.n+'走').join(' ／ ')+'／':Number.isFinite(b.h)&&Number.isFinite(b.n)?b.h+'頭・'+b.n+'走／':'';
  const title=(source?source+'：':'')+(b.observed?'出走傾向（好走とは別）：':'')+(b.level===1?'少数参考：':'')+samples+name+(info&&!b.observed?'：'+info.text:'');
  return '<span class="stallionTag760 tag760-'+esc(b.kind)+(b.level===1?' tag760-reference':'')+(b.observed?' tag760-observed':'')+'" title="'+esc(title)+'" aria-label="'+esc(title)+'">'+esc(name)+(b.level===1?'<sup>※</sup>':'')+'</span>';
 };
 const example=(kind,observed=false,level=2)=>badge({kind,observed,level});
 function guide(){
  const list=items.reduce((a,x)=>(a[x.group]??=[]).push(x)&&a,{});
  const centerRows=items.filter(x=>centers.has(x.kind)).map(x=>'<li>'+example(x.kind,true)+'<span>'+esc(x.label)+'条件の出走が多い傾向。</span></li>').join('');
  return '<div class="factorCompare791"><h4>因子の見方</h4><div class="factorCompareGrid791"><div>'+example('long')+'<strong>好走傾向</strong><p>長距離での実績が相対的に良い馬が多い。</p></div><div>'+example('long',true)+'<strong>出走傾向</strong><p>長距離への出走が多い。好走しているとは限りません。</p></div></div></div>'+
   '<div class="factorGroups791">'+Object.entries(list).map(([g,a])=>'<section class="factorGroup791"><h4>'+esc(g)+'</h4><ul>'+a.map(x=>'<li>'+example(x.kind)+'<span>'+esc(x.text)+'</span></li>').join('')+'</ul></section>').join('')+
   '<section class="factorGroup791 factorCenters791"><h4>「中心」は出走傾向</h4><p>該当条件の出走が全出走の半数以上で、好走因子の基準を満たすものがない場合の参考表示です。</p><ul>'+centerRows+'</ul></section></div>'+
   '<div class="factorLegend791"><p>'+example('long',false,1)+' <strong>※ 少数参考</strong>：評価材料が少ない因子。通常は4頭・8走以上、少数参考は2頭・4走以上（勝負根性には別の必要走数）。種牡馬自身の参考実績は少数扱いです。成長持続は片方でも少数参考なら※を表示します。</p><p>主に産駒成績から判定し、足りない場合は母父としての実績や種牡馬自身の競走成績を参照します。バッジがないことは不得意とは限りません。血統特性は予想の参考であり、個々の出走馬の適性を保証するものではありません。</p></div>';
 }
 return {items,centers,label,badge,guide,displayBadges};
})();
function initFactor791(){const el=$('factorGuideBody791');if(el)el.innerHTML=Factor791.guide()}
