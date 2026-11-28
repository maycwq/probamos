# hosting at no cost

¿probamos? runs on three free plans: **Vercel Hobby** for the pages, **Render Free** for the game server, **Neon Free** for the data. Monthly cost: zero. Nothing here needs a payment method, and none should be added: on these plans, going over a limit suspends the service instead of billing it.

Facts below were read on the providers' own pages on 2026-11-28. Plans change; re-read the linked pages before the fair.

## the layout

| part | where | address |
| --- | --- | --- |
| pages: `/stage`, `/play`, `/ops`, art, fonts | Vercel Hobby, built from `vercel.json` | **https://www.probamos.fun** (canonical; `probamos.fun` and `http://` redirect to it with a 308) |
| game server: the referee, one Node process with every round in memory, its clocks, answers, results | Render Free, from `render.yaml` | Render's own address for the service (`https://<name>.onrender.com`); no domain to buy or configure |
| stock, reservations, deliveries, the record of every round | Neon Free (Postgres) | `DATABASE_URL`, secret, only on Render |

The QR code, the address on stage, the typed code and the handover link all come from one link the game server builds from `PUBLIC_URL` (`.env.production`), so they always lead to `https://www.probamos.fun/play?c=<code>`. Anyone who opens the game server's own address is sent there too (308).

## what was compared

| | Render Free + Neon Free (**chosen**) | Cloudflare Workers + Durable Objects, Free | everything on Vercel |
| --- | --- | --- | --- |
| changes to the referee | none: same Node process and WebSocket server. The ledger got a Postgres store behind its existing interface | transport rewritten for the Workers WebSocket API, timers and heartbeat adapted, ledger moved to Durable Object SQLite, a new build and deploy tool (wrangler) | the referee rewritten around Redis: each connection may reach a different instance |
| one referee for everyone | yes: one instance, all sockets reach it | yes: one Durable Object per name | **no**: "New WebSocket connections are not guaranteed to reach the same Vercel Function instance" |
| when idle | sleeps after 15 min without traffic, including WebSocket messages; wakes in about 1 min | no sleep while sockets are open; no cold start to speak of | connections close after 300 s on Hobby |
| restarts | "might restart a Free web service at any time"; the round in progress ends | on every deploy and on runtime updates; "occasionally" otherwise | at every connection limit |
| storage | Neon, outside Render: one network hop, few hundred ms to wake after 5 min idle | built in, synchronous SQLite next to the referee | external store needed |
| open questions on free | Render's own advice: "Do not use them for production applications" | the docs don't say whether the Free plan's 10 ms CPU limit applies to Durable Object WebSocket handlers; untestable without an account | — |

Render + Neon is the smallest change that keeps the game fair: the referee that already passes the tests runs as it is. Durable Objects would be the stronger platform for this shape of app (a single, never-sleeping referee with storage next to it), and are the move to make if Render's sleep or restarts get in the way at the fair, but they cost a rewrite of the transport and storage layers and carry an unverified CPU limit on the free plan.

## free limits, and how the stand stays inside them

