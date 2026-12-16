// Who Said That?: everyone answers, answers come up one at a time unsigned, everyone but the writer guesses.
// Checks: nobody (not even in the raw data) learns who wrote an answer before its reveal, the writer can't guess,
// scoring (1 per right guess, 1 to the writer per person fooled), Mole is off the menu, and the awards.
const {JSDOM}=require('jsdom');const WS=require('ws');const PORT=process.env.TEST_PORT||8099;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);const fail=m=>errs.push('CHECK FAILED: '+m);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','w'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
const spy=(code,id)=>new Promise(res=>{const s=new WS('ws://localhost:'+PORT);s.on('open',()=>s.send(JSON.stringify({t:'hello',room:code,id})));s.on('message',d=>{const m=JSON.parse(d);if(m.k==='state'){s.close();res(m.m)}})});
const submit=(w,v)=>{const f=w.document.getElementById('wstf');f.querySelector('input').value=v;f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}))};
const closeHowto=w=>{const b=w.document.querySelector('.howto button');if(b)b.click()};
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2000);
  const code=$(A,'.roomcode').textContent;const W=[A];
  for(const nm of ['Bee','Cee','Dee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(350);W.push(w)}
  const names=['Nate','Bee','Cee','Dee'];
  if($(A,'.ggrid [data-start="mole"]'))fail('Mole still on the home grid');
  if($(A,'[data-mode="mole"]'))fail('Mole still in the mode picker');
  if(!$(A,'[data-mode="wst"]'))fail('Who Said That? missing from the mode picker');
  $(A,'[data-mode="wst"]').click();await wait(200);$(A,'[data-count="3"]').click();await wait(150);$(A,'#start').click();await wait(500);
  W.forEach(closeHowto);await wait(50);
  const ids=W.map(w=>JSON.parse(w.localStorage.getItem('mbogi-me')).id);
  if(!$(A,'#wstf'))fail('no answer box');
  // answers don't leak while people are still writing
  submit(W[1],'secret-bee');await wait(300);
  const s1=await spy(code,ids[2]);if(JSON.stringify(s1).includes('secret-bee'))fail('answer leaked during writing');
  if(!(s1.answered||[]).includes(ids[1]))fail('answered list missing Bee');
  submit(W[1],'Pilau at grandma\'s');await wait(150);   // changing your answer is allowed
  submit(W[0],'Chapati');submit(W[2],'Mandazi');submit(W[3],'Ugali');await wait(500);
  const st=await spy(code,ids[0]);if(st.phase!=='whose')fail('did not move to guessing, phase '+st.phase);
  // the guessing view: one writer sees "That's yours", the others see names, and nobody gets the writer id
  let total=0;const seen=new Set();
  for(let step=0;step<4;step++){
    const views=await Promise.all(ids.map(id=>spy(code,id)));
    if(views.some(v=>'wauthor' in v||'author' in v))fail('writer id sent before the reveal');
    const tv=await spy(code,'outsider-tv');if('wauthor' in tv||'yours' in tv)fail('TV got writer info');
    const wi=views.findIndex(v=>v.yours);if(wi<0||views.filter(v=>v.yours).length!==1){fail('exactly one phone should own the answer');break}
    seen.add(views[0].ans);
    if(!/That's yours/.test($(W[wi],'#app').textContent))fail('writer not told it is theirs');
    if($(W[wi],'[data-wstguess]'))fail('writer can guess');
    // everyone else guesses: player after the writer guesses right, the rest guess wrong
    const rightI=(wi+1)%4;
    for(const [i,w] of W.entries()){if(i===wi)continue;const target=i===rightI?ids[wi]:ids.find((x,j)=>j!==wi&&j!==i);w.document.querySelector(`[data-wstguess="${target}"]`).click();await wait(60)}
    await wait(400);
    const r=await spy(code,ids[0]);if(r.phase!=='results'){fail('no reveal after all guesses, phase '+r.phase);break}
    if(r.author!==ids[wi])fail('wrong author at reveal');
    if(r.delta[ids[rightI]]!==1)fail('right guesser not +1');
    if(r.delta[ids[wi]]!==2)fail('writer should get 2 for fooling 2, got '+r.delta[ids[wi]]);
    if(!new RegExp(names[wi]).test($(W[rightI],'.big').textContent))fail('reveal name missing');
    total+=3;
    $(A,'#next').click();await wait(400);
  }
  if(seen.size!==4)fail('expected 4 different answers, saw '+[...seen].join('|'));
  const after=await spy(code,ids[0]);if(after.phase!=='question'||after.qi!==1)fail('should be on prompt 2, got '+after.phase+' '+after.qi);
  const sum=Object.values(after.board||{}).length;void sum;
  // host can skip ahead: reveal now with only two answers in
  submit(W[0],'a');submit(W[1],'b');await wait(300);$(A,'#reveal').click();await wait(300);
  const sk=await spy(code,ids[0]);if(sk.phase!=='whose'||sk.an!==2)fail('host skip should guess between 2 answers, got '+sk.phase+' '+sk.an);
  $(A,'#reveal').click();await wait(300);$(A,'#next').click();await wait(300);$(A,'#reveal').click();await wait(300);$(A,'#next').click();await wait(300);
  // prompt 3: skip with no answers at all goes straight on to the awards
  $(A,'#reveal').click();await wait(400);
  const aw=await spy(code,ids[0]);if(aw.phase!=='awards')fail('expected awards, got '+aw.phase);
  console.log('award:',aw.awards&&aw.awards.label,'|',(aw.awards&&aw.awards.list||[]).map(x=>x.n+' '+x.line+' ('+x.detail+')').join(' · '));
  if(!aw.awards||aw.awards.label!=='Reads the room')fail('award label');
  console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
