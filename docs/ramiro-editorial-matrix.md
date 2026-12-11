# Ramiro · editorial matrix · 4 December 2026

The full repertoire of `src/i18n/ramiro.ts`, audited cue by cue in the four languages against the repertoire the site serves today (`4ae7541`). Card lines served by the referee are audited at the end, with recommendations only: the referee is not changed for narrative reasons. This matrix belongs to the `claude/ramiro-multilingue` branch; nothing here is deployed.

> **Merged into the keen-gauss line (11 Dec 2026).** Event lines now live in `src/i18n/ramiro-voice.ts` and his own bits in `src/i18n/ramiro-talk.ts`. Revisions below were applied where keen-gauss still held the audited text; where keen-gauss had already rewritten a line (most *bad* rows: the glossed *impecable*, *caramba*, *¡bravo!*), its own rewrite stands and is not audited here. Keen-gauss's idioms with a literal gloss in English and French (*con las manos en la masa*: hands in the dough) are deliberate: the literal reading is the joke. They are the next lines to review against this matrix.

The review is editorial: it reads each line for the moment it plays in, not for how much Spanish it holds. French remains a proposed adaptation until a native speaker reviews it, and no line has been tested with visitors yet. The conventions and the reasons behind them are in [languages](languages.md).

## how to read it

- **Spanish**: `—` none; *switch* is Ramiro slipping into Spanish (`*…*`, rose); *term* is a Spanish name or the word being studied (`_…_`, ink). In a Spanish session the whole line is in the session language.
- **Type**: 0 no Spanish · 1 brief escape (an exclamation, a formula, a verdict) · 2 a thought in Spanish (Ramiro talking to himself). Not applicable to Spanish sessions.
- **Spanish, type, oral, duration and repetition** describe the line as it now stands: the revised text when there is one.
- **Oral**: ✓ reads aloud as something a person would say in that locale, at that moment. French rows wait for native review.
- **Duration**: words, and seconds at 3.5 words a second. The window is how long the scene keeps the line up: choice 8 s, reveal about 5.2 s (a 6 s hold after the marker beat), result 12 s, farewell at least 8 s; lobby and locked last until the table changes. ⚠ marks a line longer than its window; none does.
- **Repetition**: recurring motifs used six times or more in that language. Echoes between a stage line and a phone line that show at the same moment were checked for every pair of cues that can coincide.
- **Decision**: keep (manter), refine (refinar), replace (substituir), remove (remover), new (nova). The revised text is given only when the line changed; the audited text is the version at `4ae7541`.

## summary

| | keep | refine | replace | remove | new | lines before → after |
| --- | --- | --- | --- | --- | --- | --- |
| pt | 75 | 12 | 1 | 0 | 4 | 88 → 92 |
| es | 83 | 4 | 0 | 0 | 4 | 87 → 91 |
| en | 75 | 11 | 2 | 0 | 4 | 88 → 92 |
| fr | 72 | 13 | 1 | 0 | 4 | 86 → 90 |

Switches before and after (each appears once; the reader meets at most one per line):

| | before | after |
| --- | --- | --- |
| pt | ay, eso, impecable, ojos de confitero, permiso, probar, ¡bravo!, ¡lo has visto! | con permiso (ceremonial formula, type 1), impecable (technical verdict, type 1), ¡anda! (surprise, type 1), ¡eso es! (confirmation, type 1), ¡lo has visto! (admiration, type 1) |
| es | — | — |
| en | caramba, eso es!, impecable, probar, ¡bravo!, ¡lo has visto!, ¡qué categoría! | déjalo, Ramiro. (self-restraint, thinking aloud, type 2), qué rabia (comic frustration, type 1), ¡qué categoría! (admiration, type 1) |
| fr | impecable, maestro, probar, sí, ¡bravo!, ¡lo has visto! | qué gusto (pleasure, type 1), ¡mira tú! (surprise, type 1) |

Before, most switches were followed by their own translation (*impecable*. impecável), or were stock exclamations (*ay*, *caramba*, *sí*), or did not read as Spanish (*¡bravo!*, which Portuguese, English and French share; *maestro*, addressed to no one). After, each switch carries a reaction the line needs and is never glossed; the meaning comes from the situation and the line around it.

## cue catalogue

| cue | scene · surface | condition | intensity | intention | function | spoiler risk |
| --- | --- | --- | --- | --- | --- | --- |
| `reception` | lobby · stage | lobby, zero seats, a game available | 1 | invite the passer-by | welcome; draws people to the QR | none |
| `lobby-one` | lobby · stage | one seat taken | 1 | celebrate the first guest | welcome; asks for a second player without saying so | none |
| `lobby-pair` | lobby · stage | two seats (a third starts the vote, silent) | 1 | turn a pair into an audience | confirms the table can play | none |
| `vote-only` | choice · stage | vote closed, a single eligible game | 2 | present the only dish | frames the game without choice | none |
| `vote-tie` | choice · stage | tied vote drawn by chance | 2 | react to chance choosing | explains, in character, that a draw decided | none |
| `chosen-eyes` | choice · stage | vote picked ojos | 2 | suspicion of the display | sets the tone for observing | medium: must not hint at the change |
| `chosen-bancada` | choice · stage | vote picked bancada | 2 | his obsession with order | sets the tone for placing | medium: must not hint at positions |
| `chosen-cards` | choice · stage | vote picked cards | 2 | love of verbs | sets the tone for guessing | medium: must not translate a card in the deck |
| `locked-eyes` | locked · phone | this phone committed, match active | 1 | wait with the player | acknowledges the wait | high: before the reveal, says nothing about the answer |
| `locked-bancada` | locked · phone | this phone committed, match active | 1 | wait with the player | acknowledges the wait | high: before the reveal, says nothing about the plate |
| `locked-cards` | locked · phone | this phone committed, match active | 1 | wait with the player | acknowledges the wait | high: before the flip, says nothing about the meaning |
| `eyes-all` | reveal · stage | everyone in play found the change | 2 | mock outrage at the display | group verdict | low: after the public reveal |
| `eyes-one` | reveal · stage | exactly one found it | 2 | single witness | group verdict | low |
| `eyes-found` | reveal · stage | some, not all, found it; may name the sweet | 2 | the sweet is caught | group verdict; can name the sweet after it is public | low: the name comes from the public reveal |
| `eyes-missed` | reveal · stage | answers given, none right | 2 | the display wins this one | group verdict without blame | low |
| `bancada-all` | reveal · stage | every plate complete | 2 | triumph of order | group verdict | low |
| `bancada-perfect` | reveal · stage | at least one complete plate | 2 | frame the complete plate | group verdict | low |
| `bancada-partial` | reveal · stage | some sweets placed right, no complete plate | 2 | credit the partial work | group verdict | low |
| `bancada-none` | reveal · stage | plates placed, none right | 2 | the sweets went their own way | group verdict without blame | low |
| `cards-all` | reveal · stage | everyone right, even card numbers only | 2 | celebrate a unanimous guess | group verdict | low: after the flip |
| `cards-reveal` | reveal · stage | fallback when a card has no authored line | 2 | the verb arrives | discovery | low: after the flip |
| `eyes-right` | reveal · phone | this phone found it | 2 | admire this player | private verdict | low: reads only this phone |
| `eyes-miss` | reveal · phone | this phone answered wrong | 2 | blame the display, not the player | private verdict | low |
| `eyes-empty` | reveal · phone | this phone did not answer | 2 | show the answer gently | private verdict | low |
| `bancada-right` | reveal · phone | this plate complete | 2 | admire this plate | private verdict | low |
| `bancada-part` | reveal · phone | this plate partly right | 2 | credit the points earned | private verdict | low |
| `bancada-miss` | reveal · phone | this plate placed, none right | 2 | point to the reference without blame | private verdict | low |
| `bancada-empty` | reveal · phone | this plate left empty | 2 | let the reference speak | private verdict | low |
| `cards-right` | reveal · phone | this guess accepted | 2 | confirm the guess | private verdict | low |
| `cards-miss` | reveal · phone | this guess not accepted | 2 | the verb shows itself; no blame | private verdict | low: the wrong text stays private |
| `cards-empty` | reveal · phone | no guess (a pass is silent) | 2 | the verb gets its premiere anyway | private verdict | low |
| `win-eyes` | result · stage + winner | winner by points, no extra | 3 | crown the eye | victory | none |
| `win-bancada` | result · stage + winner | winner by points, no extra | 3 | crown the order | victory | none |
| `win-cards` | result · stage + winner | winner by points, no extra | 3 | crown the vocabulary | victory | none |
| `win-extra` | result · stage + winner | winner after a tiebreak | 3 | the extra made it grander | victory | none |
| `lost-eyes` | result · other phones | this phone did not win | 1 | thank without consoling | quiet acknowledgment | none |
| `lost-bancada` | result · other phones | this phone did not win | 1 | thank without consoling | quiet acknowledgment | none |
| `lost-cards` | result · other phones | this phone did not win | 1 | thank without consoling | quiet acknowledgment | none |
| `final-draw` | result · stage + every phone | definitive tiebreak decided by chance | 3 | the tie stood; chance chose | same line for all, never a win or a loss | none |
| `draw` | result · stage + every phone | technicalDraw from the earlier referee only | 3 | a tie without a winner | legacy: unreachable with the 4ae7541 referee | none |
| `farewell-eyes` | farewell · stage end + phone outcome | round closed or result shown | 1 | close the story | goodbye | none |
| `farewell-bancada` | farewell · stage end + phone outcome | round closed or result shown | 1 | close the story | goodbye | none |
| `farewell-cards` | farewell · stage end + phone outcome | round closed or result shown | 1 | close the story | goodbye | none |

