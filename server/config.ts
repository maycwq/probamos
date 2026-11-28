import type { StageLang } from '../src/shared/protocol.ts';
import type { ContentStatus } from '../src/shared/protocol.ts';
import { CARDS_DEFAULT_COUNT } from '../src/shared/rules.ts';
import { DEFAULT_TIMINGS, type Timings } from '../src/shared/timings.ts';

export interface ServerConfig {
  port: number;
  production: boolean;
  stationKey: string;
  stationKeyGenerated: boolean;
  ledgerFile: string | null;
  timings: Timings;
  cardsCount: number;
  /** Language of the shared screen at boot (STAGE_LANG: pt, es, en or fr). */
  stageLang: StageLang;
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
  const stationKey = env.STATION_KEY ?? (production ? '' : 'dev');
  if (!stationKey) throw new Error('STATION_KEY is required in production');
  return {
    port: int(env.PORT, production ? 3000 : 8787),
    production,
    stationKey,
    stationKeyGenerated: !env.STATION_KEY,
    ledgerFile: env.LEDGER_FILE === 'memory' ? null : (env.LEDGER_FILE ?? 'data/ledger.json'),
    timings,
    cardsCount: int(env.CARDS_COUNT, CARDS_DEFAULT_COUNT),
    stageLang: (['pt', 'es', 'en', 'fr'].includes(env.STAGE_LANG ?? '') ? env.STAGE_LANG : 'pt') as StageLang,
    allowedContent: new Set<ContentStatus>(allowDevelopment ? ['approved', 'development'] : ['approved']),
  };
}
