# product decisions

Decisions taken during implementation that complement the Figma file. The functional spec (`07 · game experience`) and the identity pages stay the main source; this file covers what they leave open, and says plainly where the implementation differs from them.

When an open point is decided, move it to the decided list. When a decision changes, edit it here instead of keeping the old version.

## differs from the spec

- **Anyone opens a room, and the phone is the whole game.** The spec has one notebook stage at one stand. Here a phone opens a room without an account (home → "criar uma sala"), invites one or two friends by link, QR or a five-letter code, and the group votes, plays, sees every reveal, the scores and the result on their own phones. A big screen is optional: it watches a room as a spectator, takes no seat, sends no command, and any number of screens may watch one room, each in its own language. One room is one competition with one referee; the stage and the phones are different presentations of the same table, never two game systems.

- **The app has no prize, stock or delivery.** The spec reserves a unit of stock for each round, has the winner show a check code and the staff confirm the delivery. Here the alfajor is entirely the stand's business: the people running it hand one to the winner they see on the stage while there are any, and stop when they run out. Nothing in the app announces, reserves, counts or confirms a prize. That is also what lets the game run with nobody operating it, and later open to anyone on the internet.
- **Nobody operates a round, and there is no staff screen.** The spec has an operator close the group, remove someone, pause, resume, cancel, move a seat to another phone and confirm the prize. Each of those now happens by itself or doesn't exist: three seats start the round and two start it from a phone; a lobby seat whose phone stays away for `lobbyGrace` (45 s) is freed; pauses resume by themselves when everyone is back, and one nobody resolves in `abandonAfter` (60 s) ends the match without a winner; every result closes itself after `resultHold`; after a result each phone plays again or leaves, and the room's next table is already open. There is no device handover: a phone that dies mid-match is a disconnection like any other.
- **A visitor who confirms "desistir" on the phone cancels the match at once.** The spec has the operator cancel when someone abandons. The phone asks for confirmation and states the consequence (no winner for anyone). Someone who just walks away is a disconnection: the pause waits `abandonAfter` and then ends the match the same way.
- **A preparation that times out pauses without using a replacement.** No clock had started, so nothing was unfair yet; resuming retries the same challenge. Only invalidated challenges count toward the two replacements.
- **There is no readiness check.** After the vote the stage and the phones explain the chosen game for `introHold` (8 s) and the match starts by itself. The spec asks everyone to confirm they are ready; in practice that was one more wait in a 3-minute round, and anyone who doesn't want to play can still leave from the phone.
- **What a phone has marked counts when time runs out, in all three games.** The spec says so for la bancada; ojos and the cards now work the same way. "terminei" is optional: it locks the answer and lets the stage move on before the deadline.

## decided

### session and fairness

- **"Lost the effective window" means offline longer than `disconnectGrace`** while a challenge is open and the person still had something to do. A reload or a screen lock shorter than that changes nothing. Someone who had already locked an answer with "terminei" can drop without invalidating the challenge; someone with only a marked answer could still change it, so they count as still playing.
- **Screens don't count for fairness.** Every phone shows the whole scene, so a match goes on when a screen drops, and no screen can pause or slow one. (When the stage was the only place to see the sweets and the order, it paused the match; that rule went with it.)
- **Pauses resume by themselves** once everyone in play is back, after `resumeDelay`. The stage and the phones say how long the pause still waits before giving up.
- **After a pause during the vote or the intro, the window starts over** with its full duration. Votes already given are kept.
- **Games without enough approved content are shown as "em preparação" and cannot be voted.** In production that is all three until content is approved, unless `ALLOW_DEVELOPMENT_CONTENT=1`.
- **The `rev` a command carries is informational.** Validity is decided by session, seat, challenge id, phase and deadline; another player's answer bumping the revision must not reject yours.
- **Command ids are random per command and reused on resend.** A phone that reloads gets new ids; the server caches replies per participant, so a resend after a reconnect returns the first reply.

### entry and identity

