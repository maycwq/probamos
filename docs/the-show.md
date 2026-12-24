# the show · one direction for every screen

December 2026. **Status: implemented on the branch `claude/gifted-albattani-t4h6a2`, proposed, not published.** The official brand masters in Figma are untouched; anything here that would change them waits for approval. The visual summary, with the directions compared, before and after, and studies outside the product, is the Figma page [proposta · a função](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=865-1807).

The name of the product is an invitation: ¿probamos?, shall we taste? This page records the idea that now carries that invitation through the whole evening, why it was chosen, and how to make the next piece. How the drawings are built stays in [art direction](art-direction.md), movement in [motion](motion.md), Ramiro's writing in [ramiro](ramiro.md).

## The idea

**The pastry shop puts on a show, and its awning is the curtain.** Guests arrive at the shop (lobby), look at three windows (vote), the chosen window becomes the poster of tonight's act (ready), the cloth falls and rises on the act (match), and falls again on the winner (result). Nothing new was invented to say it: the awning, the counter, the covers and the cards were already in the masters. What changed is that they now have a job.

It is a structure, not a theme. A screen that doesn't open, present, play or close an act doesn't need a curtain or a poster.

## What was found

Observed on 222 captures of complete local matches at the starting point (55320ca), before any change:

| Moment | Observation |
| --- | --- |
| reception, farewell, desktop home, ojos | strong: a place, a host, one dominant object |
| vote, on every screen | three equal cards with an emblem; the games were described, not shown |
| ready | a title, a list and a clock on a flat color |
| cards, guess | an empty room around a small card, the question written twice |
| la bancada | the island was drawn far away; the sweets, which are the task, were small |
| result | the reason read as an administrative note ("fase regular", "árbitro") |
| between screens | nothing: each phase replaced the other |
| phone | Ramiro at 40 to 56 px, his face illegible; on the home the access cards covered it |
| home | Portuguese only, while the next page already spoke four languages |

These are design judgements over real captures, not findings from people playing.

## The three directions compared

| Direction | What it proposed | Why it was or wasn't chosen |
| --- | --- | --- |
| **the show** | the shop opens a performance; awning as curtain, one poster per game | **chosen.** Gives order to the whole evening, explains transitions, and gives Ramiro an occupation (barker, host, stagehand) |
| the poster | giant Allo and one cropped sweet per screen | too close to a campaign: striking once, silent about play. Its scale of type survives in the act posters |
| the cover | every screen covers and uncovers something | a good gesture and a weak structure; dark and generic on its own. Survives where the name asks for it: the cover on the home |

## The system

### 1. The cloth
`src/stage/Curtain.tsx`. The cloth falls (400 ms), the scene is swapped behind it (90 ms), it rises (640 ms). It hangs only on the hinges of the evening: vote, ready, match, result, next table. **Never between rounds**, where people are looking at something that matters. It takes the color of the game once there is one, on the stage and on every phone, so the shop closes everywhere at once. It never blocks a tap and is absent with reduced motion.

The referee's clock doesn't wait for it: about a second of the vote and of the 8-second introduction passes behind the cloth. No challenge does, because the countdown to a shared start comes after.

### 2. The window
`src/art/scene/GameWindow.tsx`. Each game's rule played in miniature: covers come down and one sweet is different; sweets land in their places; a card turns to another verb. The windows show **the rule, never content of the match**: a meaning is never drawn. On the phone only the chosen window moves.

### 3. The poster of the act
`src/stage/Ready.tsx`. One wall, one prop and one giant name per game, with Ramiro behind the counter. The rules live on the counter because that is where they are read.

### 4. The marks ¿ ?
The two marks of the signature frame what isn't known yet: the verb on the card, the cover on the counter. When there is an answer they are gone. They are never used as decoration, and never overlap the word between them.

### 5. The moment
`src/i18n/moment.ts`. One sentence of the result says what happened in this match: "só Maria sabia: sofreír é refogar." It comes from what everybody already saw at the reveals, prefers something a person who didn't win managed alone, never grades anyone, and stays silent if this screen missed a round or nothing stood out.

### 6. The cover on the home
`src/art/scene/TastingCloche.tsx`. The question is answered by touching it: a cover, one of the twelve sweets, its name, its country and a remark of Ramiro's (`src/i18n/tasting.ts`). It keeps no score and opens nothing else.

## Ramiro's occupations

| Moment | What he does | What he can't do |
| --- | --- | --- |
| vote | barker at the door; one line when it opens and one when a vote is missing | recommend a game, read the votes |
| act poster | leans on the counter behind the prop | say anything about the coming challenge |
| cards, guess | watches, silent, from behind the counter | react to who has answered |
| cards, reveal | reacts to the table: everyone, some, no one | single out who missed |
| phone | stands behind a strip of his counter, large enough to read his face; quiet when a big screen watches | cover a control |

## Making the next piece

- **A new game** needs a window (its rule in one loop of 7 to 9 s, readable in the first frame), a poster (one wall, one prop, one name), a color from the palette not used by another game, a moment sentence in four languages, and a room of its own.
- **A new screen** first answers which act it belongs to. If none, it is a page of the shop, without a curtain.
- **A new prop** has the light at the upper left, a solid shade to the right and no outline. In ojos and la bancada it never contains a sweet: a sweet there is always information.
- **Outside the product**, the same three parts make a poster or a sticker: a flat wall, one object at large scale, and one line in Allo. The wordmark keeps its own clear space and is never redrawn.

## Audio: not now

The game is played in a noisy fair, in a living room, or by people in different places, on phones that are usually muted. Sound could not carry information without excluding someone, and as decoration it would fight the conversation, which is what the product is for. **Decision: no audio in this version.** The one place worth prototyping is the cloth and the reveal on the big screen, off by default; it needs real recordings and an authorized budget.

## What was and wasn't verified

- **Verified** with local rooms over real WebSockets: full matches of the three games with the browser rehearsal and visual inspection at 320 × 568, 375 × 667, 390 × 844, 1024 × 768, 1366 × 768 and 1920 × 1080; axe (WCAG 2.2 A and AA rules) on every phase of la bancada and cartas, stage and phones, with reduced motion.
- **Known in the rehearsal**: in a slow container the 3.2 s reveal is shorter than the checks; the starting commit fails there in the same way. `REHEARSAL_HOLD=4800` gives it room, `REHEARSAL_CHROME` points to a browser and `REHEARSAL_GAMES` splits it by game.
- **Hypotheses**: that the windows teach a game faster than text, that the moment makes people talk and ask for another match, that the cover invites a touch. None was tested with people.
- **Pending**: native review of the French; a projector, real phones and a touch keyboard; the eight official Ramiro performances still outside the product (each needs its rig built and reviewed, not only its file).
