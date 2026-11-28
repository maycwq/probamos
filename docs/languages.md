# languages

¿probamos? speaks four languages: **español**, **português**, **english** and **français**. Functional text (instructions, controls, errors, scores) is plain and complete in the chosen language. Spanish mixes in only through Ramiro's voice: portunhol in Portuguese, Spanglish in English, fragnol in French, and no mixing at all in Spanish.

## who chooses what

| surface | language | who sets it | when it can change |
| --- | --- | --- | --- |
| phone | each person's own | the person, on the entry screen (four greetings: Olá · Hola · Hello · Salut); the browser's language is the default | on the entry and end screens. It never changes anyone else's screen. It is wiped with the rest of the phone's data when the seat ends, so a borrowed phone starts fresh for the next person |
| stage (notebook) | one per round | the team, on the staff screen (`idioma do palco`), or `STAGE_LANG` at boot | only outside a match (no round, a lobby, or a finished round). The server refuses the change during voting, readiness, play, pause and result, so the shared screen never switches mid-game |
| staff screen | Portuguese | — | — |

The server never sends text to phones: rejections carry a code and each phone words it in its own language.

## Ramiro's voice

Lines live in `src/i18n/ramiro.ts`, apart from the functional copy (`src/i18n/ui.ts`), as the verbal identity's editorial contract asks ("comando funcional, fala narrativa opcional e palavra estudada devem ter campos diferentes").

- One short line per real moment: welcome, game chosen, preparation, start of an assembly, waiting after confirming, reveal (someone right / nobody), a right or missed answer on the phone, victory, draw, closing. He is silent during the challenge itself and during any technical problem (level 0: no jokes).
- He never carries an instruction and never mocks a miss. A miss gets the smallest line, after the result is already on screen.
- Spanish inserts are marked `*like this*`: they are set in Allo Black, rounder, in rose, and tagged `lang="es"` for screen readers. They appear only where they add a reaction or a discovery (*¡Exacto!*, *¡Ahí está!*, *¡Pero bueno!*, *probar*, *satisfecho*), with the meaning clear from context.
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
