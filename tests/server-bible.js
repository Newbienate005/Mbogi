// Holier than Thou: Bible trivia on the Trivia Rush engine (timer, speed points, awards).
const {JSDOM}=require('jsdom');const fs=require('fs');
const rd=f=>fs.readFileSync('/home/claude/mbogi/'+f,'utf8');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const retained={};const subs=[];const errs=[];
function fakeMqtt(){return{connect(){const h={};const c={connected:false,on(e,f){h[e]=f},subscribe(t,o,cb){subs.push({pre:t.replace('#',''),c:h});for(const k in retained)if(k.startsWith(t.replace('#','')))setTimeout(()=>h.message(k,Buffer.from(retained[k])));setTimeout(cb)},
publish(t,m,o){if(o&&o.retain)retained[t]=m;for(const s of subs)if(t.startsWith(s.pre))setTimeout(()=>s.c.message(t,Buffer.from(m)))},end(){}};setTimeout(()=>{c.connected=true;h.connect()});return c}}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(50);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(100);
 const code=$(A,'.roomcode').textContent;const W=[A];
 for(const n of ['Bee','Cee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(50);$(w,'#nm').value=n;$(w,'#join').click();await wait(100);W.push(w)}
 $(A,'[data-mode="bible"]').click();await wait(80);$(A,'[data-dur="10"]').click();await wait(60);$(A,'[data-count="10"]').click();await wait(30);
 console.log('lobby note:',[...A.document.querySelectorAll('.muted')].find(p=>p.textContent.includes('questions on'))?.textContent);
 $(A,'#start').click();await wait(120);
 // Q1: everyone answers, Nate fast, Bee slow, Cee whatever
 console.log('Q1:',$(B=W[1],'.q').textContent,'| opts:',[...W[1].document.querySelectorAll('[data-ans]')].map(b=>b.textContent).join(' / '),'| timer',$(W[1],'#tleft').textContent);
 const rightIdx=w=>[...w.document.querySelectorAll('[data-ans]')].findIndex(b=>b.textContent===JSON.parse(retained[Object.keys(retained)[0]]).opts[0]); // unknown; just pick 0..2
 W[0].document.querySelector('[data-ans="0"]').click();await wait(800);W[1].document.querySelector('[data-ans="1"]').click();await wait(300);W[2].document.querySelector('[data-ans="0"]').click();await wait(200);
 console.log('R1:',$(W[2],'.crown')?.textContent,'| right:',[...W[2].document.querySelectorAll('.side.win')].map(x=>x.textContent).join(),'| pts:',[...W[2].document.querySelectorAll('.chips')][0]?.textContent,'| board:',[...W[2].document.querySelectorAll('.res .r')].map(r=>r.textContent).join(' ; '));
 // auto advance 6s
 const t0=Date.now();while($(W[1],'.side')&&Date.now()-t0<9000)await wait(200);console.log('auto-advanced after',Date.now()-t0,'ms; now Q',$(W[1],'.meta span')?.textContent);
 // Q2: nobody answers -> timeout after 10s+1.2
 const t1=Date.now();while(!$(W[1],'.side')&&Date.now()-t1<14000)await wait(200);console.log('timeout reveal after',Date.now()-t1,'ms; crown:',$(W[1],'.crown')?.textContent||'(none: no answer)');
 for(let i=0;i<8;i++){$(A,'#next')?.click();await wait(100);for(const w of W){w.document.querySelector('[data-ans="2"]')?.click();await wait(20)}await wait(150)}
 $(A,'#next')?.click();await wait(150);
 console.log('AWARDS:',$(W[1],'.crown')?.textContent,$(W[1],'.big')?.textContent,'|',[...W[1].document.querySelectorAll('.award')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | '));
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
