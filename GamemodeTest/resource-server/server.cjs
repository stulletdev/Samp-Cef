'use strict';
const http = require('node:http');
const fs = require('node:fs/promises');
const path = require('node:path');
const crypto = require('node:crypto');
const ALLOWED = new Set(['.html', '.css', '.js', '.json', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif', '.woff', '.woff2', '.ttf', '.ogg', '.wav', '.webm', '.mp3', '.txt']);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webp': 'image/webp', '.webm': 'video/webm', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg', '.wav': 'audio/wav' };
const MAX_TOTAL = 64 * 1024 * 1024, MAX_FILE = 8 * 1024 * 1024, MAX_FILES = 256;
function safePath(value) {
  return typeof value === 'string' && value.length < 240 && /^[a-zA-Z0-9_./-]+$/.test(value) && !value.startsWith('/') && value.split('/').every(s => s && s !== '.' && s !== '..');
}
async function buildPackage(root) {
  const files = new Map(); const resources = {}; let total = 0;
  async function walk(dir, prefix) {
    for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const relative = prefix + entry.name;
      if (!safePath(relative)) throw new Error(`Nome inválido: ${relative}. Use letras, números, ponto, hífen e sublinhado.`);
      if (entry.isSymbolicLink()) throw new Error(`Links não são aceitos: ${relative}`);
      if (entry.isDirectory()) await walk(path.join(dir, entry.name), relative + '/');
      else if (entry.isFile()) {
        if (!ALLOWED.has(path.extname(relative).toLowerCase())) throw new Error(`Tipo não permitido: ${relative}`);
        if (files.size >= MAX_FILES) throw new Error(`O pacote excede ${MAX_FILES} arquivos.`);
        if ((await fs.stat(path.join(dir, entry.name))).size > MAX_FILE) throw new Error(`Arquivo maior que 8 MiB: ${relative}`);
        const body = await fs.readFile(path.join(dir, entry.name)); total += body.length;
        if (total > MAX_TOTAL) throw new Error('O pacote excede 64 MiB.');
        files.set(relative, { body, sha256: crypto.createHash('sha256').update(body).digest('hex') });
      }
    }
  }
  await walk(path.join(root, 'shell'), 'shell/');
  await walk(path.join(root, 'resources'), 'resources/');
  for (const [file, data] of files) {
    if (/^resources\/[^/]+\/resource\.json$/.test(file)) {
      const descriptor = JSON.parse(data.body.toString('utf8')); const name = file.split('/')[1];
      if (!descriptor.entry || !safePath(descriptor.entry) || !files.has(`resources/${name}/${descriptor.entry}`)) throw new Error(`Entry inválida em ${file}`);
      resources[name] = { entry: `resources/${name}/${descriptor.entry}`, title: String(descriptor.title || name).slice(0, 80) };
    }
  }
  if (!files.has('shell/index.html')) throw new Error('Shell não encontrado.');
  const index = Buffer.from(JSON.stringify(resources));
  files.set('shell/resources.json', { body: index, sha256: crypto.createHash('sha256').update(index).digest('hex') });
  total += index.length;
  if (files.size > MAX_FILES || total > MAX_TOTAL) throw new Error('O índice excede os limites do pacote.');
  const manifest = { protocol: 1, name: 'Samp Cef · Cidade de testes', entry: 'shell/index.html', totalBytes: total, resources, files: [...files].sort(([a], [b]) => a.localeCompare(b)).map(([name, data]) => ({ path: name, size: data.body.length, sha256: data.sha256 })) };
  return { manifest, files };
}
function createServer(bundle) {
  const manifestBody = Buffer.from(JSON.stringify(bundle.manifest));
  return http.createServer((req, res) => {
    res.setHeader('Cache-Control', 'no-store'); res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Connection', 'close');
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    const target = req.url.split('?')[0]; let body, type;
    if (target === '/manifest.json') { body = manifestBody; type = 'application/json'; }
    else if (target === '/health') { body = Buffer.from('{"ok":true,"protocol":1}'); type = 'application/json'; }
    else if (target.startsWith('/assets/')) {
      const file = target.slice(8); if (safePath(file)) { body = bundle.files.get(file)?.body; type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream'; }
    }
    if (!body) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length }); res.end(req.method === 'HEAD' ? undefined : body);
  });
}
if (require.main === module) {
  const port = Number(process.env.SAMPCEF_HTTP_PORT || 7780); const host = process.env.SAMPCEF_HTTP_BIND || '127.0.0.1';
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Porta HTTP inválida.');
  buildPackage(path.resolve(__dirname, '../cef')).then(bundle => {
    const server = createServer(bundle); server.requestTimeout = 10000; server.headersTimeout = 10000; server.maxConnections = 64;
    server.on('error', error => { console.error(error.message); process.exitCode = 1; });
    server.listen(port, host, () => console.log(`Samp Cef: http://${host}:${port} · ${bundle.files.size} arquivos · ${bundle.manifest.totalBytes} bytes. Reinicie este serviço após editar os recursos.`));
  }).catch(error => { console.error(error.message); process.exitCode = 1; });
}
module.exports = { buildPackage, createServer, safePath, MAX_TOTAL, MAX_FILE, MAX_FILES };
