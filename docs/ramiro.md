# Ramiro's head

Ramiro is a pastry chef from Spain who has lived long enough in Brazil to be wrong in both languages with total confidence. He is not a joke dispenser: he is someone funny who happens to live in ¿probamos?. This page says how he decides what to say, when, and when to keep quiet. The verbal identity pages in Figma stay the source for who he is; [languages.md](languages.md) says how the languages mix and [narrative-direction.md](narrative-direction.md) which game events he reacts to.

## Two ways of speaking

| | event lines | asides |
| --- | --- | --- |
| what | his reaction to something the game did: a welcome, a vote, a reveal, a result | things he says on his own: a story, a word that means something else next door, a dry remark, a comment on the hour, a callback |
| where | `src/i18n/ramiro-voice.ts` (`VOICE`), chosen by `ramiroScene` in `src/i18n/ramiro.ts` | `src/i18n/ramiro-talk.ts` (`BITS` and `TALK`), chosen by `chooseBit` in `src/i18n/ramiro-mind.ts` |
| when | the moment the state happens | in the quiet stretches around it, paced by `useRamiroTalk` (`src/ui/useRamiroTalk.ts`) |
| same on every device? | the same event gives the same line on every screen watching it; a phone gets its own alternative so the stage and the phone don't say the same thing at once | no: each device has its own conversation |

Every event cue has at least two alternatives, and the lobby cues four. Within a match the alternatives rotate by round; across matches the device prefers the one it said least recently. Once chosen, a line stays put for that event through re-renders and reloads.

- **The screen and the phones never echo each other.** A cue both can say (the lobby, the vote, the result) is split between them: the screen uses every other option, the phones the rest, so a phone never repeats what the big screen said, at the same moment or a match ago. Asides for the result are split the same way.
- **A phone can run out of reactions.** When a phone has already used every reaction to one kind of moment in a match (its fourth miss in the cards, its fourth locked answer), Ramiro just looks: the pose without the words, until the next match. The big screen does not do this, since a new group arrives every few minutes.

## What he remembers

`src/ui/ramiroMemory.ts` keeps, per device, which lines and asides were said and when, which story chapter comes next, and which game moments happened in which room (`cue:win-…`, `cue:lost-…`, `cue:result`). The stage keeps it in `localStorage` (the same Ramiro at the same stand all day); phones and the home keep it for the tab (`sessionStorage`). It never stores a nickname, an answer or a score. It is pruned to the last 400 things said and 120 event choices. Without storage he still works; he only repeats himself sooner.

## How he chooses an aside

Each aside in `BITS` declares where it can be said (`pools`: pairing, room, back, left, phone, locked, result, home, silence) and what kind it is (`quip`, `tale`, `word`, `dry`, `time`, `callback`, `silence`), plus optional conditions: seats at the table, hours, weekdays, outcome, game, surface, a home topic, a story chapter, or earlier lines it needs (`after`). A language only offers the asides written for it: a false friend that works between Portuguese and Spanish is not translated into French, it is replaced by one that works there.

The director (`chooseBit`) filters what fits and weighs the rest:

- **Freshness first.** Something said on this device within the cooldown (3 h on a stage, 12 h on a phone or the home) is never said again: when everything that fits is used up, he keeps quiet rather than repeat himself. After the cooldown it competes again, slightly lower.
- **Openers open.** The first thing he says in a place is an opener or a remark about the hour when one is fresh, never a tale or a vocabulary bit.
- **Rhythm.** No two of the same kind in a row (dry remarks excepted), no two language switches in a row, a dry line is likelier right after a long one, and one remark about the hour per half hour.
- **Continuity.** The next chapter of a story he started (the flan that crossed the Atlantic, the informant crumb, the 1998 contest he lost to a pão de queijo) outweighs a new thought; a story left for more than 12 hours starts over. A running gag only comes back after its setup was said on this device; a callback to a game moment only happens in the same room within 45 minutes.
- **A little chaos.** The draw is weighted, not deterministic, so two afternoons at the stand don't play the same.

