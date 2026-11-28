// The public address phones use to reach the app (PUBLIC_URL). One origin, no
// path: the app always serves /play, /stage and /ws at the root. In production it
// must be HTTPS on a public host, so a QR code can never send a phone to a
// machine it cannot reach (localhost, a loopback, a private network address).

export type PublicUrlCheck = { ok: true; origin: string } | { ok: false; reason: string };

const LOCAL_NAMES = /(^|\.)(localhost|local|internal|lan|home\.arpa)$/i;

function privateAddress(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, '').toLowerCase();
  if (h === '::1' || h === '::' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true;
  const v4 = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!v4) return false;
  const [a, b] = [Number(v4[1]), Number(v4[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

export function checkPublicUrl(raw: string, production: boolean): PublicUrlCheck {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return { ok: false, reason: 'is not an absolute URL (expected something like https://your-domain)' };
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return { ok: false, reason: 'must use https' };
  if (url.username || url.password) return { ok: false, reason: 'must not contain credentials' };
  if ((url.pathname !== '/' && url.pathname !== '') || url.search || url.hash) return { ok: false, reason: 'must be an origin only, without path, query or fragment' };
  if (production) {
    if (url.protocol !== 'https:') return { ok: false, reason: 'must use https in production' };
    if (LOCAL_NAMES.test(url.hostname) || privateAddress(url.hostname)) return { ok: false, reason: 'must be a public host in production, not localhost or a private address' };
    if (!url.hostname.includes('.') && !url.hostname.includes(':')) return { ok: false, reason: 'must be a public domain name in production' };
  }
  return { ok: true, origin: url.origin };
}

/** Where a phone joins a round: the same address for the QR code, the link shown and the typed code. */
export function joinUrl(origin: string, joinCode: string): string {
  return `${origin}/play?c=${encodeURIComponent(joinCode)}`;
}

/**
 * The game server's WebSocket. By default it is on the page's own origin (development,
 * or one host serving both). When the pages live on a static host and the server runs
 * elsewhere, the page build names the server (VITE_GAME_SERVER) and every surface
 * connects there; the join link still comes from PUBLIC_URL.
 */
export function gameSocketUrl(pageOrigin: string, gameServer?: string): string {
  const base = new URL(gameServer?.trim() || pageOrigin);
  return `${base.protocol === 'https:' ? 'wss:' : 'ws:'}//${base.host}/ws`;
}
