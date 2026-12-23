/*
 * Mbogi game engine. One copy of the rules, used in two places:
 *   - on the game server (server/index.js), which runs every room
 *   - on the host's phone, when the game falls back to the public relay
 * env = { MODES, CAPS, emit(publicState, fullState), store:{get,set}, save?(H), season?(crew), onAwards?(crew, ranking) }
 */
(function (root) {
function createEngine(env) {
const MODES = env.MODES, CAPS = env.CAPS;
let H = null;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const plural=(n,w)=>n+' '+w+(n===1?'':'s');
const HEAT=['','Spicy 18+','Wild 18+'];
const NOHEAT=['trivia','price','award'];   // these have one deck, so a heat level picked for another game doesn't count here
function heat(){return !H||NOHEAT.includes((MODES[H.mode]||{}).kind)?0:H.heat!=null?H.heat:(H.spicy?1:0)}
/* 18+: the host confirms once per room that everyone is an adult. It belongs to that host, so a new host has to confirm too. */
const isAdult=()=>!!H.adult&&H.adult===H.hostId;
function saveH(){if(env.save)env.save(H)}
function hostPublish(){if(!H)return;if(H.phase==='awards'&&!H.seasonDone){H.seasonDone=true;seasonAward()}saveH();env.emit(publicState(),H)}
function publicState(){
  const s={hostId:H.hostId,code:H.code,mode:H.mode,heat:heat(),spicy:heat()>0,adult:isAdult(),phase:H.phase,players:H.players,qi:H.qi,total:H.qs.length,count:H.count,dur:H.dur||15,diff:H.diff||0,hasHard:!!(MODES[H.mode]&&MODES[H.mode].hard),clueRounds:H.clueRounds||2,hint:H.hint!==false,crew:H.crew||'',roasts:H.roasts!==false,pool:poolNow().length,fresh:freshLeft(),custom:customSummary(),qkey:H.phase==='lobby'?'':qkey(H.qs[H.qi]||'')};
  if(H.phase==='question'||H.phase==='results'||H.phase==='judging'){s.q=H.qs[H.qi];s.voted=Object.keys(H.votes[H.qi]||{})}
  if(isMeme()&&H.phase!=='lobby'){s.judge=H.judges&&H.judges[H.qi];s.hands=H.hands||{};
    if(H.phase==='judging')s.subs=(H.order[H.qi]||[]).map(id=>H.votes[H.qi][id]);}
  if(isMole()&&H.phase!=='lobby'&&H.phase!=='awards')molePublic(s);
  if(isWst()&&['question','whose','results'].includes(H.phase))wstPublic(s);
  if(isTrivia()&&(H.phase==='question'||H.phase==='results'))triviaPublic(s);
  if(isTod()&&(H.phase==='question'||H.phase==='results'))todPublic(s);
  if(isPrice()&&(H.phase==='question'||H.phase==='results'))pricePublic(s);
  if(H.phase==='results'&&!isMole()&&!isTrivia()&&!isTod()&&!isWst()&&!isPrice())s.res=isMeme()?memeTally(H.qi):tally(H.qi);
  if(H.phase==='awards'){s.awards=awards();if(H.crew&&env.season)s.season=env.season(H.crew)}
  return s;
}
function hostJoin(m){
  if(typeof m.id!=='string'||m.id.length>40)return;
  const name=String(m.name||'').trim().slice(0,24)||'Player';
  const p=H.players.find(x=>x.id===m.id);
  if(p)p.name=name;else{if(H.players.length>=30)return;H.players.push({id:m.id,name})}
  if(isTod()&&H.rot&&!H.rot.includes(m.id))H.rot.push(m.id);
  if(isMeme()&&H.phase!=='lobby'&&H.hands&&!H.hands[m.id]&&m.id!==H.sessionJudge){H.hands[m.id]=draw(HAND);H.scores[m.id]=H.scores[m.id]||0}
  hostPublish();
}
function validTarget(t){
  const k=MODES[H.mode].kind;
  if(k==='people'||k==='award')return H.players.some(p=>p.id===t);
  if(k==='choice')return t==='a'||t==='b';
  if(k==='take')return t==='agree'||t==='disagree';
  if(k==='rate')return ['1','2','3','4','5'].includes(t);
  return t==='have'||t==='never';
}
function hostVote(m){
  if(isMole()){moleVote(m);return}
  if(isWst()){wstVote(m);return}
  if(isTrivia()){triviaAnswer(m);return}
  if(isTod()){todVote(m);return}
  if(isPrice()){priceVote(m);return}
  if(H.phase!=='question'||m.qi!==H.qi)return;
  if(isMeme()){
    const hand=H.hands[m.id];if(!hand||m.id===H.judges[H.qi]||H.votes[H.qi][m.id])return;
    const at=hand.indexOf(m.target);if(at<0)return;
    hand.splice(at,1);H.votes[H.qi][m.id]=m.target;
    if(H.players.every(p=>p.id===H.judges[H.qi]||H.votes[H.qi][p.id]))toJudging();
    hostPublish();return;
  }
  if(!H.players.some(p=>p.id===m.id)||!validTarget(m.target))return;
  if(isAward()&&m.target===m.id)return;   // Mbogi Awards: no voting for yourself
  H.votes[H.qi][m.id]=m.target;
  if(H.players.every(p=>H.votes[H.qi][p.id]))H.phase='results';
  hostPublish();
}
const pname=id=>(H.players.find(p=>p.id===id)||{}).name;
function sides(i){
  const v=H.votes[i]||{},q=H.qs[i];
  const k=MODES[H.mode].kind;
  const opts=k==='choice'?[['a',q[0]],['b',q[1]]]:k==='take'?[['agree','Agree'],['disagree','Disagree']]:k==='rate'?['5','4','3','2','1'].map(n=>[n,n+' / 5']):[['have','I have'],['never','Never']];
  return opts.map(([k,label])=>{const ids=Object.keys(v).filter(id=>v[id]===k);return{k,label,count:ids.length,ids}});
}
function tally(i){
  if(!['people','award'].includes(MODES[H.mode].kind)){
    const s=sides(i),n=s.reduce((a,x)=>a+x.count,0);
    const avg=MODES[H.mode].kind==='rate'&&n?Math.round(s.reduce((a,x)=>a+(+x.k)*x.count,0)/n*10)/10:null;
    return{avg,sides:s.map(x=>({label:x.label,count:x.count,names:x.ids.map(pname).filter(Boolean)}))};
  }
  const t={};Object.values(H.votes[i]||{}).forEach(id=>t[id]=(t[id]||0)+1);
  const rows=H.players.map(p=>({n:p.name,c:t[p.id]||0})).sort((a,b)=>b.c-a.c);
  const top=rows[0]?rows[0].c:0;
  return{rows,winners:top>0?rows.filter(x=>x.c===top).map(x=>x.n):[],top};
}
function awards(){
  const m=MODES[H.mode],P=H.players,Q=H.qs.length,mname=m.name+(heat()?' ('+HEAT[heat()]+')':'');
  if(m.kind==='trivia'){
    const list=P.map(p=>({n:p.name,s:(H.scores||{})[p.id]||0,r:(H.right||{})[p.id]||0})).sort((a,b)=>b.s-a.s);
    return{mode:mname.replace(/ \(.*\)$/,''),label:MODES[H.mode].award||'Trivia champion',sub:list[0]?list[0].s+' points · '+list[0].r+' of '+Q+' right':'',
      list:list.map((x,i)=>({n:x.n,line:x.s+' pts',detail:x.r+' of '+Q+' right'+(i===list.length-1&&list.length>1&&x.s<list[0].s?' · '+(MODES[H.mode].roast||'Needs to read more Taifa Leo'):'')}))};
  }
  if(m.kind==='price'){
    const list=P.map(p=>({n:p.name,s:(H.scores||{})[p.id]||0,b:(H.best||{})[p.id]||0,o:(H.spot||{})[p.id]||0})).sort((a,b)=>b.s-a.s);
    return{mode:mname.replace(/ \(.*\)$/,''),label:m.award||'Bei Master',sub:list[0]?list[0].s+' points · closest '+plural(list[0].b,'time'):'',
      list:list.map((x,i)=>({n:x.n,line:x.s+' pts',detail:[x.o?(x.o===1?'1 spot-on guess':x.o+' spot-on guesses'):'',x.b?'closest '+plural(x.b,'time'):'',i===list.length-1&&list.length>1&&x.s<list[0].s?(m.roast||'Hajawahi enda sokoni'):''].filter(Boolean).join(' · ')}))};
  }
  if(m.kind==='tod'){
    const st=H.todStats||{},g=id=>st[id]||{t:0,d:0,c:0};
    const list=P.map(p=>({n:p.name,s:(H.scores||{})[p.id]||0,x:g(p.id)})).sort((a,b)=>b.s-a.s);
    const most=Math.max(0,...list.map(x=>x.x.c));
    return{mode:mname,label:'Fearless',sub:list[0]?plural(list[0].s,'point')+' · '+plural(list[0].x.d,'dare')+' done':'',
      list:list.map(x=>({n:x.n,line:plural(x.s,'point'),detail:[x.x.d?plural(x.x.d,'dare')+' done':'',x.x.t?plural(x.x.t,'truth')+' told':'',x.x.c?'chickened out '+plural(x.x.c,'time'):''].filter(Boolean).join(' · ')+(most>0&&x.x.c===most?' · Kuku wa mbogi 🐔':'')}))};
  }
  if(m.kind==='wst'){
    const R=H.wRight||{},F=H.wFooled||{};
    const list=P.map(p=>({n:p.name,s:(H.scores||{})[p.id]||0,r:R[p.id]||0,f:F[p.id]||0})).sort((a,b)=>b.s-a.s);
    const sly=Math.max(0,...list.map(x=>x.f)),slyOne=list.filter(x=>x.f===sly).length===1;
    return{mode:mname,label:'Reads the room',sub:list[0]?plural(list[0].s,'point'):'',
      list:list.map(x=>({n:x.n,line:plural(x.s,'point'),detail:[x.r?x.r+(x.r===1?' right guess':' right guesses'):'',x.f?'fooled '+x.f+(x.f===1?' person':' people'):''].filter(Boolean).join(' · ')+(slyOne&&sly>0&&x.f===sly?' · Hardest to read':'')}))};
  }
  if(m.kind==='mole'){
    const list=P.map(p=>({n:p.name,s:(H.scores||{})[p.id]||0,w:(H.moleWins||{})[p.id]||0})).sort((a,b)=>b.s-a.s);
    const liar=P.slice().sort((a,b)=>((H.moleWins||{})[b.id]||0)-((H.moleWins||{})[a.id]||0))[0];
    return{mode:mname,label:'Top detective',sub:list[0]?plural(list[0].s,'point'):'',
      list:list.map(x=>({n:x.n,line:plural(x.s,'point'),detail:x.w?'Got away as the Mole '+plural(x.w,'time'):(liar&&x.n===liar.name&&x.w?'Master of lies':'')}))};
  }
  if(m.kind==='meme'){
    const wins={};P.forEach(p=>wins[p.id]=[]);(H.picks||[]).forEach((w,i)=>{if(w&&wins[w])wins[w].push(H.votes[i][w])});
    const list=P.map(p=>({n:p.name,s:H.scores[p.id]||0,w:wins[p.id]})).sort((a,b)=>b.s-a.s);
    return{mode:mname,label:'Cap Lord',sub:(list[0]?plural(list[0].s,'round')+' won':'')+(pname(H.sessionJudge)?' · Judged by '+pname(H.sessionJudge):''),
      list:list.map((x,i)=>({n:x.n,line:plural(x.s,'point'),detail:x.w.length?'Won with: '+x.w.slice(0,3).join(' · '):(i===list.length-1&&list.length>1?'Needs more data bundles':'')}))};
  }
  if(m.kind==='award'){
    const good={},bad={},tot={};P.forEach(p=>{good[p.id]=[];bad[p.id]=[];tot[p.id]=0});
    H.qs.forEach((q,i)=>{const t={};Object.values(H.votes[i]||{}).forEach(id=>{if(id in tot){t[id]=(t[id]||0)+1;tot[id]++}});
      const top=Math.max(0,...Object.values(t));if(top>0)Object.keys(t).forEach(id=>{if(t[id]===top)(q[2]==='roast'?bad:good)[id].push(q[0])})});
    const list=P.map(p=>({n:p.name,g:good[p.id],b:bad[p.id],v:tot[p.id]})).sort((a,b)=>b.g.length-a.g.length||a.b.length-b.b.length||b.v-a.v);
    const most=Math.max(0,...list.map(x=>x.b.length)),oneProblem=list.filter(x=>x.b.length===most).length===1;
    return{mode:mname.replace(/ \(.*\)$/,''),label:m.award||'Golden Child wa Mbogi',sub:list[0]?plural(list[0].g.length,'award')+(list[0].b.length?' · '+plural(list[0].b.length,'roast'):''):'',
      list:list.map(x=>({n:x.n,line:plural(x.g.length,'award')+' · '+plural(x.b.length,'roast'),
        detail:[x.g.length?'Won: '+x.g.join(' · '):'',x.b.length?'Roasted: '+x.b.join(' · '):'',most>0&&oneProblem&&x.b.length===most?(m.roast||'Problem Child wa Mbogi'):''].filter(Boolean).join(' · ')||'Flew under the radar'}))};
  }
  if(m.kind==='people'){
    const won={},tot={};P.forEach(p=>{won[p.id]=[];tot[p.id]=0});
    H.qs.forEach((q,i)=>{const t={};Object.values(H.votes[i]||{}).forEach(id=>{t[id]=(t[id]||0)+1;if(id in tot)tot[id]++});
      const top=Math.max(0,...Object.values(t));if(top>0)Object.keys(t).forEach(id=>{if(t[id]===top&&won[id])won[id].push(q)})});
    const list=P.map(p=>({n:p.name,w:won[p.id],v:tot[p.id]})).sort((a,b)=>b.w.length-a.w.length||b.v-a.v);
    return{mode:mname,label:'Most likely to do everything',sub:list[0]?plural(list[0].w.length,'title')+' · '+plural(list[0].v,'vote'):'',
      list:list.map((x,i)=>({n:x.n,line:plural(x.v,'vote'),detail:x.w.length?x.w.join(' · '):'Somehow innocent. Suspicious.'}))};
  }
  if(m.kind==='rate'){
    const sum={},cnt={};P.forEach(p=>{sum[p.id]=0;cnt[p.id]=0});
    H.qs.forEach((q,i)=>Object.entries(H.votes[i]||{}).forEach(([id,t])=>{if(id in sum){sum[id]+=+t;cnt[id]++}}));
    const list=P.map(p=>({n:p.name,a:cnt[p.id]?Math.round(sum[p.id]/cnt[p.id]*10)/10:0,c:cnt[p.id]})).filter(x=>x.c).sort((a,b)=>a.a-b.a);
    return{mode:mname,label:'Hardest to impress',sub:list[0]?'Average score '+list[0].a+' out of 5':'',
      list:list.map((x,i)=>({n:x.n,line:'avg '+x.a+' / 5',detail:i===0&&(!list[1]||x.a<list[1].a)?'Hardest to impress':i===list.length-1&&list.length>1&&x.a>list[0].a?'Easiest to please: loves everything':''}))};
  }
  if(m.kind==='choice'||m.kind==='take'){
    const maj={},ans={};P.forEach(p=>{maj[p.id]=0;ans[p.id]=0});
    H.qs.forEach((q,i)=>{const s=sides(i);if(s[0].count===s[1].count)return;const win=s[0].count>s[1].count?s[0]:s[1];
      s.forEach(x=>x.ids.forEach(id=>{if(id in ans){ans[id]++;if(x===win)maj[id]++}}))});
    const list=P.map(p=>({n:p.name,m:maj[p.id],a:ans[p.id]})).sort((a,b)=>b.m-a.m||a.a-b.a);
    return{mode:mname,label:'Mbogi mind: always with the crowd',sub:list[0]?'Sided with the majority '+list[0].m+' of '+list[0].a+' times':'',
      list:list.map((x,i)=>({n:x.n,line:x.m+'/'+x.a+' with the crowd',detail:i===0&&(!list[1]||x.m>list[1].m)?'Mbogi mind':i===list.length-1&&list.length>1&&x.m<list[0].m?'Lone wolf: marches to their own beat':''}))};
  }
  const have={};P.forEach(p=>have[p.id]=0);
  H.qs.forEach((q,i)=>Object.entries(H.votes[i]||{}).forEach(([id,t])=>{if(t==='have'&&id in have)have[id]++}));
  const list=P.map(p=>({n:p.name,h:have[p.id]})).sort((a,b)=>b.h-a.h);
  return{mode:mname,label:'Has done it all',sub:list[0]?'Guilty of '+list[0].h+' out of '+Q:'',
    list:list.map((x,i)=>({n:x.n,line:x.h+'/'+Q+' guilty',detail:i===0&&(!list[1]||x.h>list[1].h)?'Has done it all':i===list.length-1&&list.length>1&&x.h<list[0].h?'Certified innocent (allegedly)':''}))};
}
const HAND=7,DRUM_MS=1500,AUTO_MS=3000+DRUM_MS;
const isMeme=()=>H&&MODES[H.mode]&&MODES[H.mode].kind==='meme';
function capPool(){const h=heat();return h===2?CAPS.wild.concat(CAPS.spicy,CAPS.qs):h===1?CAPS.spicy.concat(CAPS.qs):CAPS.qs}
function draw(n){
  /* a fresh random hand: no repeats inside one hand, and none shared with other hands this round when the pool allows */
  const held=new Set([].concat(...Object.values(H.hands||{})));
  let pool=shuffle(capPool().filter(c=>!held.has(c)));
  if(pool.length<n)pool=shuffle(capPool());
  return pool.slice(0,n);
}
function dealRound(){H.hands={};H.players.forEach(p=>{if(p.id!==H.sessionJudge)H.hands[p.id]=draw(HAND)})}
function changeJudge(to){
  if(!isMeme()||!['question','results'].includes(H.phase))return false;
  const others=H.players.filter(p=>p.id!==H.sessionJudge);
  if(to==='random'){if(!others.length)return false;to=others[Math.floor(Math.random()*others.length)].id}
  if(to===H.sessionJudge||!H.players.some(p=>p.id===to))return false;
  const old=H.sessionJudge,v=H.votes[H.qi]||{};
  H.sessionJudge=to;H.judges[H.qi]=to;
  if(H.hands){delete H.hands[to];if(old&&H.players.some(p=>p.id===old))H.hands[old]=draw(HAND)}
  if(H.phase==='question'){
    delete v[to];   // the new judge's caption goes back; they judge this round instead
    const others2=H.players.filter(p=>p.id!==to);
    if(others2.length&&others2.every(p=>v[p.id]))toJudging();
  }
  return true;
}
function setJudge(){
  const P=H.players;if(!P.length){H.judges[H.qi]=null;return}
  if(!H.sessionJudge||!P.some(p=>p.id===H.sessionJudge)){H.sessionJudge=P[Math.floor(Math.random()*P.length)].id;if(H.hands)delete H.hands[H.sessionJudge]}
  H.judges[H.qi]=H.sessionJudge;
}
function toJudging(){const ids=Object.keys(H.votes[H.qi]||{});if(!ids.length){hostNext();return}H.order[H.qi]=shuffle(ids);H.phase='judging'}
function hostPick(m){
  if(!isMeme()||H.phase!=='judging'||m.qi!==H.qi)return;
  if(m.id!==H.judges[H.qi]&&m.id!==H.hostId)return;
  const ord=H.order[H.qi]||[],w=ord[m.idx];if(!w)return;
  H.picks[H.qi]=w;H.scores[w]=(H.scores[w]||0)+1;H.phase='results';hostPublish();autoNext();
}
let autoTimer=0;
function autoNext(){
  clearTimeout(autoTimer);const qi=H.qi;
  autoTimer=setTimeout(()=>{if(H&&(isMeme()||isTod())&&H.phase==='results'&&H.qi===qi)hostNext()},AUTO_MS);
}
function memeTally(i){
  const v=H.votes[i]||{},w=H.picks[i];
  const scores=H.players.map(p=>({n:p.name,s:H.scores[p.id]||0})).sort((a,b)=>b.s-a.s);
  return{win:w?{n:pname(w)||'Someone',cap:v[w]}:null,judge:pname(H.judges[i])||'',subs:(H.order[i]||[]).filter(id=>id!==w).map(id=>({n:pname(id)||'Someone',cap:v[id]})),scores};
}
const isTrivia=()=>H&&MODES[H.mode]&&MODES[H.mode].kind==='trivia';
let qTimer=0,trivAuto=0;
function triviaArm(){
  clearTimeout(qTimer);const qi=H.qi,left=Math.max(0,H.qStart+H.dur*1000+1200-Date.now());
  qTimer=setTimeout(()=>{if(H&&isTrivia()&&H.phase==='question'&&H.qi===qi){triviaReveal();hostPublish()}},left);
}
function triviaQuestion(){
  const q=H.qs[H.qi],opts=shuffle(q.slice(1));H.T={opts,ans:opts.indexOf(q[1]),got:{}};H.qStart=Date.now();H.phase='question';triviaArm();
}
function triviaAnswer(m){
  const T=H.T;if(!T||H.phase!=='question'||m.qi!==H.qi||!H.players.some(p=>p.id===m.id)||T.got[m.id])return;
  const a=+m.target;if(!(a>=0&&a<4))return;
  const t=Date.now()-H.qStart;if(t>H.dur*1000+1500)return;
  T.got[m.id]={a,t};
  if(H.players.every(p=>T.got[p.id]))triviaReveal();
  hostPublish();
}
function triviaReveal(){
  const T=H.T;clearTimeout(qTimer);H.scores=H.scores||{};T.pts={};
  Object.entries(T.got).forEach(([id,g])=>{if(g.a===T.ans){const p=Math.round(1000-500*Math.min(1,g.t/(H.dur*1000)));T.pts[id]=p;H.scores[id]=(H.scores[id]||0)+p;H.right[id]=(H.right[id]||0)+1}});
  H.phase='results';clearTimeout(trivAuto);const qi=H.qi;
  trivAuto=setTimeout(()=>{if(H&&isTrivia()&&H.phase==='results'&&H.qi===qi)hostNext()},6000+DRUM_MS);
}
function triviaPublic(s){
  const T=H.T;if(!T)return;s.q=H.qs[H.qi][0];s.opts=T.opts;s.dur=H.dur;s.answered=Object.keys(T.got);
  if(H.phase==='results'){const c=[0,0,0,0];Object.values(T.got).forEach(g=>c[g.a]++);s.ans=T.ans;s.counts=c;
    s.roundPts=H.players.filter(p=>T.pts[p.id]).map(p=>({n:p.name,p:T.pts[p.id]})).sort((a,b)=>b.p-a.p);
    s.board=H.players.map(p=>({n:p.name,s:H.scores[p.id]||0})).sort((a,b)=>b.s-a.s)}
}
const isMole=()=>H&&MODES[H.mode]&&MODES[H.mode].kind==='mole';
const norm=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'');
function lev(a,b){const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)):j}return d[a.length][b.length]}
function guessOk(g,w){const a=norm(g),b=norm(w);if(!a)return false;return a===b||(b.length>5&&lev(a,b)<=2)||(b.length>3&&lev(a,b)<=1)}
function moleRound(){
  const P=H.players;H.M={mole:P[Math.floor(Math.random()*P.length)].id,cr:0,clues:[{}],votes:{},out:null,guess:'',ok:null,winner:null,
    first:null};
  {const others=P.filter(p=>p.id!==H.M.mole);H.M.first=others.length?others[Math.floor(Math.random()*others.length)].id:null}
  H.phase='question';
}
function moleVote(m){
  const M=H.M;if(!M||m.qi!==H.qi||!H.players.some(p=>p.id===m.id))return;
  if(H.phase==='question'){
    const c=String(m.target||'').trim().slice(0,30);if(!c||M.clues[M.cr][m.id])return;
    M.clues[M.cr][m.id]=c;
    if(H.players.every(p=>M.clues[M.cr][p.id]))moleAfterClues();
    hostPublish();return;
  }
  if(H.phase==='vote'){
    if(m.target===m.id||!H.players.some(p=>p.id===m.target))return;
    M.votes[m.id]=m.target;
    if(H.players.every(p=>M.votes[p.id]))moleTally();
    hostPublish();
  }
}
function moleAfterClues(){const M=H.M;if(M.cr+1<(H.clueRounds||2)){M.cr++;M.clues[M.cr]={}}else H.phase='vote'}
function moleTally(){
  const M=H.M,t={};Object.values(M.votes).forEach(id=>t[id]=(t[id]||0)+1);
  const top=Math.max(0,...Object.values(t)),leaders=Object.keys(t).filter(id=>t[id]===top);
  M.out=top>0&&leaders.length===1?leaders[0]:null;
  if(M.out===M.mole){H.phase='guess'}else{M.winner='mole';moleScore()}
}
function moleGuess(m){
  const M=H.M;if(!M||H.phase!=='guess'||m.qi!==H.qi||m.id!==M.mole)return;
  M.guess=String(m.guess||'').trim().slice(0,40);M.ok=guessOk(M.guess,H.qs[H.qi][1]);
  M.winner=M.ok?'mole':'mbogi';moleScore();hostPublish();
}
function moleScore(){
  const M=H.M;H.scores=H.scores||{};H.moleWins=H.moleWins||{};M.delta={};
  const add=(id,n)=>{H.scores[id]=(H.scores[id]||0)+n;M.delta[id]=(M.delta[id]||0)+n};
  if(M.winner==='mole'){add(M.mole,M.ok?2:3);H.moleWins[M.mole]=(H.moleWins[M.mole]||0)+1}
  else H.players.forEach(p=>{if(p.id!==M.mole)add(p.id,M.votes[p.id]===M.mole?2:1)});
  H.phase='results';
}
function moleOverride(){
  const M=H.M;if(!M||H.phase!=='results'||M.winner!=='mbogi'||!M.guess)return;
  Object.entries(M.delta||{}).forEach(([id,n])=>H.scores[id]-=n);
  M.ok=true;M.winner='mole';moleScore();hostPublish();
}
function molePublic(s){
  const M=H.M;if(!M)return;const w=H.qs[H.qi]||['',''];
  s.cat=w[0];s.secret=w[1];s.mole=M.mole;s.first=M.first;s.cr=M.cr;s.cluesIn=Object.keys((M.clues[M.cr])||{});if(H.phase!=='results')s.qkey='';s.clueRounds=H.clueRounds||2;s.hint=H.hint!==false;
  s.clues=M.clues;s.votedIds=H.phase==='vote'?Object.keys(M.votes):[];
  if(H.phase==='results'||H.phase==='guess'){const t={};Object.values(M.votes).forEach(id=>t[id]=(t[id]||0)+1);s.tally=t;s.out=M.out}
  if(H.phase==='results'){s.winner=M.winner;s.guess=M.guess;s.ok=M.ok;s.scores=H.players.map(p=>({n:p.name,s:H.scores[p.id]||0})).sort((a,b)=>b.s-a.s)}
}
/* ---------- Who Said That? ----------
   Everyone answers the prompt. Then the answers come up one at a time, unsigned,
   and everyone except the writer guesses who wrote it. 1 point for a right guess,
   1 point to the writer for each person they fooled. */
