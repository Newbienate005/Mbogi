const {JSDOM}=require('jsdom');const page=require('./load.js');
const html=page('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'').replace('MODES.mole.hidden=true;',''),tvhtml=page('tv.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
let n=0;function mk(h,url){return new JSDOM(h,{url:url.replace('x.io','t'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.matchMedia=()=>({matches:false});w.addEventListener('error',e=>errs.push(e.message))}}).window}
const txt=w=>w.document.querySelector('.stage')?.textContent.replace(/\s+/g,' ').trim().slice(0,150);
(async()=>{
 const A=mk(html,'https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2200);
 const code=$(A,'.roomcode').textContent;
 const W=[A];for(const nm of ['Bee','Cee']){const w=mk(html,'https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(400);W.push(w)}
 const T=mk(tvhtml,'https://x.io/Mbogi/tv.html#'+code);await wait(700);
 console.log('TV lobby:',txt(T),'| QR:',!!$(T,'.qr svg'),'| bottom:',$(T,'.bottom').textContent);
 for(const [mode,steps] of [['wyr',1],['mole',1],['trivia',1],['meme',1]]){
   A.document.querySelector(`[data-mode="${mode}"]`).click();await wait(200);
   $(A,`[data-count="${mode==='mole'?3:10}"]`).click();await wait(150);$(A,'#start').click();await wait(500);
   console.log(`\nTV ${mode} question:`,txt(T),'| waiting:',$(T,'.bottom').textContent);
   if(mode==='mole'){for(const w of W){const f=w.document.getElementById('cluef');if(f){f.querySelector('input').value='hint';f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(80)}}await wait(300);console.log('TV mole vote:',txt(T));for(const w of W){w.document.querySelector('[data-molevote]')?.click();await wait(80)}await wait(400)}
   else if(mode==='trivia'){for(const w of W){w.document.querySelector('[data-ans]')?.click();await wait(60)}await wait(400)}
   else if(mode==='meme'){for(const w of W){w.document.querySelector('.hand button[data-vote]')?.click();await wait(80)}await wait(400);console.log('TV judging:',txt(T));const J=W.find(w=>w.document.querySelector('[data-pick]')&&!w.document.querySelector('#reveal'))||A;J.document.querySelector('[data-pick]').click();await wait(300)}
   else {for(const w of W){w.document.querySelector('[data-vote]').click();await wait(60)}await wait(300)}
   console.log(`TV ${mode} drumroll:`,txt(T));await wait(1900);console.log(`TV ${mode} results:`,txt(T),'| secret leaked to TV?',mode==='mole'?'(results show word: ok)':'');
   if($(A,'#switchopen')){$(A,'#switchopen').click();await wait(80);$(A,'[data-switch="lobby"]').click();await wait(400)}
 }
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
