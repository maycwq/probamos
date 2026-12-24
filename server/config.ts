import { checkPublicUrl } from '../src/shared/publicUrl.ts';
import type { ContentStatus } from '../src/shared/protocol.ts';
import { CARDS_DEFAULT_COUNT } from '../src/shared/rules.ts';
import { DEFAULT_TIMINGS, type Timings } from '../src/shared/timings.ts';

export interface ServerConfig {
  port: number;
  production: boolean;
  timings: Timings;
  cardsCount: number;
  /** Public origin phones reach (PUBLIC_URL). Required in production; in development, null means the stage's own origin. */
  publicUrl: string | null;
  allowedContent: ReadonlySet<ContentStatus>;
}

function int(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): ServerConfig {
  const production = env.NODE_ENV === 'production';
  const timings: Timings = { ...DEFAULT_TIMINGS };
  if (env.TIMINGS) {
    const overrides = JSON.parse(env.TIMINGS) as Partial<Record<keyof Timings, number>>;
    for (const [key, value] of Object.entries(overrides)) {
      if (!(key in timings) || typeof value !== 'number' || value < 0) throw new Error(`TIMINGS: invalid ${key}`);
      timings[key as keyof Timings] = value;
    }
  }
  // Development content (unapproved challenges) runs locally by default and never in
  // production unless someone opts in explicitly.
  const allowDevelopment = env.ALLOW_DEVELOPMENT_CONTENT ? env.ALLOW_DEVELOPMENT_CONTENT === '1' : !production;
  // STATION_KEY and STAGE_LANG belonged to the single stand: screens now watch a room by
  // its code without any key and choose their own language. They are ignored if still set.
  // Phones join through this address (QR code, link and typed code). No default: the deploy sets it.
  let publicUrl: string | null = null;
  if (env.PUBLIC_URL) {
    const check = checkPublicUrl(env.PUBLIC_URL, production);
    if (!check.ok) throw new Error(`PUBLIC_URL ${check.reason}`);
    publicUrl = check.origin;
  } else if (production) {
    throw new Error('PUBLIC_URL is required in production: the public https address of the app, e.g. the domain the fair will use');
  }
  return {
    port: int(env.PORT, production ? 3000 : 8787),
    production,
    timings,
    cardsCount: int(env.CARDS_COUNT, CARDS_DEFAULT_COUNT),
    publicUrl,
    allowedContent: new Set<ContentStatus>(allowDevelopment ? ['approved', 'development'] : ['approved']),
  };
}
