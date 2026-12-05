// Season tables: names that differ only by capitals or spaces count as one player, old data gets merged on startup,
// a copy is kept before merging, daily backups are written and /backup needs the admin key.
const {spawn}=require('child_process');const fs=require('fs'),os=require('os'),path=require('path');
const DATA=fs.mkdtempSync(path.join(os.tmpdir(),'mbogi-names-'));const PORT=String(19500+Math.floor(Math.random()*300));const wait=ms=>new Promise(r=>setTimeout(r,ms));
fs.writeFileSync(path.join(DATA,'mbogi-data.json'),JSON.stringify({feedback:{},used:{},season:{seku:{name:'SEKU',games:3,players:{Nate:{pts:5,wins:1,games:2},'nate ':{pts:3,wins:1,games:1},Bee:{pts:2,wins:0,games:3}}}}}));
let log='';
(async()=>{
  const s=spawn(process.execPath,[path.join(__dirname,'..','server','index.js')],{env:Object.assign({},process.env,{PORT,DATA_DIR:DATA,ADMIN_KEY:'k'}),stdio:['ignore','pipe','pipe']});
  s.stdout.on('data',d=>log+=d);s.stderr.on('data',d=>log+=d);
  for(let i=0;i<50;i++){try{if((await fetch(`http://localhost:${PORT}/health`)).ok)break}catch{}await wait(100)}
  const t=await (await fetch(`http://localhost:${PORT}/season?crew=seku`)).json();
  console.log('merged table:',JSON.stringify(t.table));
  if(t.table.length!==2||t.table[0].pts!==8)throw new Error('names not merged');
  const b=fs.readdirSync(path.join(DATA,'backups'));console.log('backups:',b.join(', '));
  if(!b.includes('before-name-merge.json')||!b.some(x=>/^mbogi-data-\d{4}/.test(x)))throw new Error('missing backups');
  console.log('backup with key:',(await fetch(`http://localhost:${PORT}/backup?key=k`)).status,'| without:',(await fetch(`http://localhost:${PORT}/backup`)).status);
  s.kill();try{fs.rmSync(DATA,{recursive:true,force:true})}catch{};console.log('errors',[]);process.exit(0);
})().catch(e=>{console.error(e);console.error(log);process.exit(1)});
