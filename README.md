# ¿probamos?

A short game for two or three people, born as the digital side of the **¿probamos?** stand at a language fair. Anyone opens a room from a phone, invites one or two friends, and the group votes, plays and finds out who won on their own phones; a big screen (the stand's notebook, a TV) can watch a room as a spectator. Whatever the stand hands to the winner (an alfajor de maicena, while there are any) is up to the people running it: the app knows nothing about prizes.

There are three games, all part of the MVP: **ojos de confitero** (spot which of three sweets changed), **la bancada** (rebuild a composition of sweets) and **cartas de verbos culinários** (guess what a Spanish cooking verb means). Spanish shows up in the content and in Ramiro Migas, the host; this is not an educational platform.

> **status:** the whole match works end to end over real WebSockets, in independent rooms: opening a room, inviting by link, QR or code, lobby, vote, intro, the three games with tiebreaks, result, play again, pause, replacement and cleanup of borrowed phones, with nobody operating it. The challenges are **development content**: no derived variant for ojos, no bancada composition and no culinary card has been approved yet. The 32 official illustrated verbs are integrated and their Portuguese scoring keys await review. See [content](#content).

## how it works

One room, one competition, one referee, different presentations.

- **`/`** is the home page, in the browser's language with a picker for the other three: open a room, join one with a code, or watch it on a big screen.
- **`/play`** is the phone, and the whole game: nickname, the room's invitation (link, QR, code), start with two, vote, then each game's scene with its controls (observe, interact, reveal), a receipt for every locked answer, every reveal with the collective result, the scoreboard, the winner, and "jogar novamente".
- **`/stage`** is an optional screen: it shows a QR that opens a room, or watches a room by its code. It holds no seat and sends no command; any number of screens may watch one room, each in its own language.
- **the server** owns rooms, sessions, credentials, phases, deadlines, challenges, answer keys, scores and results, and decides when each device may see what (the change in ojos, the order in bancada, a card's meaning). No phone can advance a phase, score itself or declare a winner.

Nobody operates a match. Three seats start it by themselves, two start it from a phone; a seat whose phone stays away from the lobby is freed; a pause nobody resolves ends the match without a winner; after a result each phone plays again in the same room or leaves.

A round follows the state machine of the spec, without the award step: `lobby → voting → ready → preparing → active → reveal → … → result → closed`, plus `paused` and `cancelled`. No clock starts until every phone in play and the stage have loaded the challenge. Each challenge has one shared start and one deadline set by the server; animations only follow those timestamps. The last valid answer the referee received counts when the window closes, unless it locked an answer earlier with "terminei"; retransmissions get the same receipt, late or out-of-phase answers are refused, and nothing scores by speed.

Every server message is a complete snapshot filtered for its reader, so a phone that missed something just takes the next one. Commands carry an idempotency key and are resent with the same key after a reconnect.

## design source

The Figma file is the source for identity, assets and behavior:

- [experiência](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=638-897): every screen by journey, the rules and timings as they run today, and the prototype with its starting points
- [universo ilustrativo](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=10-5): 12 sweets, 24 one-ink versions, 32 kitchen verbs, places and props; [ramiro](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=893-36547): 21 performances and 8 scenes
- [marca](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=10-3) for signature, colour, type, voice and print, [foundations](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=10-4) for tokens and styles, [componentes](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=893-36548) for the interface parts
- [materiais de apoio](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=601-4447) for the group presentation, team training, table sheets and printable cards, [assets](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=893-36550) for files ready to export

The rules are not repeated here. Decisions taken where the spec is silent, and the places where the implementation differs from it, are in [docs/product-decisions.md](docs/product-decisions.md). The few principles taken from outside references are in [docs/art-direction.md](docs/art-direction.md).

Start with [product and engineering continuity](docs/continuity.md) when picking up development. The [1 December UX audit](docs/ux-audit.md) records the baseline, evidence and open decisions.

## visual system

[The show](docs/the-show.md) is the idea that orders every screen: the shop opens a performance and its awning is the curtain.

[The identity](docs/identity/README.md) is how it is drawn: the signature, Ramiro, the sweets and the graphic system, with a live guide and the scripts that make every file.

- **Color:** the ten primitives and the semantic aliases from the Figma variables, as CSS custom properties in `src/styles/tokens.css`. No other color is used.
- **Type:** [Allo](https://allo.joshpuckett.me) by Josh Puckett (SIL OFL 1.1), the Regular, Bold and Black static fonts the Figma styles use, served from `public/fonts/allo` with the license. The stage scales one composition unit with the viewport so that at 1366 px wide it matches the Figma text styles.
- **Artwork:** sweets, signatures and Ramiro are drawn in `scripts/brand` and `src/art/ramiro/draw` and written to `public/art`; the Figma components hold the same paths. The lettering is always the vector asset, never set as text.
- **Surfaces:** each game has its own plane (ojos lilac, bancada moss, cartas butter); the lobby is guava like the poster; the result is the one ink screen.
- **Scenes:** every game happens in an illustrated room built from flat shapes: ojos in a pastry shop vitrine, la bancada in a kitchen with an island whose top is the composition area, the cards on an easel on a kitchen counter, and the result on Ramiro's stage. Depth comes from drawn surfaces, flat shadows and overlaps, never from CSS effects. Inside scenes nothing is outlined in ink, like the masters; ink outlines mean feedback. All scenery is a provisional complement, see [docs/art-direction.md](docs/art-direction.md).

## languages

Four languages: español, português, english and français. Each phone chooses its own on the entry screen, and each screen its own on its QR and lobby screens. Functional text is complete and plain in every language; Spanish mixes in only through Ramiro's lines (portunhol, Spanglish, fragnol). The cards game keeps its rule: verbs in Spanish, guesses in Portuguese, now said explicitly in every language. See [docs/languages.md](docs/languages.md), including what accepting answers in other languages would require.

## motion

Motion follows the illustration: Ramiro is one drawing whose pose is a set of numbers, driven in code (hair, moustache, earring and apron hanging on springs, a head and arms that act, eyes that glance and blink, a repertoire of comic beats per scene), scene objects react on their own (a ticket swings on its rail, covers lift before they drop), and Allo moves on its own axes (weight and roundness) in the countdown, Ramiro's words, the scores and the winner's name. Everything has a still equivalent with reduced motion. See [docs/motion.md](docs/motion.md) for the references examined frame by frame and the decisions.

## development

Vite + React + TypeScript on the client, a Node server with `ws`, plain CSS with custom properties and CSS Modules, Vitest. The server runs TypeScript directly through Node's type stripping, so there is no server build step. Requires Node 22.18 or newer.

```sh
npm install
npm run dev        # server on :8787 and Vite on :5173
npm test           # referee, text and performance rules
npm run test:browser # isolated loopback referee, installed Chrome, stage and separate phones
npm run check:content # local approved catalog, including extra and replacement pools
npm run typecheck
npm run build      # typecheck + client build into dist/
npm start          # production: serves dist/ and the WebSocket on one port
```

Open `/` and choose "criar uma sala", or `/play?nova` directly; a screen opens `/stage` and shows a QR, or `/stage?c=<code>` to watch a room. Without `PUBLIC_URL`, links and QR codes point to the address the page was opened from, so for phones on the same network open it with the computer's network address (Vite listens on all interfaces). To test with phones on another network, put the app behind a public https tunnel and set `PUBLIC_URL` to it.

`npm install` uses `legacy-peer-deps` (see `.npmrc`): npm 10.9 crashes while resolving vitest's optional peers.

### configuration

| variable | default | |
| --- | --- | --- |
| `PUBLIC_URL` | `https://www.probamos.fun` (`.env.production`) | the canonical public origin, no path. The QR code, the address on stage and the typed code all lead to `<PUBLIC_URL>/play`. Production refuses `http`, `localhost`, loopback and private network addresses. Development ignores `.env.production` and falls back to the stage page's own address |
| `VITE_GAME_SERVER` | empty (`.env.production`) | read by the page build: origin of the game server the pages connect to (`<VITE_GAME_SERVER>/ws`). Empty means the pages' own origin. A production build on Vercel stops if it is empty or not a public https address |
| `PORT` | 8787, 3000 in production | |
| `ALLOW_DEVELOPMENT_CONTENT` | on outside production | `1` lets unapproved challenges run in production |
| `CARDS_COUNT` | 5 | regular cards per match |
| `TIMINGS` | see `src/shared/timings.ts` | JSON with any of `voteWindow`, `introHold`, `preloadTimeout`, `leadIn`, `eyesObserve`, `eyesChange`, `eyesAnswer`, `bancadaAssemble`, `cardsGuess`, `cardsFlip`, `revealHold`, `resultHold`, `nextRoundDelay`, `disconnectGrace`, `resumeDelay`, `lobbyGrace`, `abandonAfter`, in milliseconds |

None of the default durations comes from a test with visitors. `STATION_KEY` and `STAGE_LANG`, from the single-stand version, are ignored if still set.

Public production settings live in one committed file, `.env.production`, read by both the game server (`npm start`) and the page build (`vite build`). Machine settings (`PORT`) go in the host's environment or in a `.env` next to the server (see `.env.example`); either overrides `.env.production`. No component carries a hostname.

### deploy

The fair version lives at **https://www.probamos.fun** and costs nothing to run: the pages on Vercel Hobby (`vercel.json`) and the game server on Render Free (`render.yaml`). Nothing is stored: rooms live in the game server's memory. `probamos.fun` and `http://` answer with a permanent 308 to the canonical address, keeping the path and the code. The phones use their own mobile data or any Wi-Fi: nothing assumes they share a network with the notebook.

The game server cannot run on Vercel: Vercel's WebSocket connections close after 300 s on Hobby and new ones may reach a different instance, while the referee keeps every room in one process with its own clocks.

**[docs/hosting.md](docs/hosting.md)** has the comparison (including Cloudflare Durable Objects), every free limit with its source and how the stand stays inside it, the measured traffic, what is guaranteed and how, the Vercel Hobby terms, the one-time setup and a checklist for the day of the fair.

### structure

```
server/
  main.ts, http.ts, config.ts   process, static files, WebSocket and heartbeat
  hub.ts                        connections, rooms, routing, creation limits, the room's next table
  room.ts                       one room: its code, its current and next table, its card dealer
  session.ts                    the referee: one table, every rule, transition and timed disclosure
  games/                        eyes, bancada and cards engines (timeline, validation, scoring, public view)
  content/                      challenge catalogs with answer keys (server only)
  test/                         referee tests driven through the hub
src/
  shared/                       protocol, rules, timings, seats, nickname and guess normalization
  net/                          WebSocket client, clock sync, asset preload and ACK, phone storage
  stage/  play/                 screens and phones: the same scenes, composed for each
  art/                          markers, Ramiro, sweets, wordmark
  ui/                           time left, bancada plate, sheets, radio groups, QR
public/
  art/                          official SVGs exported from Figma
  fonts/allo/                   Allo webfonts and OFL.txt
```

## testing

`npm test` runs the referee through the same routing the WebSocket uses, with a manual clock. It covers rooms (creation, limits, independence, screens as spectators, play again, the room's next table, disclosure on time even when a timer fires early) and the acceptance scenarios that don't need a device: two and three players, ties in all three games, wins on regular or extra points, and a single secure draw between remaining finalists, late and duplicate answers, synonym and accent normalization, short and long disconnections, replacement and the third-failure cancel, answers marked but not locked, self-start with two and three, a lobby seat freed when its phone stays away, a pause that gives up when someone (or the stage) doesn't come back, abandonment, the next round opening by itself, commands after the end, borrowed phone reuse, and malformed messages.

Entry from outside phones was checked in the production layout, with test names: the pages on a static host that follows `vercel.json` and has no WebSocket, the game server on another https address, the pages built with `VITE_GAME_SERVER` pointing there. The surfaces, a joining link and the home page answer 200, `/stage/` redirects, an unknown path is a 404, assets are cached for good and the bundle contains no `localhost`. The stage shows only the public address; the QR code read back from the screen's pixels opens `https://<pages>/play?c=<code>`; one emulated iPhone joins from the QR and one Android phone in Spanish from the typed address and code; an unknown code is refused in the phone's language; the QR disappears once the group closes; and every screen opens its socket on the game server, none on the page host. With `PUBLIC_URL=https://www.probamos.fun` and the stage opened on `localhost`, the QR decodes to `https://www.probamos.fun/play?c=<code>` and the address stays on one line from 1024 to 1920 px wide. The server refuses to start in production without `PUBLIC_URL` or with a local address, and the page build refuses a production deploy on Vercel without a public game server.

Full matches of the three games were also played in Chromium with one stage and two or three phones (390, 375 and 320 px wide), including reloads, a phone lost past the grace period, an abandonment, mouse and touch dragging, tap-to-place, keyboard placement, and reduced motion for the card turn and for bancada. Those scripts are not part of the repository yet.

Run `npm run test:browser` for a room with no content, then full matches of each game in rooms opened three ways (a screen's QR, the home page with the code typed on a screen, a link), with reconnections, two consecutive cards matches in one room, and the endings (draw, win on extras, exhausted content, abandonment); `-- --all-languages` repeats it in the four languages. The optional `npm run test:browser -- --all-cards` uses an extended local match to exercise every illustration.

## content

| game | what the spec requires | what exists |
| --- | --- | --- |
| ojos | approved derived variant per challenge, 6 + extras + reserves | 11 development challenges using a mirrored master as a stand-in |
| bancada | prepared pieces, slots and two validated compositions + extras | whole masters as pieces, 7 development compositions |
| cartas | approved verbs, Portuguese synonyms and an action illustration per card | 32 official Spanish verbs with original SVGs. Five draws per standard match. Portuguese scoring keys under review |

Production refuses development content unless `ALLOW_DEVELOPMENT_CONTENT=1`. The stage says when it is running.

## limitations

- No iOS Safari or Android Chrome test on real devices yet; only Chromium emulation. Joining by QR on real phones, on mobile data, has to be tried on www.probamos.fun once both parts are deployed.
- Ramiro's lines follow the voice section of the `marca` page but are not reviewed by the team yet; the French ones also need a native speaker.
- Rounds live in the referee's memory. A restart (a deploy, or Render restarting its free instance) ends the round in progress without a winner, and the stage opens a new one by itself.
- In ojos every phone draws the changed sweet, so the change reaches phones once the covers are down; someone reading the traffic with developer tools could read the answer. See [product decisions](docs/product-decisions.md).
- Card illustrations are public static files, as before.
- Open rooms make bandwidth on Render Free (5 GB a month) the limit to watch if the game is shared widely.
