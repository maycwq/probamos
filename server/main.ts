import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { systemClock } from './clock.ts';
import { loadConfig } from './config.ts';
import { BANCADA_CATALOG } from './content/bancada.ts';
import { CARDS_CATALOG } from './content/cards.ts';
import { EYES_CATALOG } from './content/eyes.ts';
import { startServer } from './http.ts';
import { Ledger } from './ledger.ts';
import { Station } from './station.ts';

const config = loadConfig();
const ledger = new Ledger(config.ledgerFile);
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
startServer(station, { port: config.port, staticRoot: config.production && existsSync(staticRoot) ? staticRoot : undefined });

console.log(`¿probamos? server on :${config.port}${config.production ? '' : ' (development)'}`);
console.log(config.publicUrl ? `phones join at ${config.publicUrl}/play` : 'phones join at the stage page\'s own address (development only; set PUBLIC_URL to test with phones on another network)');
if (config.stationKeyGenerated) console.log(`station key for /stage and /ops: ${config.stationKey}`);
if (config.allowedContent.has('development')) console.log('development content is enabled: challenges are not approved for prized matches');
