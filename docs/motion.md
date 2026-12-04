# motion direction

How things move in ¿probamos?, what that was based on, and what was actually examined. Motion follows the same rule as the illustration: it comes from the official drawing and never invents anatomy.

## what was examined

Videos were downloaded from the shot pages and measured frame by frame (motion energy per frame at 30 fps, then contact sheets of each event). Pages that still exist were recorded live in Chromium.

| reference | what was examined | what it shows | where it lands |
| --- | --- | --- | --- |
| Raivu Motion Lab, *Gojo Satoru · Correct & Wrong State* (Dribbble 27494872, Rive) | the 12.5 s video, frame by frame | **Right answer:** about 200 ms of held anticipation (a crouch), one drawn smear frame (about 70 ms) of flat arcs, then the extreme pose held for about 500 ms with small life inside it, and a return through a single in-between. **Wrong answer:** the button reacts first; the character answers about 70–130 ms later with a much smaller anticipation and a shrug that is held. Mistakes get less amplitude than successes, never a punishment. | Ramiro's pose changes: anticipation, a swap hidden inside fast motion, a hold. A smaller, gentler reaction to misses. Input feedback is instant; Ramiro comes a beat later. |
| Matthew Jedrzejewski, *Interactive character animation* (Dribbble 25933356, Rive) | the 23 s video, frame by frame | Idle characters keep a very small life (breathing, a blink); entrances arrive with their secondary elements staggered (props fall in on arcs), land, squash, settle about 1.6 s later. A "..." on the face carries the thinking state. | Ramiro's entrance and idle. The waiting state shows thinking dots rather than a spinner. |
| Matthew Jedrzejewski for Unfold, *UI Transition · Magic of Rive* (Dribbble 25906383) | the 29 s video, energy curve and contact sheets | Transitions start from the element that was touched (a circle grows from the button) and their energy peaks in the first ~15% of the duration, then settles for 300–900 ms. Content inside reacts as secondary motion. | Stage changes start from the object that caused them (a sign turns, a ticket drops from its rail, a lamp lights its niche). Fast out, long settle. |
| Matthew Jedrzejewski, *Luvu Fitness Mascot* (Dribbble 27460827) | the shot page and its four videos (downloaded) | A mascot driven by state with lip sync across 20 languages, built on a full rig. | A reminder of what a rig makes possible, and of what Ramiro doesn't have yet (below). |
| Aurélia Durand · Granyon (Awwwards Site of the Day, 8 Feb 2021) | Granyon's written case and the case page captured earlier. **The 2021 site no longer exists:** aureliadurand.com is now a different site (recorded: a photo with a type menu), the Wayback snapshot doesn't render here, and the Awwwards page didn't expose its video. | Layers of the illustration move individually; characters "dance around the pages"; details are magnified; small and big effects with every interaction; a wavy page transition taken from her own animated videos. | Scenes move as layers of the drawing (a lamp, a sign, a ticket), not as UI boxes. Motion is taken from the illustrator's own vocabulary: Ramiro's official effect lines. |
| Rive, character animation and state machines (rive.app docs and use-case page) | documentation only | A state machine chooses between authored animations from inputs (booleans for states, triggers for one-off events). | The same model, without Rive: game states pick Ramiro's pose, line and reaction; one-off events (a reveal, a confirmation) are triggers. Rive stays a later option if an illustrator builds a rig. |

## Allo in motion

