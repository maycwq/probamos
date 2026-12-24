# languages

¿probamos? speaks four languages: **español**, **português**, **english** and **français**. Functional text (instructions, controls, errors, scores) is plain and complete in the chosen language. Languages mix only in Ramiro's voice: portunhol in Portuguese, Spanglish in English, fragnol in French, and in Spanish the reverse, a Spaniard who brings back Portuguese words from Brazil.

## who chooses what

| surface | language | who sets it | when it can change |
| --- | --- | --- | --- |
| phone | each person's own | the person, on the home page or the entry screen (four greetings: Olá · Hola · Hello · Salut); the browser's language is the default | on the entry and end screens. It never changes anyone else's screen. It is wiped with the rest of the phone's data when the seat ends, so a borrowed phone starts fresh for the next person |
| screen (`/stage`, any number per room) | each screen's own | on the screen itself: the selector sits on its QR screen and at the bottom of the room's lobby; the browser's language is the default, and the choice is kept on that device | between matches, where the selector is shown. It never changes any phone or any other screen watching the same room, so two screens can show one match in two languages |

The server never sends text to phones or screens: it sends state, and rejections carry a code that each device words in its own language. `STAGE_LANG`, which once set the single stage's language at boot, is ignored.

## Ramiro's voice

Event lines live in `src/i18n/ramiro-voice.ts` and his own asides in `src/i18n/ramiro-talk.ts`, apart from the functional copy (`src/i18n/ui.ts`), as the verbal identity's editorial contract asks ("comando funcional, fala narrativa opcional e palavra estudada devem ter campos diferentes").

- A welcome and introduction set the scene. The referee’s reveal opens the public reaction. In ojos he can name the sweet only after the change is public. In bancada he distinguishes a complete assembly from a partial one. Each known card has an action-specific line that waits for the flip to finish. A new verb uses a general kitchen line until an editor writes its performance.
- Screens use the group outcome; so does a phone that is not playing (outside a tiebreak). A phone can react to its own locked answer, partial plate or empty attempt. Waiting for assets, solving the challenge and recovering from outages have no patter. The same session and challenge select the same line after a redraw. Consecutive rounds rotate through alternatives for the same cue.
- Voices were written for the performance in each locale. For a complete plate the French chef can declare « Les douceurs sont en place. Vite, un cadre ! Cette table entre au musée. » For a card victory the English chef proposes a toast and produces the butter. The Spanish chef addresses the group with *pasad* or *habéis*. Keep the art and the locally intelligible punchline together in review.
- He never carries an instruction and never mocks a miss. A miss gets the smallest line, after the result is already on screen.
- Spanish inserts are marked `*like this*` and Portuguese inserts in a Spanish line `~like this~`: both are set in Allo Black, rounder, in rose, and tagged `lang="es-ES"` or `lang="pt-BR"` for screen readers. A `|` is a beat: the rest of the line appears a moment later.
- How he decides when to speak on his own, what he remembers and how he avoids repeating himself is in [ramiro.md](ramiro.md).
- How Spanish enters his lines in Portuguese, English and French is set out below, and every line is audited in the [editorial matrix](ramiro-editorial-matrix.md).
- The verbal identity page covers es-ES, pt-BR and English. French follows the same rules (*fragnol*) and **needs review by a native speaker** before the fair, as any new locale would. That review has not happened: French lines are a proposed adaptation.

## Ramiro's Spanish

Ramiro is a Spanish pastry chef who speaks the visitor's language. Spanish is where he comes from, not a costume: it surfaces when he reacts, the way a bilingual person's first language slips out under emotion. In a Spanish session there is nothing to switch to; he simply speaks Spanish, in a Spain register (*vosotros*, *pasad*).

### transcreation, not translation

Each language's line is written for the same moment and the same intention, not translated from another. A joke that only works in Portuguese is replaced by one that works in English. What must survive is the cue's function (welcome, verdict, wait, victory, goodbye), its intensity and its length, and the facts the moment allows: no line names something the screen has not shown yet. No line is generated at runtime; all are authored in `src/i18n/ramiro-voice.ts` (event lines), `src/i18n/ramiro-talk.ts` (his own bits) and `src/i18n/ramiro.ts`, and the referee's card lines in `server/content/card-lines.ts`.

### when he switches, and why

| type | what it is | examples | use |
| --- | --- | --- | --- |
| 0 | no Spanish | most lines | the default. Most lines need none. |
| 1 | a brief escape: an exclamation, a formula, a verdict | *¡anda!* (surprise), *¡lo has visto!* (admiration), *impecable* (verdict), *con permiso* (formula), *qué rabia* (comic frustration), *qué gusto* (pleasure) | when the moment has a feeling to carry. One per line at most. |
| 2 | a thought in Spanish: he talks to himself | *déjalo, Ramiro.* | rare. It shows the character, not the game. |

Rules that came out of the December audit:

