// Test helper: builds a page's HTML with the repo's local scripts inlined (jsdom does not fetch them).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
module.exports = function page(file, server) {
  let h = rd(file);
  h = h.replace(/<script src="([^"]+)"><\/script>/g, (m, src) => {
    if (src === 'mqtt.min.js') return '';
    if (src === 'config.js') return `<script>window.MBOGI_SERVER=${JSON.stringify(server || '')}</script>`;
    return '<script>' + rd(src).replace(/<\/script>/g, '<\\/script>') + '</script>';
  });
  if (file === 'index.html') h = h.replace('<head>', '<head><script>window.matchMedia=window.matchMedia||(q=>({matches:/reduce/.test(q)}))</script>');
  return h;
};
