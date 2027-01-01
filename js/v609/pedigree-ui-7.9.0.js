/* One newspaper row per horse; a single normalized-name lookup for both stallion columns. */
function bloodTable790(ordered,profiles){
 const stallion=(name,profile)=>'<td class="bloodSire770"><span class="bloodParent740 bloodSireName790">'+esc(name||'—')+'</span>'+factorTags760(profile,0)+'</td>';
 return '<div class="bloodScroll740" tabindex="0" role="region" aria-label="出走馬の血統一覧。横・縦にスクロールできます"><table class="bloodTable740"><colgroup><col class="bNum740"><col class="bName740"><col class="bSire770"><col class="bDam770"><col class="bSire770"></colgroup><thead><tr><th scope="col" class="bPin0740">馬番</th><th scope="col" class="bPin1740">馬名</th><th scope="col">父・特性</th><th scope="col">母</th><th scope="col">母父・特性</th></tr></thead><tbody>'+ordered.map((h,i)=>{
  const a=profiles[i],p=a.p;
  return '<tr><td class="bPin0740"><span class="gate-bib '+(JRA_FRAME_CLASS[+h.gate]||'frame-none')+'">'+esc(h.number)+'</span></td><th scope="row" class="bPin1740 bloodHorse790">'+esc(h.name)+'</th>'+stallion(p.sire609,a.profiles[0])+'<td class="bloodDam770"><span class="bloodParent740 bloodDamName790">'+esc(p.dam609||'—')+'</span></td>'+stallion(p.damsire609,a.profiles[1])+'</tr>'
 }).join('')+'</tbody></table></div>'
}
function drawPedigree740(rows,r){
 const root=$('bloodBody609'),old=root.querySelector?.('.bloodScroll740'),sx=old?.scrollLeft||0,sy=old?.scrollTop||0,open=$('bloodDetail740')?.open||false,selected=$('bloodHorse740')?.value;
 if(!rows.length){root.innerHTML='<p>出馬表を取り込むと表示します。</p>';return}
 const ordered=rows.slice().sort((a,b)=>+a.number-+b.number);
 ensureStallion760();
 // No model evaluation or horse-specific flags are needed to draw reference badges.
 const lc=Pedigree750.local(r.date,entryArchive621),resolve=stallionResolver770();
 const prof=ordered.map(h=>profilesFor770(horses.find(x=>+x.number===+h.number)||h,r,lc,resolve));
 if(prof.some(a=>!a.p.sire609||!a.p.dam609||!a.p.damsire609)){const cat=Pedigree790.catalog(r.date,entryArchive621);prof.forEach((a,i)=>{const k=Pedigree790.id(ordered[i],r.date),q=cat.map.get(k);if(q&&!cat.conflict.has(k)&&Pedigree790.consistent(a.p,q)){for(const f of ['sire609','dam609','damsire609'])if(!a.p[f])a.p[f]=q[f]||'';const v=[resolve(a.p.sire609),resolve(a.p.damsire609)];a.ids=v.map(x=>x.id);a.profiles=v.map(x=>x.profile)}})}
 root.innerHTML='<p class="bloodGuide740">父・母父の色付き特性から、出走馬が今回の条件で発揮しそうな傾向を読み取れます。<span id="stallionLoad760">'+(stallionData760?'':stallionError760?'（血統データを読み込めません）':'（読み込み中）')+'</span></p>'+bloodTable790(ordered,prof)+'<p class="hint bloodGuide740">血統は予想の参考であり、個々の馬の適性を保証しません。※は少数参考。「中心」は出走傾向。バッジがないことは不得意とは限りません。瞬発力参考＝上がり3F、根性＝前方位置の維持を指標化した参考傾向です。</p><details id="bloodDetail740" class="fold57"><summary>種牡馬の条件別成績を見る</summary><label for="bloodHorse740">確認する馬</label> <select id="bloodHorse740">'+ordered.map(h=>'<option value="'+esc(h.number)+'">'+esc(h.number+' '+h.name)+'</option>').join('')+'</select><div id="bloodFactors740"></div></details>';
 const view=root.querySelector('.bloodScroll740');view.scrollLeft=sx;view.scrollTop=sy;
 const ddl=$('bloodHorse740'),fold=$('bloodDetail740');if(ordered.some(h=>String(h.number)===selected))ddl.value=selected;fold.open=open;
 function detail(){
  if(!fold.open)return;
  const i=Math.max(0,ordered.findIndex(h=>String(h.number)===ddl.value)),a=prof[i],p=a.p;
  const out=a.profiles.map((profile,j)=>{
   const name=j?p.damsire609:p.sire609;if(!name)return '';
   const t=tagsFor760(profile,j),labels=['父','母父'];
   const role=profile&&t.p===profile.sire?'産駒成績':profile&&t.p===profile.damsire?'母父実績':profile&&t.p===profile.own?'自身の競走成績（参考）':'';
   return '<section class="bloodEvidence740"><h4>'+labels[j]+'　'+esc(name)+'</h4>'+factorTags760(profile,j)+(role?'<p>'+role+'</p>':'')+stallionProfileTable760(t.p,true)+'</section>'
  }).join('');
  $('bloodFactors740').innerHTML=(out||'<p>—</p>')+pairDetail770(a.ids)
 }
 ddl.onchange=detail;fold.addEventListener('toggle',detail);if(open)detail()
}
