const {JSDOM}=require('jsdom');const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','c'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2200);
 const code=$(A,'.roomcode').textContent;const B=mk('https://x.io/Mbogi/#'+code);await wait(100);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(500);
 $(A,'#custombox').open=true;$(A,'#customtext').value='get lost going to Kitui\nfinish the SEKU wifi bundle\neat all the mabuyu';$(A,'#customonly').checked=true;$(A,'#customsave').click();await wait(400);
 console.log('summary:',$(A,'#custombox summary b').textContent,'| saved locally:',A.localStorage.getItem('mbogi-custom'));
 $(A,'#crew').value='SEKU Mbogi';$(A,'#crewsave').click();await wait(300);
 console.log('fresh line:',[...A.document.querySelectorAll('.muted.small')].map(p=>p.textContent).find(t=>t.includes('not played')));
 $(A,'[data-count="10"]').click();await wait(200);$(A,'#start').click();await wait(400);
 $(B,'[data-rateq="down"]').click();await wait(400);console.log('rate bar after vote:',$(B,'.rate-q').textContent);
 const qs=[];for(let i=0;i<10;i++){if(!$(B,'.q'))break;qs.push($(B,'.q').textContent);for(const w of [A,B]){w.document.querySelector('[data-vote]').click();await wait(60)}await wait(200);$(A,'#next')?.click();await wait(250)}
 console.log('questions played:',qs.join(' | '));
 console.log('awards season:',$(B,'.season')?$(B,'.season').textContent.replace(/\s+/g,' ').slice(0,160):'none');const fb=await (await fetch('http://localhost:'+(process.env.TEST_PORT||8099)+'/feedback?key=k')).json();console.log('feedback stored:',JSON.stringify(fb.list));const se=await (await fetch('http://localhost:'+(process.env.TEST_PORT||8099)+'/season?crew=seku%20mbogi')).json();console.log('season api:',JSON.stringify(se));
 // a new room from same phone: customs re-sent automatically
 $(A,'#again')?.click();await wait(200);
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
