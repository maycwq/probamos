import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { systemClock } from './clock.ts';
import { loadConfig } from './config.ts';
import { BANCADA_CATALOG } from './content/bancada.ts';
import { CARDS_CATALOG } from './content/cards.ts';
import { EYES_CATALOG } from './content/eyes.ts';
import { startServer } from './http.ts';
import { Hub } from './hub.ts';

const config = loadConfig();

// Rooms are created by phones; nothing is open until someone starts one.
const hub = new Hub({
  timings: config.timings,
  cardsCount: config.cardsCount,
  catalog: { eyes: EYES_CATALOG, bancada: BANCADA_CATALOG, cards: CARDS_CATALOG },
  allowedContent: config.allowedContent,
  clock: systemClock,
  publicUrl: config.publicUrl,
});

const staticRoot = resolve('dist');
const server = startServer(hub, {
  port: config.port,
  staticRoot: config.production && existsSync(staticRoot) ? staticRoot : undefined,
  pagesOrigin: config.publicUrl,
});

console.log(`¿probamos? server on :${config.port}${config.production ? '' : ' (development)'}`);
console.log(config.publicUrl ? `rooms start at ${config.publicUrl}, screens watch at ${config.publicUrl}/stage` : 'links use the page\'s own address (development only; set PUBLIC_URL to test with phones on another network)');
if (config.allowedContent.has('development')) console.log('development content is enabled: challenges have not been approved yet');

// Hosts stop the process on deploys and restarts (SIGTERM). Rooms live in memory:
// whatever was running ends there, and reconnecting phones are told the match is over.
for (const signal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(signal, () => {
    server.close();
    process.exit(0);
  });
}
