# product decisions

Decisions taken during implementation that complement the Figma file. The functional spec (`07 · game experience`) and the identity pages stay the main source; this file covers what they leave open, and says plainly where the implementation differs from them.

When an open point is decided, move it to the decided list. When a decision changes, edit it here instead of keeping the old version.

## differs from the spec

- **The prize unit is reserved when the group closes, not when the first challenge starts.** The spec says the server reserves "ao iniciar a disputa" and also that a no-prize round must be announced before the vote. Reserving at the lock is the only moment that guarantees what the group was told before voting still holds at the start. If the group goes back to the lobby, is cancelled, ends in a technical draw or the prize is declined or not collected, the unit is released.
- **A visitor who confirms "desistir" on the phone cancels the match at once.** The spec has the operator cancel when someone abandons. The phone asks for confirmation and states the consequence (no winner, no prize for anyone), so an explicit declaration ends the match the same way the operator would. Someone who just walks away is still a disconnection, handled by pause and the operator.
- **A preparation that times out pauses without using a replacement.** No clock had started, so nothing was unfair yet; resuming retries the same challenge. Only invalidated challenges count toward the two replacements.
- **There is no readiness check.** After the vote the stage and the phones explain the chosen game for `introHold` (8 s) and the match starts by itself. The spec asks everyone to confirm they are ready; in practice that was one more wait in a 3-minute round, and anyone who doesn't want to play can still leave from the phone.
- **What a phone has marked counts when time runs out, in all three games.** The spec says so for la bancada; ojos and the cards now work the same way. "terminei" is optional: it locks the answer and lets the stage move on before the deadline.
- **The table can start a round without the staff.** With three seats taken the vote opens by itself; with two, any phone can tap "começar com 2". The staff turns this off on `/ops` ("a mesa começa sozinha") and then only "fechar grupo e abrir votação" starts a round, as in the spec.

## decided

### session and fairness

- **"Lost the effective window" means offline longer than `disconnectGrace`** while a challenge is open and the person still had something to do. A reload or a screen lock shorter than that changes nothing. Someone who had already locked an answer with "terminei" can drop without invalidating the challenge; someone with only a marked answer could still change it, so they count as still playing.
- **The stage counts as a participant for fairness.** If it drops during an open challenge for longer than the grace period, everyone pauses and the challenge is replaced: in ojos and bancada the stage is what people look at.
- **Pauses caused by connections resume by themselves** once everyone in play and the stage are back, after `resumeDelay`. A pause started by the staff waits for the staff.
- **After a pause during the vote or the intro, the window starts over** with its full duration. Votes already given are kept.
- **Games without enough approved content are shown as "em preparação" and cannot be voted.** In production that is all three until content is approved, unless `ALLOW_DEVELOPMENT_CONTENT=1`.
- **The `rev` a command carries is informational.** Validity is decided by session, seat, challenge id, phase and deadline; another player's answer bumping the revision must not reject yours.
- **Command ids are random per command and reused on resend.** A phone that reloads gets new ids; the server caches replies per participant, so a resend after a reconnect returns the first reply.

### entry and identity