const isWst=()=>H&&MODES[H.mode]&&MODES[H.mode].kind==='wst';
function wstRound(){H.W={ans:{},order:[],ai:0,g:{},delta:{}};H.phase='question'}
function wstVote(m){
  const W=H.W;if(!W||m.qi!==H.qi||!H.players.some(p=>p.id===m.id))return;
  if(H.phase==='question'){
    const t=String(m.target||'').replace(/\s+/g,' ').trim().slice(0,80);if(!t)return;
    W.ans[m.id]=t;   // can be changed until everyone is in
    if(H.players.every(p=>W.ans[p.id]))wstToGuess();
    hostPublish();return;
  }
  if(H.phase==='whose'){
    const a=W.order[W.ai];if(m.id===a||m.target===m.id||!H.players.some(p=>p.id===m.target))return;
    W.g[m.id]=m.target;
    if(wstGuessers().every(id=>W.g[id]))wstReveal();
    hostPublish();
  }
}
function wstGuessers(){const a=H.W.order[H.W.ai];return H.players.map(p=>p.id).filter(id=>id!==a)}
function wstToGuess(){
  const W=H.W;W.order=shuffle(Object.keys(W.ans).filter(id=>H.players.some(p=>p.id===id)));W.ai=0;W.g={};
  if(W.order.length<2){wstAdvance();return}   // nothing to guess between: on to the next prompt
  H.phase='whose';
}
function wstReveal(){
  const W=H.W,a=W.order[W.ai];H.scores=H.scores||{};H.wRight=H.wRight||{};H.wFooled=H.wFooled||{};W.delta={};
  const add=(id,n)=>{H.scores[id]=(H.scores[id]||0)+n;W.delta[id]=(W.delta[id]||0)+n};
  Object.entries(W.g).forEach(([id,t])=>{if(t===a){add(id,1);H.wRight[id]=(H.wRight[id]||0)+1}else{add(a,1);H.wFooled[a]=(H.wFooled[a]||0)+1}});
  H.phase='results';
}
function wstAdvance(){   // after a reveal: the next answer, or the next prompt
  const W=H.W;
  if(W&&H.phase==='results'&&W.ai+1<W.order.length){W.ai++;W.g={};W.delta={};H.phase='whose';hostPublish();return true}
  hostNext();return true;
}
function wstPublic(s){
  const W=H.W;if(!W)return;s.q=H.qs[H.qi];
  if(H.phase==='question'){s.answered=Object.keys(W.ans);return}
  const a=W.order[W.ai];s.ans=W.ans[a];s.ai=W.ai;s.an=W.order.length;s.guessed=Object.keys(W.g);s.wauthor=a;
  if(H.phase==='results'){s.author=a;s.g=W.g;s.delta=W.delta;
    s.board=H.players.map(p=>({n:p.name,s:H.scores[p.id]||0})).sort((x,y)=>y.s-x.s)}
}
/* ---------- Bei Gani? ----------
   Everyone types a price guess in shillings. Points go by how close you get, measured as a ratio,
   so guessing double counts the same as guessing half: within 5% = 1,000, three times off = 0.
   The closest guess of the round (ties share it) gets a 200-point bonus. */