The official site, [allo.joshpuckett.me](https://allo.joshpuckett.me/), was recorded live and its stylesheet read (58 `@keyframes`). The font files were inspected with fontTools.

**What the font really supports.** The variable release has three axes: optical size `opsz` 9–32, weight `wght` 100–900 and roundness `ROND` 0–100 (default 50). Features include tabular figures `tnum`, `case`, fractions, `ss01–ss04` and `cv01–cv05`, and it draws icons (★ ✓ ♥ ⚠ → ↵ §) and every accent of our four languages. Our static Regular, Bold and Black are its instances at `opsz` 14 and `ROND` 50. A variable file pinned at `opsz` 14 and cut to the characters we use (Latin, Latin-1, Latin Extended-A, punctuation, arrows, the three icons) keeps `wght` and `ROND` in **192 KB**, against 178 KB for the three static files, and renders identically at rest (0.07% of ink pixels differ, all anti-aliasing).

**What the site does with it, and why.**

| on the site | how it is built | the reasoning | for ¿probamos? |
| --- | --- | --- | --- |
| A wall of greetings in 30 languages with icons between them; a weight wave travels through it, so emphasis moves around the block; the word under the pointer takes the weight | each word's `wght` animated between Thin and Black, offset in time | weight *is* emphasis; moving weight moves attention without moving the layout | the language choice is a small greeting wall (Olá · Hola · Hello · Salut); the chosen one takes the weight |
| Stickers idling on periods of 5000, 5110, 5220… 6370, 6480… 7740 ms | `st-idle`: a rotation of a few degrees and a bob, each element on its own period | periods that never line up read as alive, not as a loop | Ramiro's idle and the small scene loops use unrelated periods |
| `st-beat`, `st-hop`, `st-tip`, `st-press` | a short burst (8–30% of the cycle) and a long rest; `st-press` moves a keycap down and shrinks its flat inset edge | motion has a rest; a press is drawn as a physical object | the reveal moments act and then rest; buttons already use a flat edge |
| `cz-round`: letters soften and sharpen | `ROND` 0 ↔ 100 at constant weight | roundness is the font's own temperament: crisp to soft without changing size or width much | the countdown digit softens as each second passes; Ramiro's Spanish words are set rounder |
| "POP!" bubble lettering | `wght` 900 + `ROND` 100, letters on slightly different baselines, flat layers of color stacked behind | the friendliest extreme of the font is its celebratory voice | the winner's name, once, in the palette, with flat layers (no blur) |
| Counters that bump and digits that flip in (`lb-bump`, `lb-flip1`); a split-flap board (`dp-flap`) | scale 0.95 → 1.02 → 1 on change; the new digit enters from below at 85% | a number change is an event, but a small one | points on the stage rail bump when they change; timers use `tnum` so nothing jitters |

**What we don't take:** the blur in its entrance keyframes (`al-type-in`, `dl-swap`) goes against the flat language; the endless marquee; any letter deformation the font doesn't draw. Axis motion is kept to short events on a few elements, because animating `font-variation-settings` lays text out again on every frame.

## what Ramiro can and cannot do

The Figma sheet of his 21 performances says it plainly: the layers can be located, but **there is no functional rig**, and joint and continuity tests are still needed. So:

- **Never:** in-betweens drawn by us, bending limbs, non-uniform scaling of the body, morphing one pose into another, cross-fading two poses (it shows two Ramiros at once).
- **Yes:** pose-to-pose with the official poses, as limited animation does. The swap happens inside fast motion (anticipation down, swap at the lowest point, overshoot up, settle), where the eye accepts a cut. The whole figure moves rigidly: translate, and a rotation of a degree or two around his feet. A single frame of flat motion arcs in his own gold, like the effect lines drawn in his celebration poses, can cover a big change.
- **Idle:** a slow weight shift around the feet (under 1°, about 3.4 s per cycle). It stops whenever he speaks or reacts, and is removed with reduced motion.
- **Amplitude follows meaning:** celebration is the biggest move and the rarest; approval is medium; encouragement after a miss is small and comes after the result is already readable.

## timing

| beat | duration | easing |
| --- | --- | --- |
| input acknowledged on the phone | under 100 ms | none |
| anticipation before a pose change | 140–200 ms | ease-in |
| swap, overshoot | 100–140 ms | ease-out |
| settle | 240–320 ms | ease-out |
| Ramiro's line appears | after the settle, 300 ms | ease-out, no typewriter |
| a line stays | 1.8 s + 55 ms per character, then fades over 400 ms | linear |
| scene object reacting (lamp, sign, ticket) | 300–600 ms | fast out, long settle |
| reveal sequence | object first, then the verdict, then the people, 150–250 ms apart | |

## reduced motion

Every move above has a still equivalent on the same schedule: poses swap without travel, lines appear without movement, signs change without turning, nothing idles. No information exists only in motion.

## what is implemented

| moment | motion | where |
| --- | --- | --- |
| Ramiro changes pose | dip 170 ms (ease-in), swap at the lowest point, rise past rest and settle 520–620 ms; bigger for celebration poses | `useRamiroMotion` in `src/art/Ramiro.tsx`, for every stage Ramiro (HTML and inside scene drawings) |
| Ramiro at rest | weight shift around his feet, ±0.55°, on a period of 3.1–4.2 s that depends on the pose, so two Ramiros never sync | same |
| Ramiro speaks | the bubble rises from his side 300 ms after he settles; words land one by one (45 ms apart) from Light to the line's weight; Spanish words land last in Black and soften to full roundness | `src/ui/Speech.tsx` |
| order ticket (la bancada) | swings in on its clip when a new assembly starts and settles at a slight angle | `OrderTicket` in `src/stage/BancadaBoard.tsx` |
| covers (ojos) | a small lift before dropping, a short settle on the stand; a small press before lifting; all three on the same frames | `src/stage/EyesBoard.module.css` (the pixel test still finds no leak at four screen sizes) |
| reveal (ojos) | the niche lights first, the tag turns to "changed" 380 ms later, the players' markers arrive from 820 ms, 140 ms apart | same |
| reveal (la bancada) | the order ticket and the start line leave, Ramiro changes pose, the attempts hang on the rail one by one, his line arrives about 0.9 s after | recorded and checked frame by frame on the real stage |
| countdown | each second lands with a small anticipation; the digit then softens from `ROND` 0 to 100 as the second runs out; tabular figures | `src/stage/Match.module.css` |
| scores | a new score bumps (0.88 → 1.12 → 1) and softens for a beat | `src/stage/SeatRail.module.css` |
| chosen game | its name arrives from ExtraLight to Black | `src/stage/Ready.module.css` |
| winner | the name in Allo's celebratory voice: Black, `ROND` 100, two flat palette layers behind, letters landing one by one at slightly different angles for short merit winners. A final draw shows the complete name and marker immediately on both screens. Long names wrap by word | `src/stage/Result.module.css` |
| language choice | the chosen greeting swells from Light to Black and softens a little, with a check beside it | `src/play/LangChoice.module.css` |
