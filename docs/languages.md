# languages

¿probamos? speaks four languages: **español**, **português**, **english** and **français**. Functional text (instructions, controls, errors, scores) is plain and complete in the chosen language. Languages mix only in Ramiro's voice: portunhol in Portuguese, Spanglish in English, fragnol in French, and in Spanish the reverse, a Spaniard who brings back Portuguese words from Brazil.

## who chooses what

| surface | language | who sets it | when it can change |
| --- | --- | --- | --- |
| phone | each person's own | the person, on the entry screen (four greetings: Olá · Hola · Hello · Salut); the browser's language is the default | on the entry and end screens. It never changes anyone else's screen. It is wiped with the rest of the phone's data when the seat ends, so a borrowed phone starts fresh for the next person |
| screen (`/stage`, any number per room) | each screen's own | on the screen itself: the selector sits on its QR screen and at the bottom of the room's lobby; the browser's language is the default, and the choice is kept on that device | between matches, where the selector is shown. It never changes any phone or any other screen watching the same room, so two screens can show one match in two languages |

The server never sends text to phones or screens: it sends state, and rejections carry a code that each device words in its own language. `STAGE_LANG`, which once set the single stage's language at boot, is ignored.

## Ramiro's voice

Event lines live in `src/i18n/ramiro-voice.ts` and his own asides in `src/i18n/ramiro-talk.ts`, apart from the functional copy (`src/i18n/ui.ts`), as the verbal identity's editorial contract asks ("comando funcional, fala narrativa opcional e palavra estudada devem ter campos diferentes").

- A welcome and introduction set the scene. The referee’s reveal opens the public reaction. In ojos he can name the sweet only after the change is public. In bancada he distinguishes a complete assembly from a partial one. Each known card has an action-specific line that waits for the flip to finish. A new verb uses a general kitchen line until an editor writes its performance.
- Screens use the group outcome; so does a phone that is not playing (outside a tiebreak). A phone can react to its own locked answer, partial plate or empty attempt. Waiting for assets, solving the challenge and recovering from outages have no patter. The same session and challenge select the same line after a redraw. Consecutive rounds rotate through alternatives for the same cue.
- Voices were written for the performance in each locale. For a complete plate the French chef can declare « Les douceurs sont en place. Vite, un cadre ! Cette table entre au musée. » For a card victory the English chef proposes a toast and produces the butter. The Spanish chef addresses the group with *pasad* or *habéis*. Keep the art and the locally intelligible punchline together in review.
- He never carries an instruction and never mocks a miss. A miss gets the smallest line, after the result is already on screen.
- Spanish inserts are marked `*like this*` and Portuguese inserts in a Spanish line `~like this~`: both are set in Allo Black, rounder, in rose, and tagged `lang="es-ES"` or `lang="pt-BR"` for screen readers. A `|` is a beat: the rest of the line appears a moment later.
- The mix carries the joke or nothing: a false friend that changes the meaning (*propina*, *embarazada*, *exquisito*), an idiom taken literally, a word he is sure of and gets wrong. Never a word followed by its translation, never a stock exclamation dropped in for colour, at most one switch per line, and many lines with no switch at all. Each language gets the jokes that work in it: French and English have their own false friends and idioms instead of translations of the Portuguese ones.
- How he decides when to speak on his own, what he remembers and how he avoids repeating himself is in [ramiro.md](ramiro.md).
- The verbal identity page covers es-ES, pt-BR and English. French follows the same rules (*fragnol*) and **needs review by a native speaker** before the fair, as any new locale would.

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
