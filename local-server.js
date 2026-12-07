const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');

const PORT = Number(process.env.PORT || 4173);
const API_BASE = (process.env.CLOUD_API_BASE || 'https://sick-tyrannosaurus-d7cxl28689390-1544383210.ap-shanghai.app.tcloudbase.com').replace(/\/+$/, '');
const PUBLIC_DIR = path.resolve(__dirname, 'functions', 'api', 'public');
const MAX_PROXY_BODY = 8 * 1024 * 1024;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_PROXY_BODY) {
        reject(new Error('请求超过本地代理 8MB 限制'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function proxyApi(req, res) {
  const body = ['GET', 'HEAD'].includes(req.method) ? undefined : await collectBody(req);
  const headers = {};
  for (const [key, value] of Object.entries(req.headers)) {
    if (!['host', 'connection', 'content-length'].includes(key)) headers[key] = value;
  }

  const upstream = await fetch(`${API_BASE}${req.url}`, {
    method: req.method,
    headers,
    body,
    redirect: 'manual',
  });
  const responseBody = Buffer.from(await upstream.arrayBuffer());
  const responseHeaders = {
    'Content-Type': upstream.headers.get('content-type') || 'application/octet-stream',
    'Cache-Control': upstream.headers.get('cache-control') || 'no-store',
    'Content-Length': responseBody.length,
  };
  const location = upstream.headers.get('location');
  if (location) responseHeaders.Location = location;
  res.writeHead(upstream.status, responseHeaders);
  res.end(responseBody);
}

function serveStatic(req, res) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    return sendJson(res, 400, { message: '请求路径无效' });
  }
  const requested = pathname === '/' ? '/index.html' : pathname;
  const filePath = path.resolve(PUBLIC_DIR, `.${requested}`);
  const relative = path.relative(PUBLIC_DIR, filePath);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return sendJson(res, 403, { message: '禁止访问' });
  }

  fs.stat(filePath, (error, stat) => {
    const target = !error && stat.isFile() ? filePath : path.join(PUBLIC_DIR, 'index.html');
    fs.readFile(target, (readError, data) => {
      if (readError) return sendJson(res, 500, { message: '静态文件读取失败' });
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=3600',
        'Content-Length': data.length,
      });
      res.end(data);
    });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    if (req.url.startsWith('/api')) await proxyApi(req, res);
    else if (req.method === 'GET' || req.method === 'HEAD') serveStatic(req, res);
    else sendJson(res, 405, { message: '请求方法不支持' });
  } catch (error) {
    console.error('[local-server]', error.message);
    if (!res.headersSent) sendJson(res, 502, { message: 'CloudBase API 暂时不可用', detail: error.message });
    else res.destroy();
  }
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Local app: http://127.0.0.1:${PORT}`);
  console.log(`CloudBase API: ${API_BASE}`);
});
