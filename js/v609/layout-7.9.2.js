// Responsive navigation shell. A single DOM and state are shared by all device layouts.
const views616=[
 ['predict','AI予想','M3 3h18v18H3z M7 15l3-4 3 3 4-6 M7 18h10'],
 ['duel','予想対決','M4 3l16 16 M20 3L4 19 M3 16l5 5 M16 21l5-5 M3 3v6 M3 3h6 M21 3v6 M21 3h-6'],
 ['result','結果・収支','M4 20V10h4v10 M10 20V4h4v16 M16 20V7h4v13 M2 20h20'],
 ['note','利用者ノート','M6 3h14v18H6z M3 7h6 M3 12h6 M3 17h6 M11 8h6 M11 12h6 M11 16h4'],
 ['calendar','JRA日程','M3 5h18v16H3z M7 2v6 M17 2v6 M3 10h18 M7 14h2 M11 14h2 M15 14h2 M7 17h2 M11 17h2'],
 ['more','設定・管理','M4 6h16 M4 12h16 M4 18h16']
];
let view616='predict',layout616='',mode616='auto',flowCollapsed617=true;
let mobileControls700=false,showFlow700=true,showNotes700=true,showGuide722=true,swapColumns791=false;
const swapKey791='grasim_android_column_swap791';
const mobileKey700='grasim_mobile_display700';
// Use one effective-device decision for layout, preferences and column exchange.
function androidDevice792(mode,touch,ua,platform=''){
 if(mode==='android')return true;
 if(mode!=='auto')return false;
 if(/Android/i.test(ua)||/^Android$/i.test(platform))return true;
 // Android browsers can mask their UA as desktop Linux when desktop site is enabled.
 // Do not mistake known Apple, Windows or ChromeOS devices for Android.
 return touch&&!/iPhone|iPod|iPad|Macintosh|Mac OS|Windows|CrOS/i.test(ua+' '+platform);
}
function mobileDevice700(mode,touch,ua,platform=''){
 return mode==='iphone'||androidDevice792(mode,touch,ua,platform)||mode==='auto'&&(/iPhone|iPod|iPad/i.test(ua)||touch&&/Macintosh|Mac OS/i.test(ua));
}
function noteHidden700(){return mobileControls700&&!showNotes700}
function applyMobilePrefs700(){
 const flowOff=mobileControls700&&!showFlow700,noteOff=noteHidden700(),guideOff=mobileControls700&&!showGuide722;
 Object.assign(document.body.dataset,{mobilePrefs700:mobileControls700?'on':'off',flow700:flowOff?'off':'on',notes700:noteOff?'off':'on',guide722:guideOff?'off':'on'});
 $('mobileSettings700').hidden=!mobileControls700;
 $('mobileGuide700').hidden=!mobileControls700;
 $('showFlow700').checked=showFlow700;
 $('showGuide722').checked=showGuide722;
 $('guide59').hidden=guideOff;
 const two=layout616==='wide'&&flowOff&&guideOff;
 document.body.dataset.columns730=layout616==='wide'?(two?'2':'3'):'1';
 $('side59').hidden=two;applyColumnSwap791(two);paneAccess750();
 $('layoutState605').textContent=layout616==='wide'?(flowOff&&guideOff?'2カラム':'3カラム'):'タブ表示';
 $('showNotes700').checked=showNotes700;
 $('flowStatus608').hidden=flowOff;
 for(const id of ['userNotes604','noteTop604','noteGuide604','noteResultJump604','noteShortcut700'])$(id).hidden=noteOff;
 for(const b of document.querySelectorAll('#tabBar616 button'))if(b.dataset.view616==='note')b.hidden=noteOff;
 // A hidden tab must never remain selected.
 if(layout616==='phone'&&view616==='note'&&noteOff)selectView616('more',true);
}
function saveMobilePrefs700(){
 showFlow700=$('showFlow700').checked;
 showGuide722=$('showGuide722').checked;
 showNotes700=$('showNotes700').checked;
 try{localStorage.setItem(mobileKey700,JSON.stringify({flow:showFlow700,note:showNotes700,guide:showGuide722}))}catch{}
 applyMobilePrefs700();measureTabBar712();step608();requestAnimationFrame(()=>{sizeHorseRanking();measureRight617()});
}
function applyColumnSwap791(two){
 const available=two&&document.body.dataset.android712==='yes'&&layout616==='wide';
 const active=available&&swapColumns791,ds=document.body.dataset;
 ds.swapColumns791=active?'on':'off';
 const settings=$('swapColumnsRow791'),button=$('swapColumnsBtn791');
 settings.hidden=!available;button.disabled=!available;button.setAttribute('aria-pressed',String(active));
 $('swapColumnsState791').textContent=active?'左：参考情報　右：予想・記録':'左：予想・記録　右：参考情報';
 const center=$('central59'),analysis=$('analysis605');
 // Maintain keyboard/read order with the actual visible position without recreating any pane.
 const siblings=[...center.parentElement.children],reversed=siblings.indexOf(analysis)<siblings.indexOf(center);
 if(active!==reversed){const a=center.scrollTop,b=analysis.scrollTop;if(active)center.before(analysis);else analysis.before(center);center.scrollTop=a;analysis.scrollTop=b;}
 center.querySelector('.columnHead616').textContent=two?(active?'右カラム':'左カラム'):'中央カラム';
 analysis.querySelector('.columnHead616').textContent=active?'左カラム':'右カラム';
 const title=layout616==='wide'?(two?(active?'右カラムのショートカット':'左カラムのショートカット'):'中央カラムのショートカット'):'各機能のショートカット';
 $('navTitle610').textContent=title;$('nav605').setAttribute('aria-label',title);
}
function toggleColumnSwap791(){
 if(document.body.dataset.columns730!=='2'||document.body.dataset.android712!=='yes'||layout616!=='wide')return;
 swapColumns791=!swapColumns791;
 try{localStorage.setItem(swapKey791,swapColumns791?'on':'off')}catch{}
 applyMobilePrefs700();$('swapColumnsBtn791').focus({preventScroll:true});
 requestAnimationFrame(()=>{sizeHorseRanking();measureRight617()});
}
const panes750=['side59','central59','analysis605'];
function paneAccess750(){
 for(const id of panes750){const el=$(id);el.tabIndex=layout616==='wide'&&!el.hidden?0:-1;el.setAttribute('aria-label',(el.querySelector('.columnHead616')?.textContent||'')+'：'+({side59:'操作案内',central59:'予想・記録',analysis605:'参考情報'})[id])}
 $('railRest616').tabIndex=-1;
 $('central59').setAttribute('role','region');
}
function scrollTarget750(box){
 if(layout616==='wide'){
  const pane=panes750.map($).find(x=>x?.contains(box));
  if(pane&&typeof pane.getBoundingClientRect==='function'&&typeof pane.scrollTo==='function'){
   const top=box===pane?0:pane.scrollTop+box.getBoundingClientRect().top-pane.getBoundingClientRect().top-8;
   pane.scrollTo({top:Math.max(0,top),behavior:'instant'});return
  }
 }
 box.scrollIntoView({block:'start'});
}
function top700(){
 if(layout616==='phone')selectView616('predict');
 const header=$('pageTop511');header.tabIndex=-1;header.focus({preventScroll:true});
 for(const id of panes750)$(id).scrollTop=0;
 $('railRest616').scrollTop=0;
 window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
}

