# hosting at no cost

¿probamos? runs on two free plans: **Vercel Hobby** for the pages and **Render Free** for the game server. Monthly cost: zero. Nothing here needs a payment method, and none should be added: on these plans, going over a limit suspends the service instead of billing it.

Facts below were read on the providers' own pages on 2026-11-28. Plans change; re-read the linked pages before the fair.

## the layout

| part | where | address |
| --- | --- | --- |
| pages: `/` (home), `/play` (phones), `/stage` (screens), art, fonts | Vercel Hobby, built from `vercel.json` | **https://www.probamos.fun** (canonical; `probamos.fun` and `http://` redirect to it with a 308) |
| game server: the referee, one Node process with every room in memory, each table with its own clocks, answers and results | Render Free, from `render.yaml` | Render's own address for the service (`https://<name>.onrender.com`); no domain to buy or configure |

Nothing is stored anywhere: there is no stock, no delivery and no account. The app knows nothing about prizes; whatever the stand hands to a winner is up to the people running it.

Every link the game server hands out is built from `PUBLIC_URL` (`.env.production`): a room's invitation and the QR on a screen watching it lead to `https://www.probamos.fun/play?c=<code>`, and the QR on a screen that is not watching a room yet leads to `https://www.probamos.fun/play?tela=<token>` (the first phone that scans it opens a room, and the screen follows it). Anyone who opens the game server's own address is sent to the pages (308).

An earlier version kept stock and deliveries in Postgres on Neon Free. That is gone: the Neon project **probamos** is no longer used and can be deleted from the Neon console (or left alone; Neon may delete free projects that stay inactive for 90 days). The `DATABASE_URL` variable on Render is ignored and can be removed.

## what was compared

| | Render Free (**chosen**) | Cloudflare Workers + Durable Objects, Free | everything on Vercel |
| --- | --- | --- | --- |
| changes to the referee | none: same Node process and WebSocket server | transport rewritten for the Workers WebSocket API, timers and heartbeat adapted, a new build and deploy tool (wrangler) | the referee rewritten around an external store: each connection may reach a different instance |
| one referee for everyone | yes: one instance, all sockets reach it | yes: one Durable Object per name | **no**: "New WebSocket connections are not guaranteed to reach the same Vercel Function instance" |
| when idle | sleeps after 15 min without traffic, including WebSocket messages; wakes in about 1 min | no sleep while sockets are open; no cold start to speak of | connections close after 300 s on Hobby |
| restarts | "might restart a Free web service at any time"; the round in progress ends | on every deploy and on runtime updates; "occasionally" otherwise | at every connection limit |
| open questions on free | Render's own advice: "Do not use them for production applications" | the docs don't say whether the Free plan's 10 ms CPU limit applies to Durable Object WebSocket handlers; untestable without an account | — |

Render is the smallest change that keeps the game fair: the referee that passes the tests runs as it is. Durable Objects would be the stronger platform for this shape of app (one Durable Object per room), but they cost a rewrite of the transport and carry an unverified CPU limit on the free plan. Rooms now live side by side in the one Render process instead: each has its own table, clocks and answers, and nothing one room does reaches another.

### rooms on one process

| limit (`server/hub.ts`, `DEFAULT_LIMITS`) | value | why |
| --- | --- | --- |
| rooms alive at once | 500 | far above a fair's use; a new room beyond it is refused with "try again in a few minutes" |
| rooms one network address may open | 40 per 10 minutes | a fair's Wi-Fi shares one address; it stops a script, not a stand |
| a room nobody sits in or watches | forgotten after 3 minutes | an abandoned code stops working instead of lingering |

Nothing here changes the plan or the environment: the limits are constants in the code.

## free limits, and how the stand stays inside them

