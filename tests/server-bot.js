// Trend bot: admin.html shows this week's bot/inbox.json, Nathan approves or rejects each question,
// approved ones join the right deck, decided ones stay hidden, badly formatted ones are refused, and it all needs the admin key.
const {JSDOM}=require('jsdom');
const PORT=process.env.TEST_PORT||8099,BASE='http://localhost:'+PORT;
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s),$$=(w,s)=>[...w.document.querySelectorAll(s)];
const stamp=Date.now().toString(36);
const INBOX={week:'2026-12-14',generated:'2026-12-14T06:45:00Z',
  trends:[{name:'Test trend',why:'testing',source:'https://example.com',scope:'global'}],skipped:[{name:'Sad story',reason:'Deaths and tragedies'}],
  questions:[
    {id:stamp+'-01',mode:'likely',heat:0,text:'test the trend bot '+stamp,trend:'Test trend'},
    {id:stamp+'-02',mode:'wyr',heat:1,text:'Option one '+stamp+' | Option two',trend:'Test trend'},
    {id:stamp+'-03',mode:'trivia',heat:0,text:'Only a question '+stamp,trend:'Test trend'},
    {id:stamp+'-04',mode:'nhie',heat:2,text:'rejected line '+stamp,trend:'Test trend'}]};
const html=require('./load.js')('admin.html','ws://localhost:'+PORT);
function mk(){return new JSDOM(html,{url:'https://x.io/Mbogi/admin.html',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){
  w.localStorage.setItem('mbogi-admin','k');
  w.fetch=(u,o)=>/bot\/inbox\.json/.test(String(u))?Promise.resolve(new Response(JSON.stringify(INBOX),{status:200})):fetch(u,o);
  w.addEventListener('error',e=>errs.push(e.message))}}).window}
const cards=w=>$$(w,'[data-bid]').map(c=>c.dataset.bid);
(async()=>{
  const no=await fetch(BASE+'/bot?key=wrong');console.log('wrong key:',no.status);if(no.status!==403)throw new Error('bot decisions open without key');
  let A=mk();await wait(500);
  console.log('cards:',cards(A).length,'| section:',$$(A,'h2').map(h=>h.textContent.trim()).join(' / '));
  if(cards(A).length!==4)throw new Error('expected 4 bot cards');
  if(!/Skipped: Sad story/.test(A.document.body.textContent))throw new Error('skipped trend not shown');
  const card=id=>$(A,`[data-bid="${id}"]`);
  // approve the clean one, the spicy WYR moved to Wild, reject one
  card(stamp+'-01').querySelector('[data-ok="1"]').click();await wait(300);
  card(stamp+'-02').querySelector('[data-heat="2"]').click();card(stamp+'-02').querySelector('[data-ok="1"]').click();await wait(300);
  card(stamp+'-04').querySelector('[data-ok="0"]').click();await wait(300);
  // trivia with one part is refused and stays on the page
  card(stamp+'-03').querySelector('[data-ok="1"]').click();await wait(300);
  console.log('left:',cards(A).join(','),'| message:',$(A,'.err')&&$(A,'.err').textContent);
  if(cards(A).join(',')!==stamp+'-03')throw new Error('wrong cards left');
  if(!/format/.test($(A,'.err')?.textContent||''))throw new Error('bad format not explained');
  // fix the trivia question in place, approve it
  card(stamp+'-03').querySelector('textarea').value='Only a question '+stamp+'? | Yes | No | Maybe | Never';
  card(stamp+'-03').querySelector('[data-ok="1"]').click();await wait(300);
  if(cards(A).length)throw new Error('cards left after deciding all');
  // a fresh page load keeps them hidden
  A.close();A=mk();await wait(500);console.log('after reload:',cards(A).length,'|',$(A,'.empty')&&[...A.document.querySelectorAll('.empty')].map(e=>e.textContent).join(' / '));
  if(cards(A).length)throw new Error('decided cards came back');
  // deciding twice is refused
  const again=await fetch(BASE+'/bot',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({key:'k',id:stamp+'-01',mode:'likely',ok:true,text:'x'})});
  console.log('decide twice:',again.status);if(again.status!==409)throw new Error('decided twice');
  // the approved ones are in the right decks: check through the backup
  const d=await (await fetch(BASE+'/backup?key=k')).json();
  const has=(k,t)=>(d.approved[k]||[]).includes(t);
  console.log('likely:0',has('likely:0','test the trend bot '+stamp),'| wyr:2',has('wyr:2','Option one '+stamp+' | Option two'),'| wyr:1',has('wyr:1','Option one '+stamp+' | Option two'),'| trivia:0',has('trivia:0','Only a question '+stamp+'? | Yes | No | Maybe | Never'),'| nhie:2',has('nhie:2','rejected line '+stamp));
  if(!has('likely:0','test the trend bot '+stamp)||!has('wyr:2','Option one '+stamp+' | Option two')||has('wyr:1','Option one '+stamp+' | Option two')||!has('trivia:0','Only a question '+stamp+'? | Yes | No | Maybe | Never')||has('nhie:2','rejected line '+stamp))throw new Error('approved questions in the wrong decks');
  A.close();console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
