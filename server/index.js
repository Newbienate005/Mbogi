/*
 * Mbogi game server: a small WebSocket relay that keeps secrets secret.
 *
 * The host's phone still runs the game. This server:
 *   - keeps each room's latest state and sends it to anyone who joins (like a retained message)
 *   - sends each player only what they are allowed to see:
 *       Mbogi Mole: the Mole never receives the secret word; others never learn who the Mole is
 *       Cap It!: each player only receives their own hand
 *   - delivers players' answers to the host only, not to everyone
 *   - keeps the host's full game state private, and hands it to a new host on handover or takeover
 */
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const ROOM_TTL_MS = 6 * 60 * 60 * 1000;     // forget rooms idle for 6 hours
const HOST_QUIET_MS = 30 * 1000;            // takeover allowed after the host is quiet this long
const MAX_MSG = 256 * 1024;                 // bytes
const TO_HOST = new Set(['join', 'vote', 'pick', 'guess']);

const rooms = new Map(); // code -> { state, hoststate, hostId, prevHostId, lastHost, clients: Map<socket, id>, touched }

function room(code) {
  let r = rooms.get(code);
  if (!r) { r = { state: null, hoststate: null, hostId: null, prevHostId: null, lastHost: 0, clients: new Map(), touched: Date.now() }; rooms.set(code, r); }
  r.touched = Date.now();
  return r;
}
const send = (ws, obj) => { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); };
const socketsOf = (r, id) => [...r.clients].filter(([, cid]) => cid === id).map(([ws]) => ws);
const hostConnected = r => r.hostId && socketsOf(r, r.hostId).length > 0;

/* What one player is allowed to see of the shared state. */
function viewFor(state, id) {
  if (!state || typeof state !== 'object') return state;
  const s = JSON.parse(JSON.stringify(state));
  if (s.hands && typeof s.hands === 'object') s.hands = s.hands[id] ? { [id]: s.hands[id] } : {};
  const inGame = Array.isArray(s.players) && s.players.some(p => p && p.id === id);
  if (!inGame) { delete s.secret; delete s.mole; delete s.hands; return s; }   // outsiders see nothing secret
  if (s.mode === 'mole' && ['question', 'vote', 'guess'].includes(s.phase)) {
    if (s.mole === id) { delete s.secret; if (s.hint === false) delete s.cat; }
    else if (s.phase !== 'guess') delete s.mole;   // the Mole is revealed once caught
  }
  return s;
}
function broadcastState(r) { for (const [ws, id] of r.clients) send(ws, { t: 'msg', k: 'state', m: viewFor(r.state, id) }); }

function onPub(ws, r, id, k, m) {
  if (k === 'state') {
    if (r.hostId && r.hostId !== id) return;                 // only the host may change the game
    if (!m || typeof m !== 'object' || typeof m.hostId !== 'string') return;
    if (m.hostId !== r.hostId) { r.prevHostId = r.hostId || id; r.hostId = m.hostId; }   // handover
    r.state = m; r.lastHost = Date.now();
    broadcastState(r);
    return;
  }
  if (k === 'hoststate') {
    if (id !== r.hostId && id !== r.prevHostId) return;
    r.hoststate = m; r.lastHost = Date.now();
    if (m && m.hostId && m.hostId !== id) for (const s of socketsOf(r, m.hostId)) send(s, { t: 'msg', k: 'hoststate', m });  // handover
    return;
  }
  if (k === 'ping') {
    if (id !== r.hostId) return;
    r.lastHost = Date.now();
    for (const [s] of r.clients) send(s, { t: 'msg', k: 'ping', m });
    return;
  }
  if (TO_HOST.has(k)) {
    if (!m || m.id !== id) return;                           // players can only speak for themselves
    for (const s of socketsOf(r, r.hostId)) send(s, { t: 'msg', k, m });
  }
}

function onTakeover(ws, r, id) {
  if (!r.hoststate) return send(ws, { t: 'takeover-no', reason: 'No game to take over yet.' });
  if (hostConnected(r) && Date.now() - r.lastHost < HOST_QUIET_MS) return send(ws, { t: 'takeover-no', reason: 'The host is still connected.' });
  r.prevHostId = r.hostId; r.hostId = id;
  send(ws, { t: 'takeover-ok', H: r.hoststate });
}

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function freeCode() {
  for (let i = 0; i < 1000; i++) {
    let c = ''; for (let j = 0; j < 4; j++) c += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!rooms.has(c)) return c;
  }
  return null;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/newroom') {
    /* Reserve a code nobody is using, owned by the host who asked for it. */
    const id = url.searchParams.get('id') || '';
    res.setHeader('access-control-allow-origin', '*');
    res.setHeader('cache-control', 'no-store');
    if (!id || id.length > 40) { res.writeHead(400, { 'content-type': 'application/json' }); return res.end('{"error":"bad id"}'); }
    const code = freeCode();
    if (!code) { res.writeHead(503, { 'content-type': 'application/json' }); return res.end('{"error":"no free codes"}'); }
    const r = room(code); r.hostId = id;
    res.writeHead(200, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ code }));
  }
  if (url.pathname === '/' || url.pathname === '/health') {
    res.writeHead(200, { 'content-type': 'text/plain', 'access-control-allow-origin': '*' });
    return res.end(`Mbogi game server is up. Rooms: ${rooms.size}\n`);
  }
  res.writeHead(404); res.end();
});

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
      if (r) r.clients.delete(ws);
      r = room(code); id = msg.id; r.clients.set(ws, id);
      send(ws, { t: 'hello-ok', host: r.hostId });
      if (r.state) send(ws, { t: 'msg', k: 'state', m: viewFor(r.state, id) });
      if (r.hoststate && id === r.hostId) send(ws, { t: 'msg', k: 'hoststate', m: r.hoststate });
      return;
    }
    if (!r) return;
    r.touched = Date.now();
    if (msg.t === 'pub') onPub(ws, r, id, String(msg.k || ''), msg.m);
    else if (msg.t === 'takeover') onTakeover(ws, r, id);
  });
  ws.on('close', () => { if (r) r.clients.delete(ws); });
});

// keep connections alive through proxies, and drop dead ones
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; try { ws.ping(); } catch {} } }, 25000);
// forget idle rooms
setInterval(() => { const now = Date.now(); for (const [code, r] of rooms) if (!r.clients.size && now - r.touched > ROOM_TTL_MS) rooms.delete(code); }, 10 * 60 * 1000);

server.listen(PORT, () => console.log(`Mbogi game server listening on ${PORT}`));
module.exports = { viewFor };
