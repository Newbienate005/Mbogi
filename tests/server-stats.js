// Player counter: rooms opened, players joining, different phones and games started per day (Nairobi time),
// readable only with the admin key; reconnecting doesn't count twice; nothing personal is kept.
const {JSDOM}=require('jsdom');const WebSocket=require('ws');
const PORT=process.env.TEST_PORT||8099,BASE='http://localhost:'+PORT;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
const stats=q=>fetch(BASE+'/stats?key=k'+(q||'')).then(r=>r.json());
const sock=async(code,id)=>{const ws=new WebSocket('ws://localhost:'+PORT);await new Promise(r=>ws.onopen=r);ws.send(JSON.stringify({t:'hello',room:code,id,v:99}));await wait(150);return ws};
const check=(what,ok)=>{console.log((ok?'ok   ':'BAD  ')+what);if(!ok)throw new Error(what)};
(async()=>{
  check('wrong key refused',(await fetch(BASE+'/stats?key=wrong')).status===403);
  check('no key refused',(await fetch(BASE+'/stats')).status===403);
  const s0=await stats();const t0=s0.days[0];
  const nairobi=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Nairobi',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  check('days counted in Nairobi time ('+s0.today+')',s0.today===nairobi&&s0.timeZone==='Africa/Nairobi'&&t0.day===nairobi);
  check('30 days by default',s0.days.length===30&&s0.days[29].day<s0.days[0].day);

  // Nate hosts, Bee joins, they play one game
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const code=$(A,'.roomcode').textContent;
  const B=mk('https://x.io/Mbogi/#'+code);await wait(80);$(B,'#nm').value='Bee';$(B,'#join').click();await wait(400);
  $(A,'#start').click();await wait(500);
  const bee=JSON.parse(B.localStorage.getItem('mbogi-me')).id;
  let s=(await stats()).days[0];
  check('one room opened',s.rooms-t0.rooms===1);
  check('two players joined',s.players-t0.players===2);
  check('two phones',s.phones-t0.phones===2);
  check('one game started',s.games-t0.games===1&&(s.byGame.likely||0)-(t0.byGame.likely||0)===1);
  const live=(await stats()).now;check('live room and phones shown',live.rooms>=1&&live.phones>=2);

  // Bee's phone reconnects and sends join again: not a new player
  const w1=await sock(code,bee);w1.send(JSON.stringify({t:'pub',k:'join',m:{id:bee,name:'Bee'}}));await wait(300);
  s=(await stats()).days[0];check('reconnecting does not count again',s.players-t0.players===2&&s.phones-t0.phones===2);

  // Bee's phone joins a second room the same day: one more player, still the same phone
  const host2='h2-'+Date.now();const {code:c2}=await (await fetch(BASE+'/newroom?id='+host2)).json();
  const w2=await sock(c2,bee);w2.send(JSON.stringify({t:'pub',k:'join',m:{id:bee,name:'Bee'}}));await wait(300);
  s=(await stats()).days[0];
  check('second room counted',s.rooms-t0.rooms===2);
  check('joining another room counts as a player',s.players-t0.players===3);
  check('same phone is not counted twice in a day',s.phones-t0.phones===2);

  // nothing personal kept: no names, no device ids
  const b=await (await fetch(BASE+'/backup?key=k')).json();
  const kept=JSON.stringify({stats:b.stats,phonesToday:b.phonesToday,since:b.statsSince});
  check('no names or device ids in the counts',!/Nate|Bee/.test(kept)&&!kept.includes(bee)&&!kept.includes(host2));
  check('counting start day recorded',typeof b.statsSince==='string'&&b.statsSince<=nairobi);

  check('?days=7 gives a week',(await stats('&days=7')).days.length===7);
  check('?days is capped at 400',(await stats('&days=99999')).days.length===400);
  const wk=await stats('&days=7');check('week totals match the days',wk.totals.rooms===wk.days.reduce((a,d)=>a+d.rooms,0)&&wk.totals.games===wk.days.reduce((a,d)=>a+d.games,0));
  // the admin page shows today's counts and switches between 7, 14 and 30 days
  const adm=require('./load.js')('admin.html','ws://localhost:'+PORT);
  const W=new JSDOM(adm,{url:'https://x.io/Mbogi/admin.html',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
    w.localStorage.setItem('mbogi-admin','k');w.fetch=(u,o)=>fetch(String(u).startsWith('http')?u:BASE+'/nothing',o);w.addEventListener('error',e=>errs.push(e.message))}}).window;
  await wait(800);
  const tiles=[...W.document.querySelectorAll('.tile b')].map(x=>+x.textContent),wk2=await stats('&days=7');
  console.log('admin tiles',tiles.join(' '),'| rows',W.document.querySelectorAll('table.days tbody tr').length);
  check('admin page shows the 7-day totals',tiles.join()===[wk2.totals.rooms,wk2.totals.players,wk2.totals.games].join());
  check('admin page lists 7 days',W.document.querySelectorAll('table.days tbody tr').length===7);
  W.document.querySelector('[data-range="30"]').click();await wait(50);
  check('switching to 30 days',W.document.querySelectorAll('table.days tbody tr').length===30);
  w1.close();w2.close();console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
