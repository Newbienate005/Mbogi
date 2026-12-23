// First screen: a new player sees "start" first and "join" second; a friend's link shows only name + join.
// Also: the pages load nothing from Google, and the offline cache holds every local file index.html needs.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');const PORT=process.env.TEST_PORT||8099;
const html=require('./load.js')('index.html','ws://localhost:'+PORT);
const errs=[];const wait=ms=>new Promise(r=>setTimeout(r,ms));const $=(w,s)=>w.document.querySelector(s);const fail=m=>errs.push('CHECK FAILED: '+m);
let n=0;function mk(url){return new JSDOM(html,{url:url.replace('x.io','f'+(n++)+'.io'),runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.fetch=fetch;w.AbortController=AbortController;w.scrollTo=()=>{};w.addEventListener('error',e=>errs.push(e.message))}}).window}
const enter=(w,s)=>$(w,s).dispatchEvent(new w.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}));
(async()=>{
  const A=mk('https://x.io/Mbogi/');await wait(100);
  const count=+$(A,'.gamegrid .kicker').textContent.match(/\d+/)[0],tiles=A.document.querySelectorAll('.ggrid button').length;if(count!==tiles)fail(`says ${count} games, shows ${tiles}`);
  $(A,'#host').click();if(!/name/.test($(A,'.warn')?.textContent||''))fail('no message when the name is missing');
  if(!($(A,'.warn').compareDocumentPosition($(A,'#nm'))&4))fail('the message should sit above the name box');
  $(A,'#nm').value='Nate';enter(A,'#nm');await wait(1000);const code=$(A,'.roomcode')?.textContent;if(!code)fail('Enter in the name box did not start a game');
  // a friend's link
  const B=mk('https://x.io/Mbogi/#'+code);await wait(100);
  if($(B,'#host')||$(B,'.ggrid'))fail('an invited player should not be offered "Start a game"');
  if(!$(B,'#join').textContent.includes(code))fail('join button does not name the room');
  $(B,'#nm').value='Bee';enter(B,'#nm');await wait(400);if(!$(B,'.roomcode'))fail('Enter did not join from the link');
  // someone else would rather host
  const C=mk('https://x.io/Mbogi/#'+code);await wait(100);$(C,'#nm').value='Cee';$(C,'#ownroom').click();
  if(!$(C,'#host')||$(C,'#jc').value||$(C,'#nm').value!=='Cee'||C.location.hash)fail('"Start your own game" did not go to the normal screen');
  // a dead link falls back to the normal screen with a reason
  const D=mk('https://x.io/Mbogi/#ZZZ0');await wait(100);$(D,'#nm').value='Dee';$(D,'#join').click();await wait(400);
  if(!$(D,'#host')||!/not found/.test($(D,'.warn')?.textContent||''))fail('dead room link is a dead end');
  // fonts and the offline cache
  const R=path.join(__dirname,'..'),rd=f=>fs.readFileSync(path.join(R,f),'utf8'),sw=rd('sw.js');
  const files=[...sw.match(/FILES=\[(.*?)\]/s)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]);
  for(const f of files)if(f!=='./'&&!fs.existsSync(path.join(R,f)))fail('sw.js caches a missing file: '+f);
  for(const f of fs.readdirSync(R).filter(f=>f.endsWith('.html')||f==='sw.js'))if(/fonts\.(googleapis|gstatic)/.test(rd(f)))fail(f+' still uses Google Fonts');
  for(const m of rd('fonts/fonts.css').matchAll(/url\((.*?)\)/g))if(!files.includes('fonts/'+m[1]))fail('font not cached offline: '+m[1]);
  for(const m of rd('index.html').matchAll(/<script src="([^"]+)"/g))if(!files.includes(m[1]))fail('script not cached offline: '+m[1]);
  console.log('errors',errs);process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
