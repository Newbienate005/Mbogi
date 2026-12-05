// Reactions: a tap on Wueh!/Moto/Nimekufa/Cap floats up on every phone in the room, with the sender's name.
const {JSDOM}=require('jsdom');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const B=mk('https://x.io/Mbogi/#'+$(A,'.roomcode').textContent);await wait(80);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(300);
  $(A,'#start').click();await wait(400);
  console.log('game frame:',A.document.documentElement.dataset.game,'| chip:',$(A,'#gamechip')?.textContent);
  console.log('react buttons:',[...B.document.querySelectorAll('[data-react]')].map(b=>b.textContent).join(' '));
  $(B,'[data-react="Moto"]').click();await wait(300);
  const fly=$(A,'#reactfly .fly');console.log('host sees:',fly?.textContent);
  if(!fly||!/Moto/.test(fly.textContent)||!/Bee/.test(fly.textContent))throw new Error('reaction did not arrive');
  $(B,'[data-react="Cap"]').click();await wait(200);
  console.log('spam guard:',A.document.querySelectorAll('#reactfly .fly').length<=2);
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
