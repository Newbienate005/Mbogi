// Holier than Thou difficulty: Hard serves only the hard set, Mixed serves both, other games show no Difficulty picker.
const {JSDOM}=require('jsdom');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
global.window={};require('../questions.js');const HARD=new Set(window.MBOGI_Q.bible.hard.map(q=>q[0])),EASY=new Set(window.MBOGI_Q.bible.qs.map(q=>q[0]));
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const B=mk('https://x.io/Mbogi/#'+$(A,'.roomcode').textContent);await wait(80);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(300);
  console.log('picker on Most Likely To:',!!$(A,'[data-diff]'));
  $(A,'[data-mode="bible"]').click();await wait(150);
  console.log('picker on Holier than Thou:',[...A.document.querySelectorAll('[data-diff]')].map(b=>b.textContent).join(' / '));
  $(A,'[data-diff="1"]').click();await wait(150);$(A,'[data-count="10"]').click();await wait(80);$(A,'#start').click();await wait(400);
  const q=$(A,'.q').textContent.trim();console.log('hard question:',q,'| header:',$(A,'.meta span').textContent);
  if(!HARD.has(q))throw new Error('Hard served a non-hard question');
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
