/*
 * Mbogi game server.
 *
 * Runs every game room itself (same rules as the website, from engine.js), so:
 *   - games keep going even if the host's phone sleeps or leaves
 *   - each player only receives what they are allowed to see
 *       Mbogi Mole: the Mole never gets the word; nobody else learns who the Mole is
 *       Who Said That?: nobody learns who wrote an answer until it is revealed
 *       Cap It!: each player only receives their own hand
 *   - nobody, not even the host's phone, holds the hidden game state
 * Also keeps (in DATA_DIR) question feedback, crew season leaderboards, which questions each crew has played,
 * and daily counts of rooms, players and games (GET /stats?key=ADMIN_KEY, shown on admin.html).
 * Live rooms are saved to DATA_DIR too, so a redeploy or restart doesn't end games in progress.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { WebSocketServer } = require('ws');
const { createEngine } = require('../engine.js');
const { buildModes } = require('../modes.js');

const PORT = process.env.PORT || 8080;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const ADMIN_KEY = process.env.ADMIN_KEY || '';
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;   // forget rooms nobody has touched for 6 hours
const HOST_GONE_MS = 45 * 1000;           // pass hosting on after the host has been away this long
const TAKEOVER_MS = 20 * 1000;            // a player may ask to take over after this long
const MAX_MSG = 256 * 1024;
const ROOT = path.join(__dirname, '..');

/* ---------- questions ---------- */
const sandbox = { window: {} };
vm.createContext(sandbox);
for (const f of ['questions.js', 'meme.js', 'prices.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sandbox);
const { MODES, CAPS } = buildModes(sandbox.window.MBOGI_Q, sandbox.window.MBOGI_MEME, sandbox.window.MBOGI_BEI);

/* ---------- saved data ---------- */
/* Phones older than this are asked to refresh. Raise it (with APP_VER in index.html) when the server changes in a way old phones can't follow. */
const MIN_CLIENT = +process.env.MIN_CLIENT || 28;
const DATA_FILE = path.join(DATA_DIR, 'mbogi-data.json');
let data = { feedback: {}, season: {}, used: {}, starts: {}, suggestions: [], approved: {} };
try { fs.mkdirSync(DATA_DIR, { recursive: true }); data = Object.assign(data, JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))); } catch (e) { /* first run */ }
let saveTimer = null;
function saveData() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try { fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(data)); fs.renameSync(DATA_FILE + '.tmp', DATA_FILE); }
    catch (e) { console.error('save failed', e.message); }
    saveTimer = null;
  }, 2000);
}
/* Questions with 3+ flops and no likes are retired: left out of new games. GET /feedback lists them; /keep brings one back. */
const RETIRE_AT = 3;
const isRetired = f => f.down >= RETIRE_AT && !f.up && !f.keep;
let RETIRED = new Set();
function refreshRetired() {
  RETIRED = new Set(Object.values(data.feedback || {}).filter(isRetired).map(f => f.mode + '|' + f.q));
}
refreshRetired();
/* Suggested questions: players send them in, Nathan approves them on admin.html, approved ones join the decks. */
const sugKey = (mode, heat) => mode + ':' + (MODES[mode] && ['trivia', 'price', 'award'].includes(MODES[mode].kind) ? 0 : heat);
const norm = t => String(t || '').toLowerCase().replace(/[^a-z0-9|]+/g, ' ').trim();
const extraFor = (mode, heat) => (data.approved || {})[sugKey(mode, heat)] || [];
/* ---------- player counter ----------
   Per day (Nairobi time, or STATS_TZ): rooms opened, players joining a room, different phones, and games started.
   Counts only: no names, no IPs. Phones are told apart by a one-way hash of the game's random device id, salted with a
   value that is thrown away when the day ends, so nothing kept can be matched to a phone or a person afterwards. */
