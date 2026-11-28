const {JSDOM}=require('jsdom');let html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
html=html.replace("window.matchMedia=window.matchMedia||(q=>({matches:/reduce/.test(q)}))","window.matchMedia=(q=>({matches:false}))");
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','a'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2200);const code=$(A,'.roomcode').textContent;
const B=mk('https://x.io/Mbogi/#'+code);await wait(100);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(400);
$(A,'[data-count="10"]').click();await wait(100);$(A,'#start').click();await wait(400);
for(const w of [A,B]){w.document.querySelector('[data-vote]').click();await wait(60)}await wait(250);
const seen=new Set();for(let i=0;i<8;i++){seen.add($(B,'#roll')?.textContent);await wait(70)}console.log('names shown during drum:',[...seen].join(','));
await wait(1300);console.log('after drum:',$(B,'.crown')?.textContent,$(B,'.big')?.textContent,'| confetti (only on awards/meme/mole):',!!$(B,'.confetti'));
console.log('errors',errs);process.exit(0)})();
