/* A refresh starts at the top. Back still returns to where you were. */
(function(){
  document.documentElement.classList.add('js'); /* before the first paint, so nothing has to fade away */
  var type=(performance.getEntriesByType('navigation')[0]||{}).type,key='at:'+location.pathname,to=null,touched=false;
  try{if(type==='back_forward'){var s=sessionStorage.getItem(key);if(s!==null)to=+s}}catch(e){}
  if(type==='reload'){to=0;if(location.hash)history.replaceState(null,'',location.pathname+location.search)}
  if(to!==null)history.scrollRestoration='manual';
  ['wheel','touchstart','pointerdown','keydown'].forEach(function(n){addEventListener(n,function(){touched=true},{passive:true,capture:true})});
  function go(){if(to!==null&&!touched)scrollTo({top:to,behavior:'instant'})}
  document.addEventListener('DOMContentLoaded',go);
  addEventListener('load',function(){go();requestAnimationFrame(go);setTimeout(function(){go();history.scrollRestoration='auto'},150)});
  addEventListener('pageshow',function(e){if(e.persisted)history.scrollRestoration='auto'});
  addEventListener('pagehide',function(){try{sessionStorage.setItem(key,Math.round(scrollY))}catch(e){}history.scrollRestoration='manual'});
})();
