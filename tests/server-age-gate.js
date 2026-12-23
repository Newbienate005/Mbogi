// 18+ gate: Spicy and Wild need the host to confirm "Everyone here is 18+" first, once per room and per host.
// The server refuses them otherwise, even for a phone that skips the dialog.
const {JSDOM}=require('jsdom');const WS=require('ws');const PORT=process.env.TEST_PORT||8099;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);const fail=m=>errs.push('CHECK FAILED: '+m);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','g'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
const spy=(code,id)=>new Promise(res=>{const s=new WS('ws://localhost:'+PORT);s.on('open',()=>s.send(JSON.stringify({t:'hello',room:code,id})));s.on('message',d=>{const m=JSON.parse(d);if(m.k==='state'){s.close();res(m.m)}})});
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(1000);
  const code=$(A,'.roomcode').textContent,B=mk('https://x.io/Mbogi/#'+code);await wait(100);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(400);
  const heat=async()=>(await spy(code,'tv')).heat;
  // a phone that skips the dialog gets nowhere, and only the host can confirm
  A.sendCmd('heat',1);A.sendCmd('heat',2);A.sendCmd('heat','1');B.sendCmd('adult',true);A.sendCmd('heat',2);await wait(200);
  if(await heat()!==0)fail('server allowed an 18+ deck with no confirmation');
  // the dialog: saying no keeps it clean
  $(A,'[data-heat="1"]').click();if(!$(A,'.age'))fail('no 18+ question');
  if(A.document.activeElement.id!=='ageno')fail('the safe answer should have the focus');
  $(A,'#ageno').click();await wait(200);if($(A,'.age')||await heat()!==0)fail('No should close the question and stay Clean');
  $(A,'[data-heat="2"]').click();A.document.dispatchEvent(new A.KeyboardEvent('keydown',{key:'Escape'}));await wait(200);
  if($(A,'.age')||await heat()!==0)fail('Escape should close the question and stay Clean');
  // yes turns it on, and it isn't asked again in this room
  $(A,'[data-heat="1"]').click();$(A,'#ageyes').click();await wait(300);if(await heat()!==1)fail('confirming did not turn Spicy on');
  $(A,'[data-heat="2"]').click();if($(A,'.age'))fail('asked twice');await wait(200);if(await heat()!==2)fail('Wild not on after confirming');
  // trivia has one deck: the heat level doesn't apply there, and comes back with the next game
  $(A,'[data-mode="trivia"]').click();await wait(250);if(await heat()!==0)fail('trivia marked 18+');if(/18\+/.test($(B,'#app').textContent))fail('guest sees an 18+ tag on trivia');
  $(A,'[data-mode="likely"]').click();await wait(250);if(await heat()!==2)fail('heat level lost after trivia');
  // a new host has to confirm for themselves
  $(A,'[data-handover]').click();await wait(400);B.sendCmd('heat',0);await wait(200);B.sendCmd('heat',1);await wait(200);
  if(await heat()!==0)fail('new host inherited the confirmation');
  $(B,'[data-heat="1"]').click();if(!$(B,'.age'))fail('new host not asked');else $(B,'#ageyes').click();await wait(300);if(await heat()!==1)fail('new host could not confirm');
  console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
