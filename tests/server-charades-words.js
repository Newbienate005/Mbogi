// Charades prompts are read off a forehead in a second: one to three words each, no repeats, and the README count is right.
const {JSDOM}=require('jsdom');const fs=require('fs'),path=require('path');
const html=require('./load.js')('charades.html','');const errs=[];const fail=m=>errs.push('CHECK FAILED: '+m);
const w=new JSDOM(html,{url:'https://x.io/Mbogi/charades.html',runScripts:'dangerously',pretendToBeVisual:true,beforeParse(w){w.addEventListener('error',e=>errs.push(e.message))}}).window;
let total=0;const cats=[...html.matchAll(/^(\w+):\{name:.*?words:W\(`([^`]*)`/gms)];
if(cats.length!==w.document.querySelectorAll('[data-cat]').length)fail('not every category was checked');
for(const [,k,list] of cats){
  const all=list.split('|').map(x=>x.trim()),seen=new Set();total+=all.length;
  for(const x of all){const n=x.split(/\s+/).filter(Boolean).length;if(n<1||n>3)fail(k+': "'+x+'" has '+n+' words');if(seen.has(x.toLowerCase()))fail(k+': "'+x+'" is there twice');seen.add(x.toLowerCase())}
  if(all.length<100)fail(k+' has only '+all.length+' prompts');
}
if(!fs.readFileSync(path.join(__dirname,'..','README.md'),'utf8').includes(total+' words'))fail('README should say '+total+' words');
console.log(total,'prompts in',cats.length,'categories');console.log('errors',errs);process.exit(0);
