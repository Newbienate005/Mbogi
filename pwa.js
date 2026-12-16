/* Shared helpers for every Mbogi page: install as an app, keep the screen awake during play. */
(function(){
  /* Updates: an open page keeps running old code, so when a new version lands we offer a one-tap refresh. */
  let reg=null;
  if('serviceWorker' in navigator&&location.protocol==='https:'){
    let had=!!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)window.mbogiUpdateBanner();had=true});
    window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js').then(r=>{reg=r;
      const check=()=>{try{r.update().catch(()=>{})}catch(e){}};
      document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});
      setInterval(check,20*60*1000);
    }).catch(()=>{})});
  }
  window.mbogiUpdateBanner=function(){
    if(document.getElementById('mb-update'))return;
    /* A full-width bar across the top. A spacer of the same height pushes the page down, so the bar never sits on the logo,
       and full-screen play screens (#play in Charades and Pass the Bomb) start below the bar instead of under it. */
    const b=document.createElement('div');b.id='mb-update';b.setAttribute('role','status');
    b.style.cssText='position:fixed;top:0;left:0;right:0;z-index:9998;box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:calc(8px + env(safe-area-inset-top)) 8px 8px 16px;background:#15120a;color:#fff;border-bottom:3px solid #ff4fa3;font:600 15px/1.25 Rubik,system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.3)';
    b.innerHTML='<span style="flex:1 1 auto;min-width:0;text-wrap:balance">New version of Mbogi</span><button type="button" data-u="go" style="flex:none;white-space:nowrap;min-height:40px;border:0;border-radius:999px;background:#ffd21f;color:#15120a;font:700 15px/1 Rubik,system-ui,sans-serif;padding:0 16px;cursor:pointer">Tap to refresh</button><button type="button" data-u="x" aria-label="Not now" style="flex:none;min-height:40px;min-width:40px;border:0;background:none;color:#fff;font-size:22px;line-height:1;cursor:pointer">×</button>';
    const sp=document.createElement('div');sp.id='mb-update-space';sp.setAttribute('aria-hidden','true');
    const st=document.createElement('style');st.id='mb-update-css';
    st.textContent='#play{top:var(--mb-update-h,0px)!important}';
    const root=document.documentElement;
    const fit=()=>{const h=b.offsetHeight+'px';sp.style.height=h;root.style.setProperty('--mb-update-h',h)};
    const ro=window.ResizeObserver?new ResizeObserver(fit):null;
    const close=()=>{b.remove();sp.remove();st.remove();root.style.removeProperty('--mb-update-h');if(ro)ro.disconnect();else window.removeEventListener('resize',fit)};
    b.addEventListener('click',e=>{const u=e.target.closest('[data-u]');if(!u)return;
      if(u.dataset.u==='x'){close();return}
      u.textContent='Refreshing…';const go=()=>location.reload();
      if(reg){Promise.race([reg.update(),new Promise(r=>setTimeout(r,3000))]).then(go,go)}else go()});
    const host=document.body||document.documentElement;
    (document.head||root).appendChild(st);host.insertBefore(sp,host.firstChild);host.appendChild(b);fit();
    if(ro)ro.observe(b);else window.addEventListener('resize',fit);
  };
  let lock=null,want=false;
  async function grab(){try{if(want&&!lock&&navigator.wakeLock&&document.visibilityState==='visible'){lock=await navigator.wakeLock.request('screen');lock.addEventListener('release',()=>{lock=null})}}catch(e){lock=null}}
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')grab()});
  window.mbogiAwake=function(on){want=!!on;if(want)grab();else if(lock){try{lock.release()}catch(e){}lock=null}};
  let deferred=null;
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;document.dispatchEvent(new Event('mbogi-installable'))});
  window.mbogiCanInstall=()=>!!deferred;
  window.mbogiInstall=async()=>{if(!deferred)return false;deferred.prompt();try{await deferred.userChoice}catch(e){}deferred=null;return true};
  window.mbogiStandalone=()=>(!!window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  window.mbogiIOS=()=>/iphone|ipad|ipod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);

  /* iPhones never offer an install prompt, so we show the steps ourselves */
  const UA=navigator.userAgent;
  const inApp=()=>/FBAN|FBAV|Instagram|Snapchat|TikTok|musical_ly|BytedanceWebview|LinkedInApp|Twitter|Line\//i.test(UA);
  const app=()=>/Instagram/i.test(UA)?'Instagram':/FBAN|FBAV/i.test(UA)?'Facebook':/Snapchat/i.test(UA)?'Snapchat':/TikTok|musical_ly|Bytedance/i.test(UA)?'TikTok':'this app';
  const SHARE='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="vertical-align:-4px"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 3v12M8 7l4-4 4 4M6 11H5v10h14V11h-1"/></svg>';
  const DOTS='<b style="letter-spacing:1px">•••</b>';
  function steps(){
    if(inApp())return {t:'Open it in Safari first',s:[
      'You are inside '+app()+'\'s browser. It can\'t install apps.',
      'Tap '+DOTS+' (top or bottom corner), then <b>Open in browser</b> or <b>Open in Safari</b>. Or tap <b>Copy link</b> below and paste it into Safari.',
      'In Safari, tap <b>Install on iPhone</b> again.'],copy:true};
    if(/CriOS|EdgiOS/.test(UA))return {t:'Install from '+(/EdgiOS/.test(UA)?'Edge':'Chrome'),s:[
      'Tap the Share button '+SHARE+' next to the address bar at the top.',
      'Scroll down and tap <b>Add to Home Screen</b>.',
      'Keep <b>Open as Web App</b> on, then tap <b>Add</b>.'],note:'Don\'t see it? Open this page in Safari and install from there.',copy:true};
    if(/FxiOS/.test(UA))return {t:'Install from Firefox',s:[
      'Tap the menu ☰ at the bottom.','Tap <b>Share</b>, then <b>Add to Home Screen</b>.','Tap <b>Add</b>.'],note:'Don\'t see it? Open this page in Safari and install from there.',copy:true};
    return {t:'Install Mbogi on your iPhone',s:[
      'Tap '+DOTS+' at the bottom of Safari. On older iPhones, tap the Share button '+SHARE+' instead.',
      'Tap <b>Share</b> if you see it, then scroll down and tap <b>Add to Home Screen</b>.',
      'Keep <b>Open as Web App</b> on, then tap <b>Add</b>.'],arrow:true};
  }
  function css(){
    if(document.getElementById('mb-sheet-css'))return;
    const st=document.createElement('style');st.id='mb-sheet-css';
    st.textContent='.mb-sheet{position:fixed;inset:0;z-index:9999;background:rgba(10,8,4,.6);display:flex;align-items:flex-end;justify-content:center;font-family:Rubik,system-ui,sans-serif}'
      +'.mb-sheet>div{background:#fff6d6;color:#15120a;width:100%;max-width:520px;border-radius:20px 20px 0 0;padding:22px 20px calc(22px + env(safe-area-inset-bottom));border-top:4px solid #ffd21f;max-height:90vh;overflow:auto}'
      +'.mb-sheet h2{font:400 22px Bungee,system-ui,sans-serif;margin:0 0 6px}.mb-sheet ol{padding:0;margin:14px 0;list-style:none;counter-reset:s}'
      +'.mb-sheet li{counter-increment:s;display:grid;grid-template-columns:34px 1fr;gap:10px;align-items:start;margin:0 0 14px;font-size:17px;line-height:1.4}'
      +'.mb-sheet li:before{content:counter(s);width:30px;height:30px;border-radius:50%;background:#15120a;color:#ffd21f;display:grid;place-items:center;font:400 15px Bungee,system-ui,sans-serif}'
      +'.mb-sheet button{min-height:48px;border-radius:12px;border:3px solid #15120a;background:#ffd21f;color:#15120a;font:700 16px Rubik,system-ui,sans-serif;padding:0 18px;cursor:pointer}'
      +'.mb-sheet .alt{background:transparent}.mb-sheet .row{display:flex;gap:10px;flex-wrap:wrap;margin-top:8px}.mb-sheet p{margin:6px 0;color:#4a4330}'
      +'.mb-arrow{position:fixed;left:50%;bottom:calc(8px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:10000;font-size:34px;color:#ffd21f;text-shadow:0 2px 0 #15120a;animation:mbb 1s ease-in-out infinite;pointer-events:none}'
      +'@keyframes mbb{50%{transform:translate(-50%,8px)}}@media(prefers-reduced-motion:reduce){.mb-arrow{animation:none}}';
    document.head.appendChild(st);
  }
  window.mbogiInstallSheet=function(){
    css();const x=steps(),url=location.origin+location.pathname;
    const el=document.createElement('div');el.className='mb-sheet';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',x.t);
    el.innerHTML='<div><h2>'+x.t+'</h2><p>Mbogi then opens full screen from your home screen, like any app.</p><ol>'+x.s.map(t=>'<li><span>'+t+'</span></li>').join('')+'</ol>'
      +(x.note?'<p>'+x.note+'</p>':'')
      +'<div class="row">'+(x.copy?'<button type="button" class="alt" data-mb="copy">Copy link</button>':'')+'<button type="button" data-mb="close">Got it</button></div></div>';
    let arrow=null;
    if(x.arrow){arrow=document.createElement('div');arrow.className='mb-arrow';arrow.textContent='↓'}
    const close=()=>{el.remove();if(arrow)arrow.remove();document.removeEventListener('keydown',esc)};
    const esc=e=>{if(e.key==='Escape')close()};
    el.addEventListener('click',e=>{const b=e.target.closest('[data-mb]');if(e.target===el||(b&&b.dataset.mb==='close'))close();
      else if(b&&b.dataset.mb==='copy'){try{navigator.clipboard.writeText(url).then(()=>{b.textContent='Copied'})}catch(err){b.textContent=url}}});
    document.addEventListener('keydown',esc);document.body.appendChild(el);if(arrow)document.body.appendChild(arrow);
    const btn=el.querySelector('[data-mb=close]');if(btn)btn.focus();
  };
  /* shareable link: …/Mbogi/#install opens the steps straight away */
  window.addEventListener('load',()=>{if(location.hash==='#install'&&!window.mbogiStandalone()){if(window.mbogiIOS())window.mbogiInstallSheet();else if(!deferred)setTimeout(()=>{if(!deferred)window.mbogiInstallSheet()},1500)}});
})();