- **Never gloss the switch.** “*impecable*. impecável.” says the same thing twice and turns a reaction into a lesson. The situation and the rest of the line carry the meaning: “*impecable*. minha régua está emocionada. eu também.”
- **No stock exclamations.** *ay*, *caramba* or a bare *sí* read as caricature. Use an expression that means something at that moment.
- **Whole expressions.** *¡eso es!*, not *eso* followed by its translation; *con permiso*, not *permiso*.
- **Only Spanish is Spanish.** *bravo* belongs to Portuguese, English and French too; *maestro* is as much Italian. Leave them unmarked, or choose a Spanish expression.
- **Density.** Each switch appears in one line of its language, and a line has at most one. Spanish is a reaction, not a quota: no test counts Spanish words, and none should.
- **Stage and phone together.** A stage reveal and a phone verdict can show at the same moment. They must not open alike or share a punchline.
- **Address.** A phone line speaks to one person (*você*, *you*, *tu*); the stage and the farewells speak to the table (*vocês*, *you*, *vous*). In French, participles that would agree with the reader's gender are avoided.

Before adding Spanish to a line, ask: why would he switch at this moment? Does it add an intention or only colour? Is the line still clear? Is there a repeat nearby? Would the same intention work better without it? Does it read naturally aloud? Does it fit the time the event gives it? Does it get in the way of functional information? If the Spanish adds nothing, take it out.

Good and bad, from the audit:

| | line | why |
| --- | --- | --- |
| bad | “*impecable*. impeccable. my ruler is quietly overcome.” | the switch is translated at once |
| good | “every plate exactly where I’d have put it. *qué rabia*, I was hoping to fix something.” | the Spanish is his frustration, and the joke is his perfectionism |
| bad | “caught in the act. *caramba*, even my crumbs need an alibi.” | stock exclamation |
| good | “todo mundo acertou? *¡anda!* lá se vai a explicação que eu tinha ensaiado.” | surprise at a unanimous table, and a reason for it |
| bad | “*¡bravo!* o avental exige discurso.” | *bravo* is Portuguese too |
| good | “I almost straightened that plate. *déjalo, Ramiro.* I’m only watching.” | a thought in Spanish, said to every waiting phone whatever its plate |

### technical conventions

- `*…*` marks Ramiro switching to Spanish, `~…~` Portuguese in a Spanish line. Both are set in Allo Black, rounder, in rose. A `|` is a beat.
- `_…_` marks a Spanish name or the word being studied: a sweet's name (`_{sweet}_`), *probar*, *ojos de confitero*. It is mentioned, not spoken in character, so it is Black in the line's ink, without the voice's colour.
- Both are tagged `lang="es-ES"`. The bubble carries one visually hidden static reading in the session language (`pt-BR`, `es-ES`, `en`, `fr`) with the Spanish parts tagged, so a screen reader can switch voice; the animated words are hidden from assistive technology. This markup has been checked in tests and in the browser; it has not been tried with a real screen reader.
- A word and the punctuation touching it break as one unit, so a comma never starts a line after a Spanish term.
- Spanish lines carry no `*`. Every interpolated sweet is wrapped as a name. Tests check that delimiters are balanced and never reach the screen (`server/test/ramiro.test.ts`).
- The illustrated lemma on the cards is tagged `lang="es"`; aligning it with `es-ES` is left for the next change to the card interface.

## the cards game

The verbs stay in Spanish in every language. **The current rule does not change: guesses are written in Portuguese and checked against the approved Portuguese answers.** What changed is that the rule is now said explicitly to anyone reading another language: on the vote card, before the match, under the answer field and on the reveal, where the meaning is labeled "in Portuguese".

### what allowing other answer languages would take (not implemented)

Accepting answers in the player's language changes the competition, so it needs a decision and content first:

1. **Approved answer keys per language.** Each card needs, for every accepted language, a canonical meaning (shown at the reveal) and a list of approved synonyms, with the same homologation status the Portuguese keys have today. Proposed shape, next to `canonicalPt` / `acceptedPt` in `server/content/cards.ts`:

   ```ts
   answers: {
     pt: { canonical: 'amassar', accepted: ['amassar', 'sovar', 'sovar a massa'], status: 'approved' },
     en: { canonical: 'to knead', accepted: ['knead', 'to knead'], status: 'development' },
     fr: { canonical: 'pétrir', accepted: ['pétrir'], status: 'development' },
   }
   ```

   A language whose key is not approved for a card cannot be offered for that card.
2. **Normalization per language.** `normalizeGuess` folds accents and case for Portuguese. English needs the optional "to", French needs elision and articles ("l'", "la", "le") handled the same way, and each language needs its own tests.
3. **A fairness decision.** Players in one round would answer in different languages, and languages are not equally close to Spanish: many verbs are near cognates in Portuguese and French (*cortar*, *mezclar*/mélanger) but not in English. Options:
   - keep one answer language per round, chosen with the stage language (fair inside the round);
   - or allow each person's language and accept the difference, saying so.
4. **Spanish speakers.** For someone who chose *español*, the verb is in their own language and the game stops being a guess. Either the cards game is not offered to rounds with a Spanish phone, or that player answers in another language they choose, or the round is marked as not competitive.
5. **The reveal.** The stage shows the meaning in the stage language when an approved key exists, and in Portuguese otherwise, labeled.

Until these are decided and the keys approved, the game stays Portuguese-only and says so.