- **Markers:** A is a guava circle, B a butter square, C a lilac triangle, each with an ink outline, the letter, and a cream rim outside it. The spec asks for letter + shape + color and never color alone but doesn't draw them. The rim keeps a marker visibly filled on a surface of its own color (A on the guava lobby, B on the butter cards table).
- **Each phone's identity bar takes its marker color.** The same letter, shape, color and nickname appear on the stage and on the phone.
- **Nickname filter:** a short list of obvious offensive words in Portuguese, Spanish and English, compared without accents or spacing. It catches the obvious; the staff still watches the stage.
- **Phones join through one canonical address, https://www.probamos.fun (`PUBLIC_URL` in `.env.production`), never through the notebook's.** The game server builds one join link from that address and the round's code; the QR code, the address printed on stage and the typed code all lead to it, so they can't disagree. The www form is the canonical one because `probamos.fun` redirects to it, and a QR should not cost a phone an extra hop. Production refuses to start without it, or with `http`, `localhost` or a private network address. The temporary round code stays as the alternative to the camera. In development the link falls back to the stage page's own address.
- **Hosting costs nothing: Vercel Hobby for the pages, Render Free for the game server, Neon Free for the data.** Render + Neon keeps the referee exactly as it is; Cloudflare Durable Objects would be a stronger fit but needs a rewrite of transport and storage. Details and limits in [hosting.md](hosting.md).
- **A delivery is confirmed to the staff only once the database has it.** Stock, reservations, deliveries and rounds are written behind the referee to Postgres; staff replies wait for the write. If it doesn't land in 8 s the staff is told to hold the prize, a red band stays on the staff screen while the database is unreachable, and confirming again is safe.
- **A restart ends the round in progress without a winner.** Its clocks lived in the process; resuming after an unknown gap would not be fair. The round is recorded as interrupted, its unit goes back to stock, and phones that reconnect are told why. The stage opens a new round by itself.
- **The pages are on Vercel; the game server is a separate long-running process.** Vercel WebSocket connections end after a few minutes and can land on different instances, and the referee is one process with the round in memory and its own clocks. The pages find the server through `VITE_GAME_SERVER`; the production build on Vercel stops if it is missing.
- **The station key protects `/stage` and `/ops`.** Without it a visitor's phone could pose as the stage or the staff. In development the key is `dev`.
- **The team gets in with one link, with nothing to type.** `www.probamos.fun/equipe#…` opens the staff screen on a phone and the stage on a notebook, so nobody chooses; it can be sent to the team's group chat ahead of time, or read as a QR on the screen of someone already in. Each device that opens it gets a credential of its own (the server keeps only a hash) and is listed on `/ops` as "celular 1", "notebook 1"…, removable one by one; removing one closes its screen at once. The link never expires, because an expired link with the organizer away would lock the team out on the day; if it leaks, "trocar link" stops it and keeps everyone already in. Its code is derived from the station key and a counter, so no new secret is stored, and a new station key also makes a new link. The station key still works. This replaces the two-minute single-use pairing QR of phase 2: one way in instead of two.
- **Round codes are five letters, swap codes eight digits.** Letters exclude I, L, O and U (no 1/0 confusion, fewer accidental words) and a short blocked-word list is checked; digits can't be mistaken for a round code, so both are typed in the same field. A phone that types five wrong swap codes is refused for the rest of its connection.
- **Device handover** uses a single-use code shown on `/ops` as a QR, valid for two minutes, and only while the match is paused. The old phone is told its seat moved and keeps nothing.
- **What a phone keeps:** the credential in local storage, unconfirmed text and arrangements in session storage, all under one prefix that is wiped when the seat ends.

### ojos de confitero

- **Phones never show the sweets.** With a picture of the original in hand, observing the stage would become a comparison. The phone offers positions 1, 2 and 3 in the stage's order, with each sweet's name.
- **Identical lids cover the three sweets before the start and during the change.** The change happens out of sight, halfway through the change phase, and every lid moves at the same moment, so the motion never points at the target. With reduced motion the lids appear and disappear without movement, on the same schedule.
- **Ramiro stays off the stage during the challenge.** Any figure close to one of the three positions could read as a hint. He appears in the intro and in the result.
- **The reveal lights the changed niche and shows the "antes" on its price tag;** next to each tag, the markers of who chose that position.
- **The vitrine is identical in all three positions.** Niches, lamps, stands, glass and covers are the same drawing, and the scenery around them never moves, so the room cannot carry a hint.
- **Development variants mirror the master.** Hiding a named layer was tried first: the paint passes have no fill underneath, so removing one leaves transparent holes in the illustration. Approved variants have to be produced as separate derived SVGs (`{ kind: 'asset', ref }` in the catalog); the mirror is never approved content.

