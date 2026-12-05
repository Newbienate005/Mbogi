const {JSDOM}=require('jsdom');const fs=require('fs');
const html=require('./load.js')('index.html','');
const retained={};const subs=[];const errs=[];
function fakeMqtt(){return{connect(){const h={};const c={connected:false,on(e,f){h[e]=f},subscribe(t,o,cb){subs.push({pre:t.replace('#',''),c:h});for(const k in retained)if(k.startsWith(t.replace('#','')))setTimeout(()=>h.message(k,Buffer.from(retained[k])));setTimeout(cb)},
publish(t,m,o){if(o&&o.retain)retained[t]=m;for(const s of subs)if(t.startsWith(s.pre))setTimeout(()=>s.c.message(t,Buffer.from(m)))},end(){}};setTimeout(()=>{c.connected=true;h.connect()});return c}}}
function mk(url){const d=new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.mqtt=fakeMqtt();w.addEventListener('error',e=>errs.push(e.message))}});return d.window}
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(50);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(100);
 const code=$(A,'.roomcode').textContent;
 const B=mk('https://x.io/Mbogi/#'+code);await wait(50);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(100);
 const C=mk('https://x.io/Mbogi/#'+code);await wait(50);$(C,'#nm').value='Cee';$(C,'#join').click();await wait(150);
 for(const mode of ['likely','wyr','nhie']){
   $(A,`[data-mode="${mode}"]`).click();await wait(80);$(A,'[data-count="10"]').click();await wait(20);
   console.log('\n==',mode,'| C sees tag:',$(C,'.modetag')?.textContent);$(A,'#start').click();await wait(100);
   for(let i=0;i<10;i++){
     if(i===0)console.log('Q:',$(B,'.lead')?.textContent,$(B,'.q')?.textContent||$(B,'.wyr')?.textContent,'| opts:',[...B.document.querySelectorAll('[data-vote]')].map(b=>b.textContent).join(' / '));
     let k=0;for(const w of [A,B,C]){const bs=w.document.querySelectorAll('[data-vote]');bs[(i+k++)%bs.length].click();await wait(30)}
     await wait(100);
     if(i===0)console.log('R:',$(C,'.crown')?.textContent,'|',$(C,'.big')?.textContent||'','|',[...C.document.querySelectorAll('.side,.res .r')].map(r=>r.textContent.replace(/\s+/g,' ')).join(' || '));
     $(A,'#next').click();await wait(100);
   }
   console.log('AWARDS B:',$(B,'.crown')?.textContent,'→',$(B,'.big')?.textContent,'|',[...B.document.querySelectorAll('.award')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | '));
   if(mode==='nhie'){
     const href=[...B.document.querySelectorAll('a')].find(a=>a.href.includes('wa.me')).href;
     const txt=decodeURIComponent(href.split('text=')[1]);console.log('WA text:\n'+txt.slice(0,200));
     const link=txt.match(/https:\/\/x\.io\S+/)[0];const D=mk(link);await wait(80);
     console.log('SHARED VIEW:',$(D,'h2').textContent,$(D,'.big').textContent,D.document.querySelectorAll('.award').length,'rows');
   }
   $(A,'#again').click();await wait(100);
 }
 console.log('errors:',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