const STATS_TZ = process.env.STATS_TZ || 'Africa/Nairobi';
let dayFmt;
try { dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: STATS_TZ, year: 'numeric', month: '2-digit', day: '2-digit' }); }
catch (e) { console.error('bad STATS_TZ, counting in UTC', STATS_TZ); dayFmt = null; }
const dayOf = t => dayFmt ? dayFmt.format(new Date(t)) : new Date(t).toISOString().slice(0, 10);
const daysBack = (day, i) => new Date(Date.parse(day + 'T00:00:00Z') - i * 864e5).toISOString().slice(0, 10);
const KEEP_DAYS = 400;
function statDay() {
  const day = dayOf(Date.now());
  data.stats = data.stats || {};
  if (!data.statsSince) data.statsSince = day;
  if (!data.stats[day]) {
    data.stats[day] = { rooms: 0, players: 0, phones: 0 };
    const old = daysBack(day, KEEP_DAYS);
    for (const k of Object.keys(data.stats)) if (k < old) delete data.stats[k];
  }
  if (!data.phonesToday || data.phonesToday.day !== day) data.phonesToday = { day, salt: crypto.randomBytes(16).toString('hex'), seen: {} };
  return data.stats[day];
}
function countRoom() { statDay().rooms++; saveData(); }
function countJoin(id) {
  const d = statDay(), p = data.phonesToday;
  d.players++;
  const h = crypto.createHash('sha256').update(p.salt + ':' + id).digest('base64').slice(0, 12);
  if (!p.seen[h]) { p.seen[h] = 1; d.phones++; }
  saveData();
}
/* How many games of each kind start per day: counts only, no names. */
function countStart(r, s) {
  const was = r.lastPhase; r.lastPhase = s && s.phase;
  if (!s || s.phase !== 'question' || was === 'question' || s.qi !== 0 || !s.mode) return;
  const day = dayOf(Date.now()), d = (data.starts = data.starts || {})[day] || (data.starts[day] = {});
  d[s.mode] = (d[s.mode] || 0) + 1; saveData();
}
function statsReport(n) {
  const today = dayOf(Date.now()), days = [];
  const totals = { rooms: 0, players: 0, games: 0, byGame: {} };
  for (let i = 0; i < n; i++) {
    const day = daysBack(today, i), st = (data.stats || {})[day] || {}, byGame = Object.assign({}, (data.starts || {})[day] || {});
    const games = Object.values(byGame).reduce((a, b) => a + b, 0);
    days.push({ day, rooms: st.rooms || 0, players: st.players || 0, phones: st.phones || 0, games, byGame });
    totals.rooms += st.rooms || 0; totals.players += st.players || 0; totals.games += games;
    for (const [m, c] of Object.entries(byGame)) totals.byGame[m] = (totals.byGame[m] || 0) + c;
  }
  const live = { rooms: 0, phones: new Set() };
  for (const r of rooms.values()) if (r.clients.size) { live.rooms++; for (const id of r.clients.values()) live.phones.add(id); }
  return { timeZone: dayFmt ? STATS_TZ : 'UTC', today, countingSince: data.statsSince || null, totals, days,
    now: { rooms: live.rooms, phones: live.phones.size } };
}
/* Season tables match players regardless of capitals and spacing: "Nate", "nate " and "NATE" are one person. */
const pkey = n => String(n || '').normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 24);
function mergeSeasonNames() {
  let merged = 0;
  for (const c of Object.values(data.season || {})) {
    const out = {};
    for (const [k, p] of Object.entries(c.players || {})) {
      const name = p.name || k, key = pkey(name); if (!key) continue;
      const o = out[key];
      if (o) { o.pts += p.pts || 0; o.wins += p.wins || 0; o.games += p.games || 0; merged++; }
      else out[key] = { name: String(name).trim().replace(/\s+/g, ' '), pts: p.pts || 0, wins: p.wins || 0, games: p.games || 0 };
    }
    c.players = out;
  }
  return merged;
}
const slug = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
function seasonOf(crew) {
  const c = data.season[slug(crew)];
  if (!c) return { name: crew, games: 0, table: [] };
  const table = Object.entries(c.players).map(([k, p]) => ({ n: p.name || k, pts: p.pts, wins: p.wins, games: p.games }))
    .sort((a, b) => b.pts - a.pts || b.wins - a.wins).slice(0, 30);
  return { name: c.name, games: c.games, table };
}
function addSeason(crew, ranking) {
  const k = slug(crew); if (!k) return;
  const c = data.season[k] || (data.season[k] = { name: crew, games: 0, players: {} });
  c.games++;
  for (const r of ranking) {
    const name = String(r.n || '').trim().replace(/\s+/g, ' ').slice(0, 24), key = pkey(name); if (!key) continue;
    const p = c.players[key] || (c.players[key] = { name, pts: 0, wins: 0, games: 0 });
    p.name = name;   // show the latest spelling
    p.pts += r.pts || 0; p.wins += r.win || 0; p.games++;
  }
  saveData();
}