## line by line

### `reception` · lobby, stage

Lobby, zero seats, a game available. Intention: invite the passer-by. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | chega mais. tenho um escândalo de confeitaria e testemunhas de menos. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | nesta vitrine, até a migalha acha que é protagonista. eu respeito. | — | 0 | ✓ | 11 w · 3.1 s | vitrine (14×), migalha (6×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | preparei doces e uma quantidade absolutamente desnecessária de suspense. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | pasad, pasad. he puesto la mesa y, por si acaso, los focos. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | tengo hojaldre de sobra y testigos de menos. acercaos. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | hoy estreno delantal. naturalmente, lo he anunciado en la vitrina. | session language | n/a | ✓ | 10 w · 2.9 s | delantal (7×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | come closer. the icing has set and so has my opening night. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | I dusted the counter. then I dusted my entrance. one must prepare. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | my pastry case has an opening for witnesses. excellent timing. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | entrez donc. le sucre glace est tombé, le rideau peut se lever. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | ma vitrine reçoit. j’ai même repassé le tablier des grandes occasions. | — | 0 | pending native review | 11 w · 3.1 s | tablier (7×), vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | approchez. cette miette a un secret et moi, un public. | — | 0 | pending native review | 10 w · 2.9 s | miette (6×) | keep | — | fulfils the cue; no Spanish needed here |

### `lobby-one` · lobby, stage

One seat taken. Intention: celebrate the first guest. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | o primeiro olhar na mesa. até a vitrine ajeitou a postura. | — | 0 | ✓ | 11 w · 3.1 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | uma testemunha! vou tirar a louça de visita. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | ya tengo público. un momento, que el bizcocho se ponga de perfil. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | pasa, pasa. he puesto a los bollos en primera fila. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | an audience of one. suddenly the tart wants its good side showing. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | one guest! out comes the china I save for opening night. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | une personne entre et ma tarte réclame sa loge. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | bienvenue. je sors les assiettes du dimanche. même un mardi. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `lobby-pair` · lobby, stage

Two seats (a third starts the vote, silent). Intention: turn a pair into an audience. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | duas testemunhas. ótimo. ninguém ia acreditar nessa história do glacê. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | mesa pra dois. o bolo perguntou se pode sentar no meio. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | dos en la mesa. el flan ya pregunta por los aplausos. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | dos testigos. por fin podré demostrar que el flan tiembla solo. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | table for two. the cake has asked for a speaking part. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | two witnesses. excellent. nobody ever believes my custard stories. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | deux à table. le flan tremble déjà pour son entrée. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | deux convives ! ma tarte vient de demander un rappel. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `vote-only` · choice, stage

Vote closed, a single eligible game. Intention: present the only dish. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | especialidade da casa. hoje o cardápio cabe num pires. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | especialidad de la casa. hasta la carta tiene día libre. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | one house special. my menu has gone out for lunch. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | plat unique. le menu a pris sa journée. | — | 0 | pending native review | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `vote-tie` · choice, stage

Tied vote drawn by chance. Intention: react to chance choosing. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | até o sorteio teve de vestir avental. | — | 0 | ✓ | 7 w · 2.0 s | avental (9×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | ha tenido que meter mano el azar. con las manos limpias, espero. | session language | n/a | ✓ | 11 w · 3.1 s | — | refine | el azar ha tenido que elegir. con las manos limpias, espero. | in Spain “meter mano” also reads as groping; the clean-hands joke stays |
| en | 0 | a tie in the kitchen. chance gets the casting vote. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | le hasard a tranché. je lui reprends mon couteau. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `chosen-eyes` · choice, stage

Vote picked ojos. Intention: suspicion of the display. Spoiler risk: medium: must not hint at the change.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | uma vitrine tão comportada. desconfio profundamente. | — | 0 | ✓ | 6 w · 1.7 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | os doces fazem cara de paisagem. eu conheço essa gente. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | \*ojos de confitero\*. olhos de confeiteiro. a vitrine vai prestar depoimento. | term “ojos de confitero” | 0 | ✓ | 14 w · 4.0 s | vitrine (14×), migalha (6×) | refine | \_ojos de confitero\_: olho treinado pra migalha fora do lugar. a vitrine vai depor. | dropped the word-for-word gloss after the Spanish; the expression becomes a term, glossed by its meaning |
| es | 0 | demasiada tranquilidad en ese escaparate. no me fío un pelo. | session language | n/a | ✓ | 10 w · 2.9 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | estos dulces ponen cara de no haber roto un plato. ya. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | ojos de confitero. aquí hasta una miga tiene antecedentes. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | that display looks innocent. I find this deeply suspicious. | — | 0 | ✓ | 9 w · 2.6 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the sweets are acting casual. I know a rehearsed performance when I see one. | — | 0 | ✓ | 14 w · 4.0 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | a pastry chef’s eye. even a crumb has a publicist in this window. | — | 0 | ✓ | 13 w · 3.7 s | crumb (8×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | cette vitrine a l’air sage. beaucoup trop sage à mon goût. | — | 0 | pending native review | 11 w · 3.1 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | ces douceurs prennent un air innocent. je connais ce genre de comédie. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | l’œil du pâtissier. ici, même une miette soigne son entrée. | — | 0 | pending native review | 10 w · 2.9 s | miette (6×) | keep | — | fulfils the cue; no Spanish needed here |

### `chosen-bancada` · choice, stage

Vote picked bancada. Intention: his obsession with order. Spoiler risk: medium: must not hint at positions.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | cada doce tem lugar marcado. não fui eu. quer dizer: fui eu. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | uma bancada, quatro lugares e minha reputação de pessoa organizada. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | hoje a confeitaria tem planta baixa. e eu, opiniões estruturais. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | cada dulce en su sitio. mi manía tiene hoy plano de obra. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | cuatro sitios y mi reputación de hombre ordenado. casi nada. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | la bancada. he venido a poner orden. y a exagerar su importancia. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | four places. my reputation for order is taking this personally. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the counter has a floor plan. my perfectionism has brought a clipboard. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | every sweet has a place. I have made this a constitutional matter. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | quatre places. ma réputation d’homme ordonné est en jeu. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | le comptoir a son plan. mon perfectionnisme a pris des notes. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | chaque douceur a sa place. j’en ai fait une affaire d’état. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `chosen-cards` · choice, stage

Vote picked cards. Intention: love of verbs. Spoiler risk: medium: must not translate a card in the deck.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | verbos de cozinha. essas palavras não param quietas nem no dicionário. | — | 0 | ✓ | 11 w · 3.1 s | dicionário (7×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | uma palavra abre a cozinha inteira. eu já estou de avental. | — | 0 | ✓ | 11 w · 3.1 s | avental (9×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | \*probar\* é provar. meu verbo favorito. tenho ampla experiência de campo. | term “probar” | 0 | ✓ | 11 w · 3.1 s | — | refine | \_probar\_ é provar. meu verbo favorito. tenho ampla experiência de campo. | markup only: probar is the word being explained, not Ramiro slipping, so it is a term (ink) rather than a switch (rose). probar is not one of the 33 card lemmas, so no spoiler |
| es | 0 | verbos de cocina. ni en el diccionario se están quietos. | session language | n/a | ✓ | 10 w · 2.9 s | diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | una palabra y ya tengo que sacar el delantal de los grandes acontecimientos. | session language | n/a | ✓ | 13 w · 3.7 s | delantal (7×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | mi verbo favorito es probar. llevo años investigándolo, por puro rigor. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | kitchen verbs. words that refuse to sit quietly in a dictionary. | — | 0 | ✓ | 11 w · 3.1 s | dictionary (7×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | one word opens a kitchen. I have dressed for the occasion. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | \*probar\*: to taste. my favourite verb. years of delicious fieldwork. | term “probar” | 0 | ✓ | 10 w · 2.9 s | — | refine | \_probar\_: to taste. my favourite verb. years of delicious fieldwork. | markup only: probar is the word being explained, not Ramiro slipping, so it is a term (ink) rather than a switch (rose). probar is not one of the 33 card lemmas, so no spoiler |
| fr | 0 | des verbes de cuisine. même dans le dictionnaire, ils ne tiennent pas en place. | — | 0 | pending native review | 14 w · 4.0 s | dictionnaire (8×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | un mot ouvre toute une cuisine. j’ai sorti le tablier des grandes occasions. | — | 0 | pending native review | 13 w · 3.7 s | tablier (7×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | \*probar\*, goûter. mon verbe préféré. des années de recherche sur le terrain. | term “probar” | 0 | pending native review | 12 w · 3.4 s | — | refine | \_probar\_, goûter. mon verbe préféré. des années de recherche sur le terrain. | markup only: probar is the word being explained, not Ramiro slipping, so it is a term (ink) rather than a switch (rose). probar is not one of the 33 card lemmas, so no spoiler |

### `locked-eyes` · locked, phone

This phone committed, match active. Intention: wait with the player. Spoiler risk: high: before the reveal, says nothing about the answer.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | meu parecer sobre a vitrine está sob sigilo. um drama confidencial. | — | 0 | ✓ | 11 w · 3.1 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | vou guardar minha cara de surpresa. está difícil. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | mi opinión del escaparate es secreto de obrador. | session language | n/a | ✓ | 8 w · 2.3 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | estoy guardando mi cara de sorpresa. me cuesta una barbaridad. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | my display-window opinions are under pastry-chef privilege. | — | 0 | ✓ | 7 w · 2.0 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | saving my surprised face. this is an enormous professional sacrifice. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | mon avis sur la vitrine relève du secret de pâtissier. | — | 0 | pending native review | 10 w · 2.9 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | je réserve mon air surpris. quel sacrifice professionnel. | — | 0 | pending native review | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `locked-bancada` · locked, phone

This phone committed, match active. Intention: wait with the player. Spoiler risk: high: before the reveal, says nothing about the plate.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | as opiniões do chef estão descansando. raridade histórica. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | vou resistir a alinhar tudo com o cotovelo. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | no voy a tocar nada. que conste el esfuerzo sobrehumano. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | mi escuadra y yo estamos meditando. | session language | n/a | ✓ | 6 w · 1.7 s | escuadra (6×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | I shall touch nothing. please record the scale of my restraint. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | my ruler and I are taking a moment. | switch “déjalo, Ramiro.” | 2 | ✓ | 10 w · 2.9 s | — | replace | I almost straightened that plate. \*déjalo, Ramiro.\* I’m only watching. | a type-2 switch: Ramiro talks himself out of fixing a plate. it is said to every locked phone whatever the plate, so it reveals nothing |
| fr | 0 | je ne touche à rien. qu’on mesure cet effort surhumain. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | ma règle et moi prenons un instant de recul. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `locked-cards` · locked, phone

This phone committed, match active. Intention: wait with the player. Spoiler risk: high: before the flip, says nothing about the meaning.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | minha língua está se segurando. pela primeira vez na carreira. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | vou mastigar o suspense. sem dar o significado. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | me estoy mordiendo la lengua. todo un hito profesional. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | el significado y yo hemos firmado un pacto de silencio. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | holding my tongue. a career first. | — | 0 | ✓ | 6 w · 1.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the meaning and I have signed a silence agreement. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | je retiens ma langue. une première dans ma carrière. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | le sens du mot et moi avons signé un pacte de silence. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `eyes-all` · reveal, stage

Everyone in play found the change. Intention: mock outrage at the display. Spoiler risk: low: after the public reveal.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | a mesa inteira viu. vou ter que demitir o disfarce. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | todo mundo viu. nem deu tempo de subornar a migalha. | — | 0 | ✓ | 10 w · 2.9 s | migalha (6×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | lo habéis visto todos. este disfraz no pasa de hoy. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | pleno. voy a pedirle explicaciones al camuflaje. | session language | n/a | ✓ | 7 w · 2.0 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | every eye caught it. my pastry needs a new disguise. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | everyone saw. I kept the receipt for that disguise. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | tout le monde a vu. je renvoie le costume. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | aucun regard dupé. même la miette rougit. | — | 0 | pending native review | 7 w · 2.0 s | miette (6×) | keep | — | fulfils the cue; no Spanish needed here |

### `eyes-one` · reveal, stage

Exactly one found it. Intention: single witness. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | um olhar pegou o doce no flagra. eu já ia servir o álibi. | — | 0 | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | um olhar contra o disfarce inteiro. peço a palavra para a migalha. | — | 0 | ✓ | 12 w · 3.4 s | migalha (6×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | un solo ojo clínico. retiro la coartada del pastel. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | un testigo. menos mal que no le he dado tiempo al bollo a recurrir. | session language | n/a | ✓ | 14 w · 4.0 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | one witness saw it. there goes my pastry’s alibi. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | one witness. the crumbs would like a lawyer. | — | 0 | ✓ | 7 w · 2.0 s | crumb (8×) | refine | one witness. the crumbs are leaving town. | shared the lawyer punchline with eyes-right, which the one right phone shows at the same moment |
| fr | 0 | une personne a vu le détail. mon alibi en sucre s’effondre. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | un seul témoin. la miette demande un avocat. | — | 0 | pending native review | 8 w · 2.3 s | miette (6×) | refine | un seul témoin. la miette fait ses valises. | shared the lawyer punchline with eyes-right, which the one right phone shows at the same moment |

### `eyes-found` · reveal, stage

Some, not all, found it; may name the sweet. Intention: the sweet is caught. Spoiler risk: low: the name comes from the public reveal.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | flagraram o detalhe! \*ay\*, e eu de avental simples num momento histórico. | — | 0 | ✓ | 12 w · 3.4 s | avental (9×) | refine | flagraram o detalhe! e eu aqui de avental simples num momento histórico. | removed a bare \*ay\*: an interjection with no meaning of its own reads as a tic |
| pt | 1 | o doce tentou passar batido. chamem a imprensa. pode ser a do biscoito. | — | 0 | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | flagrante na vitrine. {sweet}, meu doce, quem cuidou do seu disfarce? | term: sweet name | 0 | ✓ | 11 w · 3.1 s | vitrine (14×) | refine | flagrante na vitrine. \_{sweet}\_, meu doce, quem cuidou do seu disfarce? | markup only: the sweet’s Spanish name is tagged es-ES as a term |
| es | 0 | ¡lo habéis visto! hasta el azúcar glas va a pedir escolta. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | ¡al descubierto! {sweet}, cariño, despide a tu sastre. | session language · term: sweet name | n/a | ✓ | 8 w · 2.3 s | — | refine | ¡al descubierto! \_{sweet}\_, cariño, despide a tu sastre. | markup only: the sweet’s Spanish name is tagged es-ES as a term |
| es | 2 | menudo ojo. esta vitrina ya no puede guardar ni un secreto de nata. | session language | n/a | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | caught in the act. \*caramba\*, even my crumbs need an alibi. | — | 0 | ✓ | 12 w · 3.4 s | crumb (8×) | refine | caught in the act. even my crumbs will be wanting an alibi. | removed \*caramba\*, a stock exclamation that reads as caricature |
| en | 1 | stop the whisk. the name on every crumb’s lips? {sweet}. | term: sweet name | 0 | ✓ | 10 w · 2.9 s | crumb (8×) | refine | stop the whisk. the name on every crumb’s lips? \_{sweet}\_. | markup only: the sweet’s Spanish name is tagged es-ES as a term |
| en | 2 | sharp eyes! I shall have to frost my secrets a little thicker. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | démasqué ! un détail pareil, ça se fête à la petite cuillère d’argent. | — | 0 | pending native review | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | le secret de {sweet} est éventé. mon éventail aussi, quelle émotion ! | term: sweet name | 0 | pending native review | 12 w · 3.4 s | — | refine | le secret de \_{sweet}\_ est éventé. mon éventail aussi, quelle émotion ! | markup only: the sweet’s Spanish name is tagged es-ES as a term |

### `eyes-missed` · reveal, stage

Answers given, none right. Intention: the display wins this one. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | o detalhe fez uma fuga de cinema. que desaforo bem executado. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | a vitrine guardou segredo. vou conversar seriamente com esse mobiliário. | — | 0 | ✓ | 10 w · 2.9 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | até eu ensaiei minha cara de surpresa. a vitrine levou a melhor. | — | 0 | ✓ | 12 w · 3.4 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | el detalle se ha fugado con una elegancia que me indigna. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | el escaparate ha guardado el secreto. tendré unas palabras con el mueble. | session language | n/a | ✓ | 12 w · 3.4 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | yo con mi cara de sorpresa ensayada, y el escaparate tan campante. | session language | n/a | ✓ | 12 w · 3.4 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | the detail escaped. an outrageously well-executed pastry heist. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the display kept its secret. I shall have words with the furniture. | — | 0 | ✓ | 12 w · 3.4 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | I rehearsed my surprised face. the display stole the scene anyway. | — | 0 | ✓ | 11 w · 3.1 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | le détail s’est échappé. un cambriolage de pâtisserie remarquablement exécuté. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | la vitrine a gardé son secret. je vais m’expliquer avec ce meuble. | — | 0 | pending native review | 12 w · 3.4 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | mon air surpris était prêt. la vitrine m’a tout de même volé la scène. | — | 0 | pending native review | 14 w · 4.0 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |

### `bancada-all` · reveal, stage

Every plate complete. Intention: triumph of order. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | quatro lugares, em todas as bancadas. minha régua pediu autógrafo. | — | 0 | ✓ | 9 w · 2.6 s | — | refine | todas as comandas no lugar. minha régua pediu autógrafo. | opened with “quatro lugares” like bancada-right, which every phone shows at the same moment |
| es | 0 | todas las comandas clavadas. hoy enmarco el papelito. | session language | n/a | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | every order matches. someone frame the ticket before I spill on it. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | tous les bons sont servis à la lettre. je fais encadrer la souche. | — | 0 | pending native review | 13 w · 3.7 s | — | keep | — | “souche” (ticket stub) may be obscure: ask the native reviewer |

### `bancada-perfect` · reveal, stage

At least one complete plate. Intention: frame the complete plate. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | tem uma comanda inteira no lugar. essa vai pra moldura. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | vi uma montagem impecável. meu avental ganhou até vinco. | — | 0 | ✓ | 9 w · 2.6 s | avental (9×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | una comanda clavada. hoy la cuelgo en vez de archivarla. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | hay una bandeja para enmarcar. ¿dónde he dejado el nivel? | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | a whole order, spot on. that ticket goes in the frame. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | one tray deserves a portrait. plates, hold that pose. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | une commande au complet. ce bon-là, je l’encadre. | — | 0 | pending native review | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | une composition impeccable. que personne ne bouge les assiettes. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `bancada-partial` · reveal, stage

Some sweets placed right, no complete plate. Intention: credit the partial work. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | tem doce no lugar certo. o projeto já tem alvará de confeitaria. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | alguns lugares coincidiram. meu arquiteto interior puxou uma cadeira. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | há encontros certos nessa bancada. eu trouxe solenidade para todos. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | formal on purpose: mock solemnity |
| es | 0 | hay dulces en su sitio. a los demás les ha dado por hacer turismo. | session language | n/a | ✓ | 14 w · 4.0 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | parte del reparto ha dado con su marca. mi batuta puede respirar. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | some sweets found their places. the project has planning permission. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | exact matches on the counter. my inner architect has pulled up a chair. | — | 0 | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | there are matches here. I have brought ceremonial paperwork. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | quelques douceurs à leur place. les autres réclament un plan de table. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | des retrouvailles sur certaines assiettes ! j’en ai la toque de travers. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `bancada-none` · reveal, stage

Plates placed, none right. Intention: the sweets went their own way. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | a bancada virou arte abstrata. meu lado confeiteiro pede a planta. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | esses doces fizeram excursão. vamos ver o endereço de cada um. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | cada doce resolveu morar em outro lugar. minha régua está perplexa. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | los dulces se han mudado sin dejar dirección. muy considerado. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | arte abstracto sobre la bancada. mi escuadra pide explicaciones. | session language | n/a | ✓ | 9 w · 2.6 s | escuadra (6×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | cada dulce por su lado. voy a sacar el plano con toda la solemnidad. | session language | n/a | ✓ | 14 w · 4.0 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | the sweets moved without leaving an address. my ruler is appalled. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | abstract art on the counter. my inner pastry chef requests the floor plan. | — | 0 | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | every sweet chose a new neighbourhood. time to unveil the map. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | les douceurs ont déménagé sans laisser d’adresse. ma règle est outrée. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | de l’art abstrait sur le comptoir. mon côté pâtissier réclame le plan. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | chacune a choisi son quartier. le plan peut faire son entrée. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `cards-all` · reveal, stage

Everyone right, even card numbers only. Intention: celebrate a unanimous guess. Spoiler risk: low: after the flip.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | todo mundo acertou o verbo. o dicionário veio só pela sobremesa. | — | 0 | ✓ | 11 w · 3.1 s | dicionário (7×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | o verbo foi unanimidade. posso devolver a lupa ao dicionário. | switch “¡anda!” | 1 | ✓ | 13 w · 3.7 s | — | replace | todo mundo acertou? \*¡anda!\* lá se vai a explicação que eu tinha ensaiado. | the old option repeated option 0’s dictionary joke; the new one gives a unanimous table a surprise beat (type 1) and stays short |
| es | 0 | pleno de significados. el diccionario se queda a merendar. | session language | n/a | ✓ | 9 w · 2.6 s | diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | todos a una. mi diccionario de gala se queda sin discurso. | session language | n/a | ✓ | 11 w · 3.1 s | diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | everyone got the verb. my dictionary is here purely for the cake. | — | 0 | ✓ | 12 w · 3.4 s | dictionary (7×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | a clean sweep. my dictionary can take the afternoon off. | — | 0 | ✓ | 10 w · 2.9 s | dictionary (7×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | tout le monde a trouvé. mon dictionnaire est venu pour le goûter. | — | 0 | pending native review | 12 w · 3.4 s | dictionnaire (8×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | tout juste, partout. mon dictionnaire referme son éventail. | — | 0 | pending native review | 8 w · 2.3 s | dictionnaire (8×) | refine | sans faute, partout. mon dictionnaire referme son éventail. | “tout juste” usually means “only just” |

### `cards-reveal` · reveal, stage

Fallback when a card has no authored line. Intention: the verb arrives. Spoiler risk: low: after the flip.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | uma palavra, uma cozinha inteira fazendo barulho. | — | 0 | ✓ | 7 w · 2.0 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | o dicionário veio de avental. finalmente se vestiu para a ocasião. | — | 0 | ✓ | 11 w · 3.1 s | avental (9×), dicionário (7×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | era verbo. já ganhou cargo na confeitaria. | — | 0 | ✓ | 7 w · 2.0 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | una palabra y todo el obrador alborotado. | session language | n/a | ✓ | 7 w · 2.0 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | el diccionario ha venido con delantal. por fin se viste como es debido. | session language | n/a | ✓ | 13 w · 3.7 s | delantal (7×), diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | era un verbo. ya pide despacho en la pastelería. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | one word. an entire kitchen making an entrance. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the dictionary wore an apron. at last, appropriate dress. | — | 0 | ✓ | 9 w · 2.6 s | dictionary (7×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | it was a verb. now it wants an office in the bakery. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | un mot, et toute la cuisine fait son numéro. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | le dictionnaire est venu en tablier. enfin une tenue convenable. | — | 0 | pending native review | 10 w · 2.9 s | tablier (7×), dictionnaire (8×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | c’était un verbe. il réclame déjà un bureau à la pâtisserie. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `eyes-right` · reveal, phone

This phone found it. Intention: admire this player. Spoiler risk: low: reads only this phone.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | achou. já posso contratar você para fiscalizar minhas migalhas? | — | 0 | ✓ | 9 w · 2.6 s | migalha (6×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | \*¡lo has visto!\* você viu. o detalhe vai precisar de advogado. | switch “¡lo has visto!” | 1 | ✓ | 11 w · 3.1 s | — | refine | \*¡lo has visto!\* esse doce vai precisar de um bom advogado. | removed “você viu”, a translation of the switch right after it; the joke now lands on the sweet |
| pt | 2 | olho clínico. vou esconder meu medo atrás deste avental. | — | 0 | ✓ | 9 w · 2.6 s | avental (9×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | lo has visto. mi escaparate va a necesitar abogado. | session language | n/a | ✓ | 9 w · 2.6 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | ese ojo merece contrato de inspector de migas. | session language | n/a | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | ¡anda! voy a esconder mi asombro detrás del delantal. | session language | n/a | ✓ | 9 w · 2.6 s | delantal (7×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | you spotted it. my display may need legal representation. | — | 0 | ✓ | 9 w · 2.6 s | display (10×) | keep | — | the legal motif (alibi, witness, lawyer) is the ojos running joke; the stage no longer repeats the lawyer at the same moment |
| en | 1 | that eye deserves a position in crumb inspection. | — | 0 | ✓ | 8 w · 2.3 s | crumb (8×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | \*¡lo has visto!\* you saw it. I shall hide my astonishment behind this apron. | — | 0 | ✓ | 11 w · 3.1 s | — | refine | you caught it. I shall hide my astonishment behind this apron. | \*¡lo has visto!\* was followed by its own translation; English keeps its switches where they add something |
| fr | 0 | tu l’as vu. ma vitrine va devoir prendre un avocat. | — | 0 | pending native review | 10 w · 2.9 s | vitrine (12×) | keep | — | same as English: the stage no longer repeats « avocat » at the same moment |
| fr | 1 | cet œil mérite un poste à l’inspection des miettes. | — | 0 | pending native review | 9 w · 2.6 s | miette (6×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | \*¡lo has visto!\* tu l’as repéré. je cache mon étonnement derrière le tablier. | switch “¡mira tú!” | 1 | pending native review | 12 w · 3.4 s | tablier (7×) | refine | \*¡mira tú!\* tu l’as repéré. je cache mon étonnement derrière le tablier. | \*¡lo has visto!\* was followed by “tu l’as repéré”, its translation; \*¡mira tú!\* adds surprise instead |

### `eyes-miss` · reveal, phone

This phone answered wrong. Intention: blame the display, not the player. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | o detalhe se achou muito esperto. agora perdeu o disfarce. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | a vitrine tem seus truques. eu também estou de olho nela. | — | 0 | ✓ | 11 w · 3.1 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | el detalle iba de listo. ya se le ha acabado el disfraz. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | el escaparate tiene sus trucos. ahora ya conocemos este. | session language | n/a | ✓ | 9 w · 2.6 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | the detail thought it was clever. its disguise has now expired. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the display has tricks. this one is officially out in the open. | — | 0 | ✓ | 12 w · 3.4 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | le détail se croyait malin. son déguisement vient d’expirer. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | la vitrine a ses astuces. celle-ci est désormais au grand jour. | — | 0 | pending native review | 11 w · 3.1 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |

### `eyes-empty` · reveal, phone

This phone did not answer. Intention: show the answer gently. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | o detalhe está revelado. e fazendo pose, o atrevido. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | a vitrine abriu o jogo. com um atraso dramático, naturalmente. | — | 0 | ✓ | 10 w · 2.9 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | el detalle ya está a la vista. y encima posa, el muy fresco. | session language | n/a | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | el escaparate lo cuenta todo. con su pausa teatral, claro. | session language | n/a | ✓ | 10 w · 2.9 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | the detail is out. and posing for photographs, the little diva. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the display has told all. after a theatrical pause, naturally. | — | 0 | ✓ | 10 w · 2.9 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | le détail est révélé. et il prend la pose, le petit insolent. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | la vitrine a tout avoué. après sa pause théâtrale, bien sûr. | — | 0 | pending native review | 11 w · 3.1 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |

### `bancada-right` · reveal, phone

This plate complete. Intention: admire this plate. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | quatro lugares, nenhum intruso. vou canonizar essa bancada. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | \*impecable\*. impecável. minha régua está emocionada. | switch “impecable” | 1 | ✓ | 7 w · 2.0 s | — | refine | \*impecable\*. minha régua está emocionada. eu também. | removed “impecável”, the cognate echo; “eu também” keeps the rhythm and the warmth |
| es | 0 | cuatro sitios, ni un intruso. habrá que canonizar la bancada. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | impecable. mi escuadra se ha emocionado y no sabe disimular. | session language | n/a | ✓ | 10 w · 2.9 s | escuadra (6×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | four places, no intruders. I may have to canonise this counter. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | \*impecable\*. impeccable. my ruler is quietly overcome. | switch “qué rabia” | 1 | ✓ | 16 w · 4.6 s | — | replace | every plate exactly where I’d have put it. \*qué rabia\*, I was hoping to fix something. | “\*impecable\*. impeccable.” added nothing; the new line turns his perfectionism into the joke, with \*qué rabia\* as a type-1 escape of comic frustration |
| fr | 0 | quatre places, aucun intrus. il va falloir canoniser ce comptoir. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | \*impecable\*. impeccable. ma règle est émue aux larmes. | switch “qué gusto” | 1 | pending native review | 12 w · 3.4 s | — | replace | tout est à sa place. \*qué gusto\*. ma règle peut enfin s’asseoir. | “\*impecable\*. impeccable.” added nothing; \*qué gusto\* (pleasure, type 1) and a ruler that can finally sit down |

### `bancada-part` · reveal, phone

This plate partly right. Intention: credit the points earned. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | tem doce no lugar certo. minha régua reconhece seus méritos. | — | 0 | ✓ | 10 w · 2.9 s | — | refine | uns doces acertaram o endereço. minha régua reconhece seus méritos. | opened like the stage’s bancada-partial, which shows at the same moment |
| pt | 1 | uma parte se encontrou. a confeitaria registra em ata. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | hay dulces en su sitio. mi escuadra reconoce el mérito. | session language | n/a | ✓ | 12 w · 3.4 s | escuadra (6×) | refine | algunos dulces han acertado con la dirección. mi escuadra reconoce el mérito. | opened like the stage’s bancada-partial, which shows at the same moment |
| es | 1 | una parte ha encajado. que conste en acta de pastelería. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | some sweets found their places. my ruler acknowledges the achievement. | — | 0 | ✓ | 12 w · 3.4 s | — | refine | a few sweets got the address right. my ruler acknowledges the achievement. | opened like the stage’s bancada-partial, which shows at the same moment |
| en | 1 | part of the picture matched. the bakery is entering it in the minutes. | — | 0 | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | des douceurs à la bonne place. ma règle en reconnaît le mérite. | — | 0 | pending native review | 13 w · 3.7 s | — | refine | certaines douceurs ont trouvé la bonne adresse. ma règle en reconnaît le mérite. | opened like the stage’s bancada-partial, which shows at the same moment |
| fr | 1 | une partie a trouvé sa place. la pâtisserie le consigne au registre. | — | 0 | pending native review | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `bancada-miss` · reveal, phone

This plate placed, none right. Intention: point to the reference without blame. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | os doces mudaram de endereço. o mapa já está na mesa. | — | 0 | ✓ | 10 w · 2.9 s | — | refine | o roteiro era outro. o mapa já está na mesa. | repeated the stage’s bancada-none (the sweets moved house), which shows at the same moment |
| pt | 1 | essa bancada tem opiniões próprias. a referência também. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | los dulces han cambiado de domicilio. el plano ya está servido. | session language | n/a | ✓ | 12 w · 3.4 s | — | refine | el guion decía otra cosa. la referencia ya está a la vista. | repeated the stage’s bancada-none (the sweets moved house), which shows at the same moment |
| es | 1 | esta bancada tiene criterio propio. la referencia, también. | session language | n/a | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | the sweets changed addresses. the map is now on the table. | — | 0 | ✓ | 11 w · 3.1 s | — | refine | the script had other ideas. the reference is now on show. | repeated the stage’s bancada-none (the sweets moved house), which shows at the same moment |
| en | 1 | this counter has opinions. so does the reference. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | les douceurs ont changé d’adresse. le plan est maintenant sur la table. | — | 0 | pending native review | 11 w · 3.1 s | — | refine | le scénario en avait décidé autrement. la référence est à l’affiche. | repeated the stage’s bancada-none (the sweets moved house), which shows at the same moment |
| fr | 1 | ce comptoir a ses idées. la référence aussi. | — | 0 | pending native review | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `bancada-empty` · reveal, phone

This plate left empty. Intention: let the reference speak. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | a bancada ficou livre para o grande desfile da referência. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | os pratos aguardam. a composição já pode se apresentar. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | la bancada ha dejado sitio al gran desfile de la referencia. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | los platos esperan. la composición ya puede hacer su entrada. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | an open counter for the reference’s grand parade. | — | 0 | ✓ | 8 w · 2.3 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the plates are waiting. the composition may make its entrance. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | un comptoir libre pour le grand défilé de la référence. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | les assiettes attendent. la composition peut faire son entrée. | — | 0 | pending native review | 8 w · 2.3 s | — | refine | les assiettes attendent. la composition entre en scène. | “peut faire son entrée” was also in the stage’s bancada-none at the same moment |

### `cards-right` · reveal, phone

This guess accepted. Intention: confirm the guess. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | o palpite deu ponto. e olha que nem precisei sujar o fouet. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | \*eso\*, é isso! o dicionário pediu a receita por escrito. | switch “¡eso es!” | 1 | ✓ | 9 w · 2.6 s | dicionário (7×) | refine | \*¡eso es!\* o dicionário pediu a receita por escrito. | “\*eso\*, é isso!” split the idiom and translated it; ¡eso es! is the whole expression |
| es | 0 | ese significado está clavado. el diccionario acaba de ganar un delantal. | session language | n/a | ✓ | 11 w · 3.1 s | delantal (7×), diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | ¡eso es! la palabra ya puede fichar en el obrador. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | word served, chef. my dictionary would like the recipe. | — | 0 | ✓ | 9 w · 2.6 s | dictionary (7×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | \*eso es!\* spot on. even the index is licking its fingers. | — | 0 | ✓ | 9 w · 2.6 s | — | refine | spot on. even the index is licking its fingers. | “\*eso es!\*” lacked its opening mark and was translated by “spot on” at once; the English stays |
| fr | 0 | touché ! voilà un verbe bon pour le service. | — | 0 | pending native review | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | \*sí\*, c’est ça ! mon dictionnaire demande une deuxième portion. | — | 0 | pending native review | 9 w · 2.6 s | dictionnaire (8×) | refine | c’est ça ! mon dictionnaire demande une deuxième portion. | removed a bare \*sí\*, a tic |

### `cards-miss` · reveal, phone

This guess not accepted. Intention: the verb shows itself; no blame. Spoiler risk: low: the wrong text stays private.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | verbo revelado. vou fingir que não ensaiei essa entrada no espelho. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | a palavra abriu o jogo. o suspense pode tirar o avental. | — | 0 | ✓ | 11 w · 3.1 s | avental (9×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | el verbo se ha descubierto. mi entrada llevaba ensayada desde ayer. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | la palabra lo ha contado todo. el suspense puede irse a casa. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | the verb is revealed. I have rehearsed this entrance in three mirrors. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | the word has told all. suspense may take off its apron. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | le verbe est révélé. j’ai répété cette entrée devant trois miroirs. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | le mot a tout raconté. le suspense peut retirer son tablier. | — | 0 | pending native review | 11 w · 3.1 s | tablier (7×) | keep | — | fulfils the cue; no Spanish needed here |

### `cards-empty` · reveal, phone

No guess (a pass is silent). Intention: the verb gets its premiere anyway. Spoiler risk: low.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | a palavra se revelou. fez questão da entrada triunfal. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | sem palpite, mas com revelação. o verbo não perde a estreia. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | la palabra se ha revelado. exigía una entrada triunfal. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | sin propuesta, pero con estreno. el verbo no se pierde su gran noche. | session language | n/a | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | the word is revealed. it insisted on a proper opening night. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | no guess, still a grand reveal. this verb never misses its premiere. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | le mot est révélé. il tenait absolument à sa première. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | pas de proposition, mais une grande révélation. le verbe ne rate pas son entrée. | — | 0 | pending native review | 14 w · 4.0 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `win-eyes` · result, stage + winner

Winner by points, no extra. Intention: crown the eye. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | vitória à vista. parem as batedeiras: temos fiscalização de migalhas! | — | 0 | ✓ | 10 w · 2.9 s | migalha (6×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | venceu o olhar. minha vitrine solicita proteção diplomática. | — | 0 | ✓ | 8 w · 2.3 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | atenção, confeitaria: esse olhar merece moldura, pedestal e iluminação própria. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | ¡que repiquen las cucharillas! ese ojo merece palco propio. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | alzad la manga pastelera. hoy nombramos inspector de migas. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | stop the mixers! a victory for the eye. crumbs everywhere, take notice. | — | 0 | ✓ | 12 w · 3.4 s | crumb (8×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | that eye wins. my display has requested diplomatic protection. | — | 0 | ✓ | 9 w · 2.6 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | \*¡bravo!\* this eye needs a frame, a pedestal, and entirely unnecessary lighting. | — | 0 | ✓ | 12 w · 3.4 s | — | refine | bravo! this eye needs a frame, a pedestal, and entirely unnecessary lighting. | bravo is shared with Portuguese, English and French; marking it as Spanish was wrong |
| fr | 0 | arrêtez les batteurs ! victoire de l’œil. que les miettes se tiennent bien ! | — | 0 | pending native review | 14 w · 4.0 s | miette (6×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | cet œil a gagné. ma vitrine demande une protection diplomatique. | — | 0 | pending native review | 10 w · 2.9 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | \*¡bravo!\* cet œil mérite un cadre, un piédestal et un éclairage démesuré. | — | 0 | pending native review | 13 w · 3.7 s | — | refine | bravo ! cet œil mérite un cadre, un piédestal et un éclairage démesuré. | bravo is shared with Portuguese, English and French; marking it as Spanish was wrong |

### `win-bancada` · result, stage + winner

Winner by points, no extra. Intention: crown the order. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | segurem minha espátula que eu vou puxar o samba dessa bancada! | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | \*permiso\*, licença pro cortejo. essa vitória sai em carro de sobremesa. | switch “con permiso” | 1 | ✓ | 14 w · 4.0 s | — | refine | \*con permiso\*, que lá vem o cortejo. essa vitória desfila em carro de sobremesa. | “permiso” alone is clipped; “con permiso” is the formula, and the gloss “licença” goes |
| es | 0 | ¡declaro esta bancada monumento nacional del orden! | session language | n/a | ✓ | 7 w · 2.0 s | — | keep | — | shares “orden” with lost-bancada on the losing phones; different joke, kept |
| es | 1 | ¡quieto el rodillo! tenemos una victoria con plano de arquitecto. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | ¡qué categoría! hasta mi escuadra está haciendo reverencias. | session language | n/a | ✓ | 8 w · 2.3 s | escuadra (6×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | I declare this counter a national monument to alignment! | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | hold the rolling pin. a victory with architectural credentials! | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 2 | \*¡qué categoría!\* such class. even my ruler is taking a bow. | switch “¡qué categoría!” | 1 | ✓ | 9 w · 2.6 s | — | refine | \*¡qué categoría!\* even my ruler is taking a bow. | removed “such class”, the gloss of ¡qué categoría! |
| fr | 0 | roulement de fouets ! la brigade salue le grand prix du plan de table. | — | 0 | pending native review | 14 w · 4.0 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | \*maestro\*, quelle table ! ma toque fait une révérence. avec moi dedans. | — | 0 | pending native review | 11 w · 3.1 s | — | refine | quelle table ! ma toque fait une révérence. avec moi dedans. | removed \*maestro\*, Italian as much as Spanish and addressed to no one |

### `win-cards` · result, stage + winner

Winner by points, no extra. Intention: crown the vocabulary. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | o dicionário está de pé. as panelas exigem bis. vitória! | — | 0 | ✓ | 10 w · 2.9 s | dicionário (7×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | temos vitória. essa cozinha acaba de ganhar um verbo: ovacionar! | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 2 | \*¡bravo!\* o avental exige discurso. eu exijo uma entrada ainda maior! | — | 0 | ✓ | 11 w · 3.1 s | avental (9×) | refine | bravo! o avental exige discurso. eu exijo uma entrada ainda maior! | bravo is shared with Portuguese, English and French; marking it as Spanish was wrong |
| es | 0 | ¡el diccionario, en pie! las cazuelas piden otra. victoria. | session language | n/a | ✓ | 9 w · 2.6 s | diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | tenemos victoria. y un verbo nuevo en el obrador: ovacionar. | session language | n/a | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 2 | ¡menudo final! el delantal pide discurso. yo, otro acto. | session language | n/a | ✓ | 9 w · 2.6 s | delantal (7×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | clear the counter. that vocabulary deserves a standing ovation in oven gloves. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | a toast to our wordsmith! actual toast. I brought butter. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | le dictionnaire est debout. les casseroles réclament un rappel. victoire ! | — | 0 | pending native review | 11 w · 3.1 s | dictionnaire (8×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | victoire ! il nous faut un nouveau verbe en cuisine : ovationner ! | — | 0 | pending native review | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 2 | \*¡bravo!\* le tablier exige un discours. moi, une entrée encore plus grande ! | — | 0 | pending native review | 14 w · 4.0 s | tablier (7×) | refine | bravo ! le tablier exige un discours. moi, une entrée encore plus grande ! | bravo is shared with Portuguese, English and French; marking it as Spanish was wrong |

### `win-extra` · result, stage + winner

Winner after a tiebreak. Intention: the extra made it grander. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | foi preciso desempate. tragam o prato de gala. o outro prato de gala! | — | 0 | ✓ | 13 w · 3.7 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | ¡después del desempate! sacad la vajilla buena. la buena de verdad. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | after a tiebreak! fetch the good china. no, the other good china. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | après le départage ! sortez le grand plat. celui qui a son propre placard. | — | 0 | pending native review | 14 w · 4.0 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `lost-eyes` · result, other phones

This phone did not win. Intention: thank without consoling. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | obrigado pelo olhar emprestado. a vitrine nunca mais vai ficar tão à vontade. | — | 0 | ✓ | 13 w · 3.7 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | gracias por prestar esos ojos. el escaparate ya no estará tan tranquilo. | session language | n/a | ✓ | 12 w · 3.4 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | thank you for lending us your eyes. the display will never feel quite so safe. | — | 0 | ✓ | 15 w · 4.3 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | merci d’avoir prêté tes yeux. la vitrine ne sera plus jamais aussi tranquille. | — | 0 | pending native review | 13 w · 3.7 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |

### `lost-bancada` · result, other phones

This phone did not win. Intention: thank without consoling. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | obrigado pela visita à bancada. meu perfeccionismo mandou cumprimentos. | — | 0 | ✓ | 9 w · 2.6 s | — | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | gracias por pasar por la bancada. mi manía del orden manda recuerdos. | session language | n/a | ✓ | 12 w · 3.4 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | thank you for visiting the counter. my perfectionism sends its regards. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | merci pour ta visite au comptoir. mon perfectionnisme te salue. | — | 0 | pending native review | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |

### `lost-cards` · result, other phones

This phone did not win. Intention: thank without consoling. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | obrigado por entrar nessa cozinha de palavras. o dicionário ficou cheio de si. | — | 0 | ✓ | 13 w · 3.7 s | dicionário (7×) | keep | — | fulfils the cue; no Spanish needed here |
| es | 0 | gracias por entrar en esta cocina de palabras. el diccionario está encantado consigo mismo. | session language | n/a | ✓ | 14 w · 4.0 s | diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| en | 0 | thank you for entering this kitchen of words. the dictionary is terribly pleased with itself. | — | 0 | ✓ | 15 w · 4.3 s | dictionary (7×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 0 | merci d’être entré dans cette cuisine de mots. le dictionnaire est ravi de lui-même. | — | 0 | pending native review | 16 w · 4.6 s | dictionnaire (8×) | refine | merci d’avoir poussé la porte de cette cuisine de mots. le dictionnaire est ravi de lui-même. | “être entré” assumed a masculine reader; the new verb needs no agreement |

### `final-draw` · result, stage + every phone

Definitive tiebreak decided by chance. Intention: the tie stood; chance chose. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | minha balança pediu uma segunda opinião. a segunda balança também empatou! | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | — | — | 0 | ✓ | 14 w · 4.0 s | — | new | empate até nos extras. chamei o acaso, o único jurado aqui sem doce preferido. | new: the definitive tiebreak ends in a draw by chance; this option says so without crowning or consoling anyone, since the stage and every phone show it |
| es | 0 | que conste en acta: hasta el fiel de mi balanza se ha declarado neutral. | session language | n/a | ✓ | 14 w · 4.0 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | — | session language | n/a | ✓ | 15 w · 4.3 s | — | new | empate hasta en los extras. ha decidido el azar, el único jurado sin dulce favorito. | new: the definitive tiebreak ends in a draw by chance; this option says so without crowning or consoling anyone, since the stage and every phone show it |
| en | 0 | i weighed the crumbs. even the crumbs demanded a second opinion. | — | 0 | ✓ | 11 w · 3.1 s | crumb (8×) | refine | I weighed the crumbs. even the crumbs demanded a second opinion. | first-person I capitalised, as the editorial rule asks |
| en | 1 | — | — | 0 | ✓ | 16 w · 4.6 s | — | new | tied through every extra. chance had to decide: the only judge here with no favourite sweet. | new: the definitive tiebreak ends in a draw by chance; this option says so without crowning or consoling anyone, since the stage and every phone show it |
| fr | 0 | ma balance refuse de trancher. mon couteau aussi. quelle solidarité ! | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | — | — | 0 | pending native review | 15 w · 4.3 s | — | new | égalité jusque dans les prolongations. j’ai appelé le hasard, le seul juré sans dessert préféré. | new: the definitive tiebreak ends in a draw by chance; this option says so without crowning or consoling anyone, since the stage and every phone show it |

### `draw` · result, stage + every phone

TechnicalDraw from the earlier referee only. Intention: a tie without a winner. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | empate até o fim. nem minha régua resolve. inadmissivelmente magnífico. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| pt | 1 | não temos vencedor. temos um impasse digno do conselho dos confeiteiros. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| pt | 2 | empatados. vou precisar de um avental cerimonial para processar isso. | — | 0 | ✓ | 10 w · 2.9 s | avental (9×) | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| es | 0 | empatados hasta el final. ni mi escuadra lo resuelve. qué escándalo tan bien hecho. | session language | n/a | ✓ | 14 w · 4.0 s | escuadra (6×) | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| es | 1 | sin ganador. este empate requiere pleno extraordinario de confiteros. | session language | n/a | ✓ | 9 w · 2.6 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| es | 2 | empatados. voy a necesitar el delantal de las grandes deliberaciones. | session language | n/a | ✓ | 10 w · 2.9 s | delantal (7×) | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| en | 0 | tied to the end. even my ruler cannot settle this magnificent scandal. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| en | 1 | no winner. an emergency council of pastry chefs may be required. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| en | 2 | a tie. I need my ceremonial apron for this level of deliberation. | — | 0 | ✓ | 12 w · 3.4 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| fr | 0 | à égalité jusqu’au bout. même ma règle ne tranche pas ce magnifique scandale. | — | 0 | pending native review | 13 w · 3.7 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| fr | 1 | pas de vainqueur. il faut convoquer le conseil extraordinaire des pâtissiers. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |
| fr | 2 | une égalité. il me faut le tablier des grandes délibérations. | — | 0 | pending native review | 10 w · 2.9 s | tablier (7×) | keep | — | reachable only while production runs the earlier referee (technicalDraw); can go after the referee release |

### `farewell-eyes` · farewell, stage end + phone outcome

Round closed or result shown. Intention: close the story. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | a vitrine volta à pose de inocente. eu não caio mais nessa. | — | 0 | ✓ | 12 w · 3.4 s | vitrine (14×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | — | — | 0 | ✓ | 14 w · 4.0 s | vitrine (14×) | new | obrigado pelo olhar atento. hoje eu reparei mais em vocês do que na vitrine. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| es | 0 | el escaparate vuelve a hacerse el inocente. a otro con ese cuento. | session language | n/a | ✓ | 12 w · 3.4 s | escaparate (10×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | — | session language | n/a | ✓ | 17 w · 4.9 s | escaparate (10×) | new | gracias por mirar con tanto cuidado. hoy me he fijado más en vosotros que en el escaparate. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| en | 0 | the display is looking innocent again. I am no longer convinced. | — | 0 | ✓ | 11 w · 3.1 s | display (10×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | — | — | 0 | ✓ | 15 w · 4.3 s | — | new | thank you for looking so closely. today I noticed the people more than the pastry. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| fr | 0 | la vitrine reprend son air innocent. je ne suis plus dupe. | — | 0 | pending native review | 11 w · 3.1 s | vitrine (12×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | — | — | 0 | pending native review | 15 w · 4.3 s | vitrine (12×) | new | merci d’avoir regardé de si près. aujourd’hui, j’ai observé les gens plus que la vitrine. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |

### `farewell-bancada` · farewell, stage end + phone outcome

Round closed or result shown. Intention: close the story. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | vou conferir os pratos. por afeto, claro. puro afeto geométrico. | — | 0 | ✓ | 10 w · 2.9 s | — | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | — | — | 0 | ✓ | 14 w · 4.0 s | — | new | foi bom ter vocês na bancada. hoje a companhia valeu mais que o alinhamento. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| es | 0 | voy a revisar los platos. por cariño. un cariño rigurosamente geométrico. | session language | n/a | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | — | session language | n/a | ✓ | 16 w · 4.6 s | — | new | me ha gustado teneros en la bancada. hoy la compañía ha valido más que el orden. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| en | 0 | I shall check the plates. out of affection. strictly geometrical affection. | — | 0 | ✓ | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | — | — | 0 | ✓ | 14 w · 4.0 s | — | new | lovely having you at the counter. today the company mattered more than the alignment. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| fr | 0 | je vais vérifier les assiettes. par affection. une affection strictement géométrique. | — | 0 | pending native review | 11 w · 3.1 s | — | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | — | — | 0 | pending native review | 14 w · 4.0 s | — | new | c’était un plaisir de vous avoir au comptoir. la compagnie comptait plus que l’alignement. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |

### `farewell-cards` · farewell, stage end + phone outcome

Round closed or result shown. Intention: close the story. Spoiler risk: none.

| lang | # | audited text | Spanish | type | oral | duration | repetition | decision | revised text | justification |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| pt | 0 | o dicionário pode descansar. meu drama ainda tem expediente. | — | 0 | ✓ | 9 w · 2.6 s | dicionário (7×) | keep | — | fulfils the cue; no Spanish needed here |
| pt | 1 | — | — | 0 | ✓ | 12 w · 3.4 s | — | new | foi bom dividir essas palavras com vocês. voltem quando quiserem provar outras. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| es | 0 | el diccionario puede descansar. mi drama aún tiene horario de obrador. | session language | n/a | ✓ | 11 w · 3.1 s | diccionario (8×) | keep | — | fulfils the cue; idiomatic Spain register |
| es | 1 | — | session language | n/a | ✓ | 11 w · 3.1 s | — | new | gracias por compartir estas palabras conmigo. volved cuando queráis probar otras. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| en | 0 | the dictionary may rest. my drama still has a kitchen shift to finish. | — | 0 | ✓ | 13 w · 3.7 s | dictionary (7×) | keep | — | fulfils the cue; no Spanish needed here |
| en | 1 | — | — | 0 | ✓ | 17 w · 4.9 s | — | new | thank you for sharing these words with me. come back whenever you fancy tasting a few more. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |
| fr | 0 | le dictionnaire peut se reposer. mon théâtre a encore du service. | — | 0 | pending native review | 11 w · 3.1 s | dictionnaire (8×) | keep | — | fulfils the cue; no Spanish needed here |
| fr | 1 | — | — | 0 | pending native review | 14 w · 4.0 s | — | new | merci d’avoir partagé ces mots avec moi. revenez quand vous voudrez en goûter d’autres. | new: every farewell was a joke; a plain thank-you now alternates with it, so the end can be warm without more words |

## card lines (referee, not changed)

`server/content/card-lines.ts` holds 13 verb-specific lines per language, sent by the referee once the card has flipped. They were read with the same criteria. The referee is not released for narrative reasons, so these are recommendations for the next release that happens for another reason.

| verb | lang | Spanish | recommendation |
| --- | --- | --- | --- |
| amasar | pt | `*amasar*` opens the line | it is the studied word, not a slip: mark it `_amasar_` so it is set in ink as a term. The current client already renders both forms. |
| untar | pt | `*señoría*` | keep: a type-1 ceremonial address that fits the red-carpet joke. |
| saltear | pt | `*señoras y señores*` | keep: the ringmaster’s formula for a circus joke, type 1. |
| all | en, fr | none | keep: English and French open with the meaning (*kneading*, *pétrir*), which is public after the flip. |
| all | es | session language | keep: the lemma opens the line unmarked, as plain Spanish. |

## found and left for later

These came up in the audit and are outside this branch’s scope, or need someone this review cannot replace.

- **French native review.** Every French row is a proposal. Points to put to the reviewer: *souche* in `bancada-all`; *tu* on a phone talking to one person and *vous* on the stage talking to the table (`farewell-*` appears on both, in *vous*); the two switches *¡mira tú!* and *qué gusto*; the gender-free *pousser la porte* in `lost-cards`.
- **The `draw` cue.** Only the earlier referee (`fe8dba7`, still in production on 4 December) sends `technicalDraw`. Once the `4ae7541` referee is live, `draw` can go, with its lines and the selector branch.
- **Card lemma tag.** The illustrated lemma on cards uses `lang="es"`; Ramiro’s Spanish uses `es-ES`. Both are valid; align them when the card interface is next touched.
- **Motifs.** The ojos display is named often because it is the game’s object (vitrine 14× in Portuguese, display 10× in English). Avental (9×), dictionary (7–8×) and crumbs are Ramiro’s props. They rotate across rounds and are kept; a field test should note whether a visitor hears the same prop twice in one match.
- **Echoes kept.** Stage and phone lines that can show together still share a motif in a few places, never an opening or a punchline: `win-bancada` and `lost-bancada` in Spanish (*orden*), `eyes-missed` and `eyes-empty` in Spanish and French (the display), `cards-reveal` and `cards-right` in Spanish (the dictionary, the apron; `cards-reveal` is only the fallback for a card without an authored line).