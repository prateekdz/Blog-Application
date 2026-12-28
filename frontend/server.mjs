import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const port = Number(process.env.PORT || 8080);
const root = path.resolve('/app/dist');
const backendHost = process.env.BACKEND_HOST || 'backend-service';
const backendPort = Number(process.env.BACKEND_PORT || 5000);

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function proxyApi(req, res) {
  const proxy = http.request({
    hostname: backendHost,
    port: backendPort,
    path: req.url,
    method: req.method,
    headers: req.headers,
  }, (upstream) => {
    res.writeHead(upstream.statusCode || 502, upstream.headers);
    upstream.pipe(res);
  });
  proxy.on('error', () => res.writeHead(502).end('Backend unavailable'));
  req.pipe(proxy);
}

async function serveStatic(req, res) {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('healthy\n');
    return;
  }

  if (req.url?.startsWith('/api/')) {
    proxyApi(req, res);
    return;
  }

  const securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  };

  const pathname = decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname);
  const candidate = path.resolve(root, `.${pathname}`);
  if (candidate !== root && !candidate.startsWith(`${root}${path.sep}`)) {
    res.writeHead(403).end();
    return;
  }

  try {
    const file = await readFile(candidate);
    const ext = path.extname(candidate);
    const cacheHeaders = ['.js', '.css', '.svg', '.woff2', '.woff'].includes(ext)
      ? { 'Cache-Control': 'public, max-age=2592000, immutable' }
      : {};
    res.writeHead(200, {
      'Content-Type': mimeTypes[ext] || 'application/octet-stream',
      ...securityHeaders,
      ...cacheHeaders,
    });
    res.end(file);
  } catch {
    try {
      const file = await readFile(path.join(root, 'index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...securityHeaders });
      res.end(file);
    } catch {
      res.writeHead(404).end('Not found');
    }
  }
}

http.createServer((req, res) => {
  serveStatic(req, res).catch(() => res.writeHead(500).end('Server error'));
}).listen(port, '0.0.0.0', () => console.log(`Frontend server listening on ${port}`));