/* ---------- rooms ---------- */
const rooms = new Map(); // code -> { eng, state, clients: Map<ws,id>, touched, hostSeen }
const send = (ws, obj) => { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); };
const socketsOf = (r, id) => [...r.clients].filter(([, cid]) => cid === id).map(([ws]) => ws);

/* What one player is allowed to see of the shared state. */
function viewFor(state, id) {
  if (!state || typeof state !== 'object') return state;
  const s = JSON.parse(JSON.stringify(state));
  const inGame = Array.isArray(s.players) && s.players.some(p => p && p.id === id);
  if (!inGame) {
    delete s.secret; delete s.mole; delete s.hands;
    if (s.mode === 'wst' && s.phase !== 'results') delete s.wauthor;
    if (s.mode === 'mole') { delete s.qkey; if (s.phase === 'question' && Array.isArray(s.clues)) s.clues[s.cr] = {}; }
    return s;
  }   // outsiders (and the TV) see nothing secret
  if (s.hands && typeof s.hands === 'object') s.hands = s.hands[id] ? { [id]: s.hands[id] } : {};
  // Who Said That?: only the writer learns the answer on screen is theirs, until the reveal
  if (s.mode === 'wst' && s.phase === 'whose') { if (s.wauthor === id) s.yours = true; delete s.wauthor; }
  if (s.mode === 'mole' && ['question', 'vote', 'guess'].includes(s.phase)) {
    if (s.mole === id) { delete s.secret; if (s.hint === false) delete s.cat; }
    else if (s.phase !== 'guess') delete s.mole;   // the Mole is revealed once caught
    // clues for the round in progress stay hidden until everyone has sent one (you only get your own)
    if (s.phase === 'question' && Array.isArray(s.clues) && s.clues[s.cr]) {
      const row = s.clues[s.cr]; s.clues[s.cr] = row[id] ? { [id]: row[id] } : {};
    }
    delete s.qkey;
  }
  return s;
}
function broadcast(r) { for (const [ws, id] of r.clients) send(ws, { t: 'msg', k: 'state', m: viewFor(r.state, id) }); }