### la bancada

- **Pieces are whole official sweets, five per assembly for four slots.** One piece belongs nowhere, and look-alike pairs (chocolate and clásico negro, santafesino and príncipe) carry the difficulty. This is development content until compositions are validated on phones.
- **The stage shows the target composition during assembly;** the phone shows the same proportional plate with empty slots and the tray in canonical order. A placed piece leaves a marked gap in the tray, so nothing shifts while correcting.
- **Every change is sent as a draft.** If time runs out, the last arrangement the server received counts, even incomplete, as the spec says. "terminei" with empty slots asks once; a complete arrangement locks directly.
- **The snap is a short settle with no bounce.** The piece ends exactly in the slot; nothing is validated while dragging.
- **The composition area is the worktop itself, with one dish per slot.** On the stage it is the top of a kitchen island; on the phone it is the same worktop between a strip of wall and the cabinet, with the waiting pieces on a tray in front. An empty dish is the destination cue; the slot button remains the whole slot, and outlines only appear as feedback (held piece, slot under the finger, right, wrong). All scenery is provisional, listed in [art-direction.md](art-direction.md).
- **On the stage Ramiro stands beside the island**, never over a slot. The stage shows the full target anyway, so his presence carries no information.
- **At the reveal each attempt hangs as an order ticket** on a rail across the island front, with the player's marker, name and count; the island keeps showing the right composition.

### cartas de verbos culinários

- **The stage never shows what anyone typed,** not even after the flip. It shows who discovered the meaning; each phone shows its own guess. A wrong guess stays private.
- **Front cream, back guava, as in the spec's card example.** No ink outline: the card's thickness is a flat edge one tone darker than each face. The turn lifts the card, turns it and sets it down within `cardsFlip`; with reduced motion the faces swap at once.
- **The back of the card only exists after the window closes,** so the flip cannot show it early. The illustration area says "em produção" until a real illustration exists. Once a card has an approved illustration, the stage receives its reference during preparation and decodes it before ACKing; phones never receive it before the flip.
- **The guess field and the confirm button sit in the upper half of the phone** so the virtual keyboard never covers them. Autocorrect and spell check are off: they would change Portuguese words on their own.

### result and prize

- **The winner's phone shows a four-character check code** that also appears on `/ops`. The staff checks it on the device, not on a screenshot.
- **A result without a prize closes itself after `resultHold`** so borrowed phones are freed; the staff can open the next round sooner. An award waits for the staff with no automatic expiry, as the spec asks.
- **Declining a prize asks for a short reason** from a fixed list (already received one today, event policy, other). The result stays, the unit goes back, nobody else gets it.
- **Pending awards survive a server restart.** Their reservation is kept and `/ops` lists them so the staff can deliver or close them by hand.

### visual system

- **Allo static fonts at their default optical size,** the same files the Figma text styles use. The variable font would change spacing at display sizes.
- **The stage is one scaled composition.** A unit tied to the viewport (`--u`) sizes everything, so the layout holds from 1366×768 to larger screens and the Figma type scale is exact at 1366 px.
- **Ramiro is decorative for assistive technology.** No instruction depends on him, as the spec requires.
- **The QR can be pointed at another origin** with `?origin=` on the stage, for setups where the notebook opens the app through `localhost`.

### after the UX review (phase 1)

