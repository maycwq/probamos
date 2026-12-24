# ¿probamos? · product and engineering continuity

Baseline: 1 December 2026, [main at 4d97151](https://github.com/maycwq/probamos/tree/4d971510d9d18961397bbdde6fead566698c1646). This is the entry point for continuing the product. Use the links below for the rule, drawing, or decision being changed. The [UX audit](ux-audit.md) records findings and alternatives from the baseline. The dated implementation entry below tracks the findings taken into development.

## the product

¿probamos? is the digital side of a stand at a language fair. Two or three visitors share a notebook as the **stage** and each has a **phone** as a controller. The **referee** runs the game and determines the result. The stand introduces visitors to Latin American sweets and Spanish through a brief competition, real curiosity and an exaggerated Spanish pastry chef, **Ramiro Migas**. A physical tasting or an alfajor de maicena handed to a winner is part of the stand. The app knows nothing about stock, eligibility or delivery.

The room is the audience's view, the phone is the participant's next action, and the server is the authority. First-time visitors should be able to scan or type, recognize their seat, know where to look, and play while standing with little attention to spare. One person can set up the notebook and then receive the next groups without advancing phases. The stage has one language for the group, and every phone can have its own. Spanish is also the subject of the cards game. Changing the interface language leaves the competition rules intact.

### where to look first

| Question | Source of record |
| --- | --- |
| What was intended visually and verbally? | [Figma foundations](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=10-4), [verbal identity](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=10-7), [Ramiro's 21 performances](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=415-2425), and [art direction](art-direction.md) |
| What was the original functional contract? | [07 · game experience](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=638-897), with [journey](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=643-910), [multiplayer](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=645-897), [recovery](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=646-897) and [prize and operations](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=646-968) |
| Which decisions supersede that contract? | [Product decisions](product-decisions.md), its linked [30 November UX review](https://claude.ai/artifact/Rd58qoZ8QT9bwB55g4GeB8), and the commits below. The review is evidence for the old design. The Claude Code session “¿probamos? MVP web development” contains the initial build brief, the later no-operator pass, art feedback and the unfinished welcome-pose discussion. |
| What actually runs? | The [repo baseline](https://github.com/maycwq/probamos/tree/4d971510d9d18961397bbdde6fead566698c1646) for logic and tests. The [published app](https://www.probamos.fun/) for observed behavior. Deployment revision and private environment settings require independent confirmation. |
| What does the team do on site? | The Figma pages [extra · treinamento da equipe](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=682-897) and [extra · guia rápido da equipe](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/Untitled?node-id=682-898). The corresponding 1 December PDFs reference 4d97151. Training pp. 3–11 and 45–49 cover the autonomy change, setup, content readiness and rehearsal. Use the PDFs for field instructions and the code for feature claims. |

### decisions that matter when resuming work

| Evidence | What changed and why |
| --- | --- |
| [9293a14](https://github.com/maycwq/probamos/commit/9293a14), [c9219cd](https://github.com/maycwq/probamos/commit/c9219cd), [5136cca](https://github.com/maycwq/probamos/commit/5136cca) | Official assets and Allo came first. The server owns a single game state. The first implementation had a stage, phones and a staff surface. |
| [91d546a](https://github.com/maycwq/probamos/commit/91d546a), [b94315e](https://github.com/maycwq/probamos/commit/b94315e), [040de6b](https://github.com/maycwq/probamos/commit/040de6b), [7b8113a](https://github.com/maycwq/probamos/commit/7b8113a) | The confectionery became a place. Rooms, worktops and card staging support what people have to look at or touch. Later art feedback asked for coherent depth, contact shadows and proportional objects in the same flat drawing language. |
| [602e779](https://github.com/maycwq/probamos/commit/602e779), [87fc58e](https://github.com/maycwq/probamos/commit/87fc58e), [f9b09ec](https://github.com/maycwq/probamos/commit/f9b09ec) | Four locales, voiced reactions and movement with still equivalents. The language of the cards answers stayed Portuguese. |
| [eb47ab7](https://github.com/maycwq/probamos/commit/eb47ab7), [cade2fc](https://github.com/maycwq/probamos/commit/cade2fc), [28ec1a8](https://github.com/maycwq/probamos/commit/28ec1a8) | Canonical www address and split hosting. Zero monthly cost was an explicit MVP requirement. Render kept one authoritative process. The Neon store initially served the stock and delivery rules. |
| [2d90d45](https://github.com/maycwq/probamos/commit/2d90d45), [624f4f3](https://github.com/maycwq/probamos/commit/624f4f3), [8da055a](https://github.com/maycwq/probamos/commit/8da055a) | The earlier review led to clearer receipts, visible tap-to-place help, automatic next round, a common answer rule, fewer pregame gates, staff pairing and then a team link. The staff credential and the participant's room code always served different roles. |
| [9ae3cce](https://github.com/maycwq/probamos/commit/9ae3cce) | The stand moved to unattended play. Removed /ops, operator controls, pairing, team link, device handover, stock, delivery, winner check code and Postgres. Added automatic opening, lobby slot release and an unattended pause timeout. The stage language moved to the stage lobby. |
| [4d97151](https://github.com/maycwq/probamos/commit/4d97151) | The interface took the rhythm of a page from the brand: folio, command, field and rule-clock. No mechanical or character redesign was committed here. |
| Claude Code · last discussion on welcome | The team authorized a pupil-only correction to the welcome pose. The session stopped after inspection and before a completed change was shown. Both remote branches pointed to 4d97151 at the audit, and none of its diff touched the SVG. The 2 December follow-up applied the two pupil shapes to the welcome master and its SVG export, then checked the pose in the stage lobby at 1366 × 768. A subsequent visual reference established the final gaze. The welcome pose now uses the pupil contours from “incentivo · mais uma tentativa” and a thinner upper lid on the larger eye. |

### known divergences

| Source says | Current contract |
| --- | --- |
| Figma 07 calls for the team to close the lobby, readiness, operator-controlled recovery, prize reservation and confirmation, and transfer to another phone. | 9ae3cce and the 1 December training supersede this for the fair build. Two connected visitors can start, three connected seats trigger start, readiness is automatic, recovery is server-driven, the physical award belongs to the stand and device transfer is absent. |
| Figma ojos and cartas require explicit confirmation. | The last valid draft received by the referee counts at expiry in all games. “terminei” locks early. The effective behavior near deadlines is audited separately. |
| Figma recovery describes sequenced public events and a requested full snapshot on gaps. | The server sends filtered complete snapshots. Resends reuse the eventId. Revision is informational to avoid rejecting one visitor because another changed state. |
| Figma 05 describes initial Spanish, Portuguese and English with language selection as a future hypothesis. Training p. 8 mentions Portuguese and Spanish on stage. | Four locales are present on both stage and phone: português, español, english, français. Published stage and phone both showed four options. French was added during implementation and awaits native review. |
| README and product decisions mention static Allo. The old result scene in art direction still mentions a pedestal beside Ramiro and a check code. Product decisions still mention a stage ?origin= override. | [tokens.css](../src/styles/tokens.css) loads a variable Allo at fixed optical size with static fallbacks. [Result.tsx](../src/stage/Result.tsx) has a centered result performance without a prize or check code. [Station](../server/station.ts) derives joins from PUBLIC_URL, with request-origin fallback in development. The query override is historical. |
| An action illustration on every card is required by the Figma spec. The README describes an end-to-end implementation. | The engine exists and can play provisional cards. The stage displays “em produção” where an illustration is missing. The catalogs contain development challenges only at this baseline. |

## what runs where

| Area | Entry points and responsibilities |
| --- | --- |
| Client | React 19, Vite, TypeScript and CSS Modules. [main.tsx](../src/main.tsx) picks Home, Stage or Play by path. [vercel.json](../vercel.json) rewrites /stage and /play to the bundle. Live /ops is a 404. |
| Runtime | Node >=22.18 with native TypeScript stripping, ws, one process. [main.ts](../server/main.ts), [http.ts](../server/http.ts), [config.ts](../server/config.ts) handle process, static files, WebSocket and env. [render.yaml](../render.yaml) deploys the referee. No app database. |
| Rooms | [hub.ts](../server/hub.ts) owns sockets, rooms, routing, creation limits, screen pairing, the room's next table and filtering; [room.ts](../server/room.ts) is one room (code, current and next table, card dealer). Since the rooms change (see the last section) there is no station key and no stage locale on the server. Terminal tables stay known for 30 minutes so old credentials get a terminal reply; empty rooms are forgotten after 3 minutes. Before 4 December this was `station.ts`, one round for one notebook. |
| Referee | [session.ts](../server/session.ts) owns phase, deadlines, seats, scores, votes, challenges, draft and commit acceptance, recovery and final result. [games](../server/games) isolate timelines, validation, scoring and public views. [content](../server/content) is server-side, with homologation status and answer keys. |
| Shared and network | [protocol.ts](../src/shared/protocol.ts), [rules.ts](../src/shared/rules.ts), [timings.ts](../src/shared/timings.ts) and [seats.ts](../src/shared/seats.ts) define wire/state and rules. [client.ts](../src/net/client.ts) reconnects and resends, pings estimate the server clock, [preload.ts](../src/net/preload.ts) ACKs images and [storage.ts](../src/net/storage.ts) handles seats and drafts across reload. |
| Surfaces | [Stage.tsx](../src/stage/Stage.tsx) chooses scenes, [Play.tsx](../src/play/Play.tsx) chooses controls. [ui.ts](../src/i18n/ui.ts) localizes function, [ramiro.ts](../src/i18n/ramiro.ts) holds optional lines, [Speech.tsx](../src/ui/Speech.tsx) renders emphasis, [Ramiro.tsx](../src/art/Ramiro.tsx) maps acts to SVG masters. |
| Hosting | [Hosting](hosting.md) records Vercel Hobby + Render Free and the decision against splitting one live referee across functions. PUBLIC_URL is the canonical origin; VITE_GAME_SERVER is the build-time game origin. STATION_KEY is private. STAGE_LANG sets boot language, TIMINGS sets operational windows, CARDS_COUNT defaults to five, and ALLOW_DEVELOPMENT_CONTENT=1 admits provisional material in production. Use the deployment dashboard to confirm current configuration before making availability claims. |

### round and failure contract

- Open /stage on the notebook with the private station link or key once. After acceptance, the browser keeps the key. The public stage shows the QR and a five-letter round code, never the station key. QR opens /play?c=…, manual /play is the camera fallback. The same canonical URL is the source of both paths. A phone joins with a 2–16 grapheme nickname and gets a credential. A is a guava circle, B a butter square, C a lilac triangle. The nickname and marker show together. A rejected or duplicate nickname can trigger an editable fallback, as covered by the tests.
- From lobby, two connected seats can start on a phone and three connected seats start automatically if at least one game is eligible. Voting is private until it closes, whether everyone voted or the time ran out. The most voted eligible game wins, with a draw among tied eligible choices and all eligible choices if no one voted. The phase still called ready is the timed introduction, without a readiness button. Defaults are vote 30 s, intro 8 s, preload 15 s maximum and shared lead-in 3 s.
- Flow: lobby → voting → ready → preparing → active → reveal, then repeat preparing/active/reveal as needed → result → closed. Paused and cancelled can interrupt it. The referee starts after eligible devices and the stage ACK their assets. Animation follows timestamps. Only the referee decides whether a draft or commit arrived in time. A valid explicit first commit remains final. Duplicate commands get the same result and a locked response cannot be edited. Neither early completion nor fast rendering earns points.
- Match scores stay private until the reveal appropriate to that game. What the stage reveals is filtered. It can show who has answered before reveal, never what. Cards guesses stay private even after reveal. The original rule for tied leaders was revised on 4 December 2026. Ojos now permits three extras, bancada one and cards two. A remaining tie is settled by a single equal-chance draw among current finalists. See the result contract in `product-decisions.md`.
- A brief disconnect or a same-browser reload can recover the same seat. The lobby holds an offline seat 45 s by default. A still-playing participant or stage missing the effective window past the 6 s grace can pause and invalidate the challenge for everybody. The match preserves previous points and uses a reserve. Two replacements are allowed, the third relevant failure cancels. A preload timeout pauses without spending a reserve. In vote or intro, resume gives back the full window and keeps votes already made.
- A pause normally resumes 3 s after everyone returns and ends without a winner after 60 s if unresolved. Explicit leave returns the group to the lobby before play or cancels the match once play begins. Departing in the lobby frees just that seat. A process restart opens a new round because the previous one lived in memory. Result holds 60 s and the next round opens 8 s after cleanup by default. The phone resets its local seat data when it gets the reset event, including on a borrowed device. A seat credential or a station key can already exist in browser storage even though the referee has no database. Test unusual reload, storage and reuse cases before asserting field behavior.

| Game | Shared stage and personal control | Rules and content at baseline |
| --- | --- | --- |
| ojos de confitero | Lilac vitrine, three equal niches and covers. Phone shows positions 1–3 with names, no sweet image for comparison. When revealed, the stage highlights what changed and the phone shows personal outcome. | 6 regular challenges, +1 per correct position. 11 development entries use mirrored masters. An approved change needs a derived asset and legibility checks at fair distance. Cover motion and scenery cannot point to the answer. |
| la bancada | Moss kitchen, composition on island. On the phone a matching plate with four slots, five sweets, stable tray gaps, tap-to-place or drag, undo, and a warning before knowingly locking an incomplete plate. | 2 regular assemblies, +1 per exact slot. The last accepted map counts even incomplete. 7 development entries. Validate geometry, hitboxes, similarity and difficulty on small phones. |
| cartas de verbos culinários | Spanish lemma on the staged card, personal typed guess in Portuguese. At reveal the card turns, canonical Portuguese meaning appears, only the phone shows its guess. | 5 regular by default, +1 for a whole accepted Portuguese answer after deterministic normalization. 10 development cards, no approved action illustrations. Additional accepted answer locales need homologated keys and a fair rule for Spanish speakers. |

## art and Ramiro

- The official vector wordmark, sweets and poses live in [public/art](../public/art). The illustrated scenes use flat fills, tonal contact shadows, overlap, one perspective and a shared light direction. Sweet silhouettes remain the focal objects. Keep provisional scenery identifiable through named layers and [art-direction.md](art-direction.md). Compare to the brand masters and actual sizes on both screens before changing a composition.
- Build interface hierarchy with cream paper, folio, one commanding Allo heading, thin rules, the game’s field, text-labelled time and marker geometry. Ink outlines in scenes indicate interaction or feedback. Ojos is lilac, bancada moss, cartas butter, lobby guava, result ink. The stage uses a scaled composition, phones use their own layout and show their action. Preserve numerical seconds, meaningful labels and reduced-motion equivalents.
- Ramiro Migas is the Spanish confectioner who overreacts to a real detail. He knows technique, has opinions about ingredients and can make a small discovery ceremonious. The humor aims at the pastry or his own fussiness. The audience always gets an intelligible instruction, status and consequence in the chosen locale. Figma 05 sets intensity 0 for technical matters, 1 for commands, 2 for guidance, 3 for discovery and 4 for a rare celebration. No jokes on outages, no mockery, no hints that change competitive odds, no promise of a prize.
- Transcreate by intent. Spanish is the es-ES reference, pt-BR can use purposeful portunhol, English can use purposeful Spanglish with international English as the intended base, and the French implementation has fragnol pending native review. The functional copy, host line and term being studied are distinct. Keep a borrowed word intelligible from the immediate context. The actual renderer recognizes an asterisk-delimited Spanish segment for style and lang metadata. Whole bubbles are hidden from assistive technology at baseline, so that metadata alone does not make the performance accessible. See [languages.md](languages.md) and the [audit's voice review](ux-audit.md#ramiro-migas).
- The character has 21 named Figma performances, 13 exports in the current map, and had optional lines for 17 defined moments at the audit baseline. Movement uses the full illustration, not a rig. The current strength is timing and separation of responsibilities. The open work is event-specific writing, meaningful use of the languages and accessible delivery without distracting announcements. Treat candidate lines in the audit as prototypes.

## working in the repo

- Read [README](../README.md), the applicable source above and [product-decisions.md](product-decisions.md) before changing a rule. Update decided items in place and use Git for earlier versions. The audit is a point-in-time record. Keep this map short enough to use and update the durable decision docs where the decision belongs.
- Match the repo's English prose, plain words and sentence-case sentences, lowercase Markdown headings, actual Portuguese/Spanish product terms and names in their written form. Visible copy belongs to the locale dictionaries. Comments in English explain an invariant or a reason, particularly clocks, scoring, privacy and view timing. Keep character voice in the experience. Existing code uses pascal-case UI components and lower-case modules such as station.ts and protocol.ts, explicit .ts/.tsx imports, type-only imports, CSS Modules and shared semantic custom properties.
- Start with npm ci, npm test and npm run build on the supported Node release. npm run dev runs Vite and the referee. For local two-process debugging, npm run dev:server and npm run dev:client can run separately. Use the development station key only with a local station. The Vitest harness uses the actual station router with a manual clock. For UI work pair it with real stage and phone clients, OS input, browser speech and touch. The historical end-to-end screenshot scripts are not tracked.
- Keep host configuration and secrets out of this documentation. The live stage and phones share a single referee. A deploy to that process can end an active match, so rehearse on an isolated station and follow [hosting.md](hosting.md) for event timing. A test device with production storage is not an isolated visitor.

## priorities and decisions

1. Before running the fair, confirm eligible catalogs and the provisional-content decision, then rehearse the three games, a timeout, a tie and interruption with real stage and phones. Confirm the person who can recover access, the handover of the private setup link, and how physical alfajores are handled.
2. Verify the new receipts, room recovery and keyboard behavior on the event notebook and borrowed phones, particularly with the on-screen keyboard raised or the app returning from the background.
3. Review Ramiro scene by scene, using game-specific reveals and four independent locale passes. Decide what the audible/tactile experience of the visual challenges should be and how to include the character in assistive output. Review timing and comprehension with actual participants.
4. Decide whether cards should remain Portuguese-only in competitive play. This affects who can play fairly, eligibility for the vote, content approval and reveal labels. Revisit rooms, separate device credentials or an operator surface only for a new operating model that needs them.

The [UX audit](ux-audit.md) records severity, evidence, alternatives and outstanding checks for these decisions.

## implementation following the 1 December 2026 audit

The implementation branch starts at the documentation draft. The audit and the baseline above remain the record of what was observed on 1 December. Review implementation against the documentation branch while its PR is open.

- All three games share a private draft receipt carrying the normalized answer and referee timestamp. A local edit, an acknowledged draft and an early lock have different meanings. Clearing a card guess is a valid edit. A malformed edit leaves the preceding valid draft in force. Reconnect waits for the current session and challenge before replaying commands. The deadline and scoring remain on the referee.
- Entry and voting read the same eligible game list. With an empty list the stage explains the interruption and the referee refuses a seat. Old, full and closed links have a route back to manual entry. Radio groups support arrows and a single tab stop. The two confirmation sheets use a modal dialog, safe initial choice, Escape and focus return. A delayed exit is checked against the consequence shown when it was requested.
- The stage uses the revealed sweet, composition or culinary action for its performance. The phone distinguishes partial, missed, empty and winning attempts privately. Preparing assets, playing and recovering from a failure leave room for the functional message. The optional line has one static reading alongside the animated text. See [voice and language decisions](languages.md).
- Run `npm run check:content` on the intended revision. At the default match length the approved regular pools are 0/6 eyes, 0/2 bancada and 0/5 cards. The development pools include extras and reserves, with mirrored eyes changes and missing card illustrations. The team owns approval of visuals, compositions and answer keys, or a documented decision on provisional operation. The command reads local files only.
- `npm run test:browser` starts a temporary local station and opens a real Chrome stage and two independent browser profiles. `-- --all-languages` rotates the three games through four stage languages. It exercises ordinary deadlines, editing, private receipts, keyboard settlement, reconnection and a fresh round. The smaller viewports are 320 × 568 and 390 × 844. Use Chrome installed locally. Browser rehearsal uses shorter timings and development fixtures. Real time budgets, camera distance, physical touch and keyboards, assistive technology, perceived humor and fairness still need people at the stand.

The local verification on 1 December passed 75 automated tests and the production build. The Chrome matrix completed 12 matches and 52 regular challenges through result and automatic reopening. A subsequent run checked delayed and replayed card edits, loss of the stage link, invalid entry, dialog focus, reduced motion on the second phone, and text fit using alternative lines in the actual bubble layouts. Reading order, comprehension, speech output and event readiness still require field validation.

## 2 December 2026 · illustrated culinary deck

The new card branch builds on the UX implementation. Its source is the two sets of 16 main components in the [Cocina library](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=706-25580). The previous ten development entries included four recipe actions outside this vocabulary (`estirar`, `enfriar`, `cortar`, `refrigerar`). Their history remains in the earlier revision. The six overlapping entries retain their previously accepted Portuguese forms. The visual for `rellenar` shows a pepper, and `untar` shows jam spread over bread. Their reveal copy now follows those acts.

- A standard match deals five verbs. The referee shuffles the eligible IDs once per session with Fisher–Yates and Node's bounded cryptographic random integers. It defers the station's last five actual draws until fresh candidates run out. Eligible verbs can occupy any role. A replacement spends a new card, a preparation retry keeps its card, and reconnect restores the same authoritative challenge. A referee restart ends its sessions and forgets recent draws.
- Only the current card travels in snapshots. The stage preloads its SVG, while a phone first requests it at reveal. The stage's action-specific lines are served after guesses close. Public artwork can be browsed individually. Future order and Portuguese scoring keys stay on the server.
- Each node and its isolated SVG digest are recorded in `server/test/card-masters.json`. To update a card, change its scene in `scripts/brand/kitchen.js` and run `node scripts/brand/cards.mjs`, which rewrites the SVG and its digest; then check the visual action by eye. The ordinary Chrome rehearsal plays two five-card matches at one station. The optional `--all-cards` rehearsal exercises every composition on both surfaces.
- **Editorial decision pending.** Review everyday Portuguese alternatives for stirring versus combining (`revolver` / `mezclar`), dusting the top versus sifting an ingredient (`espolvorear` / `tamizar`), gentle frying versus tossing over heat (`sofreír` / `saltear`), and boiling versus preparing a stew (`cocer` / `guisar`). A still image can distinguish tools and gestures more readily than heat or duration. Have speakers try the words before seeing the art, then review false negatives against the depicted senses. The panel with jam also warrants checking both “espalhar” and “untar”. All 32 Portuguese keys remain development content pending that decision.

## 2 December 2026 · integrated release

The integration branch combines the illustrated five-card game and private referee receipts with the official identity, shared phone header, reception and farewell. The lobby's QR and seats follow the referee's eligible games. Normal farewells use the poster with the session's own Ramiro line. Interrupted rounds keep their recovery copy. The welcome character uses the approved 09:05 eye contours.

The web client and referee must be released together. Serving new illustrations alone does not update the referee's vocabulary or the meaning of a draft receipt. The stand's content policy and the pending Portuguese answer review continue to apply.

## 3 December 2026 · separate landing and farewell handoffs

The interactive poster (797:11515) belongs to the public landing. Its two links open the notebook stage or manual code entry. The completed game uses the bakery illustration (787:16026) and the independent approval pose. Both the stage and the released phone keep their own thank-you and next-step copy. The separate reception for an open room continues to use its QR and live seats. See [art direction](art-direction.md) for the asset roles and portrait layouts.

## fair release · 3 December 2026

The product owner released the current three games for public play. This edition includes 11 Ojos challenges using the mirrored asymmetric sweets, 7 Bancada assemblies and 32 illustrated Cocina cards with their existing Portuguese answer keys. A regular match draws five verbs. Production continues to admit only approved entries. This release records the decision to use these materials at the fair. Independent linguistic review and physical-device rehearsal are separate checks.

The stage vote shows a short rule beneath each game name in the current language. On a culinary card, a player may explicitly pass. The referee locks that choice privately for zero points and reveals the card once every active seat has answered or passed, or at the usual deadline. Clearing a draft still leaves the player free to answer.

### 4 December · narrative timing and the next table

The host now follows occupancy, the closed vote, public reveal and final result. Both surfaces use the referee's existing reveal clock. Partial assemblies earn a proportional verdict. The score screen can open a fresh table immediately through the authenticated stage connection, alongside the automatic reopening. The previous session keeps its result and releases its phones. The branch starts at the released catalog commit `fe8dba7`. The event matrix, four-language writing samples, version comparison and field observation script are in [narrative direction](narrative-direction.md).

### 4 December · definitive tiebreak

The implementation continues from `e2bcedc`, including the released catalog, card pass, private receipts and next-table action. The referee now records how the winner was decided. The intro explains the limit for the chosen game. A persistent tie reveals the eligible names, equal chances, reason and winning seat in a single public result on the stage and phones. Reconnecting reads that same result. The [competition decision](product-decisions.md#one-winner-per-completed-competition--4-december-2026) records the caps, cancellation boundaries, mixed-version rollout and changes still needed on Figma page 07.

Local verification covered 118 automated tests, TypeScript, the client build, and catalog preparation under both content policies. Chrome played all three games in all four stage languages with independent phones. Short card matches exercised two- and three-finalist draws, a resolved extra, running out of extras after a valid replacement, and an abandoned match. Screens checked at 1366 × 768 and 1920 × 1080 on stage, and 320 × 568, 375 × 667 and 390 × 844 on phones. The result shows immediately on each arriving snapshot, including with reduced motion. Physical phones, assistive technology and legibility from the audience at the fair remain field checks.

## 4 December 2026 · resumption audit and referee release

Claude Code resumed after the Codex branches. This entry records what was verified on 4 December, between 13:00 and 13:30 UTC, before any file changed. The baseline is the verified state below, not the earlier conversation.

### four realities

| Reality | Revision | Where it comes from | Evidence |
| --- | --- | --- | --- |
| `main` | [4d97151](https://github.com/maycwq/probamos/commit/4d971510d9d18961397bbdde6fead566698c1646) | last merge, 1 December | Render's service still names `main` as its branch. It is 23 commits behind the code in production. |
| Branches and PRs | PRs [#1](https://github.com/maycwq/probamos/pull/1)–[#9](https://github.com/maycwq/probamos/pull/9) open, none merged | chained bases: #7 → `main`, #8 → #7, #9 → #8. Older #1–#6 form their own chains | Every PR head (d6e448d, 3af28e8, a17bfb4, 4a52146, 15d9352, 0e10181, fe8dba7, e2bcedc) is an ancestor of 4ae7541. History from `main` to 4ae7541 is linear. `codex/desempate-definitivo` has no PR. |
| Vercel production | [4ae7541](https://github.com/maycwq/probamos/commit/4ae75414c68824dd6bc25f181a64d32bb0792937) | `codex/desempate-definitivo` | www.probamos.fun served `index-BU0xdssT.js` and `index-DmJIxe2H.css`. A local build of 4ae7541 produces the same content-hashed names. The Vercel deployment ID was not read: this session has no Vercel access. |
| Render production | [fe8dba7](https://github.com/maycwq/probamos/commit/fe8dba7900cdcc144d8132001a3c7bbb88383630) | head of PR #8 | Render API: service `probamos-jogo` (`srv-dc5knms9v7es73auudh0`), deploy `dep-dc8vjj2fngtc739c5nj0` live since 3 December 23:23 UTC, manual trigger, free plan, auto-deploy off since 2 December 23:10 (`auto_deploy_disabled`, reason `manual_deploy`). An anonymous phone without a seat got the reply “Você ainda não entrou numa rodada.” Capitalized, which is the wording before c550d3a. |

`render.yaml` still says `autoDeployTrigger: commit`. The service setting in the dashboard is the one that applies, and it is off. Merging server changes into `main` no longer redeploys the referee by itself.

**What the mismatch breaks in production.** The published client is a step ahead of the referee.

- A card pass is refused as an incomplete answer. The player still gets zero at the deadline.
- The “next table” action on the score screen is refused as an unknown command. The table still reopens by itself after `resultHold` and `nextRoundDelay`.
- A persistent tie runs three extras in every game and ends without a winner, which is what happened in the 4–4 match. The new client shows that old terminal tie as it was designed to.

### continuity matrix

Columns: before is `main` at 4d97151, now is 4ae7541. “Prod” gives the referee and pages state separately when they differ.

| Area | Before | Now | Decision | Prod | Depends on | Regression risk | Protection | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| entry and groups | code + nickname, 2–3 seats, three start, two start from a phone | same, and a table with no eligible game refuses seats | 9ae3cce, e86753d | both | station join, readiness | strangers seated at an unplayable table | session.test entry block | preserve |
| lobby and QR | QR and five-cell code on a cream page | the same QR and seats staged in the illustrated reception | a049780, 4a52146 | both | Lobby.tsx, art/scene | QR unreadable or hidden by scenery | rehearsal stage shots at 1366 and 1920 | preserve |
| stage access | private key once, kept by the browser | same; the stage can also open the next table | 9ae3cce, c550d3a | pages yes, referee no | station hello, `next-round` | stage locked out, or a public command | station tests | preserve, release referee |
| phones | page rhythm: folio, command, field | shared brand header, draft status, modal sheets | a2aba2e, e86753d | both | Play.tsx, useDraft | double headers, lost drafts | rehearsal at 320/375/390 | preserve |
| visual direction and scenery | identity page system | system kept; official signature, arches and farewell poster added | 4d97151, 3670d74, c1853d8, ce8a2a1 | both | CSS modules, public/art | drawings redrawn or cropped | art-direction.md, visual check | preserve, do not touch drawings |
| three games | development catalogs | same engines, illustrated 32-card deck dealt privately | a17bfb4, 0e10181 | both | server/games, content | answers or order leak to clients | card-dealer.test, masters digest | preserve |
| approved catalog | 0 approved | 11 ojos, 7 bancada, 32 cards approved for the fair | fe8dba7 | both | content status, `check:content` | development content in a public match | `npm run check:content` | preserve |
| reveals | scene leads, then verdict | one server clock for scene, score and host (`verdictVisible`) | c550d3a | pages yes, referee no | reveal.ts, timings | score before the scene, spoilers | ramiro.test, rehearsal | preserve |
| scoring | per game, private until reveal | same; partial bancada shown as a count; a card pass locks zero | c550d3a, product-decisions | pages yes, referee no | engines | changed competition | session.test scoring | preserve |
| tiebreaks | three extras, then no winner | per game 3/1/2 extras, then one secure draw | 4ae7541, product-decisions | pages yes, referee **no** | session.ts, protocol, rules | ties without a winner continue | final-resolution tests | **release referee** |
| referee | one process in memory | same, plus receipts and a frozen result record | 0e10181, 4ae7541 | fe8dba7 | Render free instance | restart ends the table in progress | hosting.md | preserve |
| reconnection | resume credential | same; reconnect reads the same result | 4ae7541 | partly | client.ts, storage | a second draw on reload | tie tests with reconnect | preserve |
| abandon and cancel | 60 s pause, leave cancels | same, plus `resolution-failed` | 9ae3cce, 4ae7541 | partly | session pause | stuck tables | pause and abandon tests | preserve |
| next group | automatic after the result | automatic, or at once from the score screen | 9ae3cce, c550d3a | pages yes, referee no | station `next-round` | the button fails | rehearsal “next round” | release referee |
| Ramiro | 17 moments, mostly one line each | event-based `ramiroScene`, rotation, card lines served after the flip | c550d3a, narrative-direction.md | pages yes; card lines with the referee | ramiro.ts, card-lines.ts | spoilers, repetition | ramiro.test, rehearsal fit check | preserve; voice work in a separate branch |
| localization | four locales | same; editorial copy lower case at source | c550d3a | both | ui.ts, ramiro.ts | missing strings | key-parity tests | preserve |
| accessibility | bubbles hidden from assistive tech | one static reading per line, radios and dialogs keyboard-ready | 40a0d18 | both | Speech.tsx, RadioGroup, Sheet | doubled reading | rehearsal keyboard paths | preserve |
| motion | whole-figure moves, reduced-motion stills | same | f9b09ec | both | Ramiro.tsx, CSS | motion without fallback | reduced-motion rehearsal | preserve |
| tests | 71 | 121 (118 at 4ae7541 plus 3 below) | this entry | — | vitest, rehearse.mjs | untested paths | CI not configured; run locally | preserve |
| documentation | continuity baseline | dated entries per release | this file | — | docs/ | stale claims | this matrix | update in place |
| infrastructure | Vercel + Render free, auto-deploy from `main` | same hosts, manual referee deploys | hosting.md, Render events | as above | render.yaml, dashboard | a deploy during play | instance check before a deploy | document |

### the definitive tiebreak, audited

The code at 4ae7541 implements the decision in [product decisions](product-decisions.md#one-winner-per-completed-competition--4-december-2026). What was checked in `server/session.ts`:

- **Entry and leaders.** After the last regular reveal, the leaders by regular score among all seats of the match enter the extras. After each extra, only the leaders by accumulated extra score among the current group stay. The group can only shrink. A seat eliminated after one extra never returns.
- **Limits.** `MAX_TIEBREAKS_BY_GAME` is 3 for ojos, 1 for bancada and 2 for cards. The same table sizes the readiness check and the `of` in the folio.
- **The draw.** `finishDraw` validates the finalists, sorts them by seat, calls `crypto.randomInt(count)` once and finalizes. Seat order only maps the index to a person. A thrown entropy call or an index out of range cancels with `resolution-failed`. Nothing uses `Math.random` for the decision.
- **Stability.** `finalize` returns if a result exists or the phase is not reveal. Timers check their own identity. The result is frozen and every snapshot, reload and reconnect reads it. Scores are copied, never adjusted.

| End state | What the referee does |
| --- | --- |
| extra limit reached, still tied | one draw, `extra-limit-reached` |
| no unused extra content after a complete regular competition | one draw among the current leaders, `extra-content-exhausted` |
| regular content runs out before the regular competition ends | cancel, `no-content`, no draw |
| a challenge fails to prepare or is invalidated | replacement from the reserve, no points, no attempt spent; the third relevant failure cancels with `failures` |
| a replacement has no content | cancel, `no-content`, no draw |
| corrupt finalists, missing deck, entropy failure | cancel, `resolution-failed` |

Three tests were added in `server/test/session.test.ts`:
- a refreshed stage reads the decided result, and repeated or late commands do not change it;
- the real cryptographic draw is uniform within about five standard deviations over 400 two-finalist and 600 three-finalist matches;
- no stage or phone snapshot carries another seat's credential or guess.

The existing tests already covered the other scenarios in the resumption contract.

### the referee release

**Chosen revision: 4ae7541, whole.** Its server delta from fe8dba7 is three commits: c550d3a, e2bcedc (client only) and 4ae7541. It adds:
- the card pass;
- the stage's `next-round`;
- lower-case messages;
- the referee-served card lines that match the published client;
- the tiebreak.

The published client already sends the first two and reads `extraLimit` and `resolution`. A tiebreak-only patch on fe8dba7 would leave them broken and would be a server version no client was tested with. The delta changes no configuration, dependency, environment variable or `render.yaml` entry. Old clients still open receive `technicalDraw: false` with a winning seat, which they display as a normal win.

The card lines in the delta are the lines the published client was built and rehearsed with. Only their capitalization changes; publishing them does not publish new voice work.

**Verification before release**, all at 4ae7541 in an isolated worktree:
- `npm ci`, `npm run typecheck`, `npm test` (118 tests, 121 with the additions), `npm run build` and `npm run check:content` passed;
- `scripts/rehearse.mjs` ran a full browser rehearsal on a local station and exited with 0. It covered the three games, private receipts, reveals, the next round, and three-seat draws, wins, exhausted extras and abandonment.

**Status: superseded.** 4ae7541 went out inside the rooms release (835eb34, below), and the scheduled check was disabled before it fired. What follows is the reasoning of the time. The free instance has run without a restart since 11:12 UTC (08:12 in Brasília). Clients ping every 5 seconds and the instance sleeps after 15 minutes without traffic. Something has therefore stayed connected for over two hours, which is what a stage left open at the stand looks like. The station key would show whether that table is an empty lobby or a match, and it was deliberately not used. Since nobody could confirm that no table was in play, the deploy was held.

**The safe condition** is verifiable without touching the table. `GET /v1/services/srv-dc5knms9v7es73auudh0/instances` lists no running instance while the free service sleeps. A sleeping service has no process, so it has no table in memory to interrupt. A one-time check is scheduled for 4 December at 23:40 Brasília time. It deploys 4ae7541 only if no instance is running, and otherwise looks again at most twice, until 5 December 07:00. The team can also release it sooner: once someone at the stand confirms that no match is running, the same deploy can go out.

**Release and rollback steps.**
1. Read the deploy list and confirm `dep-dc8vjj2fngtc739c5nj0` at fe8dba7 is live.
2. Deploy `{"commitId": "4ae75414c68824dd6bc25f181a64d32bb0792937"}` to the same service. Do not change environment variables, plan or auto-deploy.
3. Follow the events until `deploy_ended` succeeds.
4. Check the following:
   - the live deploy's commit;
   - `/healthz`;
   - the anonymous no-seat reply, which should now be lower case: “você ainda não entrou numa rodada.”;
   - a stage and two phones on the published pages.
5. To roll back, call `POST /v1/services/srv-dc5knms9v7es73auudh0/rollback` with `{"deployId": "dep-dc8vjj2fngtc739c5nj0"}`. Then confirm which deploy is live.

Any deploy or rollback restarts the process. A table in progress ends, and the stage opens a new one by itself.

## 4 December 2026 · rooms

The product direction of 4 December: any group of two or three can play anywhere, from their phones. "Uma sala, uma competição, um árbitro, diferentes apresentações." Implemented on `claude/keen-gauss-t4jpa2`, on top of 10a6bfb (the published client plus the vote-card fix), and released on 4 December at 835eb34 (see the release record at the end of this section).

**Base.** 10a6bfb carries 4ae7541 whole (the tiebreak and the referee the published client expects) and nothing from `claude/ramiro-multilingue`: Ramiro's lines are unchanged, and the multilingual voice work stays on its own branch, unmerged.

**What changed.**
- The referee is a hub of independent rooms ([hub.ts](../server/hub.ts), [room.ts](../server/room.ts)); each table is still one [Session](../server/session.ts) with every rule it had. A phone opens a room (`create`), friends join by link, QR or code; after a result, `again` seats the same person at the room's next table.
- Screens are spectators: a screen watches a room by code or by its own QR (`/play?tela=<token>`), never holds a seat or sends a command, doesn't count for pauses, and keeps its own language. Any number may watch one room.
- Timed disclosure: the referee sends the ojos change when the observation ends (covers down) and the bancada order at the start, with a snapshot at each boundary, so no device can show either early. A boundary timer that fired a moment early used to skip that snapshot (the order never reached the phones in one rehearsal); the boundary now re-checks the clock, with a test.
- Phones show each game's scene composed for a phone: observe (the scene leads), interact (controls and the reference lead), reveal (the result and Ramiro lead), with a compact scoreboard under every step. A phone outside a tiebreak follows it as a spectator. Reduced motion has still equivalents.
- `STATION_KEY` and `STAGE_LANG` are ignored. No environment variable, plan, `render.yaml` entry or auto-deploy setting was changed.

**Releasing it** needs the pages and the referee together (the protocol changed), at a moment with no match in play; see [hosting](hosting.md#updating-the-referee). 835eb34 contains 4ae7541 whole, so the referee release above went out with it.

**Known limits.** In ojos a device holds the change once the covers drop (developer tools could read it). Card illustrations are public static files. Approved ojos variants can only be loaded when the change arrives. Bandwidth on Render Free (5 GB a month) is the limit to watch with open rooms. Real iOS and Android devices are still untested.

**Release record, 4 December 2026.** Asked for by the team, with the stand told beforehand. Only the pages and the referee changed: no environment variable, plan, auto-deploy setting, payment method or `main` branch.
- The scheduled check of 23:40 (Brasília) was disabled first: it would have deployed the 4ae7541 referee under the new pages.
- Render: deploy `dep-dc9h9v49v7es73er2ig0` at 835eb34 built, and the Vercel redeploy started while it switched over. Render went live at 19:31:58 UTC; the previous deploy (`dep-dc8vjj2fngtc739c5nj0`, fe8dba7) is deactivated.
- Vercel: production deployment `dpl_7eP4Mmpg5ixQT2FVM41Hm4RkWNBw`, ready at 19:32:16 UTC, aliased to www.probamos.fun and probamos.fun. The site serves the same bundle names as a local build of 835eb34.
- Checked in production: `/healthz` answers 200; a screen opened `/stage` and drew its QR; a phone created a room, the screen watched it and showed the phone's seat; the phone left and was offered to go back to the room. No page errors.
- A `/stage` page left open from before the release runs the old client and has to be reloaded.

**Rollback.** Do both, since the protocol changed:
1. Render: `POST /v1/services/srv-dc5knms9v7es73auudh0/rollback` with `{"deployId": "dep-dc8vjj2fngtc739c5nj0"}` (fe8dba7).
2. Vercel: promote the previous production deployment `dpl_CrxV9HdkFqJR92DkBVMGb8wuoxTj` (10a6bfb).
3. Reload the stand's `/stage`. If the referee should then carry the tiebreak again, deploy 4ae7541 as described in the referee release above.