const isPrice=()=>H&&MODES[H.mode]&&MODES[H.mode].kind==='price';
const PRICE_BONUS=200;
function priceOf(q){return Array.isArray(q)?+q[1]:NaN}
function pricePts(g,p){
  if(!(g>0)||!(p>0))return 0;const e=Math.abs(Math.log(g/p));
  if(e<=Math.log(1.05))return 1000;
  return Math.max(0,Math.round(1000*(1-e/Math.log(3))));
}
function priceVote(m){
  if(H.phase!=='question'||m.qi!==H.qi||!H.players.some(p=>p.id===m.id))return;
  const g=Math.round(+String(m.target==null?'':m.target).replace(/[^0-9.]/g,''));
  if(!(g>=1&&g<=100000000))return;
  H.votes[H.qi][m.id]=g;   // can be changed until the reveal
  if(H.players.every(p=>H.votes[H.qi][p.id]))priceReveal();
  hostPublish();
}
function priceReveal(){
  const v=H.votes[H.qi]||{},p=priceOf(H.qs[H.qi]);H.scores=H.scores||{};H.best=H.best||{};H.spot=H.spot||{};
  const ids=Object.keys(v).filter(id=>H.players.some(x=>x.id===id)),R={};
  const err=id=>Math.abs(Math.log(v[id]/p));
  const top=ids.length?Math.min(...ids.map(err)):0;
  ids.forEach(id=>{let pts=pricePts(v[id],p);const best=err(id)-top<1e-9;if(best){pts+=PRICE_BONUS;H.best[id]=(H.best[id]||0)+1}
    if(err(id)<=Math.log(1.05))H.spot[id]=(H.spot[id]||0)+1;
    R[id]={g:v[id],pts,best};H.scores[id]=(H.scores[id]||0)+pts});
  H.P=R;H.phase='results';
}
function pricePublic(s){
  const q=H.qs[H.qi]||[];s.q=q[0];
  if(H.phase==='question'){s.answered=Object.keys(H.votes[H.qi]||{});s.qkey='';return}   // the deck line holds the price
  const R=H.P||{};s.price=priceOf(q);s.note=q[2]||'';
  s.guesses=Object.keys(R).map(id=>({id,n:pname(id)||'Someone',g:R[id].g,pts:R[id].pts,best:R[id].best})).sort((a,b)=>Math.abs(Math.log(a.g/s.price))-Math.abs(Math.log(b.g/s.price)));
  s.board=H.players.map(p=>({n:p.name,s:H.scores[p.id]||0})).sort((a,b)=>b.s-a.s);
}
const TRUTH_MAX=2;
const isTod=()=>H&&MODES[H.mode]&&MODES[H.mode].kind==='tod';
function todTurn(){
  const ids=H.players.map(p=>p.id);H.rot=(H.rot||[]).filter(id=>ids.includes(id));ids.forEach(id=>{if(!H.rot.includes(id))H.rot.push(id)});
  if(!H.rot.length){H.D=null;return}
  H.rp=(H.rp||0)%H.rot.length;H.D={p:H.rot[H.rp],choice:null,text:'',votes:{},out:null,forfeit:'',pts:0};H.rp=(H.rp+1)%H.rot.length;H.qs[H.qi]=null;
}
function todDraw(t){
  for(const type of [t,t==='truth'?'dare':'truth']){
    if(!H.deck[type]||!H.deck[type].length)H.deck[type]=shuffle(poolNow().filter(q=>q[0]===type));
    if(H.deck[type].length)return H.deck[type].shift();
  }
  return null;
}
function todChoose(t){
  const D=H.D;if(!D||D.choice||H.phase!=='question')return;
  const runs=H.truthRun=H.truthRun||{},must=(runs[D.p]||0)>=TRUTH_MAX;
  if(t==='random')t=must?'dare':Math.random()<.5?'truth':'dare';if(t!=='truth'&&t!=='dare')return;
  if(t==='truth'&&must)return;   // max 2 truths in a row, then it has to be a dare
  const q=todDraw(t);if(!q)return;
  D.choice=q[0];D.text=q[1];H.qs[H.qi]=q;runs[D.p]=D.choice==='truth'?(runs[D.p]||0)+1:0;
  const used=env.store.get('used')||{},pk=H.mode+':'+heat(),seen=Array.isArray(used[pk])?used[pk]:[];
  if(!seen.includes(qkey(q))){seen.push(qkey(q));used[pk]=seen;env.store.set('used',used)}
}
function todVote(m){
  const D=H.D;if(!D||H.phase!=='question'||m.qi!==H.qi||!H.players.some(p=>p.id===m.id))return;
  if(!D.choice){if(m.id===D.p)todChoose(m.target);hostPublish();return}
  if(m.id===D.p){if(m.target==='chicken'){D.out='chicken';todScore()}hostPublish();return}
  if(m.target!=='yes'&&m.target!=='no')return;
  D.votes[m.id]=m.target;
  if(H.players.every(p=>p.id===D.p||D.votes[p.id]))todResolve();
  hostPublish();
}
function todResolve(){
  const D=H.D;if(!D||!D.choice||D.out)return;
  const v=Object.values(D.votes),yes=v.filter(x=>x==='yes').length;
  D.out=yes>=v.length-yes?'done':'nope';todScore();
}
function todScore(){
  const D=H.D;H.scores=H.scores||{};H.todStats=H.todStats||{};const st=H.todStats[D.p]=H.todStats[D.p]||{t:0,d:0,c:0};
  if(D.out==='done'){D.pts=D.choice==='dare'?2:1;H.scores[D.p]=(H.scores[D.p]||0)+D.pts;if(D.choice==='dare')st.d++;else st.t++}
  else{D.pts=0;st.c++;const f=MODES[H.mode].forfeits||[];D.forfeit=f.length?f[Math.floor(Math.random()*f.length)]:''}
  H.phase='results';autoNext();
}
function todPublic(s){
  const D=H.D;if(!D)return;
  s.tod={p:D.p,choice:D.choice,text:D.text,voted:Object.keys(D.votes),mustDare:!D.choice&&((H.truthRun||{})[D.p]||0)>=TRUTH_MAX};
  if(H.phase==='results'){const v=Object.values(D.votes);Object.assign(s.tod,{out:D.out,forfeit:D.forfeit,pts:D.pts,yes:v.filter(x=>x==='yes').length,no:v.filter(x=>x==='no').length});
    s.scores=H.players.map(p=>({n:p.name,s:H.scores[p.id]||0})).sort((a,b)=>b.s-a.s)}
}
const qkey=q=>Array.isArray(q)?q.join('|'):String(q);
const isAward=()=>H&&MODES[H.mode]&&MODES[H.mode].kind==='award';
/* the fewest players a game needs: Mbogi Awards sets its own (no self-votes, and 3 would give the votes away) */
function minPlayers(k){const md=MODES[k||H.mode]||{};return md.min||(['meme','mole','wst'].includes(md.kind)?3:2)}
function basePool(){const md=MODES[H.mode];const all=(md.kind==='trivia'?(md.hard&&H.diff===1?md.hard:md.hard&&H.diff===2?md.qs.concat(md.hard):md.qs):((heat()===2&&md.wild)||(heat()===1&&md.spicy)||md.qs));
  // questions the crews keep flopping are left out, but never more than a fifth of a deck
  const extra=env.extra&&!(md.kind==='trivia'&&H.diff===1)?cleanCustom(md.kind,env.extra(H.mode,heat())):[];   // approved player suggestions
  const deck=extra.length?all.concat(extra):all;
  if(!env.retired)return deck;const ok=deck.filter(q=>!env.retired(H.mode,qkey(q)));return ok.length>=Math.ceil(deck.length*.8)?ok:deck}
