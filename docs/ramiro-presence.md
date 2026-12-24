# ramiro · presence between events

> **Merged, not wired (11 Dec 2026).** This branch and `claude/keen-gauss-t4jpa2` built two directors for the same thing. Merging both into one line, the screens keep the one from keen-gauss ([ramiro.md](ramiro.md): `useRamiroTalk`, memory, `BITS`), so Ramiro never runs two conversations at once. `src/i18n/ramiro-presence.ts`, `src/ui/useRamiroPresence.ts` and their test stay in the tree as authored material: the asides and the journey matrix below are candidates to fold into `BITS`, not a second runtime.

4 December 2026 · experimental branch `codex/ramiro-presenca-espontanea`

## Product decision

Ramiro is a host, not an alert or a second narrator of the rules. He may volunteer a story in the home, pairing screen and stable lobby, but he stays silent in voting, ready countdown, preparing, active challenges, reveals, pauses, disconnects and errors unless a pre-existing, event-specific performance already owns that moment. Server rules, game state and the public/private reveal boundary do not change.

His unreliable autobiography has three recurring traits: inflated achievements, fictional staff and pastry-shop objects treated as witnesses. The comic movement is usually a self-correction rather than an unrelated joke. Languages have independently authored versions, not direct translations; Spanish in Portuguese/English is a reaction or an identity marker, not a phrase automatically added to every sentence. French is provisional pending a native editor.

## Implementation

- `src/i18n/ramiro-presence.ts` contains authored optional asides for every quiet surface and locale, with a dedicated hook for the initial home cards. The server never generates them.
- `src/ui/useRamiroPresence.ts` owns one small performance state per scene/language/session. The existing event cue gets the first turn when present; after 14 seconds the first optional aside can take over. Later asides need 18 to 23 seconds of quiet. Once the repertoire is exhausted, Ramiro stops speaking until a meaningful scene transition. A contextual home-card hover/focus can trigger one aside after the opening's first 6.5 seconds, with 9.5 seconds of cooldown. The timer resets after input, clicking, focus activity and tab visibility changes. It never runs in a hidden tab, unfocused window or text field.
- Existing `SpeechText`, `Bubble`, `PhoneLine` and `Ramiro` are reused. No new rendering language, animation rig, runtime text generation, live-region announcements, backend messages, audio or gameplay dependency.
- `Home` introduces Ramiro without shifting the three access cards. `Pairing` makes his first remark in the QR scene. `Stage Lobby` and `Phone Lobby` keep their existing occupancy cues first, then let him volunteer further stories while the room is stable.
- `server/test/ramiro-presence.test.ts` checks coverage of all languages, finite sequences, text parsing and that idle dialogue does not use response placeholders. This test is additional to the existing rules/reveal tests.

## Journey matrix

| Moment | Behavior | Explicit boundary |
| --- | --- | --- |
| Public home | Ramiro introduces himself immediately, then tells up to two stories. Hover/focus on access cards provokes a contextual aside with cooldown | Cards remain full interactive links; no automatic navigation |
| Big-screen pairing | QR leads, Ramiro comments on the unusual door and his dubious past | No conversation when disconnected or when an invalid room is reported |
| Stage, empty room | Original reception line first, then jokes about inviting spectators | No repetitive infinite carousel |
| Stage, first arrival | Original welcome first, optional story after waiting | The second arrival interrupts the previous line as a new context |
| Stage, two arrivals | Original pair line first, optional acknowledgement, then quiet | At three people the game takes priority |
| Phone, one or two arrivals | Optional private aside follows the original line after quiet | Disabled while editing nickname and when all three seats are taken |
| Voting / game chosen | Keep existing essential vote summary, instructions and original performance | He opens the vote as a barker and says one line when a vote is missing. No auto-chatter while selecting or counting down |
| Ojos / bancada / cartas | Keep existing referee-bound reveal, player receipts and surprises | No clues, spoilers or speech during concentration |
| Tiebreak, results, outage, exit | Keep existing scene-specific timing and functional feedback | No idle dialogue when recovering or judging |

## Review gates before integrating to production

1. On the preview, inspect 1920×1080 and 1366×768 home/stage and 390×844 and 320×568 home/phone; verify every bubble fits without overlapping commands, QR, inputs, the scene actor or fixed actions.
2. Confirm idle speech actually progresses at the intended intervals while the tab is visible, stops on tab hide and resumes after returning without skipping lines.
3. Confirm moving between home links does not flood the dialogue; keyboard focus receives a contextual aside without repeated screen-reader announcement.
4. Test a two-person game across all three modes with two different phone languages: verify that the new conversational layer appears only before voting, and the original reveal remains free from public answer leakage.
5. Run `npm test`, `npm run typecheck`, `npm run build` and browser rehearsal. Check projection and mobile browser behavior on actual devices. Have a native French speaker review before that locale ships.
6. Do not release by replacing `main` directly: the implementation is based on `claude/keen-gauss-t4jpa2`, which contains additional development not yet merged into `main`. Integrate in dependency order.

## Editorial follow-ups (not automatically shipped)

- Reactions to returning visitors can be added later, if the visitor intentionally remains in the room. Do not collect identity or fingerprinting information for this.
- A quiet-mode preference may matter at a noisy exhibition. It should default to reducing optional motion and idle text only, never hide essential instructions.
- A future guest experiment can compare two timing regimes and count actual remembered quotes vs. interruptions. Prefer observation over maximizing displayed lines.
- Any extra reaction during voting or a live task needs specific proof that it is not competitive interference; do not add it just to fill quiet seconds.
