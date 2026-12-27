'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_DIR = path.join(ROOT_DIR, '.mobile-testing');
const PID_FILE = path.join(STATE_DIR, 'server.pid');
const STATE_FILE = path.join(STATE_DIR, 'state.json');
const PORT = parseInt(process.env.PORT || '5500', 10);
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.woff2': 'font/woff2'
};

const LIVE_RELOAD_SNIPPET = `
<script>
(function () {
  if (!('EventSource' in window)) return;
  function connect() {
    var es = new EventSource('/__dev_events');
    es.addEventListener('reload', function () { window.location.reload(); });
    es.onerror = function () {
      es.close();
      setTimeout(connect, 2000);
    };
  }
  connect();
})();
</script>
</body>`;

const DEV_SW_SCRIPT = `
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.registration.unregister(); })
      .then(function () { return self.clients.claim(); })
  );
});
`;

const sseClients = new Set();

function broadcastReload(changedFile) {
  const msg = `event: reload\ndata: ${JSON.stringify({ file: changedFile })}\n\n`;
  for (const res of sseClients) {
    try { res.write(msg); } catch (e) { sseClients.delete(res); }
  }
}

const server = http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];

  if (reqPath === '/__dev_health') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, app: 'ultron-calc-mobile-dev', pid: process.pid, port: PORT }));
    return;
  }

  if (reqPath === '/__dev_shutdown' && req.method === 'POST') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, stopping: true }));
    setTimeout(() => shutdown(0), 50);
    return;
  }

  if (reqPath === '/__dev_events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
      'Connection': 'keep-alive'
    });
    res.write('retry: 1500\n\n');
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  if (reqPath === '/sw.js') {
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });
    res.end(DEV_SW_SCRIPT);
    return;
  }

  const safeRel = reqPath === '/' ? 'index.html' : decodeURIComponent(reqPath).replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT_DIR, safeRel);

  if (!fullPath.startsWith(ROOT_DIR + path.sep) && fullPath !== ROOT_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain' });
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(fullPath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Cache-Control': 'no-store, no-cache, must-revalidate'
    });

    if (ext === '.html') {
      res.end(data.toString('utf8').replace('</body>', LIVE_RELOAD_SNIPPET));
    } else {
      res.end(data);
    }
  });
});

function startWatching() {
  const watchTargets = ['index.html', 'manifest.json', 'src'];
  let timer = null;

  for (const target of watchTargets) {
    const targetPath = path.join(ROOT_DIR, target);
    if (!fs.existsSync(targetPath)) continue;

    try {
      const isDir = fs.statSync(targetPath).isDirectory();
      fs.watch(targetPath, { recursive: isDir }, (eventType, filename) => {
        if (filename && (filename.includes('.git') || filename.includes('.mobile-testing'))) return;
        clearTimeout(timer);
        timer = setTimeout(() => {
          const label = filename ? `${target}/${filename}` : target;
          console.log(`[${new Date().toISOString()}] Reload triggered by: ${label}`);
          broadcastReload(label);
        }, 150);
      });
    } catch (e) {
      console.warn(`[Watch Warning] ${target}: ${e.message}`);
    }
  }
}

function shutdown(code = 0) {
  for (const client of sseClients) {
    try { client.end(); } catch (e) {}
  }
  sseClients.clear();
  try { server.close(); } catch (e) {}
  try { if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE); } catch (e) {}
  try { if (fs.existsSync(STATE_FILE)) fs.unlinkSync(STATE_FILE); } catch (e) {}
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

server.on('error', (err) => {
  console.error(`[ERROR] Server listen failed on ${HOST}:${PORT}: ${err.message}`);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(PID_FILE, String(process.pid), 'utf8');
  startWatching();
  console.log(`[${new Date().toISOString()}] Listening on ${HOST}:${PORT} (PID ${process.pid})`);
});