If nothing fits, he says nothing.

## When he speaks on his own

`PACE` in `ramiro-mind.ts` sets, per place, how soon he starts, the growing gaps between asides (each ±20%), how many he says, and what happens after:

| place | first aside | then | after the last |
| --- | --- | --- | --- |
| stage, waiting for someone to scan | 1.5 s | 5, 7, 9, 12, 15, 20 s | a thought every 40–70 s, while he has fresh ones |
| stage, room lobby | once the event line is read | 5, 8, 11, 15, 20 s | one line about the silence, then a thought every 45–75 s |
| phone lobby, only when no big screen watches the room | once the event line is read | 9, 14 s | quiet |
| phone, answer locked in bancada or cards | once the event line is read | 8 s | quiet; never past the deadline |
| stage result | once the event line is read | 6, 9 s | quiet; never past the result hold |
| phone result | once the event line is read | 8 s | quiet |
| home | 0.9 s | 5, 8, 12, 16 s | quiet |

The gaps count from the moment a line leaves, and each varies ±20%. "Once the event line is read" is its reading time plus about a second.

He also:

- **starts over when the scene changes:** someone arrives, leaves, the language changes or a match ends. Someone leaving is itself the occasion: he speaks to it after 0.9 s. A group coming back from a match gets a remark about what just happened in that match (the eyes, the bench, the cards, a draw, an extra) instead of the welcome again;
- **waits for people:** nothing while an input has focus, while the tab is hidden, or within 4 s of a tap or a key;
- **never talks over the game:** silent during a challenge, during outages and while answers are written; an aside that would still be on screen at the deadline or at the end of the result is not started;
- **leaves the stage to the stage:** when a big screen watches the room, the phones get no lobby asides;
- **gives the reader time:** a line stays for its reading time on that surface, a `|` in a line is a beat (half a second) before the rest appears, and the bubble fades out before the next;
- **on the home,** can be nudged: lingering on a card (400 ms with the mouse, or focusing it) makes him think of something about it, at most once per card and once every 5 s.

Nothing moves when he speaks or goes quiet: on a phone the bubble keeps its space, on the stage's result the column keeps room for four lines, and on the reception wall the bubble widens toward the invitation and sets a long line a little smaller instead of growing into the ¿probamos? signature (`npm run test:browser` checks every line against it).

## Writing an aside

- One idea, one switch of language at most. Spanish is marked `*así*`, Portuguese inside a Spanish line `~assim~`, a beat `|`. Lower case, except the English *I*.
- The mixing is the joke, not the decoration: a false friend that changes the meaning (*propina*, *embarazada*, *exquisito*), an idiom taken literally, a self-correction that makes it worse. Never a word followed by its translation.
- Not every line is a joke. A dry, surprisingly normal remark (“oi.”, “às vezes eu só fico aqui. | e está tudo bem.”) after a long story is often the funniest thing he says.
- Tales are told with total conviction, in chapters, and never as the first thing he says.
- He comments, invites and confesses; he never instructs, never mocks a miss, and never talks about a person's answer.
- Add the line for every language where the joke works; give the bit's conditions in `BITS`. `server/test/ramiro-mind.test.ts` checks the marks, the single switch per line, lower case, that every callback refers to something that exists, and simulates three hours at a stand.

## References

The director follows the rule-and-memory approach of game dialogue systems (Elan Ruskin, *AI-driven Dynamic Dialog through Fuzzy Pattern Matching*, GDC 2012), with improv's callbacks and heightening, the benign-violation account of humour (McGraw & Warren, 2010), code-switching as identity rather than translation (Woolard, 1988), the deliberate *portunhol selvagem* of Douglas Diegues, and the Brazilian *contador de causos*, who tells the impossible with a straight face.
