const {JSDOM}=require('jsdom');const fs=require('fs');
const rd=f=>fs.readFileSync('/home/claude/mbogi/'+f,'utf8');const inl=f=>{const t='<script>'+rd(f)+'</script>';return()=>t};
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','q'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
 const A=mk('https://x.io/Mbogi/');await wait(100);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(2200);
 const code=$(A,'.roomcode').textContent;const W=[A];
 for(const nm of ['Bee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(100);$(w,'#nm').value=nm;$(w,'#join').click();await wait(400);W.push(w)}
 $(A,'#start').click();await wait(300);
 A.document.querySelector('[data-vote]').click();await wait(200);
 console.log('guest has switch btn?',!!$(W[1],'#switchopen'),'| host has?',!!$(A,'#switchopen'));
 $(A,'#switchopen').click();await wait(50);
 console.log('options:',[...A.document.querySelectorAll('[data-switch]')].map(b=>b.querySelector('b')?.textContent||b.textContent).join(', '),'| disabled:',[...A.document.querySelectorAll('[data-switch]:disabled')].map(b=>b.querySelector('b').textContent).join(', '));
 $(A,'[data-switch="trivia"]').click();await wait(400);
 console.log('Bee now sees:',$(W[1],'.rule')?.textContent,'| q:',$(W[1],'.q')?.textContent);
 $(A,'#switchopen').click();await wait(50);$(A,'[data-switch="lobby"]').click();await wait(400);
 console.log('back to lobby: host dock:',$(A,'.dock')?.textContent,'| Bee dock:',$(W[1],'.dock')?.textContent);
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
