
(function(){
 const KEY='grasim_theme_mode';
 const btn=$('darkModeToggle');
 function applyTheme(isDark){
  document.body.classList.toggle('dark-mode',!!isDark);
  if(btn){
   btn.setAttribute('aria-pressed',isDark?'true':'false');
   btn.textContent=isDark?'☀️ ライトモード切替':'🌙 ダークモード切替';
   btn.setAttribute('aria-label',isDark?'ライトモード切替':'ダークモード切替');
  }
  const metaTheme=document.querySelector('meta[name="theme-color"]');
  if(metaTheme)metaTheme.setAttribute('content',isDark?'#0c0f0e':'#10251f');
 }
 let saved=null;try{saved=localStorage.getItem(KEY)}catch(e){}
 applyTheme(saved==='dark');
 if(btn){
  btn.addEventListener('click',()=>{
   const next=!document.body.classList.contains('dark-mode');
   try{localStorage.setItem(KEY,next?'dark':'light')}catch(e){}
   applyTheme(next);
  });
 }
})();