| provider | limit | our use | if exceeded |
| --- | --- | --- | --- |
| Render ([free](https://render.com/docs/free), [bandwidth](https://render.com/docs/outbound-bandwidth)) | 750 instance hours per workspace per month | one service; a month has at most 744 hours | free services suspended until next month |
| | 5 GB outbound per workspace per month (WebSocket messages to phones and screens count) | measured in an earlier version: 607 KB for a full ojos match (3 phones, a stage and a staff screen, 6 challenges). 100 matches a day ≈ 60 MB; a three-day fair ≈ 200 MB. With open rooms, use is no longer bounded by one stand: at that rate 5 GB is roughly 8,000 matches a month, and every extra screen watching a room adds its own copy of each snapshot | without a payment method: services suspended for the rest of the month; with one: billed. **Never add one**. If the game is shared widely, watch the bandwidth in Render's dashboard |
| | 0.1 CPU, 512 MB | the referee is light | — |
| | no persistent disk | nothing is kept on disk | — |
| Vercel Hobby ([hobby](https://vercel.com/docs/plans/hobby), [limits](https://vercel.com/docs/limits)) | 100 GB transfer, 1M requests per month | a few MB per visitor | "you will have to wait until 30 days have passed before you can use the feature again" |

### Vercel Hobby terms

Vercel's terms: "You shall only use the Services under a Hobby plan for your personal or non-commercial use." Nothing on Vercel's pages mentions schools, fairs or free prizes. A language fair stand that sells nothing, shows no ads and pays no one to build or host it reads as non-commercial use. If the stand promotes or sells a business's products, or someone is paid for the project, it is commercial, and Hobby is not allowed: that would need a paid plan or a host whose free plan allows commercial use. That call belongs to the team; this document can't make it.

Render's pages that were read state no commercial-use restriction on its free plan.

## what is guaranteed, and how

| need | how |
| --- | --- |
| phones and screens in sync | one referee process; every phone and screen in a room holds a socket to it and gets the same state; clocks are synchronized by ping (`src/net/client.ts`). What a scene hides (the change in ojos, the order in bancada) reaches nobody before its time |
| one authority for clocks and results | deadlines, timers, validation and scoring run only in the referee; phones send intentions |
| nobody has to operate it | anyone opens a room from a phone, without an account; three seats start a match, two start it from a phone; a lobby seat whose phone stays away for `lobbyGrace` (45 s) is freed; a pause nobody resolves in `abandonAfter` (60 s) ends the match without a winner; after a result each phone plays again or leaves, and screens follow the room's next table once everyone has chosen, or `nextRoundDelay` (8 s) after the result closes |
| recovery after a disconnection | grace period, pause, automatic resume once everyone is back (see `product-decisions.md`) |
| recovery after a restart | every room is lost: their clocks lived in the process, and continuing after an unknown gap would not be fair. Phones that reconnect are told the match is over and can open a new room; screens go back to their QR |
| no automatic charges | no payment method anywhere; every limit above suspends instead of billing |

## setting it up (once)

1. **Render.** Create a free account. Do not add a payment method. New → Blueprint → choose this repository: Render reads `render.yaml` (free plan, Virginia, `npm ci --omit=dev`, `npm start`, health check `/healthz`). `render.yaml` still asks for `STATION_KEY`, from the single-stand version; the referee no longer reads it, so any value works, and the variable can be removed from the blueprint and the service later. When it is live, note its address (`https://<name>.onrender.com`); `<address>/healthz` answers `ok`.
2. **Vercel.** Put that address in `VITE_GAME_SERVER` in `.env.production` and commit to `main` (or set the same variable in the Vercel project's settings and redeploy). The production build refuses to finish until it is set, so the site never goes live without a game server.
3. **The notebook (optional).** Open `www.probamos.fun/stage`. It shows a QR: the first phone that scans it opens a room and the screen starts watching it. Or type the code of a room a phone already opened. No key, no link to keep secret: a screen only watches, it never holds a seat or sends a command.

## on the day of the fair

- Open the screen a couple of minutes before the first visitors: after a quiet night Render takes about a minute to wake ("O servidor do jogo pode levar até um minuto para acordar"). While a screen is open, its own messages keep the server awake.
- Each screen chooses its own language on its QR and lobby screens; each phone chooses its own on the entry screen.
- The game no longer needs the notebook: phones can play a whole match alone, and the screen is a spectator. If the notebook drops, the match goes on.
- Don't deploy the referee during the fair. Since 2 December the Render service has auto-deploy off (a manual deploy turned it off), whatever `render.yaml` says, so a merge does not redeploy it. Any manual deploy or rollback still restarts the process and ends every match in progress, in every room.
- If a restart happens anyway, nothing needs fixing: the matches in progress end without a winner, and phones can open a new room.

## updating the referee

The pages and the referee are released separately: Vercel serves the pages, Render runs the referee (`probamos-jogo`). Release the pages first, then the matching referee, so an open client never meets a referee newer than it.

**Rooms change the protocol.** A screen no longer sends a station key and phones open rooms with a new command, so the rooms pages and the rooms referee only work with each other. Release them as a pair, back to back, at a moment with no match in play (step 2); between the two releases, opening a room fails with an error message and an old stage shows nothing useful. [Continuity](continuity.md#4-december-2026--resumption-audit-and-referee-release) records which revision each one runs.

1. Pick the exact commit whose client is already published. Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm run check:content` and the browser rehearsal on it locally.
2. Make sure no table is in play. On the free plan, the service sleeping proves it: the instance list in Render's API shows no running instance, and a sleeping service has no table in memory. A running instance only shows that something is connected, not what. Ask the stand, and don't open the stage or a phone to look, since that wakes the service and can join a table.
3. Note the live deploy ID, then deploy the commit to the same service (dashboard: Manual Deploy → Deploy a specific commit; API: `POST /v1/services/<id>/deploys` with `commitId`). Leave environment variables, plan and auto-deploy as they are.
4. Wait for the deploy to finish, not just start. Then check the commit shown on the live deploy, `/healthz`, and a stage with two phones on the published pages.
5. To go back, roll back to the noted deploy (dashboard: Rollback; API: `POST /v1/services/<id>/rollback` with `deployId`) and check which deploy is live.
