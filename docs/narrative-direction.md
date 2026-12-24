# Ramiro at the table · 4 December 2026

## Which version was observed

On 4 December a read-only fetch of the public home, stage and phone pages returned the same client bundle, `/assets/index-D0l4ZW8q.js`. It contains the Portuguese reception line beginning “Preparei doces e uma quantidade absolutamente desnecessária de suspense”. That line also occurs on the implementation branch at `fe8dba7`, while the examined `main` at `4d97151` has the earlier repertoire. The bundle served by the site accounts for the observation on 3 December. A stale browser cache is unnecessary to explain it. All match rehearsals for this change used a local referee.

The Figma pages for the brand, the drawings, Ramiro and the experience supply the official drawings, voice, application rules and game intent. The verbal guide gives the pastry chef a specific object for his drama, recommends one optional observation and reserves the strongest delivery for rare events. The informal Spanish uses Spain as its reference. The guide authors Portuguese and English independently. The French adaptation still needs a native editorial pass. The existing decisions on autonomous starts, content eligibility and private answers govern the running game. [Figma library](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/) · [Product decisions](product-decisions.md)

## When Ramiro speaks

| Observed event | Condition and surface | Intensity | What the visitor sees |
| --- | --- | --- | --- |
| Open table | Stage, eligible catalog, zero seats | 1 | Welcome pose and an aside in the reception window. The invitation and QR lead. |
| Arrival | Stage, one or two seats | 1 | The first guest draws the attention of the display. A pair becomes an audience. Occupancy follows assigned seats through short connection drops. The third seat takes the table directly to voting. |
| Game choice | Stage, vote closed and selected game known | 2 | The rule accompanies a suspicious glance at the sweets, an exacting commission or a word about to take the stage. An actual tied vote or a single eligible game takes precedence. The functional summary identifies a draw among available games when everyone abstains. |
| Observation, swap, assembly or writing | Active task on either surface | 0 | Instructions and clock. The three display positions remain symmetrical. Guesses and the target arrangement stay on their respective surfaces. |
| Accepted response | Acting phone, confirmed receipt | 1 | Private stamp. An aside acknowledges waiting. An explicit card pass gets a plain receipt. |
| Eyes reveal | Stage niche lights, then its tag identifies the change | 2 | At the marker beat the host distinguishes no correct answer, one, several or everyone correct. An entirely unanswered display stays quiet. The phone gets its own verdict. |
| Bench reveal | Stage order tickets land; phone receives its own count | 2 | One complete order and a whole table of complete orders get distinct reactions. A partial arrangement earns visible positive points and a count. Zero correct, an empty submission and an absent submission have appropriate functional feedback. |
| Card reveal | Stage and phone reach the referee's flip timestamp | 2 | The meaning and illustration lead. The host can react to the specific verb or recognize a unanimous discovery. Wrong text stays private. A person who passed still sees the meaning. |
| Tiebreak or replacement | Existing countdown and folio | 0 | The extra has a labeled countdown. Only the tied leaders can act. A replacement keeps its round number and identifies itself in the folio. Recovery remains quiet. |
| Winner by points or final draw | Server finalizes a result | 3 | The proscenium, name and verdict lead. A win after an extra gets its own line. A final draw names the tied finalists and gives its reason, equal chances and winning seat together. Ramiro reacts to the tie without grading the finalists. The aside finishes after 12 seconds; the score and next-game action stay available. A losing phone gets a quieter acknowledgment. |
| End or interruption | Successful close vs. cancel, disconnect or load failure | 1 or 0 | The display, the order or the dictionary closes its own story. Faults explain recovery. The new-table button on the final score can bring the next group in immediately. The unattended station still reopens by itself. |

Between these events he also speaks on his own: while the stage waits for someone to scan, in a room lobby, on a phone that has its room to itself, after an answer is locked in bancada or cards, and in the quiet after a result. A departure and a return from a match are occasions of their own. He starts slowly, spaces his asides further and further apart, tells stories in chapters, comes back to an earlier joke only where its setup was heard, and keeps quiet while anyone types, taps or plays. The rules and the pacing per place are in [ramiro.md](ramiro.md).

## Presentation and localization

The selector in `src/i18n/ramiro.ts` (lines in `src/i18n/ramiro-voice.ts`) reads the public snapshot plus the receipt and points for the current phone when applicable. It chooses one semantic event and pose. Session, challenge, surface and event identify a performance. A stable session offset and round number rotate alternatives. Only the last cue identifier is retained per tab so a returning visitor can read the settled caption. The server sends the selected verb's authored aside only after the flip phase starts. The 13 verb-specific entries use the existing approved meaning and picture. Other cards can use a general discovery line.

