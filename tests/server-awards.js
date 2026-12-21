// Mbogi Awards: vote for the friend who deserves each award. No voting for yourself.
// Checks: needs 4 players, no heat picker, your own name can't be picked (and the server refuses a forged self-vote),
// good awards and roasts take turns, a tie shares the award, nobody learns who voted for whom, and the end awards.
const {JSDOM}=require('jsdom');const WS=require('ws');const PORT=process.env.TEST_PORT||8099;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);const fail=m=>errs.push('CHECK FAILED: '+m);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','a'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
const spy=(code,id)=>new Promise(res=>{const s=new WS('ws://localhost:'+PORT);s.on('open',()=>s.send(JSON.stringify({t:'hello',room:code,id})));s.on('message',d=>{const m=JSON.parse(d);if(m.k==='state'){s.close();res(m.m)}})});
const closeHowto=w=>{const b=w.document.querySelector('.howto button');if(b)b.click()};
const vote=(w,id)=>{const b=w.document.querySelector(`[data-vote="${id}"]`);if(b)b.click();else fail('no vote button for '+id)};
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(100);
  if(!$(A,'.ggrid [data-start="awards"]'))fail('Mbogi Awards missing from the home grid');
  $(A,'#nm').value='Nate';$(A,'#host').click();await wait(2000);
  const code=$(A,'.roomcode').textContent;const W=[A];
  for(const nm of ['Bee','Cee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(350);W.push(w)}
  if(!$(A,'[data-mode="awards"]'))fail('Mbogi Awards missing from the mode picker');
  $(A,'[data-mode="awards"]').click();await wait(200);
  if($(A,'[data-heat]'))fail('Mbogi Awards should have no heat level');
  if(!$(A,'#roasts'))fail('no roasts switch');
  if(!$(A,'#start').disabled)fail('start should wait for a 4th player');
  {const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value='Dee';$(w,'#join').click();await wait(400);W.push(w)}
  if($(A,'#start').disabled)fail('start still disabled with 4 players');
  $(A,'[data-count="10"]').click();await wait(150);$(A,'#start').click();await wait(500);
  W.forEach(closeHowto);await wait(50);
  const ids=W.map(w=>JSON.parse(w.localStorage.getItem('mbogi-me')).id);
  if($(A,`[data-vote="${ids[0]}"]`))fail('your own name can be picked');
  if(!$(A,'.awcard'))fail('no award card');
  A.sendVote(ids[0]);await wait(300);   // a forged self-vote
  let s=await spy(code,ids[1]);
  if((s.voted||[]).includes(ids[0]))fail('the server took a self-vote');
  if(!Array.isArray(s.q)||s.q[2]!=='good')fail('the first award should be a good one: '+JSON.stringify(s.q));
  vote(W[0],ids[1]);vote(W[1],ids[2]);vote(W[2],ids[1]);vote(W[3],ids[2]);await wait(400);
  s=await spy(code,ids[3]);
  if(s.phase!=='results')fail('no reveal after all votes, phase '+s.phase);
  const r=s.res||{};if((r.winners||[]).length!==2)fail('a tie should share the award: '+JSON.stringify(r));
  if(JSON.stringify(r).includes(ids[0])||JSON.stringify(r).includes(ids[2]))fail('the results give away who voted');
  await wait(1700);if(!/Wamegawana/.test($(W[3],'#app').textContent))fail('shared award not shown');
  const sides=[s.q[2]];
  for(let i=1;i<10;i++){
    $(A,'#next').click();await wait(350);
    W.forEach((w,j)=>vote(w,ids[j===3?0:3]));await wait(400);
    const t=await spy(code,ids[0]);sides.push(t.q&&t.q[2]);
    if(t.phase!=='results')fail('round '+(i+1)+' did not reveal');
    await wait(1600);
  }
  console.log('sides:',sides.join(' '));
  for(let i=1;i<sides.length;i++)if(sides[i]===sides[i-1])fail('two '+sides[i]+' awards in a row');
  $(A,'#next').click();await wait(400);
  const aw=await spy(code,ids[0]);if(aw.phase!=='awards')fail('expected awards, got '+aw.phase);
  console.log('award:',aw.awards&&aw.awards.label,'|',(aw.awards&&aw.awards.list||[]).map(x=>x.n+' '+x.line+' ('+x.detail+')').join(' · '));
  if(!aw.awards||aw.awards.label!=='Golden Child wa Mbogi')fail('award label');
  if(!aw.awards.list.some(x=>/Problem Child wa Mbogi/.test(x.detail)))fail('no Problem Child');
  console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
