import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { systemClock } from './clock.ts';
import { loadConfig } from './config.ts';
import { BANCADA_CATALOG } from './content/bancada.ts';
import { CARDS_CATALOG } from './content/cards.ts';
import { EYES_CATALOG } from './content/eyes.ts';
import { startServer } from './http.ts';
import { fileStore, Ledger, memoryStore } from './ledger.ts';
import { openPgStore } from './pgStore.ts';
import { Station } from './station.ts';

const config = loadConfig();
const { store, data } = config.databaseUrl
  ? await openPgStore(config.databaseUrl)
  : config.ledgerFile
    ? fileStore(config.ledgerFile)
    : { store: memoryStore(), data: null };
console.log(`ledger: ${config.databaseUrl ? 'postgres' : config.ledgerFile ? `file ${config.ledgerFile}` : 'memory only (nothing is kept)'}`);
const ledger = new Ledger(store, data);
// Rounds live in memory: whatever was running when the process stopped is over, without a winner.
const interrupted = ledger.interruptOpenRounds();
if (interrupted.length) console.log(`recorded ${interrupted.length} round(s) interrupted by the restart`);
const released = ledger.releaseOrphanReservations();
if (released.length) console.log(`released ${released.length} reservation(s) left by an interrupted run`);

const station = new Station({
  timings: config.timings,
  cardsCount: config.cardsCount,
  catalog: { eyes: EYES_CATALOG, bancada: BANCADA_CATALOG, cards: CARDS_CATALOG },
  allowedContent: config.allowedContent,
  clock: systemClock,
  ledger,
  stationKey: config.stationKey,
  lang: config.stageLang,
  publicUrl: config.publicUrl,
});
station.openSession();

const staticRoot = resolve('dist');
const server = startServer(station, {
  port: config.port,
  staticRoot: config.production && existsSync(staticRoot) ? staticRoot : undefined,
  pagesOrigin: config.publicUrl,
});

console.log(`¿probamos? server on :${config.port}${config.production ? '' : ' (development)'}`);
console.log(config.publicUrl ? `phones join at ${config.publicUrl}/play` : 'phones join at the stage page\'s own address (development only; set PUBLIC_URL to test with phones on another network)');
if (config.stationKeyGenerated) console.log(`station key for /stage and /ops: ${config.stationKey}`);
if (config.allowedContent.has('development')) console.log('development content is enabled: challenges are not approved for prized matches');

// Hosts stop the process on deploys and restarts (SIGTERM): finish writing the ledger first.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    server.close();
    const settled = ledger.settled();
    const exit = () => process.exit(0);
    if (!settled) return exit();
    console.log('waiting for the ledger to finish writing');
    settled.then(exit);
    setTimeout(exit, 10_000).unref();
  });
}
