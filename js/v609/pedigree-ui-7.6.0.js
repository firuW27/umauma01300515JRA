/* One newspaper row per horse; scroll region owns BOTH sticky axes. */
function drawPedigree740(rows,r){
 const root=$('bloodBody609'),old=root.querySelector?.('.bloodScroll740'),sx=old?.scrollLeft||0,sy=old?.scrollTop||0,open=$('bloodDetail740')?.open||false,selected=$('bloodHorse740')?.value;
 if(!rows.length){root.innerHTML='<p>出馬表を取り込むと表示します。</p>';return}
 const ordered=rows.slice().sort((a,b)=>+a.number-+b.number),all=currentFactors740(ordered,r);
 ensureStallion760();
 const local=localStallion760(r),lc=Pedigree750.local(r.date,entryArchive621),prof=ordered.map((h,i)=>profilesFor760(horses.find(x=>+x.number===+h.number)||h,all[i],r,lc,local));
 const pt=v=>v===null||v===undefined?'—':(v>=0?'+':'')+(100*v).toFixed(1)+'pt';
 const cell=(p,b,conflict,profile,role)=>{
  const z=b.current,known=b.all.n>0;
  const hint=conflict?'照合要確認':!p?'未取得':z.score!==null?'今回条件 '+pt(z.score)+'／'+z.n+'走':known?'今回条件の材料不足':'当時の評価材料なし';
  const tags=conflict||!p?'':role===0||role===1?factorTags760(profile,role):'';
  return '<td><span class="bloodParent740">'+esc(p||'未取得')+'</span>'+tags+'<span class="bloodFactor740'+(z.score!==null&&z.score>=.04?' bloodPositive740':z.score!==null&&z.score<=-.04?' bloodCaution740':'')+'">'+esc(hint)+'</span></td>'
 };
 root.innerHTML='<p class="bloodGuide740">父・母父の色付きバッジは収録済み産駒実績の参考傾向です。複数の好走条件は併記し、「中心」は出走の多い条件を表します。<span id="stallionLoad760">'+(stallionData760?'（2026年末までの参考情報）':'（読み込み中）')+'</span></p><div class="bloodScroll740" tabindex="0" role="region" aria-label="出走馬の血統一覧。横・縦にスクロールできます"><table class="bloodTable740"><colgroup><col class="bNum740"><col class="bName740"><col class="bParent740"><col class="bParent740"><col class="bParent740"></colgroup><thead><tr><th scope="col" class="bPin0740">馬番</th><th scope="col" class="bPin1740">馬名</th><th scope="col">父・特性</th><th scope="col">母・特性</th><th scope="col">母父・特性</th></tr></thead><tbody>'+ordered.map((h,i)=>{
  const d=all[i],a=prof[i],p=a.p||{};
  return '<tr><td class="bPin0740"><span class="gate-bib '+(JRA_FRAME_CLASS[+h.gate]||'frame-none')+'">'+esc(h.number)+'</span></td><th scope="row" class="bPin1740">'+esc(h.name)+'</th>'+['sire609','dam609','damsire609'].map((k,j)=>cell(p[k],d.blood[j],a.conflict,j===0?a.profiles[0]:j===2?a.profiles[1]:null,j===0?0:j===2?1:2)).join('')+'</tr>'
 }).join('')+'</tbody></table></div><p class="hint bloodGuide740">※付きは少数参考。「中心」は好走傾向とは別。短距離〜1400m、マイル〜1800m、中距離〜2200m、長距離2201m〜。瞬発力参考＝上がり3F、粘り＝前方位置の維持。心身の資質を断定するものではありません。今回条件は対象日より前のデータでの分析（＋/−は勝率ではありません）。</p><details id="bloodDetail740" class="fold57"><summary>血統因子の詳細・根拠</summary><label for="bloodHorse740">確認する馬</label> <select id="bloodHorse740">'+ordered.map(h=>'<option value="'+esc(h.number)+'">'+esc(h.number+' '+h.name)+'</option>').join('')+'</select><div id="bloodFactors740"></div></details>';
 const view=root.querySelector('.bloodScroll740');view.scrollLeft=sx;view.scrollTop=sy;
 const ddl=$('bloodHorse740'),fold=$('bloodDetail740');if(ordered.some(h=>String(h.number)===selected))ddl.value=selected;fold.open=open;
 function detail(){
  if(!fold.open)return;
  const i=Math.max(0,ordered.findIndex(h=>String(h.number)===ddl.value)),d=all[i],a0=prof[i],p=a0.p||{},names=['父','母','母父'],labels=['sire609','dam609','damsire609'];
  const factor=(t,s,field='score',subN='n',subH='horses')=>[t,s[subH],s[subN],s[field]===null?'評価材料不足':pt(s[field]),s[field]===null?'—':s[field]>=.04?'良好傾向':s[field]<=-.04?'慎重評価':'平均付近'];
  $('bloodFactors740').innerHTML=officialBlood760(ordered[i],rows)+(a0.conflict?'<p class="warning">血統の照合に不一致があり、評価対象外としています。</p>':'')+(!a0.conflict?pairDetail760(a0.ids,local):'')+d.blood.map((b,j)=>{
   const a=b.all;
   return '<section class="bloodEvidence740"><h4>'+names[j]+'　'+esc(p[labels[j]]||'未取得')+'</h4>'+(!a0.conflict&&j!==1?stallionProfileDetails760(a0.profiles[j===0?0:1],j===0?0:1):'')+'<p>予想時点の他馬 '+a.horses+'頭・'+a.n+'走'+(a.n?'（1着 '+a.wins+'回、3着内 '+a.places+'回）':'')+'</p>'+grid57(['因子','他馬','走数','相対成績','傾向'],[
    factor('総合',a),...b.conditions.filter(x=>x.label).map(x=>factor('今回：'+x.label,x.stat)),
    factor('上がり3F相対順位',a,'ag','agN','agH'),factor('最終コーナーからの順位上昇',a,'gain','gainN','gainH'),
    ...b.detail.filter(([,z])=>z.n>0).map(([t,z])=>factor(t,z))
   ])+'</section>'
  }).join('')+'<p class="hint">対象は内蔵の平地重賞・L・OPの過去成績。父・母・母父のデータから確定した遺伝能力を示すものではありません。母馬は他の産駒実績のみ集計し、母自身の成績は混ぜません。予想時点の因子集計からは現在の出走馬を全頭除外します。参考DBには収録済み全馬の実績が含まれます。上がり・順位上昇は取得できた成績だけを使用します。</p>'
 }
 ddl.onchange=detail;fold.addEventListener('toggle',detail);if(open)detail()
}
