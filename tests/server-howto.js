// How to play: shows once per game on each phone when the game starts, never for trivia (timer),
// not again the next game, and the game badge at the top reopens it.
const {JSDOM}=require('jsdom');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099));
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const B=mk('https://x.io/Mbogi/#'+$(A,'.roomcode').textContent);await wait(80);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(300);
  console.log('in lobby:',!!$(B,'.howto'));if($(B,'.howto'))throw new Error('card in lobby');
  $(A,'#start').click();await wait(400);
  console.log('game starts:',$(B,'.howto h2')?.textContent,'|',[...B.document.querySelectorAll('.howto li')].length,'steps');
  if(!$(A,'.howto')||!$(B,'.howto'))throw new Error('card did not show');
  $(B,'#howtook').click();await wait(50);console.log('after Got it:',!!$(B,'.howto'));if($(B,'.howto'))throw new Error('did not close');
  // a vote still re-renders the page without the card coming back
  $(B,'[data-vote]')?.click();await wait(300);if($(B,'.howto'))throw new Error('card came back');
  // the badge at the top reopens it
  $(B,'#gamechip').click();await wait(50);console.log('badge reopens:',!!$(B,'.howto'));if(!$(B,'.howto'))throw new Error('badge did not reopen');
  $(B,'.howto').click();await wait(50);
  // trivia: no card (it would eat the timer)
  $(A,'#howtook')?.click();$(A,'#switchopen').click();await wait(100);$(A,'[data-switch="trivia"]').click();await wait(500);
  console.log('trivia card:',!!$(B,'.howto'));if($(B,'.howto'))throw new Error('card on a timed game');
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
