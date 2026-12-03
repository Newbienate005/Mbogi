// Truth or Dare on the game server: hot seat rotates, picking, verdict votes, chicken-out forfeit, host fallbacks, awards.
const {JSDOM}=require('jsdom');
const html=require('./load.js')('index.html','ws://localhost:'+(process.env.TEST_PORT||8099)+'');
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);
function mk(url){return new JSDOM(html,{url,runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.addEventListener('error',e=>errs.push(e.message))}}).window}
const hot=W=>W.find(w=>$(w,'[data-tod="truth"]')||$(w,'[data-tod="chicken"]'));
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(80);$(A,'#nm').value='Nate';$(A,'#host').click();await wait(400);
  const code=$(A,'.roomcode').textContent;const W=[A];
  for(const n of ['Bee','Cee']){const w=mk('https://x.io/Mbogi/#'+code);await wait(80);$(w,'#nm').value=n;$(w,'#join').click();await wait(300);W.push(w)}
  $(A,'[data-mode="tod"]').click();await wait(150);
  console.log('mode listed:',!!$(A,'[data-mode="tod"]'),'| counts:',[...A.document.querySelectorAll('[data-count]')].map(b=>b.dataset.count).join(','));
  $(A,'[data-count="10"]').click();await wait(100);$(A,'#start').click();await wait(400);
  const seats=[];
  // turn 1: truth, everyone believes
  let H=hot(W);seats.push(W.indexOf(H));
  console.log('others see:',W.filter(w=>w!==H).map(w=>$(w,'.status')?.textContent.trim()).join(' / '));
  $(H,'[data-tod="truth"]').click();await wait(300);
  console.log('prompt:',$(A,'.memecard').textContent.slice(0,80));
  console.log('hot seat has no vote buttons:',!$(H,'[data-todv]'));
  for(const w of W)if(w!==H)$(w,'[data-todv="yes"]').click();await wait(400);
  console.log('verdict:',$(W[1],'.crown')?.textContent,'|',$(W[1],'.big')?.textContent);
  $(A,'#next').click();await wait(400);
  // turn 2: dare, then chicken out
  H=hot(W);seats.push(W.indexOf(H));
  $(H,'[data-tod="dare"]').click();await wait(300);
  if(!/^Dare/.test($(A,'.memecard span').textContent))throw new Error('expected a dare');
  $(H,'[data-tod="chicken"]').click();await wait(400);
  console.log('chicken:',$(W[2],'.big')?.textContent,'|',$(W[2],'.status')?.textContent);
  $(A,'#next').click();await wait(400);
  // turn 3: dare, mbogi says no
  H=hot(W);seats.push(W.indexOf(H));
  $(H,'[data-tod="dare"]').click();await wait(300);
  for(const w of W)if(w!==H)$(w,'[data-todv="no"]').click();await wait(400);
  console.log('no:',$(A,'.crown')?.textContent);
  console.log('rotation covers everyone:',new Set(seats).size===3,seats.join(','));
  $(A,'#next').click();await wait(400);
  // turn 4: host skips, then picks for an absent player
  if(hot(W)===A){$(A,'[data-tod="truth"]').click();await wait(300);for(const w of W)if(w!==A)$(w,'[data-todv="yes"]').click();await wait(400);$(A,'#next').click();await wait(400)}
  const before=hot(W);$(A,'#skipturn').click();await wait(300);
  console.log('skip moved seat:',hot(W)!==before);
  H=hot(W);if(H!==A){$(A,'[data-todhost="dare"]').click();await wait(300);console.log('host picked:',$(A,'.memecard span').textContent)}
  else{$(A,'[data-tod="dare"]').click();await wait(300)}
  $(A,'#reveal').click();await wait(400);
  console.log('host closed verdict:',$(A,'.crown')?.textContent);
  // play out the rest
  for(let i=0;i<10;i++){
    if($(A,'#next')){$(A,'#next').click();await wait(300)}
    const h=hot(W);if(!h)break;
    $(h,'[data-tod="random"]')?.click();await wait(250);
    for(const w of W)if(w!==h&&$(w,'[data-todv="yes"]'))$(w,'[data-todv="yes"]').click();await wait(300);
  }
  if($(A,'#next'))$(A,'#next').click();await wait(2200);
  console.log('AWARDS:',$(A,'.crown')?.textContent,'|',[...A.document.querySelectorAll('.award')].map(x=>x.textContent.replace(/\s+/g,' ').trim()).join(' | '));
  if(!/Fearless/.test($(A,'.crown')?.textContent||''))throw new Error('no awards');
  console.log('errors',errs);process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