The referee still awards points when it closes answers. `src/shared/reveal.ts` follows the existing marker entrance in ojos (820 ms), the last order ticket settling in bancada (600 ms), or `flipEndsAt` in cards. A short configured reveal scales the first two beats down. The stage temporarily subtracts the just-earned points from the displayed regular or extra score. Both the visual total and its accessible label then update together. A reload uses the time remaining on the server clock.

- **Portuguese, ojos.** “um olhar pegou o doce no flagra. eu já ia servir o álibi.” The joke depends on one correct observer.
- **Spanish, bancada.** “una comanda clavada. hoy la cuelgo en vez de archivarla.” A complete order gives the chef a reason to frame a kitchen ticket.
- **English, cards.** “the pepper has a guest room. the filling just moved in.” The stage can say this only after *rellenar* turns over.
- **French, voting.** “le hasard a tranché. je lui reprends mon couteau.” A tied vote gives the verb *trancher* its double meaning.

Buttons, scores, accessible names and errors use functional language. Editorial strings use lower case at source. Proper names, English language names and first-person I, QR, seat letters, access codes and user-entered text retain their own spelling. The uppercase Spanish lemma is a typographic treatment of the illustrated card. Spanish in Ramiro's lines is tagged `es-ES` inside a single static reading. The illustration of the host remains decorative.

## The multilingual revision (branch `claude/ramiro-multilingue`)

The repertoire was audited line by line in four languages; the [editorial matrix](ramiro-editorial-matrix.md) records each decision and [languages](languages.md) the rules. Not deployed. In short:

- **Spanish as a reaction.** Switches that repeated their own translation, stock exclamations and words that are not specifically Spanish are gone. Ten switches remain across Portuguese, English and French, each used once, each carrying surprise, admiration, a verdict, a formula, frustration, pleasure or, once, a thought he says to himself. Spanish names and the studied word are marked apart from the voice and set in ink, not rose.
- **The final draw.** The definitive tiebreak can end with chance choosing among tied finalists. A second line for that moment names chance and favours no one. The stage, the chosen seat and the other finalists see the same line and the same doubtful pose, never a victory.
- **Farewells.** Each game's goodbye now alternates its joke with a plain thank-you, so the end can be warm without growing longer.
- **Stage and phone together.** A stage reveal and a phone verdict that show at the same moment no longer open alike or share a punchline.
- **Unchanged.** `ramiroScene()` chooses cues as before; poses, illustrations, bubbles and motion are the same; the referee and its card lines are untouched. Lines stay authored; nothing is generated live.

Checked in this branch: unit tests for the markup, the static reading and the final-draw parity; the browser rehearsal of every game in every language; bubbles at 1366 × 768 and 1920 × 1080 on the stage and 320, 375 and 390 px phones, with reduced motion. Still needed: a native French reading, a pass with an actual screen reader, and the field session below.

## Verification and field review

`npm run test:browser -- --all-languages` exercises all three games in each language plus three-seat endings. `REHEARSAL_SHOTS` selects an existing output directory. `REHEARSAL_LANGS=pt,es` can select stage languages within the full matrix. `--extras-only` runs the tied vote, replacement, extra-score win, final draw, exhausted extra content and abandonment fixtures. Add `--all-languages` to rehearse both two- and three-finalist draws across all four languages. The ordinary fixture uses five cards. The three-seat fixture uses one regular card to reproduce extras on a short clock.

Browser checks cover 320 × 568, 375 × 667 and 390 × 844 phones and 1366 × 768 and 1920 × 1080 stages. They use real WebSockets, independent browser contexts, keyboard input, focus return, reduced motion, delayed receipts and delayed or failed artwork. The projection crop, touch keyboard, camera, actual speech output and the comic timing at fair noise levels still require physical rehearsal.

For a field session, seat two visitors with different phone languages. Have them choose a game without coaching. Observe when they look up, how they learn what earns a point and whether they can tell what the referee received. Ask what a partial bench or a passed card earned. Add a third person in the next match and observe if a spectator in an extra understands their role. In a second game, note spontaneous remarks, repeated or missed lines, slips back to the phone during a reveal and whether the group wants another turn. Ask which single moment they remember. Record the event and the visitors' own words, including moments when silence would have worked better.