| provider | limit | our use | if exceeded |
| --- | --- | --- | --- |
| Render ([free](https://render.com/docs/free), [bandwidth](https://render.com/docs/outbound-bandwidth)) | 750 instance hours per workspace per month | one service; a month has at most 744 hours | free services suspended until next month |
| | 5 GB outbound per workspace per month (WebSocket messages to phones, and writes to Neon, count) | **measured: 607 KB for a full ojos match** (3 phones, stage, staff, 6 challenges). 100 matches a day ≈ 60 MB; a three-day fair ≈ 200 MB | without a payment method: services suspended for the rest of the month; with one: billed. **Never add one** |
| | 0.1 CPU, 512 MB | the referee is light | — |
| | no persistent disk | data lives in Neon; the server refuses to start on Render without `DATABASE_URL` | — |
| Neon ([plans](https://neon.com/docs/introduction/plans), [scale to zero](https://neon.com/docs/introduction/scale-to-zero)) | 100 CU-hours per project per month (400 h at 0.25 CU) | the database wakes only to write a change (a few per match) and sleeps 5 min later | compute suspended until next month; no charge, no card required, "None of these limits delete your data" |
| | 1 GB storage, 5 GB egress per month | a few KB per match; only changed records are written | writes refused / compute suspended |
| | **free projects inactive for 90+ days may be deleted** | — | create the project close to the fair, or make sure the server runs at least once every few weeks |
| Vercel Hobby ([hobby](https://vercel.com/docs/plans/hobby), [limits](https://vercel.com/docs/limits)) | 100 GB transfer, 1M requests per month | a few MB per visitor | "you will have to wait until 30 days have passed before you can use the feature again" |

### Vercel Hobby terms

Vercel's terms: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." Nothing on Vercel's pages mentions schools, fairs or free prizes. A language fair stand that gives alfajores away, sells nothing, shows no ads and pays no one to build or host it reads as non-commercial use. If the stand promotes or sells a business's products, or someone is paid for the project, it is commercial, and Hobby is not allowed: that would need a paid plan or a host whose free plan allows commercial use. That call belongs to the team; this document can't make it.

Render's and Neon's pages that were read state no commercial-use restriction on their free plans.

## what is guaranteed, and how

| need | how |
| --- | --- |
| stage and phones in sync | one referee process; every screen holds a socket to it and gets the same state; clocks are synchronized by ping (`src/net/client.ts`) |
| one authority for clocks and results | deadlines, timers, validation and scoring run only in the referee; phones send intentions |
| stock and rounds survive | every change to stock, reservations, deliveries and rounds is written to Neon in one transaction, only the records that changed, in order (`server/pgStore.ts`) |
| recovery after a disconnection | unchanged: grace period, pause, resume, handover (see `product-decisions.md`) |
| recovery after a restart | the process boots from Neon; any round that was running is recorded as **interrupted** with no winner and its reserved unit goes back to stock; phones that reconnect are told why, in their language; the stage opens a new round by itself. A round in progress is not resumed: its clocks lived in the process, and continuing after an unknown gap would not be fair |
| no prize handed out twice | a delivery is recorded once per result, atomically with the stock decrement; the staff screen shows "Entrega registrada" **only after the database confirmed it**. If Neon doesn't answer within 8 s the staff is told to hold the alfajor, the write keeps retrying, a red band stays on the staff screen, and confirming again is safe |
| no automatic charges | no payment method anywhere; every limit above suspends instead of billing |

Checked against the real Neon database (from a cloud session, which can only reach Neon over HTTPS, so a test-only bridge carried node-postgres's connection over Neon's WebSocket endpoint; the app and its driver ran unchanged under `npm start`): a full match created the tables and stored the stock change, the delivery and the round; a restart in the middle of a challenge passed the same 7 checks; the store's own tests passed against Neon (5/5). The test data was removed afterwards. Also checked here: 73 automated tests (3 of them against a real PostgreSQL 16: persistence across a restart, ordering, retrying while the database refuses writes); a full match against PostgreSQL; a restart in the middle of a challenge (7/7 checks); the production layout with pages and game server on separate https hosts (19/19 checks); the Render start command in a clean copy. Not checked: the real Render and Neon services, which need the team's accounts, and real phones on mobile data.

## setting it up (once)

Neon's CLI in a cloud session: the browser sign-in can't call back into the container, so the CLI uses an API key that the session's proxy injects for `console.neon.tech` (saved on the personal "probamos" environment; run CLI commands with `NEON_API_KEY=proxy-injected`, a placeholder the proxy replaces). On your own computer, `neon login` works as usual.

1. **Neon.** Done: project **probamos** (`gentle-firefly-20577153`), branch **production**, AWS US East 1 (N. Virginia), Postgres 18. The repository is linked to it by `neon.ts` (committed: which services each branch has) and `.neon` (local, git-ignored). `neon deploy` applies `neon.ts` and writes the branch's `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED` into `.env.local` (git-ignored), which `npm start` reads. The tables are created by the server on its first boot. For Render, use the **pooled** connection string (Neon console → Connect, "Connection pooling" on; the host ends in `-pooler`): the app keeps one connection, writes in short transactions, and the pooler suits that.
2. **Render.** Create a free account. Do not add a payment method. New → Blueprint → choose this repository: Render reads `render.yaml` (free plan, Virginia, `npm ci --omit=dev`, `npm start`, health check `/healthz`) and asks for `STATION_KEY` (long and random) and `DATABASE_URL` (the Neon string). When it is live, note its address (`https://<name>.onrender.com`); `<address>/healthz` answers `ok`.
3. **Vercel.** Put that address in `VITE_GAME_SERVER` in `.env.production` and commit to `main` (or set the same variable in the Vercel project's settings and redeploy). The production build refuses to finish until it is set, so the site never goes live without a game server.
4. Open `https://www.probamos.fun/stage` on the notebook and `https://www.probamos.fun/ops` on a staff phone, enter the key once on each, and set the stock.

## on the day of the fair

- Open the stage a couple of minutes before the first visitors: after a quiet night Render takes about a minute to wake ("O servidor do jogo pode levar até um minuto para acordar"). While the stage is open, its own messages keep the server awake.
- Hand over an alfajor only after the staff screen says **Entrega registrada**. If a red band says the database isn't answering, wait for it to go.
- Don't push server changes to `main` during the fair: Render redeploys on commits that touch the server, and a redeploy ends the round in progress.
- If a restart happens anyway, nothing needs fixing: the round in progress ends without a winner, its unit returns to stock, and a new round opens.
