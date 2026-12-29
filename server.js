// Serviço local do HUD: guarda o estado, serve overlay/config e empurra mudanças via SSE.
// Sem dependências de runtime.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyAction, runShortcut, actionsFor } from './src/actions.js';
import { loadState, saveStateDebounced, saveStateNow, DEFAULT_STATE } from './src/store.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(ROOT, 'public');
const PORT = Number(process.env.HUD_PORT) || 3838;

let state = loadState();
const clients = new Set();

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.woff2': 'font/woff2',
};

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of clients) res.write(msg);
}

function commit(effects = []) {
  saveStateDebounced(state);
  broadcast('state', state);
  for (const fx of effects) broadcast(fx.type, fx);
}

function send(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; if (raw.length > 1e6) req.destroy(); });
    req.on('end', () => { try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); } });
  });
}

function serveStatic(res, urlPath) {
  const rel = urlPath === '/' ? '/config.html' : urlPath;
  const file = path.normalize(path.join(PUBLIC, decodeURIComponent(rel)));
  if (!file.startsWith(PUBLIC)) return send(res, 403, { erro: 'proibido' });
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, { erro: 'não encontrado' });
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(buf);
  });
}

const routes = [
  // Stream em tempo real
  ['GET', /^\/api\/events$/, (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
    res.write(`event: state\ndata: ${JSON.stringify(state)}\n\n`);
    clients.add(res);
    req.on('close', () => clients.delete(res));
  }],
  ['GET', /^\/api\/state$/, (req, res) => send(res, 200, state)],
  ['GET', /^\/api\/icons$/, (req, res) => {
    const dir = path.join(PUBLIC, 'icons');
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(png|svg|gif|webp)$/i.test(f)) : [];
    send(res, 200, files.map((f) => `icons/${f}`));
  }],
  ['GET', /^\/api\/tipos$/, (req, res) => send(res, 200,
    Object.fromEntries(['contador', 'texto', 'plataforma'].map((t) => [t, actionsFor(t)])))],
  // Substitui o estado inteiro (usado pela tela de configuração)
  ['PUT', /^\/api\/state$/, async (req, res) => {
    const body = await readBody(req);
    if (!Array.isArray(body.slots) || typeof body.blocos !== 'object') return send(res, 400, { erro: 'estado inválido' });
    state = { ...DEFAULT_STATE, ...body };
    commit();
    send(res, 200, state);
  }],
  ['POST', /^\/api\/reset$/, (req, res) => { state = structuredClone(DEFAULT_STATE); commit(); send(res, 200, state); }],
  // Dispara uma ação: POST /api/blocos/mortes/acoes/add  { "valor": 3 }
  ['POST', /^\/api\/blocos\/([\w-]+)\/acoes\/([\w-]+)$/, async (req, res, [, id, acao]) => {
    const body = await readBody(req);
    const r = applyAction(state, id, acao, body.valor);
    if (r.erro) return send(res, 400, r);
    commit(r.effects);
    send(res, 200, state.blocos[id]);
  }],
  // Dispara um atalho configurado pelo id: POST /api/atalhos/boss/run
  ['POST', /^\/api\/atalhos\/([\w-]+)\/run$/, (req, res, [, id]) => {
    const r = runShortcut(state, id);
    if (r.erro) return send(res, 400, r);
    commit(r.effects);
    send(res, 200, { ok: true });
  }],
];

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    for (const [method, re, handler] of routes) {
      const m = url.pathname.match(re);
      if (m && req.method === method) return await handler(req, res, m);
    }
    if (req.method === 'GET') return serveStatic(res, url.pathname);
    send(res, 404, { erro: 'rota não encontrada' });
  } catch (e) {
    send(res, 400, { erro: e.message });
  }
});

// Mantém conexões SSE vivas
setInterval(() => { for (const res of clients) res.write(': ping\n\n'); }, 25000);

server.listen(PORT, () => {
  console.log(`HUD rodando em http://localhost:${PORT}`);
  console.log(`  Overlay (OBS):  http://localhost:${PORT}/overlay.html`);
  console.log(`  Configuração:   http://localhost:${PORT}/config.html`);
});

for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { saveStateNow(state); process.exit(0); });