function poolNow(){const c=(H.custom||{})[H.mode];const mine=c&&Array.isArray(c.list)?c.list:[];const all=mine.length&&c.only?mine:mine.length?basePool().concat(mine):basePool();
  return isAward()&&H.roasts===false?all.filter(q=>!Array.isArray(q)||q[2]!=='roast'):all}
function customSummary(){const o={};for(const k in (H.custom||{})){const c=H.custom[k];if(c&&c.list&&c.list.length)o[k]={n:c.list.length,only:!!c.only}}return o}
function freshLeft(){const used=env.store.get('used')||{},seen=new Set(used[H.mode+':'+heat()]||[]);return poolNow().filter(q=>!seen.has(qkey(q))).length}
/* Mbogi Awards: half good awards and half roasts where the deck allows, unplayed ones first, taking turns so nobody sits through roast after roast */
function awardOrder(pool,n,seen){
  const side=r=>pool.filter(q=>(q[2]==='roast')===r),pick=(list,k)=>shuffle(list.filter(q=>!seen.has(qkey(q)))).concat(shuffle(list.filter(q=>seen.has(qkey(q))))).slice(0,k);
  const G=side(false),R=side(true),nr=Math.min(R.length,Math.floor(n/2)),ng=Math.min(G.length,n-nr);
  const g=pick(G,ng),r=pick(R,Math.min(R.length,n-ng)),out=[];
  while(g.length||r.length){if(g.length)out.push(g.shift());if(r.length)out.push(r.shift())}
  return out;
}
function hostSwitch(k){
  if(k!=='lobby'&&!MODES[k])return;
  clearTimeout(autoTimer);clearTimeout(trivAuto);clearTimeout(qTimer);
  if(k==='lobby'){H.phase='lobby';H.qi=-1;H.qs=[];H.votes=[];H.seasonDone=false;hostPublish();return}
  if(MODES[k].kind==='award'&&H.players.length<minPlayers(k))return;
  H.mode=k;
  if((isMole()||isWst())&&![3,5,8,10].includes(H.count))H.count=isWst()?3:5;
  if(!isMole()&&!isWst()&&[3,5,8].includes(H.count))H.count=15;
  hostStart();
}
function hostStart(){
  if(isTod()){
    const n=Math.max(1,Math.min(200,H.count==='all'?30:+H.count||15));
    const used=env.store.get('used')||{},seen=new Set(Array.isArray(used[H.mode+':'+heat()])?used[H.mode+':'+heat()]:[]);
    const pool=poolNow(),deck=shuffle(pool.filter(q=>!seen.has(qkey(q)))).concat(shuffle(pool.filter(q=>seen.has(qkey(q)))));
    H.deck={truth:deck.filter(q=>q[0]==='truth'),dare:deck.filter(q=>q[0]==='dare')};
    H.qs=Array(n).fill(null);H.votes=H.qs.map(()=>({}));H.qi=0;H.phase='question';H.seasonDone=false;
    H.scores={};H.todStats={};H.truthRun={};H.players.forEach(p=>H.scores[p.id]=0);H.rot=shuffle(H.players.map(p=>p.id));H.rp=0;todTurn();
    hostPublish();return;
  }
  const pool=poolNow(),n=H.count==='all'?pool.length:Math.min(H.count,pool.length);
  const used=env.store.get('used')||{},pk=H.mode+':'+heat();let seen=new Set(Array.isArray(used[pk])?used[pk]:[]);
  let fresh=pool.filter(q=>!seen.has(qkey(q)));
  if(fresh.length>=n)H.qs=shuffle(fresh).slice(0,n);
  else{const rest=shuffle(pool.filter(q=>seen.has(qkey(q)))).slice(0,n-fresh.length);H.qs=shuffle(fresh.concat(rest));seen=new Set()}
  if(isAward())H.qs=awardOrder(pool,n,seen);
  H.qs.forEach(q=>seen.add(qkey(q)));used[pk]=[...seen];env.store.set('used',used);
  H.votes=H.qs.map(()=>({}));H.qi=0;H.phase='question';H.seasonDone=false;
  if(isTrivia()){H.scores={};H.right={};H.dur=H.dur||15;H.players.forEach(p=>H.scores[p.id]=0);triviaQuestion()}
  if(isMole()){H.scores={};H.moleWins={};H.players.forEach(p=>H.scores[p.id]=0);moleRound()}
  if(isWst()){H.scores={};H.wRight={};H.wFooled={};H.players.forEach(p=>H.scores[p.id]=0);wstRound()}
  if(isPrice()){H.scores={};H.best={};H.spot={};H.P=null;H.players.forEach(p=>H.scores[p.id]=0)}
  if(isMeme()){H.hands={};H.scores={};H.judges=[];H.order=[];H.picks=[];
    H.sessionJudge=null;setJudge();dealRound();H.players.forEach(p=>{H.scores[p.id]=0})}
  hostPublish();
}
function hostNext(){
  clearTimeout(autoTimer);clearTimeout(trivAuto);clearTimeout(qTimer);
  if(H.qi+1<H.qs.length){
    H.qi++;H.phase='question';
    if(isMeme()){setJudge();dealRound()}
    if(isMole())moleRound();
    if(isWst())wstRound();
    if(isTrivia())triviaQuestion();
    if(isTod())todTurn();
    if(isPrice())H.P=null;
  }else H.phase='awards';
  hostPublish();
}


