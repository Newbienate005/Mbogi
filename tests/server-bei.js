// Bei Gani?: everyone guesses a price in shillings; closest scores most.
// Checks: the price never reaches the phones before the reveal, a junk guess is ignored, guesses can change,
// scoring (spot on = 1,000 + 200 Bei poa bonus, double = about 369), host reveal, and the awards.
const {JSDOM}=require('jsdom');const WS=require('ws');const PORT=process.env.TEST_PORT||8099;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);const fail=m=>errs.push('CHECK FAILED: '+m);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','b'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
const spy=(code,id)=>new Promise(res=>{const s=new WS('ws://localhost:'+PORT);s.on('open',()=>s.send(JSON.stringify({t:'hello',room:code,id})));s.on('message',d=>{const m=JSON.parse(d);if(m.k==='state'){s.close();res(m.m)}})});
const guess=(w,v)=>{const f=w.document.getElementById('beif');f.querySelector('input').value=v;f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))};
const closeHowto=w=>{const b=w.document.querySelector('.howto button');if(b)b.click()};
const PRICES=(()=>{const w={};new Function('window',require('fs').readFileSync(require('path').join(__dirname,'..','prices.js'),'utf8'))(w);return w.MBOGI_BEI})();
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(100);
  if(!$(A,'.ggrid [data-start="bei"]'))fail('Bei Gani missing from the home grid');   // the home screen, before hosting
  $(A,'#nm').value='Nate';$(A,'#host').click();await wait(2000);
  const code=$(A,'.roomcode').textContent;const W=[A];
  for(const nm of ['Bee','Cee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(350);W.push(w)}
  if(!$(A,'[data-mode="bei"]'))fail('Bei Gani missing from the mode picker');
  $(A,'[data-mode="bei"]').click();await wait(200);
  if($(A,'[data-heat]'))fail('Bei Gani should have no heat level');
  $(A,'[data-count="10"]').click();await wait(150);$(A,'#start').click();await wait(500);
  W.forEach(closeHowto);await wait(50);
  const ids=W.map(w=>JSON.parse(w.localStorage.getItem('mbogi-me')).id);
  if(!$(A,'#beif'))fail('no guess box');
  const s0=await spy(code,ids[1]);
  const item=PRICES.find(q=>q[0]===s0.q);if(!item){fail('question is not a deck item: '+JSON.stringify(s0.q));console.log('errors',errs);process.exit(0)}
  const price=item[1];
  if('price' in s0||s0.qkey||JSON.stringify(s0).includes(item[2]))fail('price info sent before the reveal');
  guess(W[1],'not a number');await wait(250);
  let s1=await spy(code,ids[0]);if((s1.answered||[]).includes(ids[1]))fail('junk guess counted');
  guess(W[1],String(price*5));await wait(200);guess(W[1],String(price*2));await wait(200);   // changing your guess is allowed
  s1=await spy(code,ids[2]);if(!(s1.answered||[]).includes(ids[1]))fail('Bee guess not counted');
  if(JSON.stringify(s1).includes(String(price*2)))fail('a guess leaked before the reveal');
  guess(W[0],price.toLocaleString('en-US'));guess(W[2],String(Math.max(1,Math.round(price/3))));await wait(600);
  const r=await spy(code,ids[0]);if(r.phase!=='results'){fail('no reveal after all guesses, phase '+r.phase);console.log('errors',errs);process.exit(0)}
  if(r.price!==price)fail('wrong price at reveal');
  const g=Object.fromEntries((r.guesses||[]).map(x=>[x.id,x]));
  if(!g[ids[0]]||g[ids[0]].pts!==1200||!g[ids[0]].best)fail('spot on should be 1,200 with the bonus, got '+JSON.stringify(g[ids[0]]));
  if(!g[ids[1]]||Math.abs(g[ids[1]].pts-369)>2)fail('double should be about 369, got '+JSON.stringify(g[ids[1]]));
  if(!g[ids[2]]||g[ids[2]].pts>5)fail('a third should be about 0, got '+JSON.stringify(g[ids[2]]));
  if(!/Bei ni/.test($(W[1],'#app').textContent))fail('results screen missing');
  $(A,'#next').click();await wait(400);
  guess(W[2],'50');await wait(200);$(A,'#reveal').click();await wait(400);
  const r2=await spy(code,ids[0]);if(r2.phase!=='results'||(r2.guesses||[]).length!==1)fail('host reveal with one guess, got '+r2.phase);
  for(let i=2;i<10;i++){$(A,'#next').click();await wait(250);$(A,'#reveal').click();await wait(250)}
  $(A,'#next').click();await wait(400);
  const aw=await spy(code,ids[0]);if(aw.phase!=='awards')fail('expected awards, got '+aw.phase);
  console.log('award:',aw.awards&&aw.awards.label,'|',(aw.awards&&aw.awards.list||[]).map(x=>x.n+' '+x.line+' ('+x.detail+')').join(' · '));
  if(!aw.awards||aw.awards.label!=='Bei Master')fail('award label');
  console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
