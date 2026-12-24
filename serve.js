// Opens the site on your own computer. Run:  node serve.js
const http = require('http'), fs = require('fs'), path = require('path'), root = __dirname;
const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
http.createServer((q, r) => {
  let p = path.normalize(path.join(root, decodeURIComponent(q.url.split('?')[0]))); if (p.endsWith(path.sep)) p += 'index.html';
  if (p !== root && !p.startsWith(root + path.sep)) { r.writeHead(403); return r.end(); }
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end('Not found'); } r.writeHead(200, { 'Content-Type': T[path.extname(p)] || 'application/octet-stream' }); r.end(d); });
}).listen(8123, '127.0.0.1', () => console.log('Roof of the World is open at http://localhost:8123/'));
