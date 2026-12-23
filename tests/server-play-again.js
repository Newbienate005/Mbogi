// Play again on the awards screen: one tap restarts the same game with the same settings and new questions.
const {JSDOM}=require('jsdom');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const code=$(A,'.roomcode').textContent;const W=[A];
  for(const n of ['Bee','Cee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(80);$(w,'#nm').value=n;$(w,'#join').click();await wait(300);W.push(w)}
  $(A,'[data-heat="1"]').click();$(A,'#ageyes').click();await wait(100);$(A,'[data-count="10"]').click();await wait(100);$(A,'#start').click();await wait(400);
  const first=[];
  for(let i=0;i<10;i++){first.push($(A,'.q').textContent);for(const w of W)$(w,'[data-vote]').click();await wait(350);$(A,'#next').click();await wait(350)}
  await wait(2000);
  console.log('awards:',!!$(A,'#replay'),'| host buttons:',[...A.document.querySelectorAll('#replay,#again')].map(b=>b.textContent).join(' + '));
  console.log('others see:',$(W[1],'.status')?.textContent);
  $(A,'#replay').click();await wait(500);
  const meta=$(A,'.meta span')?.textContent;
  if(!/Spicy/.test(meta||''))throw new Error('heat level lost on replay');console.log('after replay:',meta,'| question shows:',!!$(A,'.q'),'| same heat:',/Spicy/.test(meta||''));
  if(!$(A,'.q')||!/1 of 10/.test(meta))throw new Error('replay did not restart at question 1 of 10');
  const q2=$(A,'.q').textContent;console.log('fresh question:',!first.includes(q2));
  if(first.includes(q2))throw new Error('replay repeated a question from the last game');
  console.log('everyone back in:',W.every(w=>!!$(w,'[data-vote]')));
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
