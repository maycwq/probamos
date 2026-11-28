# ¿probamos?

The digital side of the **¿probamos?** stand at a language fair: two or three visitors compete in a short game for a physical alfajor de maicena, using their own (or a borrowed) phone as a controller while a notebook on the stand works as the shared stage.

There are three games, all part of the MVP: **ojos de confitero** (spot which of three sweets changed), **la bancada** (rebuild a composition of sweets) and **cartas de verbos culinários** (guess what a Spanish cooking verb means). Spanish shows up in the content and in Ramiro Migas, the host; this is not an educational platform.

> **status:** the whole round works end to end over real WebSockets: QR entry, lobby, vote, readiness, the three games with tiebreaks, result, prize check and delivery, pause, replacement, device handover and cleanup of borrowed phones. The challenges are **development content**: no derived variant for ojos, no bancada composition and no culinary card has been approved yet, and the card illustrations don't exist. See [content](#content).

## how it works

The notebook is the stage, the phones are the controls, the server is the referee.

- **`/stage`** runs on the notebook: QR and lobby, vote, the shared challenge, who has answered (never what), reveals, scores, the winner and the prize check.
- **`/play`** is the phone: nickname, vote, readiness, the action of each game, a receipt for every confirmed answer and personal feedback after each reveal.
- **`/ops`** is for the staff: close the group, remove someone before the start, pause, resume, cancel, move a seat to another phone, set the real stock, enable or suspend prizes, check and confirm a delivery, open the next round.
- **the server** owns sessions, credentials, phases, deadlines, challenges, answer keys, scores, results, stock and deliveries. No phone can advance a phase, score itself or declare a winner.

A round follows the state machine of the spec: `lobby → voting → ready → preparing → active → reveal → … → result → award → closed`, plus `paused` and `cancelled`. No clock starts until every phone in play and the stage have loaded the challenge. Each challenge has one shared start and one deadline set by the server; animations only follow those timestamps. The first valid confirmation counts, retransmissions get the same receipt, late or out-of-phase answers are refused, and nothing scores by speed.

Every server message is a complete snapshot filtered for its reader, so a phone that missed something just takes the next one. Commands carry an idempotency key and are resent with the same key after a reconnect.

## design source

The Figma file is the source for identity, assets and behavior:

- [functional spec · 07 · game experience](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=638-897): rules, state machine, sync and failures, prize, contracts, acceptance scenarios
- [12 colored sweets](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=548-1435), [24 monochrome versions](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=570-4013), [21 performances of Ramiro Migas](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=415-2425)
- `01 · identity` to `06 · guidelines` for the brand, palette, type and voice

The rules are not repeated here. Decisions taken where the spec is silent, and the places where the implementation differs from it, are in [docs/product-decisions.md](docs/product-decisions.md). The few principles taken from outside references are in [docs/art-direction.md](docs/art-direction.md).

## visual system

