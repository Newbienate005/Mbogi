// Suggest a question: a player sends one from the game, it waits for approval,
// once approved it joins the deck; rejected ones don't; repeats are ignored; the inbox needs the admin key.
const {JSDOM}=require('jsdom');const WebSocket=require('ws');
const PORT=process.env.TEST_PORT||8099,BASE='http://localhost:'+PORT;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
const post=(p,b)=>fetch(BASE+p,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(r=>r.json());
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const code=$(A,'.roomcode').textContent;
  const B=mk('https://x.io/Mbogi/#'+code);await wait(80);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(300);
  const tv=new WebSocket('ws://localhost:'+PORT);let S=null;tv.onmessage=e=>{const d=JSON.parse(e.data);if(d.k==='state')S=d.m};
  const hostId=JSON.parse(A.localStorage.getItem('mbogi-me')).id;const cmd=(c,a)=>tv.send(JSON.stringify({t:'pub',k:'cmd',m:{id:hostId,c,a}}));
  await new Promise(r=>tv.onopen=r);tv.send(JSON.stringify({t:'hello',room:code,id:hostId,v:99}));await wait(300);
  const pool0=S.pool;
  $(A,'#start').click();await wait(400);

  // B opens the sheet from the rating row and sends two lines
  $(B,'[data-suggest]').click();await wait(50);
  console.log('sheet:',$(B,'.sug h2')?.textContent,'| game preselected:',$(B,'#sugmode').value);
  if($(B,'#sugmode').value!=='likely')throw new Error('wrong game preselected');
  const uniq='forget '+Date.now()+' at the stage';
  $(B,'#sugtext').value=uniq+'\nsell their shoes for data bundles '+Date.now();$(B,'#sugsend').click();await wait(400);
  console.log('after send:',$(B,'#sugmsg').textContent);if(!/Sent/.test($(B,'#sugmsg').textContent))throw new Error('not sent');
  $(B,'#sugtext').value=uniq;$(B,'#sugsend').click();await wait(400);
  console.log('repeat:',$(B,'#sugmsg').textContent);if(!/already/.test($(B,'#sugmsg').textContent))throw new Error('repeat accepted');
  $(B,'#sugclose').click();

  // admin
  const no=await fetch(BASE+'/suggestions?key=wrong');console.log('wrong key:',no.status);if(no.status!==403)throw new Error('inbox open without key');
  let inbox=await (await fetch(BASE+'/suggestions?key=k')).json();
  const mine=inbox.pending.filter(x=>x.from==='Bee');console.log('pending from Bee:',mine.length,'|',mine.map(x=>x.mode+'/'+x.heat).join(' '));
  if(mine.length!==2)throw new Error('expected 2 pending');
  inbox=await post('/suggestions',{key:'k',id:mine[0].id,ok:true,text:mine[0].text+' again'});
  inbox=await post('/suggestions',{key:'k',id:mine[1].id,ok:false});
  console.log('decided:',inbox.decided.slice(0,2).map(x=>x.status).join(','),'| approved total',inbox.approvedCount);

  cmd('again');await wait(400);
  console.log('deck before',pool0,'after',S.pool);if(S.pool!==pool0+1)throw new Error('approved question not in the deck');
  // the spicy deck doesn't get a clean suggestion
  cmd('adult',true);cmd('heat',1);await wait(300);const sp=S.pool;cmd('heat',0);await wait(300);
  console.log('spicy deck size',sp,'clean',S.pool);if(S.pool!==pool0+1)throw new Error('clean deck changed');
  tv.close();console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
