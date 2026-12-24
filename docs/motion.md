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

The Figma sheet of his 21 performances says there is **no functional rig** in the files. We built one in code instead of asking for one (`src/art/ramiro/`), on one rule: **at rest he is the master, path for path.** Every movement is a displacement of the official points that returns to zero; nothing is redrawn, recoloured or replaced.

- **How:** each performance's SVG is parsed into its points. Parts are found by colour and position (hair and beard are the dark masses high in the drawing, eyes are a white holding a near-black, the earring is the small gold by the ear, the sash and the bow are the pink and green hanging from the waist), plus a few joints per pose written by hand in `anatomy.ts` (feet, hip, neck, shoulders, hands, moustache tips). Every point gets weights, and each frame bends them: head around the neck, upper body around the hip, a crouch that compresses the legs, arms turning around the shoulder with falloff into the sleeve.
- **What hangs follows, late:** hair on two springs (near the scalp stiff, the ends loose) with a ripple that travels from the roots to the tips when the head moves, then a slow wind that never repeats; moustache tips, earring (a pendulum), apron bow and sash each on their own spring. They take the motion of what they hang from, overshoot and settle, so a head turn reads through the whole figure.
- **Eyes:** pupils glance inside the white (never out of it). A blink is a lid, built the way a lid works: skin sliding down over the eyeball, inside the eye only, never a shape laid on the face. The upper lid's edge is the eye's own dark upper line, which travels down with it at its own width; the edge goes from the eye's arch to flatter to a ‿ as it comes down, and meets the lower lid about three quarters of the way down, where the lower lid has risen to meet it. The corners stay where they are. Each lid is one piece of skin in the tone that runs along its side of the eye (never two tones, never the nose's colour). Where a drawing joined the pupil to the outline or to the brow, the lid covers it like the rest of the eye; where a brow's tail is drawn over the eye, it stays as drawn. A shape that only looks like an eye (a highlight in the hair) is not one. Blinks act: a quick involuntary one (shut in about three frames, held one, opened a touch slower), a lingering one (warm moments), a suspicious squint where both lids narrow the eye and hold, a knowing slow blink with heavy upper lids and the cheeks just lifting the lower ones, and a double blink, chosen by the performance; the head dips or lifts a little with it. Where a pose's eyes are already drawn as slits (the complicit close-up), they stay as drawn. Brows are drawn joined to the hair masses and the eye shapes, so they do not move on their own.
- **Beats, not loops:** nod, flourish, hop, celebrate, toss (the hair), puff, twitch (the eyes slide sideways under heavy lids while the head cocks: the lorota forming), glance, double-take, shake, lean-in, hum, gasp, sigh, shrug, and talk, which strings accents to the length of his line and follows its phrasing: at each `|` the bubble holds the rest of the line for a breath, and his body holds too, then comes back with the punchline as its words land. Each is keyframed with anticipation, a hold and follow-through, and added on top of the idle (breath, a weight that never quite settles, eyes that wander), which is value noise, never a period.
- **Temper per scene:** `show` (lobby, result), `lively` (ready, reveals), `watch` (while people play: little, eyes on the island), `calm` (the home, the phones, waiting, pause, cancellation). The temper sets how often he does something on his own; each pose has its own repertoire (crossed arms don't flourish, a celebration doesn't sigh).
- **Still never:** in-betweens drawn by us, morphing one pose into another, cross-fading two poses. A pose change still happens inside the motion: the beat's anticipation goes down, the swap happens at its lowest point, the springs carry over to the new drawing so hair and moustache keep moving through the cut.
- **Framing:** every performance stands on its feet except one, the complicit close-up (`suspense`), which is a bust cut at the waist. His cut never shows: a scene anchors a bust so the cut falls below its frame edge or behind something in front of him (`data-framing="bust"` on the drawing, styled by the scene), and where nothing can hide it (the phone's small Ramiro beside his bubble) he plays its full-figure stand-in. Full figures are never cut by a screen edge or a band of interface either: on the ready screen he stands on the seat rail, and he gets smaller rather than slide under the copy.
- **Nothing opens when he moves:** the masters are knockout drawings (a shape is cut where another lies over it), so before each moving part the rig lays a backing of the colour that lies around it (the ring of the earring, the sash and the bow cut by the apron, the strap above the knot stays put) and long curves are subdivided so a swing bends them instead of tearing them. The scene never covers a gap for him.
- **The face is one piece:** nose, moustache, beard, cheeks and mouth move with the head and nothing else; the hair swings around them but never pulls the face's skin with it. An expression is the whole face reading one thing (the eyes, the lids, the head's tilt), not each part twitching on its own: what doesn't need to move doesn't.
- **No seams:** the masters' pieces abut without overlapping, so a browser's antialiasing lets the page through along every inner edge, even in a still drawing. Under each shape, along each edge where it meets another, the rig lays a thin stroke of its own colour that the neighbour covers: the inner edges close, the outline of the figure stays exactly as drawn.
- **Amplitude follows meaning:** celebration is the biggest move and the rarest; approval is medium; encouragement after a miss is small and comes after the result is already readable. Silence is a choice: while people build or guess, he mostly watches.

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