/* ---------- custom questions ---------- */
function cleanCustom(kind,lines){
  const out=[];
  for(const raw of (Array.isArray(lines)?lines:[]).slice(0,200)){
    const t=String(raw||'').trim().slice(0,160);if(!t)continue;
    if(kind==='choice'){const p=t.split('|').map(x=>x.trim()).filter(Boolean);if(p.length===2)out.push(p);continue}
    if(kind==='trivia'){const p=t.split('|').map(x=>x.trim()).filter(Boolean);if(p.length===5)out.push(p);continue}
    if(kind==='mole'){const p=t.split('|').map(x=>x.trim()).filter(Boolean);if(p.length===2)out.push(p);else if(p.length===1)out.push(['Our crew',p[0]]);continue}
    if(kind==='price'){const p=t.split('|').map(x=>x.trim());const n=Math.round(+String(p[1]||'').replace(/[^0-9.]/g,''));if(p[0]&&n>0)out.push(p[2]?[p[0],n,p[2]]:[p[0],n]);continue}
    if(kind==='tod'){const mt=t.match(/^(t|truth|d|dare)\s*[:\-]\s*(.+)$/i);out.push(mt?[/^d/i.test(mt[1])?'dare':'truth',mt[2].trim()]:['truth',t]);continue}
    if(kind==='award'){const p=t.split('|').map(x=>x.trim());if(p[0]&&p[1])out.push([p[0].slice(0,40),p[1].replace(/^(who is )?most likely to\s*/i,'').replace(/\?$/,''),/^(roast|bad|negative)$/i.test(p[2]||'')?'roast':'good']);continue}
    if(kind==='people')out.push(t.replace(/^who is most likely to\s*/i,'').replace(/\?$/,''));
    else if(kind==='nhie')out.push(t.replace(/^never have i ever\s*/i,'').replace(/\.$/,''));
    else out.push(t);
  }
  return out;
}

