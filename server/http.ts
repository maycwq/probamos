import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { WebSocketServer, type WebSocket } from 'ws';
import type { Station } from './station.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json',
};

// Phones on the fair Wi-Fi drop without closing their sockets (screen lock, network
// switch). The heartbeat turns that silence into a disconnect the session can act on.
const HEARTBEAT_MS = 3_000;

function serveStatic(root: string, req: IncomingMessage, res: ServerResponse): void {
  const url = new URL(req.url ?? '/', 'http://local');
  if (url.pathname === '/healthz') {
    res.writeHead(200, { 'content-type': 'text/plain' }).end('ok');
    return;
  }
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
  // /stage, /play and /ops are client routes of the same page.
  if (!isFile) file = join(root, 'index.html');
  const ext = extname(file);
  const hashed = safe.startsWith('/assets/');
  res.writeHead(200, {
    'content-type': TYPES[ext] ?? 'application/octet-stream',
    'cache-control': hashed ? 'public, max-age=31536000, immutable' : ext === '.html' ? 'no-cache' : 'public, max-age=3600',
  });
  createReadStream(file).pipe(res);
}

export function startServer(station: Station, options: { port: number; staticRoot?: string }): Server {
  const server = createServer((req, res) => {
    if (options.staticRoot) return serveStatic(options.staticRoot, req, res);
    res.writeHead(404).end();
  });

  const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
  const alive = new WeakMap<WebSocket, boolean>();

  wss.on('connection', (socket, request) => {
    alive.set(socket, true);
    socket.on('pong', () => alive.set(socket, true));
    const connection = station.connect((message) => {
      if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(message));
    }, request.headers.origin);
    socket.on('message', (data) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(data.toString());
      } catch {
        return;
      }
      station.receive(connection, parsed);
    });
    socket.on('close', () => station.disconnect(connection));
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

  server.listen(options.port);
  return server;
}
