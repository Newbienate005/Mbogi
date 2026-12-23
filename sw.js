/* Mbogi offline cache. Bump VERSION whenever files change so phones pick up the new version. */
const VERSION='mbogi-v36';
const FILES=['./','index.html','charades.html','bomb.html','local.html','tv.html','questions.js','meme.js','prices.js','qrcode.js','pwa.js','config.js','modes.js','icons.js','engine.js','fonts/fonts.css','fonts/bungee-latin.woff2','fonts/bungee-latin-ext.woff2','fonts/rubik-latin.woff2','fonts/rubik-latin-ext.woff2','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/apple-touch-icon.png','icons/favicon-32.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* Network first for our own files (so updates show up), cache as the fallback when offline.
   Only good answers are kept, so an error page never replaces a working copy. */
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET')return;
  if(u.origin===location.origin){
    e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(VERSION).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
  }
});
