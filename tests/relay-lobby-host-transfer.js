const {JSDOM}=require('jsdom');const fs=require('fs');
const rd=f=>fs.readFileSync('/home/claude/mbogi/'+f,'utf8');
const inl=f=>{const t='<script>'+rd(f)+'</script>';return ()=>t};
const html=require('./load.js')('index.html','');
const retained={};const subs=[];const errs=[];
function fakeMqtt(){return{connect(){const h={};const c={connected:false,on(e,f){h[e]=f},subscribe(t,o,cb){subs.push({pre:t.replace('#',''),c:h});for(const k in retained)if(k.startsWith(t.replace('#','')))setTimeout(()=>h.message(k,Buffer.from(retained[k])));setTimeout(cb)},
publish(t,m,o){if(o&&o.retain)retained[t]=m;for(const s of subs)if(t.startsWith(s.pre)&&!s.dead)setTimeout(()=>s.c.message(t,Buffer.from(m)))},end(){subs.filter(s=>s.c===h).forEach(s=>s.dead=true)}};setTimeout(()=>{c.connected=true;h.connect()});return c}}}
const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.mqtt=fakeMqtt();w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(80);
 console.log('home tiles:',[...A.document.querySelectorAll('.tiles .tile b')].map(x=>x.textContent).join(', '));
 $(A,'#nm').value='Nate';$(A,'#host').click();await wait(1800);
 const code=$(A,'.roomcode').textContent;console.log('QR svg present:',!!$(A,'.qr svg'),'| net:',$(A,'#nettxt').textContent,'hidden',$(A,'#net').hidden);
 console.log('dock (1 player):',$(A,'.dock').textContent.replace(/\s+/g,' '));
 const W=[A];for(const n of ['Bee','Cee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(60);$(w,'#nm').value=n;$(w,'#join').click();await wait(150);W.push(w)}
 console.log('chips on A:',[...A.document.querySelectorAll('.chips')[0].children].map(c=>c.textContent).join(' | '));console.log('dock (3):',$(A,'.dock').textContent.replace(/\s+/g,' '),'| guest dock:',$(W[1],'.dock').textContent.replace(/\s+/g,' '),'| guest rule:',$(W[1],'.rule')?.textContent);
 console.log('picker closed:',!$(A,'#picker').open);$(A,'#picker').open=true;$(A,'#picker').dispatchEvent(new A.Event('toggle'));$(A,'[data-mode="nhie"]').click();await wait(100);console.log('mode now:',$(A,'.picker b').textContent,'| picker open after pick:',$(A,'#picker').open,'| rule:',$(A,'.rule').textContent);
 // kick confirm
 $(A,'[data-kick]').click();await wait(50);console.log('kick armed text:',$(A,'[data-kick]').textContent,'players still',A.document.querySelectorAll('.chips')[0].children.length);
 await wait(3200);console.log('kick disarmed:',$(A,'[data-kick]').textContent);
 // start, pending names
 $(A,'[data-count="10"]').click();await wait(30);$(A,'#start').click();await wait(150);
 console.log('first-question rule:',$(W[1],'.rule')?.textContent,'| pending:',$(W[1],'.pending')?.textContent.replace(/\s+/g,' '));
 W[1].document.querySelector('[data-vote]').click();await wait(120);console.log('pending after Bee:',$(A,'.pending')?.textContent.replace(/\s+/g,' '));
 // leave confirm on guest
 $(W[2],'#leave').click();await wait(50);console.log('leave armed:',$(W[2],'#leave').textContent,'| still in game:',!!$(W[2],'.q'));
 // handover host to Bee mid-game? only lobby has it; go back to lobby via finishing quickly
 for(let i=0;i<10;i++){for(const w of W){w.document.querySelector('[data-vote]')?.click();await wait(20)}await wait(120);$(A,'#next')?.click();await wait(100)}
 $(A,'#again').click();await wait(150);
 $(A,'[data-handover]').click();await wait(400);
 console.log('after handover: A host?',!!$(A,'#start'),'| Bee host?',!!$(W[1],'#start'),'| Bee dock:',$(W[1],'.dock')?.textContent.replace(/\s+/g,' '));
 // takeover: Bee (host) disappears; Cee takes over using hoststate
 const C=W[2];const realNow=C.Date.now.bind(C.Date);C.Date.now=()=>realNow()+40000;C.document.querySelector('#leave')?.click();await wait(20);C.document.querySelector('#leave');C.Date.now=()=>realNow()+40000;await wait(10500);
 console.log('takeover banner shown to Cee:',!$(C,'#hostgone').hidden);$(C,'#takeover').click();await wait(400);
 console.log('Cee now host?',!!$(C,'#start'),'| Bee host?',!!$(W[1],'#start'),'| A sees host chip on:',[...A.document.querySelectorAll('.chip')].find(c=>c.textContent.includes('host'))?.textContent);
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
