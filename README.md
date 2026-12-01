# ¿probamos?

The digital side of the **¿probamos?** stand at a language fair: two or three visitors compete in a short game for a physical alfajor de maicena, using their own (or a borrowed) phone as a controller while a notebook on the stand works as the shared stage.

There are three games, all part of the MVP: **ojos de confitero** (spot which of three sweets changed), **la bancada** (rebuild a composition of sweets) and **cartas de verbos culinários** (guess what a Spanish cooking verb means). Spanish shows up in the content and in Ramiro Migas, the host; this is not an educational platform.

> **status:** the whole round works end to end over real WebSockets: QR entry, lobby, vote, intro, the three games with tiebreaks, result, prize check and delivery, pause, replacement, device handover and cleanup of borrowed phones. The challenges are **development content**: no derived variant for ojos, no bancada composition and no culinary card has been approved yet, and the card illustrations don't exist. See [content](#content).

## how it works

The notebook is the stage, the phones are the controls, the server is the referee.

- **`/stage`** runs on the notebook: QR and lobby, vote, the shared challenge, who has answered (never what), reveals, scores, the winner and the prize check.
- **`/play`** is the phone: nickname, start with two, vote, the action of each game (what is marked counts at the deadline; "terminei" locks it early), a receipt for every locked answer and personal feedback after each reveal.
- **`/ops`** is for the staff: close the group or let the table start by itself, share the team link and remove team devices, remove someone before the start, pause, resume, cancel, move a seat to another phone, set the real stock, enable or suspend prizes, check and confirm a delivery, open the next round.
- **the server** owns sessions, credentials, phases, deadlines, challenges, answer keys, scores, results, stock and deliveries. No phone can advance a phase, score itself or declare a winner.

A round follows the state machine of the spec: `lobby → voting → ready → preparing → active → reveal → … → result → award → closed`, plus `paused` and `cancelled`. No clock starts until every phone in play and the stage have loaded the challenge. Each challenge has one shared start and one deadline set by the server; animations only follow those timestamps. What a phone has marked counts when the window closes, unless it locked an answer earlier with "terminei"; retransmissions get the same receipt, late or out-of-phase answers are refused, and nothing scores by speed.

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

In development the station key is `dev`. Open `/stage#key=dev` on the notebook and `/ops#key=dev` on a staff phone, or type the key when asked. Everyone else on the team comes in through the team link on `/ops` ("compartilhar link" or "mostrar QR"): `/equipe#…` opens the staff screen on a phone and the stage on a notebook, with nothing to type. The key travels in the fragment (`#`), which browsers never send to a server or a log, and is kept on the device only after the server accepts it. Without `PUBLIC_URL`, the QR code points to the address the stage page was opened from, so for phones on the same network open the stage with the notebook's network address (Vite listens on all interfaces). To test with phones on another network, put the app behind a public https tunnel and set `PUBLIC_URL` to it.

`npm install` uses `legacy-peer-deps` (see `.npmrc`): npm 10.9 crashes while resolving vitest's optional peers.

### configuration

| variable | default | |
| --- | --- | --- |
| `STATION_KEY` | `dev` outside production | required in production; unlocks `/stage` and `/ops` |
| `PUBLIC_URL` | `https://www.probamos.fun` (`.env.production`) | the canonical public origin, no path. The QR code, the address on stage, the typed code and the handover link all lead to `<PUBLIC_URL>/play`. Production refuses `http`, `localhost`, loopback and private network addresses. Development ignores `.env.production` and falls back to the stage page's own address |
| `VITE_GAME_SERVER` | empty (`.env.production`) | read by the page build: origin of the game server the pages connect to (`<VITE_GAME_SERVER>/ws`). Empty means the pages' own origin. A production build on Vercel stops if it is empty or not a public https address |
| `PORT` | 8787, 3000 in production | |
| `LEDGER_FILE` | `data/ledger.json` | stock, reservations and deliveries; `memory` keeps nothing |
| `DATABASE_URL` | none | Postgres for stock, reservations, deliveries and rounds; takes the place of `LEDGER_FILE`. Required on Render, whose disk is erased on every restart |
| `ALLOW_DEVELOPMENT_CONTENT` | on outside production | `1` lets unapproved challenges run in production |
| `CARDS_COUNT` | 5 | regular cards per match |
| `STAGE_LANG` | `pt` | language of the stage at boot: `pt`, `es`, `en` or `fr` (the team can change it between rounds) |
| `TIMINGS` | see `src/shared/timings.ts` | JSON with any of `voteWindow`, `introHold`, `preloadTimeout`, `leadIn`, `eyesObserve`, `eyesChange`, `eyesAnswer`, `bancadaAssemble`, `cardsGuess`, `cardsFlip`, `revealHold`, `resultHold`, `nextRoundDelay`, `disconnectGrace`, `resumeDelay`, in milliseconds |

None of the default durations comes from a test with visitors.

Public production settings live in one committed file, `.env.production`, read by both the game server (`npm start`) and the page build (`vite build`). Secrets and machine settings (`STATION_KEY`, `DATABASE_URL`, `PORT`, `LEDGER_FILE`) go in the host's environment or in a `.env` next to the server (see `.env.example`); either overrides `.env.production`. `neon deploy` (or `neon env pull`) writes the Neon branch's `DATABASE_URL` into `.env.local`, which `npm start` also reads, so a local production run uses Neon. That is the production branch: for development, take a branch of your own with `neon checkout dev --create`. No component carries a hostname.

