const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const HOST = '0.0.0.0';
const PORT = Number(process.env.PORT) || 8080;
const ROOT = path.resolve(__dirname);
const BLOCKED_ROOT_FILES = new Set(['/server.js', '/package.json', '/Procfile']);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8'
};

function sendText(res, status, message, method) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Cache-Control': 'no-cache'
  });
  if (method === 'HEAD') {
    res.end();
    return;
  }
  res.end(message);
}

function serveFile(res, filePath, method) {
  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      sendText(res, 404, 'Not Found', method);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const cacheControl = ext === '.html' ? 'no-cache' : 'public, max-age=86400';

    res.writeHead(200, {
      'Content-Type': contentType,
      'Content-Length': stat.size,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': cacheControl
    });

    if (method === 'HEAD') {
      res.end();
      return;
    }

    const stream = fs.createReadStream(filePath);
    stream.on('error', () => {
      if (!res.headersSent) {
        sendText(res, 500, 'Internal Server Error', method);
      } else {
        res.destroy();
      }
    });
    stream.pipe(res);
  });
}

const server = http.createServer((req, res) => {
  const method = req.method || 'GET';
  if (method !== 'GET' && method !== 'HEAD') {
    sendText(res, 405, 'Method Not Allowed', method);
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(req.url || '/', 'http://localhost');
  } catch {
    sendText(res, 400, 'Bad Request', method);
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(parsedUrl.pathname);
  } catch {
    sendText(res, 400, 'Bad Request', method);
    return;
  }

  if (decodedPath === '/healthz') {
    sendText(res, 200, 'ok', method);
    return;
  }

  const segments = decodedPath.split('/');
  if (segments.some(seg => seg.startsWith('.') && seg !== '' && seg !== '.' && seg !== '..')) {
    sendText(res, 404, 'Not Found', method);
    return;
  }

  const normalizedPosix = path.posix.normalize(decodedPath);
  if (BLOCKED_ROOT_FILES.has(normalizedPosix)) {
    sendText(res, 404, 'Not Found', method);
    return;
  }

  const relativePath = decodedPath.replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, relativePath);
  if (fullPath !== ROOT && !fullPath.startsWith(ROOT + path.sep)) {
    sendText(res, 403, 'Forbidden', method);
    return;
  }

  fs.stat(fullPath, (err, stat) => {
    if (err) {
      sendText(res, 404, 'Not Found', method);
      return;
    }

    if (stat.isDirectory()) {
      if (!decodedPath.endsWith('/')) {
        const location = `${parsedUrl.pathname}/${parsedUrl.search}`;
        res.writeHead(301, {
          Location: location,
          'X-Content-Type-Options': 'nosniff',
          'Cache-Control': 'no-cache'
        });
        res.end();
        return;
      }
      serveFile(res, path.join(fullPath, 'index.html'), method);
      return;
    }

    serveFile(res, fullPath, method);
  });
});

server.listen(PORT, HOST, () => {
  console.log(`Pocket Arcade listening on http://${HOST}:${PORT}`);
});

function shutdown() {
  server.close(() => process.exit(0));
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