- **Color:** the ten primitives and the semantic aliases from the Figma variables, as CSS custom properties in `src/styles/tokens.css`. No other color is used.
- **Type:** [Allo](https://allo.joshpuckett.me) by Josh Puckett (SIL OFL 1.1), the Regular, Bold and Black static fonts the Figma styles use, served from `public/fonts/allo` with the license. The stage scales one composition unit with the viewport so that at 1366 px wide it matches the Figma text styles.
- **Artwork:** sweets, signatures and Ramiro are the official components exported as SVG with their paths untouched (`public/art`). The lettering is always the vector asset, never set as text.
- **Surfaces:** each game has its own plane (ojos lilac, bancada moss, cartas butter); the lobby is guava like the poster; the result is the one ink screen.
- **Scenes:** every game happens in an illustrated room built from flat shapes: ojos in a pastry shop vitrine, la bancada in a kitchen with an island whose top is the composition area, the cards on an easel on a kitchen counter, and the result on Ramiro's stage. Depth comes from drawn surfaces, flat shadows and overlaps, never from CSS effects. Inside scenes nothing is outlined in ink, like the masters; ink outlines mean feedback. All scenery is a provisional complement, see [docs/art-direction.md](docs/art-direction.md).

## languages

Four languages: español, português, english and français. Each phone chooses its own on the entry screen; the stage speaks one language per round, set by the team between rounds. Functional text is complete and plain in every language; Spanish mixes in only through Ramiro's lines (portunhol, Spanglish, fragnol). The cards game keeps its rule: verbs in Spanish, guesses in Portuguese, now said explicitly in every language. See [docs/languages.md](docs/languages.md), including what accepting answers in other languages would require.

## motion

Motion follows the illustration: Ramiro moves only as a whole drawing (anticipation, a pose swap hidden in the motion, a settle, a slow idle), scene objects react on their own (a ticket swings on its rail, covers lift before they drop), and Allo moves on its own axes (weight and roundness) in the countdown, Ramiro's words, the scores and the winner's name. Everything has a still equivalent with reduced motion. See [docs/motion.md](docs/motion.md) for the references examined frame by frame and the decisions.

## development

Vite + React + TypeScript on the client, a Node server with `ws`, plain CSS with custom properties and CSS Modules, Vitest. The server runs TypeScript directly through Node's type stripping, so there is no server build step. Requires Node 22.18 or newer.

```sh
npm install
npm run dev        # server on :8787 and Vite on :5173
npm test           # referee and text rule tests
npm run typecheck
npm run build      # typecheck + client build into dist/
npm start          # production: serves dist/ and the WebSocket on one port
```

In development the station key is `dev`. Open `/stage?key=dev` on the notebook and `/ops?key=dev` on a staff phone; the key is kept on the device after the first visit. Without `PUBLIC_URL`, the QR code points to the address the stage page was opened from, so for phones on the same network open the stage with the notebook's network address (Vite listens on all interfaces). To test with phones on another network, put the app behind a public https tunnel and set `PUBLIC_URL` to it.

`npm install` uses `legacy-peer-deps` (see `.npmrc`): npm 10.9 crashes while resolving vitest's optional peers.

### configuration

| variable | default | |
| --- | --- | --- |
| `STATION_KEY` | `dev` outside production | required in production; unlocks `/stage` and `/ops` |
| `PUBLIC_URL` | none | required in production: the public https origin phones reach (`https://<domain>`, no path). The QR code, the address on stage and the typed code all lead to `<PUBLIC_URL>/play`. Production refuses `http`, `localhost`, loopback and private network addresses. In development it is optional and falls back to the stage page's own address |
| `PORT` | 8787, 3000 in production | |
| `LEDGER_FILE` | `data/ledger.json` | stock, reservations and deliveries; `memory` keeps nothing |
| `ALLOW_DEVELOPMENT_CONTENT` | on outside production | `1` lets unapproved challenges run in production |
| `CARDS_COUNT` | 5 | regular cards per match |
| `STAGE_LANG` | `pt` | language of the stage at boot: `pt`, `es`, `en` or `fr` (the team can change it between rounds) |
| `TIMINGS` | see `src/shared/timings.ts` | JSON with any of `voteWindow`, `readyTimeout`, `preloadTimeout`, `leadIn`, `eyesObserve`, `eyesChange`, `eyesAnswer`, `bancadaAssemble`, `cardsGuess`, `cardsFlip`, `revealHold`, `resultHold`, `disconnectGrace`, `resumeDelay`, in milliseconds |

None of the default durations comes from a test with visitors.

`.env.example` lists what a deploy sets. `npm start` reads a `.env` next to it when there is one; a hosting platform can set the same variables in its own settings instead.

### deploy

The fair version is a hosted web app on a public domain over HTTPS. The phones use their own mobile data or any Wi-Fi: nothing assumes they share a network with the notebook.

1. Build with `npm run build`; run with `npm start` (Node 22.18 or newer). One process serves the pages, the official art and the WebSocket on `PORT`.
2. Put it behind the platform's https termination (or a reverse proxy) for the chosen domain. The proxy must pass WebSocket upgrades on `/ws`; the client connects with `wss://` on the same host it was loaded from. `/healthz` answers `ok`.
3. Set `PUBLIC_URL` to that domain (`https://<domain>`), a long random `STATION_KEY`, and a `LEDGER_FILE` on persistent storage. Run a single instance: rounds live in that process's memory.
4. Open `<PUBLIC_URL>/stage` on the notebook and `<PUBLIC_URL>/ops` on a staff phone, each with the key once.

The server builds the join link from `PUBLIC_URL` and the open round's code (`<PUBLIC_URL>/play?c=<code>`) and sends it to the stage, which draws the QR code from that same link and prints its address and the code under it. The handover QR on `/ops` uses the same address. Nothing in the client carries a hostname. The domain is not decided yet, so there is no default and nothing is hard-coded.

### structure

```
server/
  main.ts, http.ts, config.ts   process, static files, WebSocket and heartbeat
  station.ts                    connections, roles, routing, handover codes
  session.ts                    the referee: one round, every rule and transition
  ledger.ts                     stock, reservations and deliveries, persisted
  games/                        eyes, bancada and cards engines (timeline, validation, scoring, public view)
  content/                      challenge catalogs with answer keys (server only)
  test/                         referee tests driven through the station
src/
  shared/                       protocol, rules, timings, seats, nickname and guess normalization
  net/                          WebSocket client, clock sync, asset preload and ACK, phone storage
  stage/  play/  ops/           the three surfaces
  art/                          markers, Ramiro, sweets, wordmark
  ui/                           time left, bancada plate, station key gate
public/
  art/                          official SVGs exported from Figma
  fonts/allo/                   Allo webfonts and OFL.txt
```

## testing

`npm test` runs the referee through the same routing the WebSocket uses, with a manual clock. It covers the acceptance scenarios that don't need a device: two and three players, ties and technical draw in the three games, late and duplicate answers, synonym and accent normalization, short and long disconnections, replacement and the third-failure cancel, device handover, abandonment, ineligible winner, repeated delivery, no stock, commands after the end, borrowed phone reuse, and malformed messages.

Entry from outside phones was checked against a production build (`NODE_ENV=production`, `PUBLIC_URL` set to a test domain behind a TLS proxy, stage deliberately opened on `localhost`): the stage shows only the public address; the QR code read back from the screen's pixels opens `https://<domain>/play?c=<code>`; one emulated iPhone joins from the QR and one Android phone in Spanish from the typed address and code, both over `https`/`wss`; an unknown code is refused in the phone's language; the QR disappears once the group closes. The server also refuses to start in production without `PUBLIC_URL` or with a local address. Those checks ran in Chromium, not on real phones.

Full matches of the three games were also played in Chromium with one stage, one staff screen and three phones (390, 375 and 320 px wide), including reloads, a phone lost past the grace period, a handover, an abandonment, mouse and touch dragging, tap-to-place, keyboard placement, and reduced motion for the card turn and for bancada. Those scripts are not part of the repository yet.

## content

| game | what the spec requires | what exists |
| --- | --- | --- |
| ojos | approved derived variant per challenge, 6 + extras + reserves | 11 development challenges using a mirrored master as a stand-in |
| bancada | prepared pieces, slots and two validated compositions + extras | whole masters as pieces, 7 development compositions |
| cartas | approved verbs, Portuguese synonyms and an action illustration per card | 10 development cards from the recipe; meanings under review; illustrations to be supplied, the stage already preloads them once referenced |

Production refuses development content unless `ALLOW_DEVELOPMENT_CONTENT=1`. The stage and the staff screen say when it is running.

## limitations

- No iOS Safari or Android Chrome test on real devices yet; only Chromium emulation. Joining by QR on real phones has to be tried on the final domain once it is deployed.
- The domain and the hosting are not decided. The app is ready for them (`PUBLIC_URL`, `/healthz`, one process), but no deploy has run.
- Ramiro's lines follow `05 · verbal identity` but are not reviewed by the team yet; the French ones also need a native speaker.
- Sessions live in memory. A server restart ends the round in progress; stock and deliveries survive, and a pending award can still be resolved from `/ops`.
- One prize per person is not enforced: it is not an approved rule, and without accounts it could not be enforced reliably.
