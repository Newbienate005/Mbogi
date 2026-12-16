const {JSDOM}=require('jsdom');const fs=require('fs');
const rd=f=>fs.readFileSync('/home/claude/mbogi/'+f,'utf8');const inl=f=>{const t='<script>'+rd(f)+'</script>';return()=>t};
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'').replace('MODES.mole.hidden=true;','');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
let n=0;function mk(url){const d=new JSDOM(html,{url:url.replace('x.io','p'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}});return d.window}
const submit=(w,id,val)=>{const f=w.document.getElementById(id);if(!f)return false;f.querySelector('input').value=val;f.dispatchEvent(new w.Event('submit',{bubbles:true,cancelable:true}));return true};
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2500);
 const code=$(A,'.roomcode').textContent;console.log('room',code,'| footer:',$(A,'#relaynote').textContent,'| net:',$(A,'#nettxt').textContent);
 const W=[A];for(const nm of ['Bee','Cee','Dee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(400);W.push(w)}
 console.log('players on host:',[...A.document.querySelectorAll('.chips')[0].children].map(c=>c.textContent).join(' | '));
 // MOLE secrecy
 $(A,'[data-mode="mole"]').click();await wait(200);$(A,'[data-cr="1"]').click();await wait(150);$(A,'#hint').checked=false;$(A,'#hint').dispatchEvent(new A.Event('change',{bubbles:true}));await wait(150);$(A,'[data-count="3"]').click();await wait(50);$(A,'#start').click();await wait(400);
 // inspect raw state received by each guest via their ws: read rendered text + internal ST not accessible -> check DOM and re-request raw by opening a spy socket
 for(const w of W){if(!/You are the Mole|secret word|Your secret ·.*[a-z]/.test(w.document.querySelector('#peek')?.textContent||'')||/Tap to see/.test(w.document.querySelector('#peek')?.textContent||''))w.document.querySelector('#peek')?.click()}await wait(50);
 const cards=W.map(w=>$(w,'#peek').textContent);console.log('cards:',cards.map((c,i)=>['Nate','Bee','Cee','Dee'][i]+': '+c).join(' || '));
 const WS=require('ws');
 const spy=async id=>new Promise(res=>{const s=new WS('ws://localhost:'+(process.env.TEST_PORT||8099)+'');s.on('open',()=>s.send(JSON.stringify({t:'hello',room:code,id})));s.on('message',d=>{const m=JSON.parse(d);if(m.k==='state'){s.close();res(m.m)}})});
 const ids=W.map(w=>w.localStorage.getItem('mbogi-me')&&JSON.parse(w.localStorage.getItem('mbogi-me')).id);
 for(const [i,id] of ids.entries()){if(i===0)continue;const st=await spy(id);console.log(`raw state for ${['Nate','Bee','Cee','Dee'][i]}: secret=${st.secret===undefined?'HIDDEN':st.secret} mole=${st.mole===undefined?'HIDDEN':(st.mole===id?'me':'LEAK')} cat=${st.cat===undefined?'HIDDEN':st.cat}`)}
 const stranger=await spy('stranger123');console.log('raw state for an outsider: secret=',stranger.secret,'mole=',stranger.mole===undefined?'HIDDEN':'LEAK');
 // fake state from non-host should be ignored
 await new Promise(res=>{const s=new WS('ws://localhost:'+(process.env.TEST_PORT||8099)+'');s.on('open',()=>{s.send(JSON.stringify({t:'hello',room:code,id:ids[1]}));setTimeout(()=>{s.send(JSON.stringify({t:'pub',k:'state',m:{hostId:ids[1],phase:'lobby',players:[]}}));setTimeout(()=>{s.close();res()},300)},200)})});
 await wait(200);console.log('after fake state from Bee, host still runs game:',!!($(A,'.memecard')||$(A,'#peek')),'| Bee sees phase still question:',!!($(W[1],'.memecard')||$(W[1],'#peek')));
 // play the round
 for(const w of W){submit(w,'cluef','clue');await wait(80)}await wait(300);
 for(const w of W){w.document.querySelector('[data-molevote]')?.click();await wait(80)}await wait(400);
 const g=W.find(w=>$(w,'#guessf'));if(g){submit(g,'guessf','x');await wait(300)}
 console.log('round result:',$(W[2],'.crown')?.textContent,'|',$(W[2],'.memecard')?.textContent);
 $(A,'#next').click();await wait(300);$(A,'#next')?.click();
 // back to lobby via leave & re-host? Test Cap It hands: end game quickly
 for(let i=0;i<4;i++){for(const w of W){submit(w,'cluef','c');await wait(40)}await wait(200);for(const w of W){w.document.querySelector('[data-molevote]')?.click();await wait(40)}await wait(300);const gg=W.find(w=>$(w,'#guessf'));if(gg){submit(gg,'guessf','x');await wait(200)}$(A,'#next')?.click();await wait(300)}
 $(A,'#again')?.click();await wait(300);
 $(A,'[data-mode="meme"]').click();await wait(200);$(A,'[data-count="10"]').click();await wait(50);$(A,'#start').click();await wait(500);
 const st2=await spy(ids[1]);console.log('Cap It hands visible to Bee:',Object.keys(st2.hands||{}).length,'(own only =',Object.keys(st2.hands||{})[0]===ids[1],')');
 // handover to Cee in lobby
 // takeover test: kill host socket
 A.close();await wait(500);
 const C=W[2];const realNow=C.Date.now;
 C.document.getElementById('hostgone').hidden=false;
 // server refuses before 30s quiet? host disconnected => allowed immediately
 $(C,'#takeover').click();await wait(800);
 console.log('after host left, Cee took over:',!!(C.document.querySelector('.memecard')||C.document.querySelector('#peek')),'| Cee is host (has Judge now / Skip btn):',!!$(C,'#reveal')||!!$(C,'#next'),'| err:',$(C,'.warn:not([hidden])')?.textContent||'none');
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
