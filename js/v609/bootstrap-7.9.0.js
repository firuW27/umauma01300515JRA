/* Progress is counted from completed work, not a simulated timer. */
const startup790=(()=>{
 const n=document.getElementById('startupNotice'),bar=document.getElementById('startupProgress790'),msg=document.getElementById('startupText790'),pc=document.getElementById('startupPercent790'),elapsed=document.getElementById('startupElapsed790');
 const total=Number(n?.dataset.scriptCount||1),start=Date.now();let scripts=0,value=0,failed=false,finished=false,timer=null;
 function stage(p,label){if(failed||finished)return;value=Math.max(value,Math.min(100,Math.round(p)));if(bar)bar.value=value;if(pc)pc.textContent=value+'%';if(msg&&label)msg.textContent=label}
 function scriptLoaded(){scripts++;if(value>=25)return;stage(24*scripts/total,'アプリの準備中（'+Math.min(scripts,total)+' / '+total+' ファイル）')}
 function fail(label){if(finished)return;failed=true;if(timer)clearInterval(timer);if(n){n.hidden=false;n.setAttribute('role','alert')}if(msg)msg.textContent=label;if(elapsed)elapsed.textContent='読み込みを中止しました。'}
 function done(warning){if(failed)return;stage(100,warning||'読み込み完了');finished=true;if(timer)clearInterval(timer);if(elapsed)elapsed.textContent='';if(n){n.setAttribute('role',warning?'alert':'status');if(!warning)setTimeout(()=>{n.hidden=true},250)}}
 if(n)timer=setInterval(()=>{if(elapsed)elapsed.textContent='経過 '+Math.floor((Date.now()-start)/1000)+' 秒';},1000);
 window.addEventListener('error',e=>{const t=e.target;if(t?.tagName==='SCRIPT'||t?.tagName==='LINK'){if(t.hasAttribute('data-startup790')||(!finished&&t.tagName==='LINK'))fail('必要なファイルを読み込めませんでした。配置を確認してください：'+(t.getAttribute('src')||t.getAttribute('href')||''))}else if(!finished&&e.message)fail('起動時にエラーが発生しました。再読み込みしてください。')},true);
 stage(0,'アプリの準備中');return {stage,scriptLoaded,fail,done}
})();