function applyFlow617(){
 const available=layout616==='phone',collapsed=available&&flowCollapsed617;
 const button=$('flowToggle617'),body=$('flowBody617');
 button.hidden=!available;
 button.setAttribute('aria-expanded',String(!collapsed));
 button.setAttribute('aria-label',collapsed?'次にすることを開く':'次にすることを閉じる');
 button.textContent=collapsed?'開く ＋':'閉じる −';
 body.hidden=collapsed;
 $('flowStatus608').dataset.collapsed617=String(collapsed);
}
function measureRight617(){/* The right pane now has its own native scrollport. */}

function classify616(mode,w,land,touch,ua,platform=''){
 const apple=/iPhone|iPod/i.test(ua),android=androidDevice792(mode,touch,ua,platform),appleTablet=mode==='auto'&&(/iPad/i.test(ua)||touch&&/Macintosh|Mac OS/i.test(ua));
 if(mode==='iphone'||mode==='auto'&&apple)return 'phone';
 if(android||appleTablet)return land&&w>=800?'wide':'phone';
 return w>=(mode==='pc'?800:1000)?'wide':'phone';
}
function markViews616(el,views){if(el)el.dataset.views616=views}
function selectView616(view,scroll=false){
 if(!views616.some(v=>v[0]===view))return;
 if(view==='note'&&noteHidden700())view='more';
 view616=view;document.body.dataset.tab616=view;applyFlow617();
 document.querySelectorAll('[data-views616]').forEach(el=>el.classList.toggle('viewOff616',!el.dataset.views616.split(' ').includes(view)));
 document.querySelectorAll('#tabBar616 button').forEach(b=>{
  const active=b.dataset.view616===view;b.classList.toggle('selected616',active);
  if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
 });
 if(layout616==='phone'){
  if(view==='note')$('userNotes604').open=true;
  if(view==='result')$('resultEntryPanel').open=true;
  if(view==='calendar')$('cal156').open=true;
  if(view==='more')$('backupPanel610').open=true;
  if(scroll)window.scrollTo({top:0,behavior:'instant'});
  requestAnimationFrame(sizeHorseRanking);
 }
}
function revealView616(box){
 if(layout616!=='phone')return;
 const tagged=box.closest('[data-views616]');
 if(!tagged)return;
 const choices=tagged.dataset.views616.split(' ');
 const explicit={predictionPanel:'predict',work605:'result',central59:'predict',side59:'more',analysis605:'calendar'};
 const view=explicit[box.id]||(choices.includes(view616)?view616:choices[0]);
 selectView616(view);
}
// The shortcut list follows the actual central-column reading order after layout moves.
function syncShortcutOrder712(){
 const nav=$('nav605'),center=$('central59'),order=new Map();
 const visit=el=>{if(el.id)order.set(el.id,order.size);for(const child of el.children)visit(child)};
 visit(center);
 const links=[...nav.querySelectorAll('a[data-jump605]')];
 const index=a=>order.get(a.getAttribute('data-jump605'))??Number.MAX_SAFE_INTEGER;
 const sorted=links.slice().sort((a,b)=>index(a)-index(b));
 if(sorted.some((a,i)=>a!==links[i]))nav.append(...sorted);
}
function measureTabBar712(){
 const bar=$('tabBar616');
 if(layout616==='phone'&&bar?.offsetHeight>0)document.body.style.setProperty('--tabBarBlock712',(bar.offsetHeight+10)+'px');
}
// Keep the compact preference independently for desktop and Android landscape.
let headerMode760='',headerClosed760=false;
function applyHeader760(){
 const header=$('pageTop511'),toggle=$('headerToggle760'),controls=$('headerControls617');
 const wide=layout616==='wide',mode=wide?(document.body.dataset.android712==='yes'?'android':'pc'):'phone';
 if(mode!==headerMode760){
  headerMode760=mode;headerClosed760=mode==='android';
  if(wide)try{const v=localStorage.getItem('grasim_header760_'+mode);if(v==='closed'||v==='open')headerClosed760=v==='closed'}catch{}
 }
 const closed=wide&&headerClosed760;
 header.dataset.compact760=closed?'yes':'no';controls.hidden=closed;toggle.hidden=!wide;
 toggle.textContent=closed?'＋':'−';
 toggle.setAttribute('aria-expanded',String(!closed));
 toggle.setAttribute('aria-label',closed?'トップバナーを展開する':'トップバナーを折りたたむ');
 toggle.setAttribute('title',closed?'表示設定を開く':'表示設定を閉じる');
}
function toggleHeader760(){
 if(layout616!=='wide')return;
 headerClosed760=!headerClosed760;
 try{localStorage.setItem('grasim_header760_'+headerMode760,headerClosed760?'closed':'open')}catch{}
 applyHeader760();requestAnimationFrame(()=>{sizeHorseRanking();measureTabBar712()});
}
function rearrange616(){
 const touch=matchMedia('(pointer: coarse)').matches,ua=navigator.userAgent,platform=navigator.userAgentData?.platform||'';
 const kind=classify616(mode616,innerWidth,matchMedia('(orientation: landscape)').matches,touch,ua,platform);
 mobileControls700=mobileDevice700(mode616,touch,ua,platform);
 document.body.dataset.layout605=kind;document.body.dataset.device605=mode616;
 document.body.dataset.iphone750=(mode616==='iphone'||mode616==='auto'&&/iPhone|iPod/i.test(ua))?'yes':'no';
 document.body.dataset.android712=androidDevice792(mode616,touch,ua,platform)?'yes':'no';
 $('navTitle610').textContent=kind==='wide'?'中央カラムのショートカット':'各機能のショートカット';
 $('nav605').setAttribute('aria-label',$('navTitle610').textContent);
 $('layoutState605').textContent=kind==='wide'?'3カラム':'タブ表示';
 if(layout616!==kind){
  layout616=kind;
  const right=$('analysis605'),actions=$('headerActions730');
  if(kind==='wide'){
   $('headerControls617').prepend(actions);
   $('noteSettings619').before($('darkModeToggle'));
   right.querySelector('.columnHead616').after($('todayClock610'),$('cal156'),$('digest5151'),$('raceInsights607'),$('highlights608'),$('nav605'),$('mobileSettings700'));
   $('cal156').open=true;
  }else{
   $('railRest616').prepend(actions);
   $('pageTop511').append($('darkModeToggle'));
   $('railRest616').append($('nav605'));
   $('work605').append($('mobileSettings700'));
   $('cal156').after($('digest5151'));
   $('marks59').before($('raceInsights607'),$('highlights608'));
   if(view616==='predict'){$('raceInsights607').open=false;$('highlights608').open=false;}
   flowCollapsed617=true;
  }
  syncShortcutOrder712();
  selectView616(view616);
 }
 applyMobilePrefs700();applyHeader760();
 requestAnimationFrame(()=>{sizeHorseRanking();measureRight617();measureTabBar712()});
}
function initShell616(){
 const main=document.querySelector('main'),left=$('side59'),center=$('central59'),right=$('analysis605'),work=$('work605');
 center.append(work,$('devAppendix606'));
 // The post-race workflow is a real, distinct region; notes and backups stay outside it.
 const post=document.createElement('section');post.id='raceAfter617';post.setAttribute('aria-labelledby','recordsHeading616');
 work.prepend(post);
 post.append($('recordsHeading616'),$('resultEntryPanel'),$('game515'),$('verification59'));
 post.after($('raceArchive621'));work.append($('mobileSettings700'));

 const rail=document.createElement('div');rail.id='railRest616';rail.tabIndex=0;rail.setAttribute('aria-label','GRaSimの使い方');
 const actions=$('darkModeToggle').parentElement;
 rail.append($('guide59'),$('support605'));
 const toggle=document.createElement('label');toggle.id='columnControl616';toggle.innerHTML='<input type="checkbox" id="columnToggle616"> カラム見出しを表示';
 // One instance of each control follows the active layout. The note-only group
 // keeps the column checkbox directly below its button on wide screens.
 const noteSettings=document.createElement('div');noteSettings.id='noteSettings619';
 noteSettings.append($('noteTop604'),toggle);
 actions.append($('deviceControl605'),$('textControl608'),$('darkModeToggle'),noteSettings);
 for(const [col,label] of [[left,'左カラム'],[center,'中央カラム'],[right,'右カラム']]){
  const h=document.createElement('h2');h.className='columnHead616';h.textContent=label;col.prepend(h);
 }
 left.querySelector('.columnHead616').after($('flowStatus608'),rail);
 $('headerToggle760').onclick=toggleHeader760;
 $('flowToggle617').onclick=()=>{flowCollapsed617=!flowCollapsed617;applyFlow617()};
 let head=true;try{head=localStorage.getItem('grasim_column_headings616')!=='off'}catch{}
 const applyHead=v=>{document.body.dataset.columnHeadings616=v?'on':'off';$('columnToggle616').checked=v;try{localStorage.setItem('grasim_column_headings616',v?'on':'off')}catch{}};
 applyHead(head);$('columnToggle616').onchange=e=>applyHead(e.target.checked);
 // Organize technical information by evaluation horizon; keep original element instances.
 const metrics=$('devMetrics606');
 function group(id,title){const el=document.createElement('details');el.id=id;el.className='devGroup606';const summary=document.createElement('summary');summary.textContent=title;el.append(summary);return el}
 const future=group('devFuture616','2027年以降・未知レースの実戦検証'),record=group('devRecord616','保存予想・結果からのモデル検証');
 metrics.querySelector('summary').textContent='過去レースのバックテスト・精度検証';
 metrics.after(future,record);
 for(const el of [...metrics.children])if(el.id&&/^(future|forward|.*Future)/.test(el.id))future.append(el);
 record.append($('devActual606'),$('devSaved606'),$('period59'),$('personalWrap153'));
 $('devData606').prepend($('pedCatalog611'));
 const current=$('devCurrent606'),grid=$('devAppendix606').querySelector('.devGrid606');
 current.querySelector('summary').textContent='出走馬の評価・AIモデルの比較';
 const diagnostics=group('devRace722','現在のレース・診断と評価根拠');
 for(const id of ['modelPolicyPanel','conf154','pace605Panel','flow155','power158','why57','ml58Table','researchGroup605','openNote60','read153']){const el=$(id);if(el)diagnostics.append(el)}
 const factors=$('factorRows').closest('details');factors.classList.add('devFactor722');diagnostics.append(factors);
 $('devData606').querySelector('summary').textContent='学習・収録データの確認';
 grid.prepend(diagnostics,current,metrics,future,record,$('devData606'));
 // Classify existing sections; no copies of input controls, event handlers or records.
 const map={
  side59:'predict duel result note calendar more',railRest616:'more',flowStatus608:'predict duel result note calendar more',
  central59:'predict duel result note more',entryImportPanel:'predict',editor59:'predict',
  marks59:'predict',rankSwipe618:'predict',horseRankingTable:'predict',bloodApplied613:'predict',raceInsights607:'predict',highlights608:'predict',
  ratingPanel750:'predict',userMarks607:'duel',expertPredictionPanel:'duel',bloodPanel609:'duel',pastMatchJump:'duel',
  work605:'result note more',raceArchive621:'result',raceAfter617:'result',recordsHeading616:'result',resultEntryPanel:'result',game515:'result',verification59:'result',
  userNotes604:'note',mobileSettings700:'more',dataManagement:'more',backupPanel610:'more',devAppendix606:'more',analysis605:'calendar'
 };
 for(const [id,v] of Object.entries(map))markViews616($(id),v);
 markViews616(center.querySelector('.grid'),'predict duel');
 markViews616($('predictionPanel'),'predict duel');
 for(const sel of ['.prediction-titlebar','.overview59'])markViews616($('predictionPanel').querySelector(sel),'predict');
 markViews616($('predictionPanel').querySelector('.jump515'),'duel');
 const bar=document.createElement('nav');bar.id='tabBar616';bar.setAttribute('aria-label','画面の切り替え');
 for(const [id,label,path] of views616){
  const b=document.createElement('button');b.type='button';b.dataset.view616=id;
  b.innerHTML='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg><span>'+label+'</span>';
  b.addEventListener('click',()=>selectView616(id,true));bar.append(b);
 }
 main.append(bar);
 const selector=$('device605');
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(measureRight617);observer.observe(right);const tabObserver=new ResizeObserver(measureTabBar712);tabObserver.observe(bar);}
 window.addEventListener('load',()=>{measureRight617();measureTabBar712()});
 try{const v=localStorage.getItem('grasim_layout605');if(['auto','pc','android','iphone'].includes(v))mode616=v}catch{}
 try{const prefs=JSON.parse(localStorage.getItem(mobileKey700)||'{}');showFlow700=prefs?.flow!==false;showNotes700=prefs?.note!==false;showGuide722=prefs?.guide!==false}catch{}
 try{swapColumns791=localStorage.getItem(swapKey791)==='on'}catch{}
 $('swapColumnsBtn791').onclick=toggleColumnSwap791;
 $('showFlow700').onchange=$('showNotes700').onchange=$('showGuide722').onchange=saveMobilePrefs700;
 selector.value=mode616;
 selector.onchange=()=>{mode616=selector.value;try{localStorage.setItem('grasim_layout605',mode616)}catch{}rearrange616();step608()};
 let raf=0;window.addEventListener('resize',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(rearrange616)});
 // Native fragment links (including the guide) also switch to the appropriate view.
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||(e.button!=null&&e.button!==0))return;
  const a=e.target.closest('a[href^="#"]');if(!a)return;
  const id=a.dataset.jump605||a.getAttribute('href').slice(1),target=$(id);
  if(!target||(!main.contains(target)&&id!=='pageTop511'))return;
  e.preventDefault();jump59(id);
 });
 rearrange616();
}
