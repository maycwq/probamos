import { useEffect, useRef } from 'react';
import type { ChallengeView, Command, Reply, SessionView } from '../shared/protocol.ts';
import { sweetUrl } from '../shared/sweets.ts';

const loaded = new Map<string, Promise<void>>();

function loadImage(url: string): Promise<void> {
  let p = loaded.get(url);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => img.decode().then(resolve, resolve);
      img.onerror = () => reject(new Error(`could not load ${url}`));
      img.src = url;
    });
    // A failed load may succeed on the next attempt.
    p.catch(() => loaded.delete(url));
    loaded.set(url, p);
  }
  return p;
}

export function preloadImages(urls: string[]): Promise<void> {
  return Promise.all(urls.map(loadImage)).then(() => undefined);
}

/** What a surface needs on screen before it can honestly say it is ready. */
export function challengeAssets(challenge: ChallengeView, role: 'stage' | 'play'): string[] {
  const data = challenge.data;
  if (data.game === 'eyes') {
    // Phones answer with positions only; the sweets are watched on the stage.
    if (role === 'play') return [];
    const urls = data.sweets.map((s) => sweetUrl(s));
    if (data.change?.variant.kind === 'asset') urls.push(data.change.variant.ref);
    return urls;
  }
  if (data.game === 'bancada') return [...new Set(data.pieces.map((p) => sweetUrl(p.sweet)))];
  return role === 'stage' && data.illustrationPreload ? [data.illustrationPreload] : [];
}

/**
 * While the server lists this surface as still loading, decode the challenge's
 * assets and the fonts, then ACK. The server starts no clock without every ACK,
 * and a preparation that restarts after a pause simply asks again.
 */
export function useAssetAck(
  session: SessionView | null | undefined,
  role: 'stage' | 'play',
  loading: boolean,
  send: (cmd: Command) => Promise<Reply>,
): void {
  const inFlight = useRef<string | null>(null);
  const challenge = session?.challenge;
  const challengeId = challenge?.challengeId;
  const needed = session?.phase === 'preparing' && loading && !!challenge;

  useEffect(() => {
    if (!needed || !challenge || !challengeId || inFlight.current === challengeId) return;
    inFlight.current = challengeId;
    const attempt = async (tries: number): Promise<void> => {
      try {
        await Promise.all([preloadImages(challengeAssets(challenge, role)), document.fonts.ready]);
        await send({ c: 'ack', challengeId });
      } catch {
        if (tries > 0) {
          await new Promise((r) => window.setTimeout(r, 800));
          return attempt(tries - 1);
        }
      }
    };
    attempt(2).finally(() => {
      inFlight.current = null;
    });
  }, [needed, challenge, challengeId, role, send]);
}
