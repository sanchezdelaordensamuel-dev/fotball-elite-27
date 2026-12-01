// Servidor de FOOTBALL ELITE 27: HTTP (cliente estático) + WebSocket (/ws) + salas.
import { createServer, IncomingMessage, ServerResponse } from 'http';
import { existsSync, readFileSync, statSync } from 'fs';
import { extname, join, normalize, resolve } from 'path';
import { gzipSync } from 'zlib';
import { networkInterfaces } from 'os';
import { WebSocketServer } from 'ws';
import { RoomManager } from './RoomManager';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
};

export interface ServerOptions {
  port?: number;
  host?: string;
  publicDir?: string;
  graceMs?: number;
  testHooks?: boolean;
  quiet?: boolean;
}

export function startServer(opts: ServerOptions = {}) {
  const port = opts.port ?? Number(process.env.PORT ?? 3000);
  const host = opts.host ?? process.env.HOST ?? '0.0.0.0';
  const publicDir = resolve(opts.publicDir ?? process.env.PUBLIC_DIR ?? join(__dirname, 'public'));
  const manager = new RoomManager({ graceMs: opts.graceMs, testHooks: opts.testHooks ?? process.env.FE27_TEST_HOOKS === '1' });
  const cache = new Map<string, { raw: Buffer; gz: Buffer | null; type: string; mtime: number }>();

  const serveFile = (req: IncomingMessage, res: ServerResponse, file: string) => {
    const st = statSync(file);
    let entry = cache.get(file);
    if (!entry || entry.mtime !== st.mtimeMs) {
      const raw = readFileSync(file);
      const type = MIME[extname(file)] ?? 'application/octet-stream';
      const gz = /text|javascript|json|svg/.test(type) && raw.length > 1024 ? gzipSync(raw) : null;
      entry = { raw, gz, type, mtime: st.mtimeMs };
      cache.set(file, entry);
    }
    const headers: Record<string, string> = {
      'Content-Type': entry.type,
      'Cache-Control': file.endsWith('.html') ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    };
    const acceptGz = /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    if (entry.gz && acceptGz) {
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
      res.writeHead(200, headers);
      res.end(entry.gz);
    } else {
      res.writeHead(200, headers);
      res.end(entry.raw);
    }
  };

  const server = createServer((req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ ok: true, uptime: Math.round(process.uptime()), ...manager.stats() }));
      return;
    }
    let path = decodeURIComponent(url.pathname);
    if (path === '/' || !extname(path)) path = '/index.html';
    const file = normalize(join(publicDir, path));
    if (!file.startsWith(publicDir)) {
      res.writeHead(403);
      res.end();
      return;
    }
    if (existsSync(file) && statSync(file).isFile()) {
      serveFile(req, res, file);
      return;
    }
    const index = join(publicDir, 'index.html');
    if (existsSync(index) && !extname(url.pathname)) {
      serveFile(req, res, index);
      return;
    }
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('No encontrado. ¿Has ejecutado "npm run build"?');
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });
  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    if (url.pathname !== '/ws') {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => manager.handleConnection(ws));
  });

  manager.start();
  server.listen(port, host, () => {
    if (!opts.quiet) {
      const addr = server.address();
      const p = typeof addr === 'object' && addr ? addr.port : port;
      console.log(`\n⚽ FOOTBALL ELITE 27 — servidor en marcha`);
      console.log(`   Local:      http://localhost:${p}`);
      console.log(`   WebSocket:  ws://localhost:${p}/ws`);
      for (const list of Object.values(networkInterfaces())) {
        for (const ni of list ?? []) if (ni.family === 'IPv4' && !ni.internal) console.log(`   Red local:  http://${ni.address}:${p}  (otro ordenador de tu misma red)`);
      }
      console.log(`   Cliente:    ${publicDir}`);
      console.log(`   Para jugar por Internet, lee README.md (sección "Jugar online").\n`);
    }
  });

  const close = () =>
    new Promise<void>((res) => {
      manager.stop();
      for (const c of wss.clients) c.terminate();
      wss.close();
      server.close(() => res());
    });
  return { server, manager, close };
}

if (require.main === module) {
  const s = startServer();
  const shutdown = () => {
    console.log('Cerrando servidor…');
    s.close().then(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
