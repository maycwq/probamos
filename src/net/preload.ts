import { useEffect, useRef } from 'react';
import type { ChallengeView, Command, Reply, SessionView } from '../shared/protocol.ts';
import { sweetUrl } from '../shared/sweets.ts';

const loaded = new Map<string, Promise<void>>();

function loadImage(url: string): Promise<void> {
  let p = loaded.get(url);
  if (!p) {
    p = new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => img.decode().then(resolve, reject);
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

/**
 * What a surface needs decoded before it can honestly show the challenge. Every
 * phone draws the scene itself now, so phones and screens need the same images.
 * A card's illustration is only sent with the reveal, so nothing here can leak it.
 */
export function challengeAssets(challenge: ChallengeView): string[] {
  const data = challenge.data;
  if (data.game === 'eyes') {
    const urls = data.sweets.map((s) => sweetUrl(s));
    if (data.change?.variant.kind === 'asset') urls.push(data.change.variant.ref);
    return urls;
  }
  if (data.game === 'bancada') return [...new Set(data.pieces.map((p) => sweetUrl(p.sweet)))];
  return [];
}

/**
 * While the server lists this phone as still loading, decode the challenge's
 * assets and the fonts, then ACK. The server starts no clock without every phone
 * in play, and a preparation that restarts after a pause simply asks again.
 */
export function useAssetAck(
  session: SessionView | null | undefined,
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
        await Promise.all([preloadImages(challengeAssets(challenge)), document.fonts.ready]);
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
  }, [needed, challenge, challengeId, send]);
}

/** A screen never holds the table: it just decodes what is coming, as early as it can. */
export function usePreloadChallenge(session: SessionView | null | undefined): void {
  const challenge = session?.challenge;
  const key = challenge ? challenge.challengeId + (challenge.data.game === 'eyes' && challenge.data.change ? '+' : '') : '';
  useEffect(() => {
    if (challenge) preloadImages(challengeAssets(challenge)).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
