// Read-only personal race archive. No prediction recalculation, current-race
// mutation, or imported official-history records in this collection.
let entryArchive621=[],activeEntry621=null;
let raceList621=[],selectedRace621='',selectedPrediction621='',selectedEntry621='',archiveView621='prediction';
let archiveCache621=null;
const source621={pdf:'出馬表PDFから登録',clipboard:'テキストから登録',legacy:'旧版で保存されていた出走馬データ'};
function raceArchiveKey621(r){
 if(!r||!knownRaceDate(r.date)||!String(r.name||'').trim()||!String(r.course||'').trim())return '';
 const n=Number(r.raceNumber);
 return Number.isInteger(n)&&n>=1&&n<=12?game515.key(r):'旧記録|'+raceKey(r);
}
function fullRace621(r){return !!(raceArchiveKey621(r)&&key163(r)&&Number.isInteger(Number(r.raceNumber))&&Number(r.raceNumber)>=1&&Number(r.raceNumber)<=12&&Number(r.distance)>0&&String(r.surface||'').trim())}
function validField621(field){
 return Array.isArray(field)&&field.length>0&&field.length<=18&&field.every(h=>h&&typeof h.name==='string'&&h.name.trim()&&Number.isInteger(+h.number)&&+h.number>=1&&+h.number<=18&&(!('pastRuns'in h)||Array.isArray(h.pastRuns))&&(!('entryPastRuns'in h)||Array.isArray(h.entryPastRuns)))&&new Set(field.map(h=>+h.number)).size===field.length;
}
function checkEntries621(d){
 const a=d.entryArchive621;
 if(a===undefined){if(d.dataSchemaVersion>=11)throw Error('登録レース履歴がありません。完全なJSONバックアップを確認してください。');return}
 if(!Array.isArray(a)||a.some(x=>!x||typeof x.id!=='string'||!x.id||!fullRace621(x.race)||!Object.hasOwn(source621,x.source)||!Number.isFinite(Date.parse(x.registeredAt))||!validField621(x.horses))||new Set(a.map(x=>x.id)).size!==a.length)throw Error('登録レースの出馬表履歴に不備があります。');
 const ids=new Map(a.map(x=>[x.id,x]));
 if(d.activeEntry621!=null&&(!ids.has(d.activeEntry621)||raceArchiveKey621(ids.get(d.activeEntry621).race)!==raceArchiveKey621(d.race)))throw Error('現在の出馬表と登録レース履歴が一致しません。');
 for(const h of d.history||[])if(h.entryArchiveId621!=null&&(!ids.has(h.entryArchiveId621)||raceArchiveKey621(ids.get(h.entryArchiveId621).race)!==raceArchiveKey621(h.race)))throw Error('固定予想と出馬表履歴の参照に不備があります。');
}
function addEntry621(r,field,source,stamp){
 if(!fullRace621(r)||!validField621(field))throw Error('出馬表の開催日・競馬場・レース番号・出走馬を確認してください。');
 let id='entry-'+uid();while(entryArchive621.some(x=>x.id===id))id+='-1';
 const e={id,race:structuredClone(r),source:Object.hasOwn(source621,source)?source:'clipboard',registeredAt:stamp||new Date().toISOString(),horses:structuredClone(source==='pdf'?field.map(h=>({...h,entryPastRuns:Array.isArray(h.entryPastRuns)?h.entryPastRuns:(h.pastRuns||[])})):field)};
 entryArchive621=[...entryArchive621,e];activeEntry621=id;return e;
}
function restoreEntries621(d){
 entryArchive621=structuredClone(d.entryArchive621||[]);activeEntry621=d.activeEntry621??null;archiveCache621=null;selectedRace621=selectedPrediction621=selectedEntry621='';
 // Legacy backups retained only the currently open field, not every import.
 // Preserve that field once, explicitly labeled as a legacy saved record.
 if(d.entryArchive621===undefined&&fullRace621(d.race)&&validField621(d.horses)){
  const meta=d.entryRaceInfo&&raceArchiveKey621(d.entryRaceInfo)===raceArchiveKey621(d.race)?d.entryRaceInfo:{};
  addEntry621({...d.race,postTime:meta.postTime||''},d.horses,'legacy',Number.isFinite(Date.parse(d.savedAt))?d.savedAt:new Date().toISOString());
 }
}
function entryLink621(r){return entryArchive621.find(e=>e.id===activeEntry621&&raceArchiveKey621(e.race)===raceArchiveKey621(r))?.id??null}
function latestEntry621(r){
 const k=raceArchiveKey621(r);if(!k)return null;
 return entryArchive621.filter(e=>raceArchiveKey621(e.race)===k).sort((a,b)=>String(b.registeredAt).localeCompare(String(a.registeredAt))||entryArchive621.indexOf(b)-entryArchive621.indexOf(a))[0]||null;
}
function compatibleField621(field,results){
 return validField621(field)&&(results||[]).every(r=>field.some(h=>+h.number===+r.number&&norm(h.name)===norm(r.name)));
}
function archivedRaces621(entries=entryArchive621,predictions=history,results=raceResults,drafts=resultDrafts163){
 const found=new Map();
 function group(r){const key=raceArchiveKey621(r);if(!key)return null;if(!found.has(key))found.set(key,{key,race:r,entries:[],predictions:[],result:null,draft:null});return found.get(key)}
 for(const a of entries){const g=group(a.race);if(g)g.entries.push(a)}
 for(const h of predictions){const g=group(h.race);if(g)g.predictions.push(h)}
 for(const r of results){const g=group(r.race);if(g&&(!g.result||String(r.updatedAt||r.recordedAt)>=String(g.result.updatedAt||g.result.recordedAt)))g.result=r}
 for(const d of drafts){const g=group(d.race);if(g)g.draft=d}
 for(const g of found.values()){
  g.entries.reverse().sort((a,b)=>String(b.registeredAt).localeCompare(String(a.registeredAt)));
  g.predictions.reverse().sort((a,b)=>String(b.recordedAt).localeCompare(String(a.recordedAt)));
  g.race=g.result?.race||g.predictions[0]?.race||g.entries[0]?.race||g.draft?.race||g.race;
 }
 return [...found.values()].sort((a,b)=>String(b.race.date).localeCompare(String(a.race.date))||String(a.race.course).localeCompare(String(b.race.course),'ja')||(+b.race.raceNumber||0)-(+a.race.raceNumber||0));
}
function archiveIndex621(){
 const refs=[entryArchive621,history,raceResults,resultDrafts163],sizes=refs.map(a=>a.length);
 if(!archiveCache621||refs.some((a,i)=>a!==archiveCache621.refs[i]||sizes[i]!==archiveCache621.sizes[i]))archiveCache621={refs,sizes,rows:archivedRaces621(...refs)};
 return archiveCache621.rows;
}
const mark621=m=>['◎','○','▲','△'].includes(m)?'<span class="archiveMark621 mark'+['◎','○','▲','△'].indexOf(m)+'621">'+esc(m)+'</span>':'<span class="archiveNone621">−</span>';
function showVal621(v){return v===null||v===undefined||v===''?'—':esc(v)}
function num621(v,unit='',digits=1){return v===null||v===undefined||v===''||!Number.isFinite(Number(v))?'—':esc(Number(v).toFixed(digits)+unit)}
function yen621(n){return Number.isFinite(Number(n))?Number(n).toLocaleString('ja-JP')+'円':'—'}
function raceLabel621(r){return [r.date,r.course,r.raceNumber?r.raceNumber+'R':'',r.name,r.grade].filter(Boolean).join('　')}
function bib621(h){return '<span class="horse-number-bib '+(JRA_FRAME_CLASS[+h.gate]||'frame-none')+'">'+showVal621(h.number)+'</span>'}
function archiveTable621(caption,head,rows,sticky=false){
 return '<div class="archiveTable621'+(sticky?' archiveSticky621':'')+'" tabindex="0" role="region" aria-label="'+esc(caption)+'"><table><caption class="archiveSr621">'+esc(caption)+'</caption><thead><tr>'+head.map((t,i)=>'<th scope="col"'+(sticky&&i<2?' class="archivePin'+i+'621"':'')+'>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>'<td'+(sticky&&i<2?' class="archivePin'+i+'621"':'')+'>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function archivedRuns621(h,r){
 const source=Array.isArray(h.entryPastRuns)?h.entryPastRuns:(Array.isArray(h.pastRuns)?h.pastRuns:[]);
 // Use only data actually stored at that point; do not backfill from today's archive.
 return source.slice(0,4).filter(x=>x&&(!x.date||knownRaceDate(x.date)&&x.date<r.date));
}
function entryTable621(field,r){
 return archiveTable621('出馬表の保存データ',['馬番','馬名','性齢','騎手','斤量','前走レース','着順','父','母','母父'],[...field].sort((a,b)=>+a.number-+b.number).map(h=>{
  const runs=archivedRuns621(h,r),last=Array.isArray(h.entryPastRuns)?runs.find(x=>+x.entrySlot===1):runs[0];
  return [bib621(h),showVal621(h.name),showVal621([h.sex,h.age].filter(x=>x!==null&&x!==undefined&&x!=='').join('')),showVal621(h.jockey),num621(h.weight),showVal621(last?.raceName||last?.name),last?showVal621(+last.rank>0?last.rank+'着':last.status):'—',showVal621(h.sire609),showVal621(h.dam609),showVal621(h.damsire609)];
 }),true);
}
function predictionTable621(h,rec){
 const rank=(p)=>{const v=rec?.results?.find(r=>+r.number===+p.number&&norm(r.name)===norm(p.name));return v?showVal621(+v.rank>0?v.rank+'着':v.status):'—'};
 return archiveTable621('固定保存時の全頭予想',['馬番','馬名','あなた','A','B','C','D','勝率','複勝圏内率','能力','実着順'],[...h.predictions].sort((a,b)=>+a.number-+b.number).map(p=>[bib621(p),showVal621(p.name),mark621(p.userMark),...panelists.map(([k])=>p.expertMarks?.[k]!=null||h.fourParty?.experts?.[k]?mark621(p.expertMarks?.[k]||h.fourParty?.experts?.[k]?.marks?.[p.number]):'—'),num621(p.win,'%'),num621(p.place,'%'),num621(p.abilityScore),rank(p)]),true);
}
function archivePayout621(h,rec){
 if(!h?.game)return '<p class="archiveEmpty621">この固定予想には架空馬券の保存記録がありません。</p>';
 const chosen=game515.latest().get(game515.key(h.race)),adopted=chosen?.id===h.id;
 const settled=rec?game515.settle(h,rec):null;
 const stats=settled?game515.totals([{h,s:settled.scores}]):[];
 const intro=adopted?(game515.official(h)?'年間対決に採用された予想':'参考対決の採用予想'):'この保存回の参考収支（年間ランキングには加算されません）';
 let html='<p class="archiveMeta621">'+esc(intro)+'</p>';
 html+=stats.length?archiveTable621('このレースの架空馬券収支',['順位','予想家','購入額','払戻','返還','収支','回収率'],stats.map(x=>[showVal621(x.rank+'位'),x.id==='user'?'<b>あなた</b>':esc(x.name),yen621(x.cost),yen621(x.paid),yen621(x.refund),'<strong class="'+(x.net>0?'archivePlus621':x.net<0?'archiveMinus621':'')+'">'+yen621(x.net)+'</strong>',num621(x.rate,'%')])):'<p class="archiveEmpty621">'+(rec?'登録結果と買い目を照合できないため未精算です。':'レース結果の登録後に収支を表示します。')+'</p>';
 const names=new Map(h.predictions.map(p=>[String(p.number),p.name]));
 for(const [id,name] of game515.players){
  const tickets=h.game.slips?.[id]||[],paid=settled?.scores?.[id]?.settled;
  html+='<details class="archiveFold621"><summary>'+esc(id==='user'?'あなたの買い目':name+'の買い目')+'（'+tickets.length+'点）</summary>'+archiveTable621(name+'の保存買い目',['券種','組み合わせ','購入額','払戻・返還'],tickets.map((t,i)=>{
   const ns=t.combination.split('-'),label=game515.labels[game515.kinds.indexOf(t.kind)];
   return [showVal621(label),esc(ns.map(n=>n+' '+(names.get(n)||'')).join(t.kind==='trifecta'?' → ':' − ')),yen621(t.amount),paid?yen621(paid[i].refund||paid[i].paid):'—'];
  }))+'</details>';
 }
 return html;
}
function chosenArchive621(){return raceList621.find(x=>x.key===selectedRace621)}
function chosenPrediction621(g){return g?.predictions.find(h=>String(h.id)===selectedPrediction621)||null}
function initialPrediction621(g){
 const h=g.predictions.find(h=>h.id===game515.latest().get(game515.key(g.race))?.id)||g.predictions[0];
 return h?String(h.id):'';
}
function chooseEntryDefault621(g){
 const h=chosenPrediction621(g);
 selectedEntry621=h?.entryArchiveId621&&g.entries.some(x=>x.id===h.entryArchiveId621)?h.entryArchiveId621:h?'fixed':g.entries[0]?.id||'partial';
}
function entryView621(g,h){
 const sources=g.entries.map(e=>[e.id,source621[e.source]+'　'+stamp163(e.registeredAt)]);
 if(h)sources.unshift(['fixed','この固定予想の出走馬情報']);
 if(!sources.length&&(g.result?.field?.length||g.result?.results?.length))sources.push(['partial','結果に記録された出走馬情報']);
 if(!sources.length&&g.draft?.field?.length)sources.push(['draft','結果下書きの出走馬情報']);
 if(!sources.some(([k])=>k===selectedEntry621))selectedEntry621=sources[0]?.[0]||'';
 if(!sources.length)return '<p class="archiveEmpty621">このレースの出馬表データは残っていません。旧版で保存されなかった情報は復元できません。</p>';
 const e=g.entries.find(x=>x.id===selectedEntry621),field=e?.horses||(selectedEntry621==='fixed'?h?.predictions:selectedEntry621==='draft'?g.draft?.field:(g.result?.field?.length?g.result.field:g.result?.results))||[],r=e?.race||h?.race||g.race;
 const note=e?e.source==='legacy'?'旧版の保存中データです。PDFそのものではありません。':'登録時に取り込んだ内容を表示します。元のPDFファイル自体は保存していません。':selectedEntry621==='fixed'?'固定保存時点に残っている出走馬情報です。未収録の欄は「—」で表示します。':'結果登録・下書き時の出走馬情報です。出馬表の全項目が残っているとは限りません。';
 return '<label class="archiveLabel621">出馬表の記録<select id="archiveEntrySelect621">'+sources.map(([k,t])=>'<option value="'+esc(k)+'"'+(k===selectedEntry621?' selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label><p class="archiveMeta621">'+esc(note)+'<br>'+esc([raceLabel621(r),r.surface,r.distance?r.distance+'m':'',r.going?'馬場 '+r.going:'',r.postTime?'発走予定 '+r.postTime:''].filter(Boolean).join('　'))+'</p>'+entryTable621(field,r)+'<details class="archiveFold621"><summary>各馬の直近4走</summary><label class="archiveLabel621">馬を選択<select id="archiveHorse621">'+[...field].sort((a,b)=>+a.number-+b.number).map(x=>'<option value="'+esc(x.number)+'">'+esc(x.number+' '+x.name)+'</option>').join('')+'</select></label><div id="archiveRuns621"></div></details>';
}
function renderRuns621(g,h){
 const box=$('archiveRuns621'),sel=$('archiveHorse621');if(!box||!sel)return;
 const e=g.entries.find(x=>x.id===selectedEntry621),field=e?.horses||(selectedEntry621==='fixed'?h?.predictions:selectedEntry621==='draft'?g.draft?.field:(g.result?.field?.length?g.result.field:g.result?.results))||[];
 const p=field.find(x=>+x.number===+sel.value),runs=p?archivedRuns621(p,e?.race||h?.race||g.race):[];
 box.innerHTML=runs.length?archiveTable621(p.name+'の過去走',['開催日','レース名','競馬場','距離・馬場','着順','着差','走破タイム','通過順','上がり3F','騎手','斤量','馬体重'],runs.map(x=>[showVal621(x.date),showVal621(x.raceName||x.name),showVal621(x.course),showVal621([x.surface,x.distance?x.distance+'m':'',x.going].filter(Boolean).join(' ')),showVal621(+x.rank>0?x.rank+'着':x.status),showVal621(x.margin),showVal621(x.time),showVal621(x.pass),showVal621(x.agari),showVal621(x.jockey),showVal621(x.weight),showVal621(x.bodyWeight)])):'<p class="archiveEmpty621">この馬の過去走情報は保存されていません。</p>';
}
function archiveDetail621(){
 const g=chosenArchive621(),detail=$('archiveDetail621');
 detail.hidden=!g;if(!g){detail.innerHTML='';return}
 const h=chosenPrediction621(g),r=h?.race||g.race,rec=g.result;
 const chip=(label,yes,alt='未登録')=>'<span class="archiveStatus621'+(yes?' has621':'')+'">'+esc(label)+'：'+esc(yes?'登録済':alt)+'</span>';
 const adopted=game515.latest().get(game515.key(g.race));
 const versions=g.predictions.map(p=>'<option value="'+esc(String(p.id))+'"'+(String(p.id)===selectedPrediction621?' selected':'')+'>'+esc(stamp163(p.recordedAt)+(adopted?.id===p.id?'　（対決採用）':''))+'</option>').join('');
 const views=[['entry','📄 出馬表'],['prediction','🏇 当時の予想'],['result','📋 レース結果'],['money','🏆 馬券収支']];
 detail.innerHTML='<div class="archiveRace621"><div class="archiveMeta621">'+esc([r.date,r.course,r.raceNumber?r.raceNumber+'R':'',r.surface,r.distance?r.distance+'m':'',r.going?'馬場 '+r.going:''].filter(Boolean).join('　'))+'</div><h3>'+esc(r.name)+' <span>'+esc(r.grade||'')+'</span></h3><div class="archiveChips621">'+chip('出馬表',g.entries.length>0,h?'固定予想内に記録':(rec?.field?.length||rec?.results?.length)?'結果内に記録':'未登録')+chip('固定予想',g.predictions.length>0)+chip('結果',!!rec,g.draft?'下書きあり':'未登録')+'</div></div>'+
 (g.predictions.length?'<label class="archiveLabel621">確認する固定予想<select id="archiveVersion621">'+versions+'</select></label>':'')+
 '<div class="archiveModes621" role="group" aria-label="確認する情報">'+views.map(([k,t])=>'<button type="button" data-archive-view621="'+k+'" aria-pressed="'+(archiveView621===k)+'">'+esc(t)+'</button>').join('')+'</div>'+
 '<div id="archivePane621"></div>';
 const ver=$('archiveVersion621');if(ver)ver.onchange=()=>{selectedPrediction621=ver.value;chooseEntryDefault621(g);archiveDetail621()};
 for(const b of detail.querySelectorAll('[data-archive-view621]'))b.onclick=()=>{archiveView621=b.dataset.archiveView621;archivePane621(g,h);for(const other of detail.querySelectorAll('[data-archive-view621]'))other.setAttribute('aria-pressed',String(other===b));};
 archivePane621(g,h);
}
function archivePane621(g,h){
 const pane=$('archivePane621'),rec=g.result;
 if(archiveView621==='entry'){
  pane.innerHTML=entryView621(g,h);
  if($('archiveEntrySelect621'))$('archiveEntrySelect621').onchange=e=>{selectedEntry621=e.target.value;archivePane621(g,h)};
  if($('archiveHorse621')){$('archiveHorse621').onchange=()=>renderRuns621(g,h);renderRuns621(g,h)}
 }else if(archiveView621==='prediction'){
  pane.innerHTML=h?'<p class="archiveMeta621">固定保存時点の予想です。現在のAIで再計算していません。A〜Dは専門家の印、右端は登録された実着順です。</p>'+predictionTable621(h,rec):'<p class="archiveEmpty621">固定保存された予想はありません。出馬表だけを登録したレースも、この履歴で確認できます。</p>';
 }else if(archiveView621==='result'){
  const field=rec?.field?.length?rec.field:h?.predictions?.length?h.predictions:g.entries[0]?.horses||g.draft?.field||rec?.results||[];
  pane.innerHTML=(rec?board163({race:rec.race,rec,h,field}):'<p class="archiveEmpty621">'+(g.draft?'このレースは結果入力途中です。':'レース結果はまだ登録されていません。')+'</p>')+
  (key163(g.race)&&field.length?'<div class="actions"><button type="button" id="archiveEditResult621">'+(rec?'登録結果を修正':g.draft?'結果入力を再開':'このレースの結果を入力')+'</button></div>':'');
  if($('archiveEditResult621'))$('archiveEditResult621').onclick=()=>route163(g.race,true);
 }else pane.innerHTML=archivePayout621(h,rec);
}
function archiveFilters621(all){
 const fill=(id,values,first)=>{const el=$(id),old=el.value,values2=[['',first],...values.map(v=>[v,v])];const html=values2.map(([k,v])=>'<option value="'+esc(k)+'">'+esc(v)+'</option>').join('');if(el.innerHTML!==html){el.innerHTML=html;el.value=values.includes(old)?old:''}};
 fill('archiveYear621',[...new Set(all.map(g=>g.race.date.slice(0,4)))].sort().reverse(),'すべての年');
 fill('archiveCourse621',[...new Set(all.map(g=>g.race.course))].sort((a,b)=>a.localeCompare(b,'ja')),'すべての競馬場');
 fill('archiveGrade621',[...new Set(all.map(g=>g.race.grade).filter(Boolean))].sort((a,b)=>['GⅠ','GⅡ','GⅢ','L','OP'].indexOf(a)-['GⅠ','GⅡ','GⅢ','L','OP'].indexOf(b)),'すべての格');
}
function filterRaces621(all,y,c,grade,q){
 const needle=norm(q);
 return all.filter(g=>(!y||g.race.date.startsWith(y))&&(!c||g.race.course===c)&&(!grade||g.race.grade===grade)&&(!needle||norm([g.race.name,g.race.course,g.race.date,...g.entries.flatMap(e=>e.horses.map(h=>h.name)),...g.predictions.flatMap(p=>p.predictions.map(h=>h.name)),...(g.result?.results||[]).map(h=>h.name),...(g.result?.field||[]).map(h=>h.name)].join(' ')).includes(needle)));
}
function refreshRaceArchive621(all=archiveIndex621()){
 const panel=$('raceArchive621');if(!panel)return;
 $('archiveCount621').textContent=all.length+'レース';
 if(!panel.open)return;
 archiveFilters621(all);
 raceList621=filterRaces621(all,$('archiveYear621').value,$('archiveCourse621').value,$('archiveGrade621').value,$('archiveQuery621').value);
 const sel=$('archiveRaceSelect621'),old=selectedRace621;
 sel.innerHTML=raceList621.length?raceList621.map(g=>'<option value="'+esc(g.key)+'">'+esc(raceLabel621(g.race)+(g.result?'　結果済':g.predictions.length?'　予想済':'　出馬表等'))+'</option>').join(''):'<option value="">該当するレースはありません</option>';
 $('archiveFound621').textContent=raceList621.length+' / '+all.length+'レース';
 sel.disabled=!raceList621.length;
 selectedRace621=raceList621.some(g=>g.key===old)?old:raceList621[0]?.key||'';
 sel.value=selectedRace621;
 const g=chosenArchive621();
 if(g&&(selectedRace621!==old||g.predictions.length&&!g.predictions.some(h=>String(h.id)===selectedPrediction621)||!g.predictions.length&&selectedPrediction621)){selectedPrediction621=initialPrediction621(g);chooseEntryDefault621(g);archiveView621=g.predictions.length?'prediction':'entry'}
 archiveDetail621();
}
function initRaceArchive621(){
 const panel=$('raceArchive621');panel.addEventListener('toggle',()=>{if(panel.open&&appReady)refreshRaceArchive621()});
 for(const id of ['archiveYear621','archiveCourse621','archiveGrade621'])$(id).onchange=()=>refreshRaceArchive621();
 $('archiveQuery621').oninput=()=>refreshRaceArchive621();
 $('archiveRaceSelect621').onchange=e=>{selectedRace621=e.target.value;const g=chosenArchive621();if(!g)return;selectedPrediction621=initialPrediction621(g);chooseEntryDefault621(g);archiveView621=g.predictions.length?'prediction':'entry';archiveDetail621()};
}
