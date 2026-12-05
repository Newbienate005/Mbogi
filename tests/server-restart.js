// The server restarts mid-game (like a Railway redeploy): the room, the question and the votes already cast survive,
// phones reconnect on their own and the game carries on. Runs its own server so it can stop and start it.
const {JSDOM}=require('jsdom');const {spawn}=require('child_process');const fs=require('fs'),os=require('os'),path=require('path');
const PORT=String(19000+Math.floor(Math.random()*900));const DATA=fs.mkdtempSync(path.join(os.tmpdir(),'mbogi-restart-'));
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
let srv=null,log='';
async function start(){srv=spawn(process.execPath,[path.join(__dirname,'..','server','index.js')],{env:Object.assign({},process.env,{PORT,DATA_DIR:DATA}),stdio:['ignore','pipe','pipe']});
  srv.stdout.on('data',d=>log+=d);srv.stderr.on('data',d=>log+=d);
  for(let i=0;i<50;i++){try{const r=await fetch('http://localhost:'+PORT+'/health');if(r.ok)return}catch{}await wait(100)}throw new Error('server did not start')}
async function stop(){const done=new Promise(r=>srv.on('exit',r));srv.kill('SIGTERM');await done}
(async()=>{
  await start();
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const code=$(A,'.roomcode').textContent;const W=[A];
  for(const n of ['Bee','Cee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(80);$(w,'#nm').value=n;$(w,'#join').click();await wait(300);W.push(w)}
  $(A,'[data-count="10"]').click();await wait(100);$(A,'#start').click();await wait(400);
  const q=$(A,'.q').textContent;
  $(A,'[data-vote]').click();$(W[1],'[data-vote]').click();await wait(400);
  console.log('before restart:',q,'|',$(A,'.meta span:last-child').textContent);
  await stop();
  console.log('shutdown log:',/saved 1 rooms/.test(log));
  await wait(300);
  console.log('phones told:',$(W[2],'.warn')?.textContent);
  await start();
  console.log('startup log:',/restored 1 live rooms/.test(log));
  await wait(3500);   // phones retry with a short backoff
  console.log('after restart:',$(W[2],'.q')?.textContent,'|',$(W[2],'.meta span:last-child')?.textContent,'| warning gone:',!$(W[2],'.warn:not([hidden])'));
  if($(W[2],'.q')?.textContent!==q)throw new Error('question lost');
  $(W[2],'[data-vote]').click();await wait(500);
  console.log('carries on to results:',!!$(A,'.res'),'| host still host:',!!$(A,'#next'));
  if(!$(A,'.res'))throw new Error('no results after restart');
  await stop();try{fs.rmSync(DATA,{recursive:true,force:true})}catch{};
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);console.error(log);try{srv.kill()}catch{}process.exit(1)});
