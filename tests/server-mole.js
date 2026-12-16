const {JSDOM}=require('jsdom');const fs=require('fs');
const rd=f=>fs.readFileSync('/home/claude/mbogi/'+f,'utf8');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'').replace('MODES.mole.hidden=true;','');
const retained={};const subs=[];const errs=[];
function fakeMqtt(){return{connect(){const h={};const c={connected:false,on(e,f){h[e]=f},subscribe(t,o,cb){subs.push({pre:t.replace('#',''),c:h});for(const k in retained)if(k.startsWith(t.replace('#','')))setTimeout(()=>h.message(k,Buffer.from(retained[k])));setTimeout(cb)},
publish(t,m,o){if(o&&o.retain)retained[t]=m;for(const s of subs)if(t.startsWith(s.pre))setTimeout(()=>s.c.message(t,Buffer.from(m)))},end(){}};setTimeout(()=>{c.connected=true;h.connect()});return c}}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
const submit=(w,id,val)=>{const f=w.document.getElementById(id);if(!f)return false;f.querySelector('input').value=val;f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));return true};
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(50);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(100);
 const code=$(A,'.roomcode').textContent;const W=[A];
 for(const n of ['Bee','Cee','Dee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(50);$(w,'#nm').value=n;$(w,'#join').click();await wait(100);W.push(w)}
 $(A,'[data-mode="mole"]').click();await wait(80);
 console.log('round options:',[...A.document.querySelectorAll('[data-count]')].map(b=>b.textContent+(b.getAttribute('aria-pressed')==='true'?'*':'')).join(' '));
 $(A,'[data-cr="1"]').click();await wait(60);$(A,'[data-count="3"]').click();await wait(30);$(A,'#start').click();await wait(120);
 for(let r=0;r<3;r++){
  for(const w of W){if(!/You are the Mole|secret word|Your secret ·.*[a-z]/.test(w.document.querySelector('#peek')?.textContent||'')||/Tap to see/.test(w.document.querySelector('#peek')?.textContent||''))w.document.querySelector('#peek')?.click()}await wait(50);
 const cards=W.map(w=>$(w,'#peek').textContent);
  const moleIdx=cards.findIndex(c=>c.includes('You are the Mole'));const word=cards.find(c=>!c.includes('Mole'));const wordOnly=(W.map(w=>$(w,'.dslot b')?.textContent).find(x=>x&&!/Mole|Secret word/i.test(x))||'').trim();
  console.log(`R${r+1} mole=${['Nate','Bee','Cee','Dee'][moleIdx]} | word card: ${word} | mole card: ${cards[moleIdx]}`);
  // typing preserved test
  W[1].document.getElementById('clue').value='half-typed';
  for(const [i,w] of W.entries()){if(i===1)continue;submit(w,'cluef','clue'+i);await wait(40)}
  await wait(60);const kept=W[1].document.getElementById('clue')?.value;submit(W[1],'cluef','clue1');await wait(120);
  if(r===0)console.log('  typed text kept through updates:',kept);
  // voting: round1 everyone votes mole ; round2 vote innocent ; round3 catch mole, mole guesses right
  const target=r===1?(moleIdx+1)%4:moleIdx;
  for(const [i,w] of W.entries()){const t=['Nate','Bee','Cee','Dee'][i===target?(target+1)%4:target];const b=[...w.document.querySelectorAll('[data-molevote]')].find(x=>x.textContent===t);b.click();await wait(40)}
  await wait(120);
  if($(W[moleIdx],'#guessf')){const secret=$(A,'.memecard')?.textContent;submit(W[moleIdx],'guessf',r===2?wordOnly:'wrong guess');await wait(120)}
  console.log('  result:',$(W[2],'.crown')?.textContent,'|',$(W[2],'p')?.textContent,'| scores',[...W[2].document.querySelectorAll('.chips')][1]?.textContent);
  $(A,'#next').click();await wait(120);
 }
 console.log('AWARDS:',$(W[1],'.crown')?.textContent,$(W[1],'.big')?.textContent,'|',[...W[1].document.querySelectorAll('.award')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | '));
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