### deploy

The fair version lives at **https://www.probamos.fun** and costs nothing to run: the pages on Vercel Hobby (`vercel.json`), the game server on Render Free (`render.yaml`), stock, deliveries and rounds on Neon Free (Postgres). `probamos.fun` and `http://` answer with a permanent 308 to the canonical address, keeping the path and the code. The phones use their own mobile data or any Wi-Fi: nothing assumes they share a network with the notebook.

The game server cannot run on Vercel: Vercel's WebSocket connections close after 300 s on Hobby and new ones may reach a different instance, while the referee keeps each round in one process with its own clocks.

**[docs/hosting.md](docs/hosting.md)** has the comparison (including Cloudflare Durable Objects), every free limit with its source and how the stand stays inside it, the measured traffic, what is guaranteed and how, the Vercel Hobby terms, the one-time setup and a checklist for the day of the fair.

### structure

```
server/
  main.ts, http.ts, config.ts   process, static files, WebSocket and heartbeat
  station.ts                    connections, roles, routing, handover codes, team link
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

`npm test` runs the referee through the same routing the WebSocket uses, with a manual clock. It covers the acceptance scenarios that don't need a device: two and three players, ties and technical draw in the three games, late and duplicate answers, synonym and accent normalization, short and long disconnections, replacement and the third-failure cancel, device handover, swap-code limits, answers marked but not locked, self-start with two and three, the team link (phones, the stage notebook, removal, replacement), abandonment, ineligible winner, repeated delivery, no stock, commands after the end, borrowed phone reuse, and malformed messages.

Entry from outside phones was checked in the production layout, with test names: the pages on a static host that follows `vercel.json` and has no WebSocket, the game server on another https address, the pages built with `VITE_GAME_SERVER` pointing there. The three surfaces, a joining link and the home page answer 200, `/stage/` redirects, an unknown path is a 404, assets are cached for good and the bundle contains no `localhost`. The stage shows only the public address; the QR code read back from the screen's pixels opens `https://<pages>/play?c=<code>`; one emulated iPhone joins from the QR and one Android phone in Spanish from the typed address and code; an unknown code is refused in the phone's language; the QR disappears once the group closes; and all five screens open their socket on the game server, none on the page host. With `PUBLIC_URL=https://www.probamos.fun` and the stage opened on `localhost`, the QR decodes to `https://www.probamos.fun/play?c=<code>` and the address stays on one line from 1024 to 1920 px wide. The server refuses to start in production without `PUBLIC_URL` or with a local address, and the page build refuses a production deploy on Vercel without a public game server.

Storage and restarts were checked against the real Neon database and against a local PostgreSQL 16 (details in `docs/hosting.md`): the store keeps stock, deliveries and rounds across a restart, writes in order, and keeps retrying while the database refuses writes (`TEST_DATABASE_URL=… npm test` runs those three tests). A full match stored its delivery and its round. A restart of the game server in the middle of a challenge left stock unchanged, released the round's reserved unit, recorded the round as interrupted, told both phones why in their own languages, and brought the stage back to a new lobby by itself. The Render start command was run in a clean copy: it refuses to start without `DATABASE_URL`, answers `/healthz`, and sends any other visit to www.probamos.fun. Those checks ran in Chromium, not on real phones.

Full matches of the three games were also played in Chromium with one stage, one staff screen and three phones (390, 375 and 320 px wide), including reloads, a phone lost past the grace period, a handover, an abandonment, mouse and touch dragging, tap-to-place, keyboard placement, and reduced motion for the card turn and for bancada. Those scripts are not part of the repository yet.

## content

| game | what the spec requires | what exists |
| --- | --- | --- |
| ojos | approved derived variant per challenge, 6 + extras + reserves | 11 development challenges using a mirrored master as a stand-in |
| bancada | prepared pieces, slots and two validated compositions + extras | whole masters as pieces, 7 development compositions |
| cartas | approved verbs, Portuguese synonyms and an action illustration per card | 10 development cards from the recipe; meanings under review; illustrations to be supplied, the stage already preloads them once referenced |

Production refuses development content unless `ALLOW_DEVELOPMENT_CONTENT=1`. The stage and the staff screen say when it is running.

## limitations

- No iOS Safari or Android Chrome test on real devices yet; only Chromium emulation. Joining by QR on real phones, on mobile data, has to be tried on www.probamos.fun once both parts are deployed.
- The Render and Neon services are not created yet (they need the team's accounts), so www.probamos.fun has no game server yet; see the setup in `docs/hosting.md`.
- Ramiro's lines follow `05 · verbal identity` but are not reviewed by the team yet; the French ones also need a native speaker.
- Rounds live in the referee's memory. A restart (a deploy, or Render restarting its free instance) ends the round in progress without a winner; stock, deliveries and the record of rounds survive in Postgres, and a pending award can still be resolved from `/ops`.
- One prize per person is not enforced: it is not an approved rule, and without accounts it could not be enforced reliably.