- **Markers:** A is a guava circle, B a butter square, C a lilac triangle, each with an ink outline, the letter, and a cream rim outside it. The spec asks for letter + shape + color and never color alone but doesn't draw them. The rim keeps a marker visibly filled on a surface of its own color (A on the guava lobby, B on the butter cards table).
- **Each phone's identity bar takes its marker color.** The same letter, shape, color and nickname appear on the stage and on the phone.
- **Nickname filter:** a short list of obvious offensive words in Portuguese, Spanish and English, compared without accents or spacing. It catches the obvious; whoever is at the stand still sees the stage.
- **Phones join through one canonical address, https://www.probamos.fun (`PUBLIC_URL` in `.env.production`), never through the notebook's.** The game server builds every link from that address: a room's invitation (`/play?c=<code>`), the QR on a screen watching it, and the QR on a screen not watching anything yet (`/play?tela=<token>`, where the first phone opens a room and the screen follows). They can't disagree. The www form is the canonical one because `probamos.fun` redirects to it, and a QR should not cost a phone an extra hop. Production refuses to start without it, or with `http`, `localhost` or a private network address. The temporary round code stays as the alternative to the camera. In development the link falls back to the stage page's own address.
- **Hosting costs nothing: Vercel Hobby for the pages, Render Free for the game server, and nothing stored.** Render keeps the referee exactly as it is; Cloudflare Durable Objects would be a stronger fit but needs a rewrite of the transport. Details and limits in [hosting.md](hosting.md).
- **A restart ends every match in progress without a winner.** Their clocks lived in the process; resuming after an unknown gap would not be fair. Phones that reconnect are told the match is over and can open a new room; screens go back to their QR.
- **The pages are on Vercel; the game server is a separate long-running process.** Vercel WebSocket connections end after a few minutes and can land on different instances, and the referee is one process with the round in memory and its own clocks. The pages find the server through `VITE_GAME_SERVER`; the production build on Vercel stops if it is missing.
- **Rooms replace the station key.** Each room has its own code and its own table; a screen watches a room by its code or by its own QR, and can't act on it, so there is nothing for a key to protect. A room nobody sits in or watches is forgotten after three minutes. One process holds up to 500 rooms, and one network address may open 40 in ten minutes (a fair's Wi-Fi shares an address). A screen's QR changes when it leaves a room, so an old photo of it never takes the screen from a group that is playing. `STATION_KEY` and `STAGE_LANG` are ignored if still set.
- **After a result, play again keeps the room.** Each phone chooses "jogar novamente" (same name, same seat when free, at the room's next table) or leaves. Screens keep the result until everyone has chosen, or `nextRoundDelay` after the result closes, then follow the next table. A screen watching the room's code keeps working across tables.
- **Room codes are five letters**, without I, L, O and U (no 1/0 confusion, fewer accidental words), and a short blocked-word list is checked.
- **What a phone keeps:** the credential in local storage, unconfirmed text and arrangements in session storage, all under one prefix that is wiped when the seat ends.

### ojos de confitero

- **Every phone shows the vitrine itself, upright, on the same clock as the screens.** Observing, the scene takes the page; answering, the three niches become the buttons; at the reveal the lit niche, the sweet from before and the verdict share the page with the scoreboard. (Before rooms, phones showed only the positions and names, so that a picture on the phone couldn't become a comparison with the stage. With the phone as the whole game, the covers do that job instead: they drop before the change and lift after it, on every device at the same instant.)
- **The vitrine takes the height the step leaves free,** measured from the page (titles wrap differently in each language). On 375 × 667 and 390 × 844 phones the three niches, the controls and the scoreboard fit without scrolling. On 320 × 568 the vitrine stops at 100 px wide, the page scrolls, and the confirm button stays docked at the bottom. After locking an answer it keeps at least 150 px, since nothing is left to tap.
- **What changed reaches devices only when the covers are down.** The referee keeps the change to itself until the observation ends, then sends it with the covers already closed. A device can't show the change early by mistake. From then on, someone reading the network traffic with developer tools could read the answer instead of spotting it: any device that draws the changed sweet has to hold it, as the stage did before. It is a known limit, accepted because the phone has to draw the scene. Approved derived variants (`kind: 'asset'`) are loaded when the change arrives, not during preparation.
- **Identical lids cover the three sweets before the start and during the change.** The change happens out of sight, halfway through the change phase, and every lid moves at the same moment, so the motion never points at the target. With reduced motion the lids appear and disappear without movement, on the same schedule.
- **Ramiro stays off the stage during the challenge.** Any figure close to one of the three positions could read as a hint. He appears in the intro and in the result.
- **The reveal lights the changed niche and shows the "antes" on its price tag;** next to each tag, the markers of who chose that position.
- **The vitrine is identical in all three positions.** Niches, lamps, stands, glass and covers are the same drawing, and the scenery around them never moves, so the room cannot carry a hint.
- **Development variants mirror the master.** Hiding a named layer was tried first: the paint passes have no fill underneath, so removing one leaves transparent holes in the illustration. Approved variants have to be produced as separate derived SVGs (`{ kind: 'asset', ref }` in the catalog); the mirror is never approved content.

### la bancada

- **Pieces are whole official sweets, five per assembly for four slots.** One piece belongs nowhere, and look-alike pairs (chocolate and clásico negro, santafesino and príncipe) carry the difficulty. This is development content until compositions are validated on phones.
- **Every surface shows the order during assembly,** from the same instant: the stage on its wall, each phone as a ticket clipped above the bench that enlarges on a tap. Before the start the ticket is blank. The phone's bench is the same proportional plate with empty slots and the tray in canonical order. The plate takes the height the page leaves (never under 240 px wide), and on phones up to 880 px tall the drawn wall strip and cabinet front give their height to it, so on a 390 × 844 phone the order, the bench, the receipt and the buttons fit on one screen; shorter phones scroll, as before. Undo sits beside "terminei". A placed piece leaves a marked gap in the tray, so nothing shifts while correcting.
- **Every change is sent as a draft.** If time runs out, the last arrangement the server received counts, even incomplete, as the spec says. "terminei" with empty slots asks once; a complete arrangement locks directly.
- **The snap is a short settle with no bounce.** The piece ends exactly in the slot; nothing is validated while dragging.
- **The composition area is the worktop itself, with one dish per slot.** On the stage it is the top of a kitchen island; on the phone it is the same worktop between a strip of wall and the cabinet, with the waiting pieces on a tray in front. An empty dish is the destination cue; the slot button remains the whole slot, and outlines only appear as feedback (held piece, slot under the finger, right, wrong). All scenery is provisional, listed in [art-direction.md](art-direction.md).
- **On the stage Ramiro stands beside the island**, never over a slot. The stage shows the full target anyway, so his presence carries no information.
- **At the reveal each attempt hangs as an order ticket** on a rail across the island front, with the player's marker, name and count; the island keeps showing the right composition. Each phone shows the same tickets, its own first, under the order.

### cartas de verbos culinários

- **The stage never shows what anyone typed,** not even after the flip. It shows who discovered the meaning; each phone shows its own guess. A wrong guess stays private.
- **Front cream, back guava, as in the spec's card example.** No ink outline: the card's thickness is a flat edge one tone darker than each face. The turn lifts the card, turns it and sets it down within `cardsFlip`; with reduced motion the faces swap at once.
- **No device receives the illustration or the meaning before the answer window closes.** Screens and phones load the image during the flip and show it, with who found the meaning, at the end of it. Each phone turns the same card on the same clock; a phone that arrives mid-turn joins the turn where it is. A missing image leaves the meaning and individual result readable.
- **Five regular draws from 32 illustrated verbs.** A shared deck supplies regular, tiebreak and replacement challenges without repeating an exposed verb. Each room defers up to five recently dealt verbs in its following match, so a group playing again meets new verbs first. All draws, including unused future cards, stay on the referee.
- **While typing, the card steps back** to its smallest size above the field, so the verb, the field and the buttons stay above the virtual keyboard; "done" on the keyboard confirms. Autocorrect and spell check are off: they would change Portuguese words on their own.

### result

#### one winner per completed competition · 4 December 2026

The highest regular total wins (`regular-score`). Only joint leaders play extras in the same game, against the same challenge and deadline. Ojos allows three extra observations, bancada one assembly, and cards two guesses. An assembly lasts 75 seconds and offers four scoring positions. The shorter one-point challenges allow more attempts. Scoring, accepted synonyms and the value of drafts at the deadline stay the same. Receipt time and order of confirmation have no competitive value.

Extra points accumulate separately. After each valid extra the referee keeps only those still level at the highest extra total among its contenders. A sole leader wins by `extra-score`. With two or three still tied at the limit, the referee draws once by `crypto.randomInt(count)`. If a complete regular competition has exhausted the eligible unused extra content, it draws immediately among the remaining joint leaders. The draw confers equal chances. Seat order only maps a random index to a person.

A result stores its ID, decision time, winner, method and both scores. A `final-draw` also records the ordered candidate seats, selected index and reason (`extra-limit-reached` or `extra-content-exhausted`). The same immutable in-memory record feeds the stage, phones and reconnects. It contains no token. This provides an internal decision trace. Independent verification against the referee itself would require a separate entropy commitment and reveal protocol.

**Termination.** At most three people enter. The candidate set can only shrink and every scored extra consumes one of the finite attempts. On exhaustion, an integer in the range of a validated, nonempty candidate list identifies exactly one winner. This guarantee assumes a functioning referee. An incomplete regular match, abandonment, expired pause, excessive interruptions or a failed replacement may cancel the competition. An invalid finalist set or failure of secure selection cancels with `resolution-failed`. A disrupted open challenge consumes no attempt and awards no points.

**Separate deployments.** An updated referee advertises `extraLimit` in game snapshots. An updated client shows the policy only when advertised and can display a legacy result, including a genuine old terminal tie. New results always include a winning seat and `technicalDraw: false` for older clients. An old client cannot explain a final draw, so update the frontend first, refresh the stage, and let existing rounds finish before switching the WebSocket referee. A server restart loses its in-memory sessions. There is no database migration.

**Handoff.** In Figma page 07, the three modality rules, state transitions, result entity, scoring and acceptance scenarios still describe the superseded terminal tie. Update those sections in the next design handoff. On the new clients the result snapshot reveals the reason, equal chances and winner together. No device runs a second reveal clock.


- **Every result closes itself after `resultHold`** (60 s) so borrowed phones are freed; anyone who chose "jogar novamente" is already at the room's next table. The winner's name is on the stage for the whole time, which is what the stand needs to hand anything over.
- **Ramiro never promises a prize.** His lines talk about the game and the curiosity; the result stage has no alfajor on a pedestal. Whatever the stand gives is the stand's call.

### visual system

- **Allo static fonts at their default optical size,** the same files the Figma text styles use. The variable font would change spacing at display sizes.
- **The stage is one scaled composition.** A unit tied to the viewport (`--u`) sizes everything, so the layout holds from 1366×768 to larger screens and the Figma type scale is exact at 1366 px.
- **Ramiro is decorative for assistive technology.** No instruction depends on him, as the spec requires.

### after the UX review (phase 1)

The [UX review](https://claude.ai/artifact/Rd58qoZ8QT9bwB55g4GeB8) found friction we had been normalizing; these are the changes that take hours.

- **The next round opens by itself** `nextRoundDelay` (8 s) after a round ends. The stage's "the next round opens in a moment" is true.
- **No receipt ids on players' screens.** "Position 2 registered" already says the answer arrived; the id was system noise.
- **The bancada hint is above the board**, where the confirm button can't cover it, and changes to "now tap the plate where it goes" once a sweet is picked: the tap alternative to dragging is visible.
- **The station key field is a password field** a password manager can fill and save, with a show/hide toggle. The key is stored on the device only after the server accepts it, and may arrive in the address fragment (`#key=`), never in the query string.
- **A complete round code goes on by itself** at `/play`; a short one says how long it should be.

### after the UX review (phase 2)

The changes that take days: one rule for answering and fewer waits before playing.

- **One rule for answering in every game:** what is marked when time runs out counts; "terminei" locks it early. Ojos sends each tap as a draft, the cards send the guess as it is typed (debounced), la bancada already did. A phone that reloads gets its marked answer back.
- **No readiness check, no gate to start.** See "differs from the spec": the vote opens when the table fills (or when two people tap "começar com 2") and the match starts after an 8 s intro.

### without an operator (phase 3)

Taken further, the review's direction leaves nobody to operate the game at all: the alfajor stays at the stand, outside the app. See "differs from the spec". What went away: the staff screen (`/ops`), stock and reservations, the check code and delivery, device handover and its swap codes, staff pairing and the team link, and the Postgres store that only existed for stock and deliveries. What came in: a lobby seat freed when its phone stays away, a pause that gives up after `abandonAfter` and says so on screen, and the stage's language chosen on the stage's own lobby.

### follow-up to the 1 December audit

- The first private draft receipt removes the ambiguity between an edit on glass and an answer on the referee. The same receipt path covers a changed position, a plate and a cleared guess. Visible receipt IDs, an extra submit step and extra time would each solve a different problem.
- Admission uses the regular content minimum already required to vote for a game. An empty catalog blocks admission. A partial catalog offers the eligible games. Event preparation also needs extra and reserve pools and the referenced artwork. Inspect both policies locally with `npm run check:content` and `npm run check:content -- --development`. Development assets require an explicit team decision before fair use.
- The original vote, competition and autonomous progression remain in force. For groups with mixed language abilities, options for review include retaining Portuguese with informed game choice, offering a separate discovery activity, or approving multilingual answer sets and a scoring policy. Interface locale alone cannot establish language ability. Equivalent access to spatial puzzles also needs trials with the visitors concerned.
- The drawing of Ramiro remains decorative. His optional words have a single static reading, with language tags for Spanish inserts. Pose, timing and text now depend on the public reveal or the private phone result.

### page-by-page review · 4 December 2026

Rules that came out of going through every screen, so the same weaknesses don't come back:

- **A link starts the line.** Text links (`textButton`) sit at the start, whatever the container; nothing in a column of left-aligned text is centered on its own.
- **The other way in sits under the main action.** Both entry screens end the same way: the main button, a hairline, a question and an outlined button ("sem código? … criar uma sala", "recebeu um link ou um código? … entrar com um código").
- **Controls take the color of what is behind them.** A disabled button is translucent ink, not a grey of its own; on the plum counter the actions are cream (the main one), cream outline and cream text.
- **Focus moved for screen readers draws no ring.** A heading that receives focus on a screen change is not a control.
- **The farewell is the whole scene when the screen is wide,** with the wordmark in the bay and the actions in a row on the counter; when tall, the phone header, the scene, then the counter. The copy and the counter share one left edge clear of Ramiro.
- **Each access card on the home page has its own drawing** (a phone opening a room, a ticket with a code, a notebook with the scene and the QR) on a disc of the card's lighter tint. Tablets show the three as equal columns, phones as one column.

### the show · December 2026

- **The home speaks four languages.** It starts in the browser's language, and a choice made there is kept for the entry screen.
- **The result reports a fact of the match, not only the score.** It is computed on each screen from public reveals; the referee's contract and the scoring did not change.
- **"árbitro", "fase regular" and similar terms left the interface.** The rules behind them are the same.
- **The rest of the direction,** its alternatives and its limits are in [the show](the-show.md).

### interaction states · 4 December 2026

Every control is a piece on the counter, and its states come from that one idea (references: the tactile "pop button" and neubrutalist hard-edge lift and press). No soft shadows, no scaling, no glow.

- **Hover rises on a drawn edge and the foot stays put.** The piece moves up by as much as its edge grows: the home cards, the ink main action (plum edge), the cream main action on the plum counter, the stage's watch button. Pieces lying flat (the outlined second action, the vote bands) get an edge of their own color or deeper tint as they rise.
- **A press lands.** 80 ms down to the edge, then a spring (`--ease-spring`) on release. The vote bands, which lie flat, sink 2 px and darken toward their edge.
- **Keyboard focus shows the rise without the tip,** plus the ink ring. Hover exists only where a pointer can hover (`hover: hover`), so a tap never leaves a raised piece behind.
- **A link's underline is its edge:** hover thickens it toward the word, a press thins it back. The stage languages draw their underline in faintly on hover, so no word changes width and moves its neighbours.
- **The language greeting swells in the type itself:** hover takes it part of the way from Light to Black, a press all the way.
- **In the games the object answers:** an ojos niche shows a thin cream line on its glass (a sketch of the ink line of the choice); a sweet in the bancada tray lifts out of its place and the hand turns to grab; with a sweet in hand the slot under the pointer draws the solid line it will get; the order ticket swings on its clip and a press pulls it down.
- **Disabled is translucent and still:** no rise, no press, a not-allowed cursor.
- **Reduced motion keeps the colour and drops the movement:** nothing rises, tips or swings; a press still shows, as the surface turning toward its edge color.

## open

- Approved derived variants for ojos: at least six regular challenges, extras and reserves, with legibility tested at the stand's real distance.
- Two validated bancada compositions plus extras, tested on 320 to 390 px phones.
- Review Portuguese meanings and accepted whole-answer variants for all 32 illustrated verbs. For event readiness approve enough distinct entries for the regular hand, two extra cards and two replacements.
- Real durations for every parameter in `TIMINGS`, measured with visitors.
- Whether to remove `STATION_KEY` from `render.yaml` and the Render service (ignored since rooms; left untouched so no production setting changed).
- Bandwidth with open rooms: Render Free allows 5 GB a month; watch it if the game is shared beyond the fair (see `hosting.md`).
- Whether the project is non-commercial in the sense of Vercel's Hobby terms (see `docs/hosting.md`).
- The stand's connection for the notebook (Wi-Fi or hotspot); the phones use their own data or any network.
- iOS Safari and Android Chrome on real devices, joining by QR on the final domain.
- The team's review of Ramiro's lines, and a native review of the French ones.

## languages and Ramiro's voice

- **Each phone and each screen chooses its own language.** A screen chooses on its QR and lobby screens; nothing it chooses reaches another device. See [languages.md](languages.md).
- **The cards rule is unchanged:** Spanish verbs, Portuguese guesses, checked against the approved Portuguese answers. Every language now says so explicitly. Accepting other answer languages needs approved keys per language, normalization per language and a fairness decision; the requirements are in [languages.md](languages.md).
- **Ramiro speaks in short optional lines tied to real states,** kept apart from functional text. Silent during the challenge and during technical problems; never mocking a miss. French lines need native review.
- **Ramiro also speaks on his own, sparingly, and remembers.** Each device keeps what he said (never names, answers or scores) so he doesn't repeat a story within hours, tells sagas in chapters and calls back only to what that device heard. He waits for people: never while someone types or plays, never over a deadline, and the phones stay quiet when a big screen is watching. Details in [ramiro.md](ramiro.md).
- **One Ramiro per scene.** On the home the poster's Ramiro is the welcome pose (`convite-recepcao-aberta`, the same drawing) placed exactly where the poster had him, alive like every other Ramiro, and his bubble hangs from him; no second, smaller figure is added. The scene behind him is `landing-cena.svg`, the poster with his paths taken out and the wall rebuilt where he stood. The branch `codex/ramiro-presenca-espontanea` did add a second figure, overlapping the illustration, and is not integrated. On an upright screen the same scene is a block of its own between the invitation and the access cards, so his face, both hands and the cover on the counter are always whole.
- **Information that belongs to the place is drawn into it:** in la bancada the counts and the scoring rule are an order ticket clipped to the kitchen wall, and the attempts hang as order tickets at the reveal. Timers, phase labels and the participant rail stay stable interface. On phones the rail is a compact scoreboard under the scene (who is still playing, who has answered, the points after each reveal), so a phone follows the collective result without a screen. With three seats each column gives the name its whole first line and shows the state as a dot (filled when answered, dashed when away; the words stay for screen readers), the points as "+1" or "+0", and the score.