/* ---------- season leaderboard ---------- */
function seasonAward(){
  if(!H.crew||!env.onAwards)return;
  const a=awards();if(!a||!a.list)return;
  const pts=[3,2,1];
  env.onAwards(H.crew,a.list.map((x,i)=>({n:x.n,pts:pts[i]||0,win:i===0?1:0})),a.mode);
}

/* ---------- inputs ---------- */
function message(k,m){
  if(!H||!m||typeof m!=='object')return;
  if(k==='join')hostJoin(m);
  else if(k==='vote')hostVote(m);
  else if(k==='pick')hostPick(m);
  else if(k==='guess')moleGuess(m);
}
const COUNTS_MOLE=[3,5,8,10];
function cmd(from,c,a){
  if(!H)return false;
  if(c==='judge'&&isMeme()&&(from===H.sessionJudge||from===H.hostId)){if(changeJudge(a))hostPublish();return true}
  if(from!==H.hostId)return false;
  switch(c){
    case 'mode': if(MODES[a]){H.mode=a;if((isMole()||isWst())&&!COUNTS_MOLE.includes(H.count))H.count=isWst()?3:5;if(!isMole()&&!isWst()&&[3,5,8].includes(H.count))H.count=15}break;
    case 'adult': if(a!==true)return false;H.adult=H.hostId;break;
    case 'heat': if(+a>0&&!isAdult())return false;if([0,1,2].includes(+a)){H.heat=+a;delete H.spicy}break;
    case 'count': H.count=a==='all'?'all':Math.max(1,Math.min(200,+a||15));break;
    case 'dur': if([10,15,20,30].includes(+a))H.dur=+a;break;
    case 'diff': if([0,1,2].includes(+a)&&MODES[H.mode]&&MODES[H.mode].hard)H.diff=+a;else return false;break;
    case 'cr': if([1,2,3].includes(+a))H.clueRounds=+a;break;
    case 'hint': H.hint=!!a;break;
    case 'roasts': H.roasts=!!a;break;
    case 'crew': H.crew=String(a||'').trim().slice(0,32);break;
    case 'custom': {const k=a&&a.mode;if(!MODES[k])return false;H.custom=H.custom||{};H.custom[k]={list:cleanCustom(MODES[k].kind,a.lines),only:!!a.only};break}
    case 'kick': H.players=H.players.filter(p=>p.id!==a||p.id===H.hostId);if(H.hands)delete H.hands[a];break;
    case 'handover': if(H.players.some(p=>p.id===a))H.hostId=a;break;
    case 'start': if(H.phase==='lobby'&&H.players.length>=minPlayers()){hostStart();return true}return false;
    case 'next': if(H.phase!=='results')return false;if(isWst())return wstAdvance();hostNext();return true;
    case 'reveal':
      if(isTrivia()){if(H.phase==='question')triviaReveal()}
      else if(isMole()){if(H.phase==='question')moleAfterClues()}
      else if(isWst()){if(H.phase==='question')wstToGuess();else if(H.phase==='whose')wstReveal();else return false}
      else if(isMeme()){if(H.phase==='question')toJudging()}
      else if(isTod()){if(H.phase==='question'&&H.D&&H.D.choice)todResolve();else return false}
      else if(isPrice()){if(H.phase==='question')priceReveal();else return false}
      else if(H.phase==='question')H.phase='results';
      break;
    case 'tod': if(isTod()&&H.phase==='question'&&H.D&&!H.D.choice)todChoose(a);else return false;break;
    case 'skipturn': if(isTod()&&H.phase==='question'){todTurn()}else return false;break;
    case 'closevote': if(isMole()&&H.phase==='vote')moleTally();break;
    case 'override': if(isMole())moleOverride();break;
    case 'pick': hostPick({id:from,qi:H.qi,idx:+a});return true;
    case 'replay': {   // same game, same settings, straight into round 1
      if(H.phase!=='awards'||H.players.length<minPlayers())return false;
      H.seasonDone=false;hostStart();return true;
    }
    case 'again': H.phase='lobby';H.qi=-1;H.qs=[];H.votes=[];H.seasonDone=false;break;
    case 'switch': if(H.phase==='lobby'&&a!=='lobby'){if(MODES[a])H.mode=a;break}hostSwitch(a);return true;
    default: return false;
  }
  hostPublish();return true;
}
function create(o){H={code:o.code,hostId:o.hostId,mode:'likely',players:o.name?[{id:o.hostId,name:o.name}]:[],qs:[],qi:-1,phase:'lobby',votes:[],count:15};return H}
function load(h){H=h;return H}
function resume(){
  if(!H)return;
  if((isMeme()||isTod())&&H.phase==='results')autoNext();
  if(isTrivia()&&H.phase==='question')triviaArm();
  if(isTrivia()&&H.phase==='results'){const qi=H.qi;trivAuto=setTimeout(()=>{if(H&&H.phase==='results'&&H.qi===qi)hostNext()},6000+DRUM_MS)}
}
function stop(){clearTimeout(autoTimer);clearTimeout(trivAuto);clearTimeout(qTimer)}
function setHost(id){if(!H)return;if(!H.players.some(p=>p.id===id))return;H.hostId=id;hostPublish()}
return {create, load, resume, stop, message, cmd, setHost, publish:()=>hostPublish(), get H(){return H}, publicState:()=>H?publicState():null};
}
if (typeof module !== 'undefined' && module.exports) module.exports = { createEngine };
else root.MbogiEngine = { createEngine };
})(typeof self !== 'undefined' ? self : this);
