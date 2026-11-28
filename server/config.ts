import { checkPublicUrl } from '../src/shared/publicUrl.ts';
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
  /** Postgres for stock, deliveries and rounds (DATABASE_URL). Takes the place of LEDGER_FILE. */
  databaseUrl: string | null;
  timings: Timings;
  cardsCount: number;
  /** Language of the shared screen at boot (STAGE_LANG: pt, es, en or fr). */
  stageLang: StageLang;
  /** Public origin phones reach (PUBLIC_URL). Required in production; in development, null means the stage's own origin. */
  publicUrl: string | null;
  allowedContent: ReadonlySet<ContentStatus>;
}

function int(value: string | undefined, fallback: number): number {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * The connection string as pasted into a host's settings. Surrounding quotes, a
 * leading `DATABASE_URL=` or a `psql` command are what copying from a dashboard
 * usually adds; they are taken off. Anything else that isn't a postgres:// URL with
 * a host stops the server with a message that says so, instead of a DNS error.
 * The value itself is never printed.
 */
export function databaseUrlFrom(raw: string | undefined): string | null {
  let value = raw?.trim() ?? '';
  if (!value) return null;
  value = value.replace(/^DATABASE_URL\s*=\s*/, '').replace(/^psql\s+/, '').trim();
  const quoted = value.match(/^(['"])(.*)\1$/s);
  if (quoted) value = quoted[2]!.trim();
  let url: URL | undefined;
  try {
    url = new URL(value);
  } catch {
    url = undefined;
  }
  if (!url || !['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname) {
    throw new Error('DATABASE_URL must be a connection string that starts with postgresql:// (paste only the URL, without quotes, "DATABASE_URL=" or "psql")');
  }
  return value;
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
  // Phones join through this address (QR code, link and typed code). No default: the deploy sets it.
  let publicUrl: string | null = null;
  if (env.PUBLIC_URL) {
    const check = checkPublicUrl(env.PUBLIC_URL, production);
    if (!check.ok) throw new Error(`PUBLIC_URL ${check.reason}`);
    publicUrl = check.origin;
  } else if (production) {
    throw new Error('PUBLIC_URL is required in production: the public https address of the app, e.g. the domain the fair will use');
  }
  // Hosts with an ephemeral disk lose a ledger file on every restart, and with it the
  // record of what was delivered. Render says so about all its services.
  const databaseUrl = databaseUrlFrom(env.DATABASE_URL);
  if (production && !databaseUrl && env.RENDER) {
    throw new Error('DATABASE_URL is required on Render: its disk is erased on every restart, so stock and deliveries must live in Postgres');
  }
  return {
    port: int(env.PORT, production ? 3000 : 8787),
    production,
    stationKey,
    stationKeyGenerated: !env.STATION_KEY,
    ledgerFile: env.LEDGER_FILE === 'memory' ? null : (env.LEDGER_FILE ?? 'data/ledger.json'),
    databaseUrl,
    timings,
    cardsCount: int(env.CARDS_COUNT, CARDS_DEFAULT_COUNT),
    publicUrl,
    stageLang: (['pt', 'es', 'en', 'fr'].includes(env.STAGE_LANG ?? '') ? env.STAGE_LANG : 'pt') as StageLang,
    allowedContent: new Set<ContentStatus>(allowDevelopment ? ['approved', 'development'] : ['approved']),
  };
}