The [UX review](https://claude.ai/artifact/Rd58qoZ8QT9bwB55g4GeB8) found friction we had been normalizing; these are the changes that take hours.

- **The next round opens by itself** `nextRoundDelay` (8 s) after a round ends: delivered, closed without a prize, not collected or cancelled. The stage's "the next round opens in a moment" is now true, and the staff only acts on exceptions. Opening it earlier from `/ops` still works and never opens two.
- **The check code is no longer on the public stage.** Only the winner's phone and `/ops` show it. On the phone it sits beside a running clock, so the staff checks a live screen: a screenshot or a photo of another phone shows a frozen time.
- **Removing someone waits 5 s with an undo**, and the seat stays theirs until then; closing the group waits for it. "Not collected" asks first with buttons that say what happens ("Encerrar sem entregar" / "Voltar"), and sits apart from "alfajor entregue". Cancelling a round asks with "Cancelar rodada" / "Continuar rodada" and says whether a prize goes back to stock.
- **No receipt ids on players' screens.** "Position 2 registered" already says the answer arrived; the id was system noise.
- **The bancada hint is above the board**, where the confirm button can't cover it, and changes to "now tap the plate where it goes" once a sweet is picked: the tap alternative to dragging is visible.
- **The station key field is a password field** a password manager can fill and save, with a show/hide toggle. The key is stored on the device only after the server accepts it, and may arrive in the address fragment (`#key=`), never in the query string.
- **A device-swap code is typed in the same field as a round code** at `/play` (8 digits against 5 letters), and the staff screen says "open www.probamos.fun/play and type the code" instead of a path. A complete code goes on by itself; a short one says how long it should be.

### after the UX review (phase 2)

The changes that take days: one rule for answering, fewer waits before playing, and getting the staff's devices in without the key.

- **One rule for answering in every game:** what is marked when time runs out counts; "terminei" locks it early. Ojos sends each tap as a draft, the cards send the guess as it is typed (debounced), la bancada already did. A phone that reloads gets its marked answer back.
- **No readiness check, no staff gate to start.** See "differs from the spec": the vote opens when the table fills (or when two people tap "começar com 2") and the match starts after an 8 s intro. The staff can turn self-start off for a supervised setup.
- **The team comes in through one link** (phones and the stage notebook), and devices can be removed one by one; see "entry and identity".
- **Stock is adjusted with −1 and +1** for the common case of one alfajor in or out, with "contei na barraca" for a full recount. The count field says when it holds a number that hasn't been saved.
- **Switches on `/ops` move when tapped** and go back if the server refuses, instead of waiting a round trip.

## open

- Approved derived variants for ojos: at least six regular challenges, extras and reserves, with legibility tested at the stand's real distance.
- Two validated bancada compositions plus extras, tested on 320 to 390 px phones.
- Verb selection, Portuguese meanings and synonyms, and action illustrations for every card; at least five regular cards, three extras and reserves.
- Real durations for every parameter in `TIMINGS`, measured with visitors.
- Initial stock, who confirms deliveries, and whether there is a one-prize-per-person policy.
- Creating the Neon and Render services with the team's accounts, and the first deploy of both parts (`docs/hosting.md`).
- Whether the project is non-commercial in the sense of Vercel's Hobby terms (see `docs/hosting.md`).
- The stand's connection for the notebook (Wi-Fi or hotspot); the phones use their own data or any network.
- iOS Safari and Android Chrome on real devices, joining by QR on the final domain.
- The team's review of Ramiro's lines, and a native review of the French ones.

## languages and Ramiro's voice

- **Each phone chooses its language; the stage has one language per round.** The team sets it between rounds; the server refuses a change during a match. See [languages.md](languages.md).
- **The cards rule is unchanged:** Spanish verbs, Portuguese guesses, checked against the approved Portuguese answers. Every language now says so explicitly. Accepting other answer languages needs approved keys per language, normalization per language and a fairness decision; the requirements are in [languages.md](languages.md).
- **Ramiro speaks in short optional lines tied to real states,** kept apart from functional text. Silent during the challenge and during technical problems; never mocking a miss. French lines need native review.
- **Information that belongs to the place is drawn into it:** in la bancada the counts and the scoring rule are an order ticket clipped to the kitchen wall, and the attempts hang as order tickets at the reveal. Timers, phase labels and the participant rail stay stable interface.