Every move above has a still equivalent on the same schedule: Ramiro is the master drawing at rest and poses swap without travel, lines appear without movement, signs change without turning, nothing idles. No information exists only in motion.

## what is implemented

| moment | motion | where |
| --- | --- | --- |
| Ramiro, everywhere on the stage | the rig: idle, beats, springs, blinks; one `requestAnimationFrame` loop per Ramiro writing only the paths that changed (about 1 ms a frame on a laptop) | `RamiroRig` in `src/art/ramiro/`; the phone keeps the light `Ramiro` image |
| Ramiro changes pose | the beat's anticipation, swap at its lowest point, springs carried over; a jump for celebration poses | `RamiroActor.swap` |
| lobby | his talk (ramiro.md) chooses what he says and the pose he says it in; the body adds how the room lands on him: a double-take for the first arrival, a hop or a flourish after, surprise when the table is full, a sigh when someone leaves | `LobbyHost` in `src/stage/Lobby.tsx` |
| verdicts | la bancada: crossed arms for 1.3 s before the verdict pose, the line after; cards: up from behind the counter already hopping or nodding; result: a celebration, or a shrug for a draw | the boards and `Result.tsx` |
| ojos, the whole round | Ramiro stands in the shop at full height beside the vitrine (it stands left of center to give him the room; a wide pose grows toward it, never past the picture's right edge). He studies the sweets with everyone; with the covers down he shuts his eyes and hums a little tango, arms open (2.9 s from the drop): he saw nothing, and plays it the same whichever sweet changed; while they answer, and until the reveal speaks, arms crossed; then the event's pose, his line in a bubble above his head. He never looks at one niche before the reveal | `hostMoment` in `src/stage/EyesBoard.tsx` |
| scenes at rest | each leaf of the potted plants sways around its stem (1.6–3°, 4.6–7.5 s, no two in phase), the trailing vine swings from its pot, one flat cloud in the glass tone crosses each window's sky in about a minute; CSS only, no cost measured on the boards at 1× or 4× CPU | `src/art/scene/ambient.module.css`, used by `Plant`, `TrailingPlant` and `ArchedWindow` |
| between challenges | the scene stays while the server prepares the next one; the waiting room appears only if that takes longer than 0.9 s | `useWaiting` in `src/stage/Match.tsx` |
| Ramiro speaks | the bubble rises from his side 300 ms after he settles; words land one by one (45 ms apart) from Light to the line's weight; Spanish words land last in Black and soften to full roundness | `src/ui/Speech.tsx` |
| order ticket (la bancada) | swings in on its clip when a new assembly starts and settles at a slight angle | `OrderTicket` in `src/stage/BancadaBoard.tsx` |
| covers (ojos) | a small lift before dropping, a short settle on the stand; a small press before lifting; all three on the same frames | `src/stage/EyesBoard.module.css` (the pixel test still finds no leak at four screen sizes) |
| reveal (ojos) | the niche lights first, the tag turns to "changed" 380 ms later, the players' markers arrive from 820 ms, 140 ms apart | same |
| reveal (la bancada) | the order ticket and the start line leave, Ramiro squints at the plates (1.3 s) while the attempts hang on the rail one by one, then the verdict pose and his line | recorded and checked frame by frame on the real stage |
| countdown | each second lands with a small anticipation; the digit then softens from `ROND` 0 to 100 as the second runs out; tabular figures | `src/stage/Match.module.css` |
| scores | a new score bumps (0.88 → 1.12 → 1) and softens for a beat | `src/stage/SeatRail.module.css` |
| chosen game | its name arrives from ExtraLight to Black | `src/stage/Ready.module.css` |
| winner | the name in Allo's celebratory voice: Black, `ROND` 100, two flat palette layers behind, letters landing one by one at slightly different angles for short merit winners. A final draw shows the complete name and marker immediately on both screens. Long names wrap by word | `src/stage/Result.module.css` |
| language choice | the chosen greeting swells from Light to Black and softens a little, with a check beside it | `src/play/LangChoice.module.css` |
| the cloth between acts | the awning falls in the color of the game, the scene changes behind it, it rises; on every screen, only on the hinges of the evening | `src/stage/Curtain.tsx` |
| the three windows | each game's rule in a loop of 7 to 9 s; still on phones until chosen | `src/art/scene/GameWindow.tsx` |
| the cover on the home | peeks every few seconds, tilts under the pointer, lifts on a press; the sweet settles | `src/art/scene/TastingCloche.tsx` |
| a vote or an answer arrives | the person's marker is set down on the rail, once | `src/stage/SeatRail.module.css` |
