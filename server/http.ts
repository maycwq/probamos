import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import type { Hub } from './hub.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

// Phones on the fair Wi-Fi drop without closing their sockets (screen lock, network
// switch). The heartbeat turns that silence into a disconnect the session can act on.
const HEARTBEAT_MS = 3_000;

function serveStatic(root: string, req: IncomingMessage, res: ServerResponse): void {
  const url = new URL(req.url ?? '/', 'http://local');
  let decoded: string;
  try {
    decoded = decodeURIComponent(url.pathname);
  } catch {
    // A malformed escape from any visitor must never take the referee down mid-match.
    res.writeHead(400).end();
    return;
  }
  const safe = normalize(decoded).replace(/^(\.\.[/\\])+/, '');
  let file = join(root, safe);
  const isFile = existsSync(file) && statSync(file).isFile();
  // /stage and /play are client routes of the same page.
  if (!isFile) file = join(root, 'index.html');
  const ext = extname(file);
  const hashed = safe.startsWith('/assets/');
  res.writeHead(200, {
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control': hashed ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  createReadStream(file).pipe(res);
}

export function startServer(hub: Hub, options: { port: number; host?: string; staticRoot?: string; pagesOrigin?: string | null }): Server {
  const server = createServer((req, res) => {
    const path = new URL(req.url ?? '/', 'http://local').pathname;
    // The host's health check, with or without the pages.
    if (path === '/healthz') {
      res.writeHead(200, { 'content-type': 'text/plain', 'cache-control': 'no-store' }).end('ok');
      return;
    }
    if (options.staticRoot) return serveStatic(options.staticRoot, req, res);
    // A game server without the pages (they are on another host) sends anyone who
    // opens its address to the public one, so there is only one way in.
    if (options.pagesOrigin && (req.method === 'GET' || req.method === 'HEAD')) {
      res.writeHead(308, { location: `${options.pagesOrigin}${req.url ?? '/'}` }).end();
      return;
    }
    res.writeHead(404).end();
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
  const alive = new WeakMap<WebSocket, boolean>();

  wss.on('connection', (socket, request) => {
    alive.set(socket, true);
    socket.on('pong', () => alive.set(socket, true));
    // Behind the host's proxy the first forwarded address is the visitor's; it only limits room creation.
    const forwarded = request.headers['x-forwarded-for'];
    const address = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() || request.socket.remoteAddress;
    const connection = hub.connect((message) => {
      if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
    }, request.headers.origin, address);
    socket.on('message', (data) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(data.toString());
      } catch {
        return;
      }
      hub.receive(connection, parsed);
    });
    socket.on('close', () => hub.disconnect(connection));
    socket.on('error', () => socket.terminate());
  });

  const heartbeat = setInterval(() => {
    for (const socket of wss.clients) {
      if (!alive.get(socket)) {
        socket.terminate();
        continue;
      }
      alive.set(socket, false);
      socket.ping();
    }
  }, HEARTBEAT_MS);
  server.on('close', () => clearInterval(heartbeat));

  server.listen({ port: options.port, host: options.host });
  return server;
}