function makeRoom(code, hostId, saved) {
  const r = { state: null, clients: new Map(), touched: Date.now(), hostSeen: Date.now(), lastPhase: saved && saved.H ? saved.H.phase : 'lobby' };
  const owner = () => { const H = r.eng.H; return H ? (H.crew ? 'crew:' + slug(H.crew) : 'host:' + H.hostId) : 'x'; };
  r.eng = createEngine({
    MODES, CAPS,
    retired: (mode, k) => RETIRED.has(mode + '|' + k),
    extra: (mode, heat) => extraFor(mode, heat),
    emit: state => { countStart(r, state); r.state = state; r.touched = Date.now(); broadcast(r); saveRoomsSoon(); },
    store: {
      get: k => (k === 'used' ? data.used[owner()] || {} : null),
      set: (k, v) => { if (k === 'used') { data.used[owner()] = v; saveData(); } },
    },
    season: crew => seasonOf(crew),
    onAwards: (crew, ranking) => addSeason(crew, ranking),
  });
  if (saved) { r.eng.load(saved.H); r.touched = saved.touched || Date.now(); r.eng.resume(); }
  else r.eng.create({ code, hostId });
  r.state = r.eng.publicState();
  rooms.set(code, r);
  return r;
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function freeCode() {
  for (let i = 0; i < 1000; i++) {
    let c = ''; for (let j = 0; j < 4; j++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
}

{ // keep an untouched copy before the first merge, just in case
  const before = JSON.stringify(data), m = mergeSeasonNames();
  if (m) {
    try { fs.mkdirSync(path.join(DATA_DIR, 'backups'), { recursive: true }); const f = path.join(DATA_DIR, 'backups', 'before-name-merge.json'); if (!fs.existsSync(f)) fs.writeFileSync(f, before); } catch (e) {}
    console.log(`season tables: merged ${m} duplicate names`); saveData();
  }
}

/* ---------- daily backups ----------
   One copy of the data file per day in DATA_DIR/backups, newest 14 kept. Covers a bad update or a corrupted file.
   For a copy off the server, download GET /backup?key=ADMIN_KEY now and then. */
const BACKUP_DIR = path.join(DATA_DIR, 'backups');
function dailyBackup() {
  try {
    fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const f = path.join(BACKUP_DIR, 'mbogi-data-' + new Date().toISOString().slice(0, 10) + '.json');
    if (!fs.existsSync(f)) {
      fs.writeFileSync(f, JSON.stringify(data));
      const old = fs.readdirSync(BACKUP_DIR).filter(x => /^mbogi-data-\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort().slice(0, -14);
      for (const x of old) fs.unlinkSync(path.join(BACKUP_DIR, x));
      console.log('backup saved', path.basename(f));
    }
  } catch (e) { console.error('backup failed', e.message); }
}
dailyBackup();
setInterval(dailyBackup, 60 * 60 * 1000);

/* ---------- keeping rooms across restarts ---------- */
const ROOMS_FILE = path.join(DATA_DIR, 'mbogi-rooms.json');
function saveRoomsNow() {
  clearTimeout(roomsTimer); roomsTimer = null;
  const out = {};
  for (const [code, r] of rooms) if (r.eng.H) out[code] = { H: r.eng.H, touched: r.touched };
  try { fs.writeFileSync(ROOMS_FILE + '.tmp', JSON.stringify({ at: Date.now(), rooms: out })); fs.renameSync(ROOMS_FILE + '.tmp', ROOMS_FILE); }
  catch (e) { console.error('room save failed', e.message); }
}
let roomsTimer = null;
function saveRoomsSoon() { if (!roomsTimer) roomsTimer = setTimeout(saveRoomsNow, 3000); }   // also covers crashes, not just clean shutdowns
let roomsMtime = 0;
const BOOT = Date.now();
const fileMtime = () => { try { return fs.statSync(ROOMS_FILE).mtimeMs; } catch { return 0; } };
function restoreRooms() {
  roomsMtime = fileMtime();
  let saved; try { saved = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8')); } catch { return 0; }
  let n = 0;
  for (const [code, s] of Object.entries((saved && saved.rooms) || {})) {
    if (!/^[A-Z0-9]{4}$/.test(code) || !s || !s.H || Date.now() - (s.touched || 0) > ROOM_TTL_MS) continue;
    try { makeRoom(code, null, s); n++; } catch (e) { console.error('could not restore room', code, e.message); }
  }
  return n;
}
/* Railway starts the new server a moment before it stops the old one, and the old one saves on its way out.
   So for a couple of minutes after starting, pick up any newer save of a room nobody has played here yet. */
function refreshFromDisk() {
  if (Date.now() - BOOT > 120000) return;
  const m = fileMtime(); if (!m || m <= roomsMtime) return;
  roomsMtime = m;
  let saved; try { saved = JSON.parse(fs.readFileSync(ROOMS_FILE, 'utf8')); } catch { return; }
  for (const [code, sv] of Object.entries((saved && saved.rooms) || {})) {
    if (!/^[A-Z0-9]{4}$/.test(code) || !sv || !sv.H || Date.now() - (sv.touched || 0) > ROOM_TTL_MS) continue;
    const old = rooms.get(code);
    if (old && (old.dirty || old.touched >= (sv.touched || 0))) continue;
    try {
      if (old) old.eng.stop();
      const r = makeRoom(code, null, sv);
      if (old) { r.clients = old.clients; broadcast(r); }
      r.hostSeen = Date.now();
    } catch (e) { console.error('could not refresh room', code, e.message); }
  }
}
function flushData() {
  if (!saveTimer) return; clearTimeout(saveTimer); saveTimer = null;
  try { fs.writeFileSync(DATA_FILE + '.tmp', JSON.stringify(data)); fs.renameSync(DATA_FILE + '.tmp', DATA_FILE); } catch (e) { console.error('save failed', e.message); }
}
let stopping = false;
function shutdown(sig) {
  if (stopping) return; stopping = true;
  saveRoomsNow(); flushData();
  console.log(`${sig}: saved ${rooms.size} rooms, shutting down`);
  for (const ws of wss.clients) { try { ws.close(1012, 'restarting'); } catch {} }   // 1012 = server restarting, phones reconnect
  server.close(); setTimeout(() => process.exit(0), 500).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

/* ---------- HTTP ---------- */
const hits = new Map();
function limited(req, max) {
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const now = Date.now(), h = hits.get(ip) || { n: 0, t: now };
  if (now - h.t > 60000) { h.n = 0; h.t = now; }
  h.n++; hits.set(ip, h);
  return h.n > max;
}
function json(res, code, obj) {
  res.writeHead(code, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise(resolve => {
    let b = ''; req.on('data', c => { b += c; if (b.length > 8192) req.destroy(); });
    req.on('end', () => { try { resolve(JSON.parse(b || '{}')); } catch { resolve({}); } });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST', 'access-control-allow-headers': 'content-type' });
    return res.end();
  }
  if (url.pathname === '/newroom') {
    const id = url.searchParams.get('id') || '';
    if (!id || id.length > 40) return json(res, 400, { error: 'bad id' });
    if (limited(req, 30)) return json(res, 429, { error: 'slow down' });
    const code = freeCode(); if (!code) return json(res, 503, { error: 'no free codes' });
    makeRoom(code, id); countRoom();
    return json(res, 200, { code });
  }
  if (url.pathname === '/feedback' && req.method === 'POST') {
    if (limited(req, 60)) return json(res, 429, { error: 'slow down' });
    const b = await readBody(req);
    const mode = String(b.mode || ''), q = String(b.q || '').slice(0, 300), v = b.v === 'up' ? 'up' : 'down', heat = [0, 1, 2].includes(b.heat) ? b.heat : 0;
    if (!MODES[mode] || !q) return json(res, 400, { error: 'bad feedback' });
    const key = mode + ':' + heat + ':' + q;
    const f = data.feedback[key] || (data.feedback[key] = { mode, heat, q, up: 0, down: 0 });
    f[v]++;
    if (isRetired(f) && !f.retiredAt) { f.retiredAt = new Date().toISOString(); console.log('retired question', mode, JSON.stringify(q)); }
    refreshRetired(); saveData();
    return json(res, 200, { ok: true });
  }
  if (url.pathname === '/feedback' && req.method === 'GET') {
    if (!ADMIN_KEY || url.searchParams.get('key') !== ADMIN_KEY) return json(res, 403, { error: 'admin key needed' });
    const list = Object.values(data.feedback).sort((a, b) => (b.down - b.up) - (a.down - a.up));
    const retired = list.filter(isRetired).map(f => ({ mode: f.mode, q: f.q, up: f.up, down: f.down, since: f.retiredAt || '' }));
    const days = Object.keys(data.starts || {}).sort().reverse().slice(0, 30), starts = {}, totals = {};
    for (const d of days) { starts[d] = data.starts[d]; for (const [m, n] of Object.entries(data.starts[d])) totals[m] = (totals[m] || 0) + n; }
    return json(res, 200, { count: list.length, retired, gamesStarted: { last30Days: totals, byDay: starts }, list });
  }
  if (url.pathname === '/keep') {   // bring a retired question back: /keep?key=…&mode=likely&q=…
    if (!ADMIN_KEY || url.searchParams.get('key') !== ADMIN_KEY) return json(res, 403, { error: 'admin key needed' });
    const mode = url.searchParams.get('mode') || '', q = url.searchParams.get('q') || '';
    let n = 0; for (const f of Object.values(data.feedback)) if (f.mode === mode && f.q === q) { f.keep = true; n++; }
    refreshRetired(); saveData();
    return json(res, 200, { kept: n });
  }
  if (url.pathname === '/suggest' && req.method === 'POST') {
    if (limited(req, 10)) return json(res, 429, { error: 'slow down' });
    const b = await readBody(req);
    const mode = String(b.mode || ''), heat = [0, 1, 2].includes(b.heat) ? b.heat : 0, from = String(b.from || '').trim().slice(0, 24);
    if (!MODES[mode]) return json(res, 400, { error: 'bad mode' });
    const lines = String(b.text || '').split('\n').map(t => t.trim().replace(/\s+/g, ' ')).filter(t => t.length >= 3).slice(0, 5);
    if (!lines.length) return json(res, 400, { error: 'empty' });
    data.suggestions = data.suggestions || [];
    const pending = data.suggestions.filter(x => x.status === 'new');
    if (pending.length >= 300) return json(res, 503, { error: 'inbox full' });
    let added = 0;
    for (const text of lines.map(t => t.slice(0, 200))) {
      if (data.suggestions.some(x => x.mode === mode && norm(x.text) === norm(text))) continue;   // already sent
      data.suggestions.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), mode, heat, text, from, at: new Date().toISOString(), status: 'new' });
      added++;
    }
    saveData();
    return json(res, 200, { ok: true, added });
  }
  if (url.pathname === '/suggestions') {   // admin.html reads and decides here
    const b = req.method === 'POST' ? await readBody(req) : {};
    if (!ADMIN_KEY || (url.searchParams.get('key') || b.key) !== ADMIN_KEY) return json(res, 403, { error: 'admin key needed' });
    data.suggestions = data.suggestions || []; data.approved = data.approved || {};
    if (req.method === 'POST') {
      const x = data.suggestions.find(y => y.id === b.id);
      if (!x || x.status !== 'new') return json(res, 404, { error: 'not found' });
      if (b.ok) {
        const text = String(b.text || x.text).trim().slice(0, 200), heat = [0, 1, 2].includes(b.heat) ? b.heat : x.heat;
        const list = data.approved[sugKey(x.mode, heat)] || (data.approved[sugKey(x.mode, heat)] = []);
        if (!list.includes(text)) list.push(text);
        x.text = text; x.heat = heat; x.status = 'approved';
      } else x.status = 'rejected';
      x.decided = new Date().toISOString();
      // keep the inbox small: all pending plus the last 100 decided
      const done = data.suggestions.filter(y => y.status !== 'new');
      if (done.length > 100) { const drop = new Set(done.slice(0, done.length - 100)); data.suggestions = data.suggestions.filter(y => !drop.has(y)); }
      saveData();
    }
    const approvedCount = Object.values(data.approved).reduce((n, l) => n + l.length, 0);
    return json(res, 200, { pending: data.suggestions.filter(x => x.status === 'new'), decided: data.suggestions.filter(x => x.status !== 'new').slice(-30).reverse(), approvedCount });
  }
  if (url.pathname === '/bot') {   // trend bot: admin.html shows bot/inbox.json and decides each question here
    const b = req.method === 'POST' ? await readBody(req) : {};
    if (!ADMIN_KEY || (url.searchParams.get('key') || b.key) !== ADMIN_KEY) return json(res, 403, { error: 'admin key needed' });
    data.botDecided = data.botDecided || {}; data.approved = data.approved || {};
    if (req.method === 'POST') {
      const id = String(b.id || '').slice(0, 60), mode = String(b.mode || ''), heat = [0, 1, 2].includes(b.heat) ? b.heat : 0;
      const text = String(b.text || '').trim().replace(/\s+/g, ' ').slice(0, 200);
      if (!id || !MODES[mode]) return json(res, 400, { error: 'bad question' });
      if (data.botDecided[id]) return json(res, 409, { error: 'already decided', decided: data.botDecided });
      if (b.ok) {
        const parts = text.split('|').map(x => x.trim()).filter(Boolean), kind = MODES[mode].kind;
        const need = kind === 'choice' ? 2 : kind === 'trivia' ? 5 : kind === 'mole' ? 2 : kind === 'price' ? 2 : 1;
        if (!text || (kind === 'price' ? !(parts.length >= 2 && parts.length <= 3 && +parts[1].replace(/[^0-9.]/g, '') > 0) : kind === 'award' ? !(parts.length >= 2 && parts.length <= 3) : parts.length !== need)) return json(res, 400, { error: 'bad format', need });
        const list = data.approved[sugKey(mode, heat)] || (data.approved[sugKey(mode, heat)] = []);
        if (!list.includes(text)) list.push(text);
      }
      data.botDecided[id] = { s: b.ok ? 'approved' : 'rejected', at: new Date().toISOString() };
      const ids = Object.keys(data.botDecided);   // remember the last 1000 decisions
      if (ids.length > 1000) for (const k of ids.sort((x, y) => data.botDecided[x].at < data.botDecided[y].at ? -1 : 1).slice(0, ids.length - 1000)) delete data.botDecided[k];
      saveData();
    }
    return json(res, 200, { decided: data.botDecided });
  }
  if (url.pathname === '/stats') {   // admin.html: rooms, players and games per day, ?days=1..400 (default 30)
    if (!ADMIN_KEY || url.searchParams.get('key') !== ADMIN_KEY) return json(res, 403, { error: 'admin key needed' });
    const n = Math.min(KEEP_DAYS, Math.max(1, Math.floor(+url.searchParams.get('days') || 30)));
    return json(res, 200, statsReport(n));
  }
  if (url.pathname === '/backup') {
    if (!ADMIN_KEY || url.searchParams.get('key') !== ADMIN_KEY) return json(res, 403, { error: 'admin key needed' });
    res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'content-disposition': 'attachment; filename="mbogi-data-' + new Date().toISOString().slice(0, 10) + '.json"' });
    return res.end(JSON.stringify(data));
  }
  if (url.pathname === '/season') {
    const crew = url.searchParams.get('crew') || '';
    if (!slug(crew)) return json(res, 400, { error: 'crew needed' });
    return json(res, 200, seasonOf(crew));
  }
  if (url.pathname === '/' || url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' });
    return res.end(`Mbogi game server is up. Rooms: ${rooms.size}\n`);
  }
  res.writeHead(404); res.end();
});

/* ---------- WebSocket ---------- */
const wss = new WebSocketServer({ server, maxPayload: MAX_MSG });
wss.on('connection', ws => {
  let r = null, id = null;
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', raw => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    if (msg.t === 'hello') {
      const code = String(msg.room || '').toUpperCase();
      if (!/^[A-Z0-9]{4}$/.test(code) || typeof msg.id !== 'string' || msg.id.length > 40) return send(ws, { t: 'error', reason: 'bad hello' });
      refreshFromDisk();
      const room = rooms.get(code);
      if (!room) return send(ws, { t: 'noroom' });
      if (r) r.clients.delete(ws);
      r = room; id = msg.id; r.clients.set(ws, id); r.touched = Date.now();
      if (!(+msg.v >= MIN_CLIENT)) send(ws, { t: 'update' });   // phone is running an old copy of the game
      const H = r.eng.H; if (H && H.hostId === id) r.hostSeen = Date.now();
      send(ws, { t: 'hello-ok', host: H && H.hostId });
      send(ws, { t: 'msg', k: 'state', m: viewFor(r.state, id) });
      return;
    }
    if (!r) return;
    r.touched = Date.now();
    const H = r.eng.H; if (H && H.hostId === id) r.hostSeen = Date.now();
    if (msg.t === 'pub') {
      const k = String(msg.k || ''), m = msg.m;
      if (!m || typeof m !== 'object' || m.id !== id) return;   // players can only speak for themselves
      if (k === 'react') {   // quick reactions: passed straight to everyone in the room, never stored
        const W = ['Wueh!', 'Moto', 'Nimekufa', 'Cap'];
        if (!W.includes(m.w) || Date.now() - (ws.lastReact || 0) < 700) return;
        ws.lastReact = Date.now();
        const p = H && H.players.find(x => x.id === id); if (!p) return;
        for (const [c] of r.clients) send(c, { t: 'msg', k: 'react', m: { id, name: p.name, w: m.w } });
        return;
      }
      if (k !== 'join') r.dirty = true;   // played here now, so a save from an older server can't overwrite it
      if (k === 'cmd') r.eng.cmd(id, String(m.c || ''), m.a);
      else if (k === 'join') {   // count a player the first time they join this room, not on every reconnect
        const fresh = !!H && !H.players.some(p => p.id === id);
        r.eng.message(k, m);
        if (fresh && r.eng.H && r.eng.H.players.some(p => p.id === id)) countJoin(id);
      } else if (['vote', 'pick', 'guess'].includes(k)) r.eng.message(k, m);
    } else if (msg.t === 'takeover') {
      const hostHere = H && socketsOf(r, H.hostId).length > 0;
      if (hostHere && Date.now() - r.hostSeen < TAKEOVER_MS) return send(ws, { t: 'takeover-no', reason: 'The host is still connected.' });
      r.dirty = true; r.eng.setHost(id);
    }
  });
  ws.on('close', () => { if (r) r.clients.delete(ws); });
});

setInterval(() => {
  const now = Date.now();
  for (const [code, r] of rooms) {
    const H = r.eng.H; if (!H) continue;
    // host gone for a while: hand hosting to someone still here, so the game never gets stuck
    if (socketsOf(r, H.hostId).length) r.hostSeen = now;
    else if (now - r.hostSeen > HOST_GONE_MS) {
      const next = H.players.find(p => socketsOf(r, p.id).length);
      if (next) { r.eng.setHost(next.id); r.hostSeen = now; }
    }
    if (!r.clients.size && now - r.touched > ROOM_TTL_MS) { r.eng.stop(); rooms.delete(code); saveRoomsSoon(); }
  }
}, 10000);
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch {} } }, 25000);

const restored = restoreRooms();
for (const r of rooms.values()) r.hostSeen = Date.now();   // give hosts time to reconnect before hosting moves on
server.listen(PORT, () => console.log(`Mbogi game server listening on ${PORT} (data in ${DATA_DIR})${restored ? `, restored ${restored} live rooms` : ''}`));
module.exports = { viewFor };
