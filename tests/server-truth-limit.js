// Truth or Dare: nobody can pick truth more than 2 times in a row, including through "Let the mbogi decide".
const {JSDOM}=require('jsdom');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
const hot=W=>W.find(w=>$(w,'[data-tod="truth"]'));
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const B=mk('https://x.io/Mbogi/#'+$(A,'.roomcode').textContent);await wait(80);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(300);
  const W=[A,B];$(A,'[data-mode="tod"]').click();await wait(150);$(A,'[data-count="10"]').click();await wait(100);$(A,'#start').click();await wait(400);
  const X=hot(W);const turn=async(w,pick)=>{$(w,'[data-tod="'+pick+'"]').click();await wait(250);for(const o of W)if(o!==w&&$(o,'[data-todv="yes"]'))$(o,'[data-todv="yes"]').click();await wait(300);$(A,'#next').click();await wait(350)};
  for(let i=0;i<4;i++){const h=hot(W);await turn(h,h===X?'truth':'dare')}
  // X has now picked truth twice in a row
  if(hot(W)!==X)throw new Error('rotation broke');
  console.log('truth disabled:',$(X,'[data-tod="truth"]').disabled,'|',$(X,'.muted b')?.textContent);
  console.log('other player sees:',$(W.find(w=>w!==X),'.status').textContent.trim());
  {const b=$(X,'[data-tod="truth"]');b.disabled=false;b.click();await wait(300)}   // a forced truth is ignored by the server
  console.log('forced truth ignored:',!!$(X,'[data-tod="truth"]'));
  $(X,'[data-tod="random"]').click();await wait(300);
  const kind=$(A,'.memecard span').textContent;console.log('random gave:',kind);
  if(!/^Dare/.test(kind))throw new Error('expected a dare after 2 truths');
  for(const o of W)if(o!==X)$(o,'[data-todv="yes"]').click();await wait(300);$(A,'#next').click();await wait(350);
  $(hot(W),'[data-tod="dare"]').click();await wait(250);for(const o of W)if(o!==hot(W)&&$(o,'[data-todv="yes"]'))$(o,'[data-todv="yes"]').click();await wait(300);$(A,'#next').click();await wait(350);
  console.log('truth allowed again after a dare:',hot(W)===X&&!$(X,'[data-tod="truth"]').disabled);
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
