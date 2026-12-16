// Mbogi Mole: the secret card starts hidden, the Mole never gets the word (not even in the data),
// clues stay hidden until everyone has sent one, and the Mole is never the first player.
const {JSDOM}=require('jsdom');const WS=require('ws');const PORT=process.env.TEST_PORT||8099;
const html=require('./load.js')('index.html','ws://localhost:'+PORT).replace('MODES.mole.hidden=true;','');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);const fail=m=>errs.push('CHECK FAILED: '+m);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','h'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
const spy=(code,id)=>new Promise(res=>{const s=new WS('ws://localhost:'+PORT);s.on('open',()=>s.send(JSON.stringify({t:'hello',room:code,id})));s.on('message',d=>{const m=JSON.parse(d);if(m.k==='state'){s.close();res(m.m)}})});
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2000);
 const code=$(A,'.roomcode').textContent;const W=[A];for(const nm of ['Bee','Cee','Dee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(350);W.push(w)}
 $(A,'[data-mode="mole"]').click();await wait(200);$(A,'[data-count="3"]').click();await wait(150);$(A,'#start').click();await wait(500);
 const ids=W.map(w=>JSON.parse(w.localStorage.getItem('mbogi-me')).id);
 if(!W.every(w=>/Tap to see it/.test($(w,'#peek').textContent)))fail('secret card not hidden at start');
 for(const w of W)w.document.querySelector('#peek').click();await wait(50);
 const mi=W.findIndex(w=>/You are the Mole/.test($(w,'#peek').textContent));const word=$(W[(mi+1)%4],'.dslot b').textContent.trim();
 console.log('mole:',mi,'| a player sees:',$(W[(mi+1)%4],'#peek').textContent);
 {const bt=W[mi].document.getElementById('app').textContent,ix=bt.indexOf(word.trim());if(ix>=0){console.log('LEAK CONTEXT:',JSON.stringify(bt.slice(Math.max(0,ix-120),ix+60)));fail('word visible on the Mole page')}}
 const sm=await spy(code,ids[mi]);if(sm.secret||sm.qkey)fail('Mole raw state has the word');
 // the Mole is never chosen to go first
 const st0=await spy(code,ids[0]);if(st0.first===ids[mi])fail('Mole went first');
 // one player sends a clue: others must not receive its text yet
 const sender=(mi+1)%4,watcher=(mi+2)%4;const f=W[sender].document.getElementById('cluef');f.querySelector('input').value='secretclue';f.dispatchEvent(new W[sender].Event('submit',{bubbles:true,cancelable:true}));await wait(300);
 const sw=await spy(code,ids[watcher]);if(JSON.stringify(sw.clues).includes('secretclue'))fail('clue leaked before the round finished');
 if(!(sw.cluesIn||[]).includes(ids[sender]))fail('clue count missing');
 console.log('watcher sees clues:',JSON.stringify(sw.clues),'| clues in:',sw.cluesIn.length,'| pending text:',$(W[watcher],'.pending')?.textContent);
 if(/Nate|Bee|Cee|Dee/.test($(W[watcher],'.pending')?.textContent||''))fail('names shown in Mole waiting list');
 for(const [i,w] of W.entries()){if(i===sender)continue;const g=w.document.getElementById('cluef');g.querySelector('input').value='c'+i;g.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));await wait(80)}
 await wait(400);const after=await spy(code,ids[watcher]);if(!JSON.stringify(after.clues).includes('secretclue'))fail('clues not shown after round');
 console.log('after round clues visible:',JSON.stringify(after.clues[0]).includes('secretclue'),'| steps:',$(W[1],'.steps')?.textContent);
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
