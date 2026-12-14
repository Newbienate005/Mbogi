// Upkeep: old phones are told to refresh, game starts are counted per mode,
// and a question with 3 flops and no likes drops out of the deck (and /keep brings it back).
const {JSDOM}=require('jsdom');const WebSocket=require('ws');
const PORT=process.env.TEST_PORT||8099,BASE='http://localhost:'+PORT;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const code=$(A,'.roomcode').textContent;
  const B=mk('https://x.io/Mbogi/#'+code);await wait(80);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(300);
  // a spectator socket (like the TV) to read the room's state
  const tv=new WebSocket('ws://localhost:'+PORT);let S=null;tv.onmessage=e=>{const d=JSON.parse(e.data);if(d.k==='state')S=d.m};
  // it signs in as the host's own id so it can also send host commands
  const hostId=JSON.parse(A.localStorage.getItem('mbogi-me')).id;
  const cmd=(c,a)=>tv.send(JSON.stringify({t:'pub',k:'cmd',m:{id:hostId,c,a}}));
  await new Promise(r=>tv.onopen=r);tv.send(JSON.stringify({t:'hello',room:code,id:hostId,v:99}));await wait(300);
  const pool0=S.pool;
  $(A,'#start').click();await wait(400);
  const q=S.qkey;console.log('first question:',q.slice(0,50),'| deck size',pool0);
  if(!q)throw new Error('no question key');

  // 1. a current phone gets no refresh banner; an old one (no version in its hello) is asked to refresh
  console.log('current phone banner:',!!$(A,'#mb-update'));if($(A,'#mb-update'))throw new Error('banner on a current phone');
  const old=new WebSocket('ws://localhost:'+PORT);const got=[];old.onmessage=e=>got.push(JSON.parse(e.data).t);
  await new Promise(r=>old.onopen=r);old.send(JSON.stringify({t:'hello',room:code,id:'oldphone'}));await wait(300);old.close();
  console.log('old phone told:',got.join(','));if(!got.includes('update'))throw new Error('old phone not asked to refresh');
  A.mbogiUpdateBanner();console.log('banner shows:',$(A,'#mb-update')?.textContent.replace(/×/,'').trim());
  if(!$(A,'#mb-update'))throw new Error('banner did not show');

  // 2. three flops, no likes: retired
  for(let i=0;i<3;i++)await fetch(BASE+'/feedback',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({mode:'likely',heat:0,q,v:'down'})});
  let fb=await (await fetch(BASE+'/feedback?key=k')).json();
  console.log('retired list:',fb.retired.length,'| starts:',JSON.stringify(fb.gamesStarted.last30Days));
  if(!fb.retired.some(r=>r.q===q))throw new Error('question not retired');
  if(!(fb.gamesStarted.last30Days.likely>=1))throw new Error('game start not counted');
  cmd('again');await wait(400);
  const pool1=S.pool;console.log('deck after retiring:',pool1);
  if(pool1!==pool0-1)throw new Error('retired question still in the deck');

  // 3. /keep brings it back
  const k=await (await fetch(BASE+'/keep?key=k&mode=likely&q='+encodeURIComponent(q))).json();
  cmd('mode','likely');await wait(400);
  console.log('kept:',k.kept,'| deck now:',S.pool);tv.close();
  if(S.pool!==pool0)throw new Error('kept question did not come back');
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
