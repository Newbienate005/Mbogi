// Runs every Mbogi test: simulated phones (jsdom) playing real games,
// against a local copy of the game server and against a fake public relay.
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const PORT = String(18000 + Math.floor(Math.random() * 1000));
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'mbogi-test-'));
const only = process.argv[2];
const files = fs.readdirSync(__dirname).filter(f => /^(relay|server)-.*\.js$/.test(f) && (!only || f.includes(only))).sort();

const server = spawn(process.execPath, [path.join(__dirname, '..', 'server', 'index.js')], {
  env: Object.assign({}, process.env, { PORT, DATA_DIR: DATA, ADMIN_KEY: 'k' }), stdio: ['ignore', 'pipe', 'pipe'],
});
const wait = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  for (let i = 0; i < 50; i++) { try { const r = await fetch(`http://localhost:${PORT}/health`); if (r.ok) break; } catch {} await wait(100); }
  let failed = 0;
  for (const f of files) {
    const t0 = Date.now();
    let out = '', ok = true;
    try {
      out = execFileSync(process.execPath, [path.join(__dirname, f)], { env: Object.assign({}, process.env, { TEST_PORT: PORT }), timeout: 240000, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) { ok = false; out = (e.stdout || '') + (e.stderr || ''); }
    const lines = out.split('\n').filter(l => !/^\s+at |scrollTo/.test(l));
    const bad = lines.filter(l => /Error|LEAK|errors:? \[.+\]/.test(l));
    if (!lines.some(l => /errors:? \[\]/.test(l))) ok = false;
    if (bad.length) ok = false;
    console.log(`${ok ? 'PASS' : 'FAIL'}  ${f}  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    if (!ok) { failed++; console.log(lines.slice(-25).map(l => '      ' + l).join('\n')); }
  }
  server.kill();
  console.log(failed ? `\n${failed} of ${files.length} failed` : `\nAll ${files.length} passed`);
  process.exit(failed ? 1 : 0);
})();
