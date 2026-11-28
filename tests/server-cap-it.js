const {JSDOM}=require('jsdom');const fs=require('fs');
const rd=f=>fs.readFileSync('/home/claude/mbogi/'+f,'utf8');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const retained={};const subs=[];const errs=[];
function fakeMqtt(){return{connect(){const h={};const c={connected:false,on(e,f){h[e]=f},subscribe(t,o,cb){subs.push({pre:t.replace('#',''),c:h});for(const k in retained)if(k.startsWith(t.replace('#','')))setTimeout(()=>h.message(k,Buffer.from(retained[k])));setTimeout(cb)},
publish(t,m,o){if(o&&o.retain)retained[t]=m;for(const s of subs)if(t.startsWith(s.pre))setTimeout(()=>s.c.message(t,Buffer.from(m)))},end(){}};setTimeout(()=>{c.connected=true;h.connect()});return c}}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
let J0=null;(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(50);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(100);
 const code=$(A,'.roomcode').textContent;const W=[A];
 for(const n of ['Bee','Cee','Dee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(50);$(w,'#nm').value=n;$(w,'#join').click();await wait(100);W.push(w)}
 $(A,'[data-mode="meme"]').click();await wait(60);
 console.log('modes:',[...A.document.querySelectorAll('[data-mode]')].map(b=>b.querySelector('b').textContent).join(', '));
 console.log('start disabled w/3?',$(A,'#start').disabled);
 $(A,'[data-heat="0"]').click();await wait(60);$(A,'[data-count="10"]').click();await wait(30);$(A,'#start').click();await wait(120);
 for(let r=0;r<10;r++){
   const judgeW=W.find(w=>w.document.querySelector('.status b')?.textContent.includes('judge'));J0=J0||judgeW;if(judgeW!==J0)console.log('JUDGE CHANGED at round',r+1);
   if(r===0)console.log('intro:',$(A,'.crown')?.textContent);if(r===0)console.log('situation:',$(A,'.memecard').textContent,'| hand size B:',W[1].document.querySelectorAll('.hand button').length);
   for(const w of W){const b=w.document.querySelector('.hand button[data-vote]');if(b){b.click();await wait(30)}}
   await wait(100);
   const J=J0;
   if(r===0)console.log('judging subs:',[...A.document.querySelectorAll('.subs > *')].map(x=>x.textContent).join(' / '));
   J.document.querySelector('[data-pick]').click();await wait(100);
   if(r===0)console.log('results:',$(W[2],'.crown')?.textContent,'|',$(W[2],'.wincap')?.textContent,'→',$(W[2],'.big')?.textContent,'| scores',[...W[2].document.querySelectorAll('.chip')].map(c=>c.textContent).join(', '));
   $(A,'#next').click();await wait(100);
   if(r===0)console.log('round2 hand size refilled:',[...W].map(w=>w.document.querySelectorAll('.hand button').length).join(','));
 }
 console.log('AWARDS:',$(W[1],'.crown')?.textContent,$(W[1],'.big')?.textContent,'|',[...W[1].document.querySelectorAll('.award')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | ').slice(0,300));
 console.log('share:',$(W[1],'.sharebar p')?.textContent);
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
