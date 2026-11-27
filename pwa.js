/* Shared helpers for every Mbogi page: install as an app, keep the screen awake during play. */
(function(){
  if('serviceWorker' in navigator&&location.protocol==='https:'){window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').catch(()=>{})})}
  let lock=null,want=false;
  async function grab(){try{if(want&&!lock&&navigator.wakeLock&&document.visibilityState==='visible'){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}}catch(e){lock=null}}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')grab()});
  window.mbogiAwake=function(on){want=!!on;if(want)grab();else if(lock){try{lock.release()}catch(e){}lock=null}};
  let deferred=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;document.dispatchEvent(new Event('mbogi-installable'))});
  window.mbogiCanInstall=()=>!!deferred;
  window.mbogiInstall=async()=>{if(!deferred)return false;deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;return true};
  window.mbogiStandalone=()=>(!!window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  window.mbogiIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent);
})();
