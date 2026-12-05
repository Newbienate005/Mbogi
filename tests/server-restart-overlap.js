// Railway starts the new server before stopping the old one. A vote cast in that gap, on the old server,
// must still be there when phones reconnect to the new one.
const WebSocket=require('ws');const {spawn}=require('child_process');const fs=require('fs'),os=require('os'),path=require('path');
const DATA=fs.mkdtempSync(path.join(os.tmpdir(),'mbogi-overlap-'));const wait=ms=>new Promise(r=>setTimeout(r,ms));
const P1=String(19900+Math.floor(Math.random()*40)),P2=String(+P1+50);let log='';
async function start(port){const s=spawn(process.execPath,[path.join(__dirname,'..','server','index.js')],{env:Object.assign({},process.env,{PORT:port,DATA_DIR:DATA}),stdio:['ignore','pipe','pipe']});
  s.stdout.on('data',d=>log+=d);s.stderr.on('data',d=>log+=d);
  for(let i=0;i<50;i++){try{const r=await fetch('http://localhost:'+port+'/health');if(r.ok)return s}catch{}await wait(100)}throw new Error('no start')}
function phone(port,code,id,name){return new Promise(res=>{const ws=new WebSocket('ws://localhost:'+port);const p={ws,st:null,send:(k,m)=>ws.send(JSON.stringify({t:'pub',k,m:Object.assign({id},m)}))};
  ws.on('open',()=>ws.send(JSON.stringify({t:'hello',room:code,id})));
  ws.on('message',b=>{const d=JSON.parse(b);if(d.t==='hello-ok'){p.send('join',{name});res(p)}if(d.t==='msg'&&d.k==='state')p.st=d.m});})}
(async()=>{
  const A=await start(P1);
  const {code}=await (await fetch(`http://localhost:${P1}/newroom?id=h`)).json();
  const H=await phone(P1,code,'h','Nate'),B=await phone(P1,code,'b','Bee'),C=await phone(P1,code,'c','Cee');await wait(200);
  H.send('cmd',{c:'start'});await wait(200);
  H.send('vote',{qi:0,target:'b'});await wait(3500);           // saved to disk
  const N=await start(P2);                                      // new server boots with 1 vote on disk
  B.send('vote',{qi:0,target:'c'});await wait(200);              // vote lands on the OLD server during the overlap
  console.log('old server votes:',H.st.voted.length);
  const done=new Promise(r=>A.on('exit',r));A.kill('SIGTERM');await done;   // old server saves on its way out
  const C2=await phone(P2,code,'c','Cee');await wait(200);
  console.log('new server votes after reconnect:',C2.st.voted.length,'| phase',C2.st.phase);
  if(C2.st.voted.length!==2)throw new Error('lost the vote cast during the overlap');
  C2.send('vote',{qi:0,target:'h'});await wait(300);
  console.log('round finishes:',C2.st.phase);
  {const gone=new Promise(r=>N.on('exit',r));N.kill();await gone}
  try{fs.rmSync(DATA,{recursive:true,force:true})}catch{}console.log('errors',[]);process.exit(0);
})().catch(e=>{console.error(e);console.error(log);process.exit(1)});
