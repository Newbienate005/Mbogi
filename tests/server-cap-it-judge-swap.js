const {JSDOM}=require('jsdom');const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099));
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','j'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
const fail=m=>{errs.push('CHECK FAILED: '+m)};
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2000);
 const code=$(A,'.roomcode').textContent;const W=[A];const names=['Nate','Bee','Cee','Dee'];
 for(const nm of names.slice(1)){const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(350);W.push(w)}
 $(A,'[data-mode="meme"]').click();await wait(200);$(A,'[data-count="10"]').click();await wait(150);$(A,'#start').click();await wait(500);
 const judgeIdx=()=>W.findIndex(w=>/You're the judge/.test($(w,'.status')?.textContent||''));
 const j0=judgeIdx();console.log('first judge:',names[j0]);
 // a non-judge, non-host player gets no button
 const other=W.findIndex((w,i)=>i!==j0&&i!==0);if($(W[other],'#judgeopen'))fail('ordinary player can change judge');
 // someone (not judge) plays a caption, then the judge hands over to that person
 const target=W.findIndex((w,i)=>i!==j0);W[target].document.querySelector('.hand button[data-vote]').click();await wait(300);
 $(W[j0],'#judgeopen').click();await wait(50);
 const btn=[...W[j0].document.querySelectorAll('[data-judge]')].find(b=>b.textContent.includes(names[target]));btn.click();await wait(400);
 const j1=judgeIdx();console.log('after handover judge:',names[j1],'| old judge now has a hand:',W[j0].document.querySelectorAll('.hand button[data-vote]').length,'cards | new judge hand:',W[j1].document.querySelectorAll('.hand button[data-vote]').length);
 if(j1!==target)fail('judge did not change');if(W[j0].document.querySelectorAll('.hand button[data-vote]').length!==7)fail('old judge did not get a hand');
 // everyone else plays; round goes to judging with the new judge
 for(const [i,w] of W.entries()){if(i===j1)continue;w.document.querySelector('.hand button[data-vote]')?.click();await wait(80)}await wait(400);
 const picker=W[j1].document.querySelector('[data-pick]');console.log('new judge can pick:',!!picker);if(!picker)fail('new judge cannot pick');
 picker.click();await wait(500);console.log('result:',$(W[2],'.crown')?.textContent);
 // host uses Random on the next round
 await wait(4800);$(A,'#judgeopen')?.click();await wait(50);A.document.querySelector('[data-judge="random"]')?.click();await wait(400);
 const j2=judgeIdx();console.log('after host Random:',names[j2]);if(j2===j1||j2<0)fail('random did not pick a new judge');
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
