# art direction notes

The idea that orders the screens, and how to make a new one, is in [the show](the-show.md).

The identity comes from the Figma file. This page records how the illustrated universe is used as the place where the games happen, which outside references informed that, and which visual complements are provisional.

## product signature

The horizontal signature uses the [official brand masters](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=761-4614). The live library names the set `Brand / Wordmark / Horizontal`. The Ink and Cream component nodes are `761:4618` and `761:4620`. Their SVG export is 1389 × 356. Both question marks and the lower stroke belong to the single drawing. Use the intrinsic ratio, a minimum rendered width of 160 px and clearance of at least the upper dot of the opening question mark. The [identity presentation](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=10-3) describes the colour pairings and protection area.

- Entry, manual code and the released phone use the same `BrandHeader`: Ink on Guava, one centred wordmark and four equal language targets. Inside a match the identity bar reserves its height even when the leave action disappears. The screen owns its page margins, rhythm and bottom safe area. End actions share a flow-based footer, so a short screen can scroll to them without covering the game controls.
- The stage gives the horizontal signature its own space above Ramiro at reception. At farewell the signature and the closing title share a reading edge in the pink bakery arch. During voting, play, reveals and scoring the available space belongs to the game.
- The SVG favicon and the 16, 32 and 48 px PNG frames in `favicon.ico` derive from the Guava browser master (`761:4627`). The 180 px Apple touch icon derives from the full-bleed standard app master (`770:13349`). The site currently has no install manifest or service worker.

## the language of the masters

Measured on the components, not assumed:

- **Sweets** are flat fills built up in tonal passes. Their contours are 2 px strokes on a drawing about 1000 px wide (about 0.2% of the width, invisible at screen size), always in a darker or lighter tone of the material they sit on (`#aa5125` on dulce de leche, `#d7a286` on biscuit), never ink. No gradients, no effects, no cast shadows.
- **Ramiro** has no strokes at all. His contour is a filled shape in dark plum (`#602445`, `#6d2a4f`), also flat.
- The spec's own examples place sweets directly on flat color planes with a label underneath; the official card is a cream front with the verb and a guava back with the meaning.

So inside a scene nothing is outlined in ink. Ink outlines in the games mean feedback only: a target while a piece is held, the slot under the finger, right and wrong.

## depth without effects

The scenes are drawings, not interface panels with pictures on them. Depth is built only with the masters' own means:

- **One light, upper left.** Every cast shadow falls to the right and down, as a solid shape one tonal pass darker than the surface it lands on (`--scene-floor-shadow` on the floor, `--scene-lilac-shade` on the ojos wall, `--scene-butter-deep` on the cartas tiles, `--scene-plum-3` under the vitrine shelf).
- **Every object rests on something.** Each prop, stand, dish and character has a support (floor, shelf, worktop, platform) and a contact shadow under it. Nothing floats.
- **Surfaces have thickness.** A worktop is a top plane, a lighter slab edge, a shadow band under the slab and a cabinet front; a shelf is a top, a lip and an underside.
- **Planes overlap.** Back wall, then furniture, then what stands on it, then the foreground: the island hides the back counter's cabinet, the back-row sweets stand in front of the back counter, the towel hangs over the slab, the easel lip sits in front of the card, Ramiro rises from behind the counter or stands in front of the back counter.
- **Scale is coherent.** Sweets are drawn at hero scale, about the size of Ramiro's head, and each room is scaled to them: counters reach Ramiro's hip, so he can stand full length in the room without being cropped or towering over it.
- **One perspective per scene.** In la bancada every receding edge (island, slab, cabinet side, floor tiles, the shadows) uses the same oblique direction.
- **No CSS shadows, gradients, blur or transparency** inside a scene. The only exceptions are interface states: the dimmed sweets at the ojos reveal and the pieces being dragged.

Scene tones (`--scene-*` in `src/styles/tokens.css`) are tonal passes of the ten brand colors and of the masters (biscuit, dulce de leche, Ramiro's plum and greens). They are used only inside drawings.

## the scenes

| surface | scene | what keeps the game clear |
| --- | --- | --- |
| **ojos de confitero** | a lilac pastry shop: a plum vitrine standing on the floor, with an awning, three arched niches (molding, recessed back wall, a small lamp and its pool of light, glass highlights), stands on the niche floor, a wooden shelf with thickness and a cabinet with price tags. The vitrine stands left of center: the right of the shop is Ramiro's, at full height in front of a window and a floor plant. The vitrine casts its shadow on the wall. | the three niches, stands, lamps and covers are identical and never move; only the covers drop, together. A pixel test paints every sweet green and checks that no green pixel survives under the covers at 1280×800, 1366×768, 1440×900 and 1920×1080. At the reveal the changed niche lights up butter and its tag shows the sweet from before. |
| **la bancada** (stage) | a kitchen in one simplified oblique perspective: depth recedes up and to the right, so the right-hand side faces show and the left ones don't. Back to front: the wall with a window and a shelf, a back counter along it (wooden top with a utensil pot, plates and a jar, butter cabinet), a checkered floor, the island, sized to the composition it holds (marble top, slab, terracotta cabinet, shaded side face, its shadow on the floor), each sweet seated on a low cake stand (plate with thickness, stem, foot) with a bowl and a rolling pin at opposite corners, a towel over the slab, and a floor plant framing the left. Ramiro stands full length on the floor beside the island, at counter scale (the worktop at his hip), with his shadow on the tiles. At the reveal each attempt hangs as an order ticket on a rail across the island front and Ramiro gives a thumbs up, or encourages when nobody got all of it. | the island top is the composition area: the slot geometry is mapped onto it unsheared, so it reads exactly like each phone. Each stand sits on a darker contact core and throws its plate's shadow to the right on the marble; each sweet's contact shadow on its plate follows the measured base of its master (`src/art/sweetShape.ts`), so it rests instead of hovering. The stand keeps the whole silhouette in view. The text sits on the wall above Ramiro. The sweets keep hero scale (about the size of Ramiro's head), as in the poster, and the room is scaled to them. |
| **la bancada** (phone) | the same construction, edge to edge: a strip of wall with the window, the back counter with a jar, plates and a plant on its wooden top, then the worktop, a terracotta tray with the waiting pieces, the slab and the cabinet with a towel. | wall and front are drawings with no pointer events; the worktop content keeps the slot hitboxes, selection, drag, tap, undo and confirm. At 390 × 844 the undo button stays above the confirm bar. |
| **cartas** | a butter kitchen: tiled backsplash, an arched window, a shelf with jars and a plant, a counter with a plum cabinet, a bowl of dough, a utensil pot and a pile of recipe cards. The card stands on a wooden easel and casts its shadow on the tiles. | the card is still HTML so it can turn; the easel lip is drawn in a layer in front of it. Ramiro rises from behind the counter only after the card lands. |
| **result** | Ramiro's stage: an arched proscenium with a valance and pennants, a round platform with steps, a spotlight on the backdrop; Ramiro celebrates a points victory on the platform. | for a final draw Ramiro takes his doubtful pose. The ink half holds the finalists, reason, winner, scores and next-game action. |
| **entry, nickname, reconnection, station key** | interface, not scene: the identity's paper, fields and rules (see below) | a scene would add nothing to typing a code |

## the interface: a page of the identity, not an app

The scenes were already drawn with the masters' own means; the interface around them was not. It had settled into the generic kit: a colored app bar, a title, a paragraph, outlined rounded boxes and a full-width black button, the same skeleton on every state, and a thin progress bar for every clock. Nothing in it came from the identity, so it read as any app.

The identity's own pages show a different way to set information: the poster's big rounded guava field set into cream paper, the lettering filling it, a thin ink rule under a small folio ("02 / cores"), lowercase sentences with a period ("acércate. hay algo por descubrir."), middot rhythms ("juega · descubre · prueba"), the pill tag, ink on guava, butter, moss or lilac. The interface now uses those, and only those. The illustrations are untouched.

### the system

| element | rule | where |
| --- | --- | --- |
| **paper and folio** | the page is cream; where you are is a folio in plum, parts divided by slashes, never an app bar | phone masthead (marker, nickname, "sair" over an ink rule); every phone screen; the stage's game header |
| **the command** | one instruction per state in Allo Black, 36–58 px on the phone and up to 7.6u on the stage, first letter lowered like the poster's voice; names keep their case; on the stage a long command takes two lines in a smaller size instead of being cut | every state on both surfaces |
| **one field** | one rounded plane of color per screen for what matters now: your color in the lobby, the game's color for its intro and controls, moss or butter for a verdict, ink for a pause. Fields are never outlined | phone lobby, vote, intro, ojos shelf, cards table, verdict, result, pause |
| **ink outlines mean feedback** | as in the scenes: a chosen vote, a held tag, focus. Containers never get one | vote choice, focus rings |
| **the rule is the clock** | the identity's rule burns down toward the seconds, with a round head at the burning end; the seconds stay written; the last five turn rose and pulse on the roundness axis | every timer |
| **rows, not cards** | lists are typeset under a 2 px rule with hairlines between items | the table in the phone lobby, the final score, the stage's lobby seats, the stage's scoreboard |
| **one action** | a tall ink pill with a flat plum edge that sinks when pressed; secondary actions are outline pills | phone, station key |
| **small and big moments** | a receipt is a small moment: a moss stamp, tilted, that lands. A reveal is bigger: the field rises with the verdict and the points land in weight. A win is the biggest: your color floods from the bottom and the words swell from light to Black | phone receipt, reveal, result |
| **phone and stage share objects** | the ojos positions are the vitrine's price tags on a lilac shelf; the cards controller holds the same card on its butter table, and its reveal is the guava back; the round code is the same five cells on the stage and on the phone | ojos, cards, code entry |
| **calm while waiting** | when the phone has nothing to do it places a left-aligned command near the vertical centre under a small "look" mark: the stage is where things happen | waiting states |

### what each reference taught

Only text sources could be read from this environment: Dribbble, Cosmos and Awwwards could not be opened here, so no visual work from them is claimed. What was read:

| reference | what was read | principle | where it lands | what we don't take |
| --- | --- | --- | --- | --- |
| Duolingo, *shape language* (blog, 2020) | the article | "a strategic variety of shapes and sizes" makes rhythm; mission-critical shapes get room to be "clearly silhouetted"; too many details "distract from the main point" | extreme size contrast between command and supporting text; one field per screen; no decoration on the interface | their green, their 3D buttons, their characters |
| Duolingo, *streak milestone* and *building character* (blog) | the articles | "timing is everything"; milestones are a transformation, not a minor flourish; correct answers get their own reaction, runs of them a bigger one | three intensities: stamp, verdict, win | streak mechanics, rewards |
| Google, *expressive Material design* research (design.google, CHI '26 abstract) | the article and the abstract | size, shape, color and containment helped people find the key element faster (up to four times in one test, 33% faster fixation across 10 apps); but "a strong minority" prefers calmer versions, and removing text labels or breaking basic paradigms hurt usability | the one action is big and high-contrast; every expressive element keeps its words (seconds as text, labels on choices); waiting screens are calm | Google's shapes and motion |
| Jackbox, *design principles* (Built In) and *PP10 art* (Jackbox blog) | the articles | "one task at a time, make sure they always know what to do next"; the phone never asks for several choices at once; art should be striking "without distracting from the gameplay", tied to the mechanics | one command per state; controllers built from the stage's objects | their per-game art styles |
| WarioWare (CMU paper, Mario Wiki, Iwata Asks, via search results) | secondary descriptions | each microgame starts with a one- or two-word instruction, alone, with a picture | the command as the first and largest thing on every screen | the speed and chaos |
| Spotify Wrapped 2023 (It's Nice That) | the article | a layered system that can be "dialed up and dialed down" and has to work "in small, big, wide, narrow; in different languages" | the same few elements, at different intensities, on a 320 px phone and a 1920 px stage, in four languages | the "no grid, no rules" look |
| *Juice it or lose it* (Jonasson and Purho, 2012, via summaries) | secondary descriptions | easing, small reactions and flashes make actions feel alive; overused, they become noise | motion only on state changes (a press, a choice, a receipt, a verdict); nothing loops while you read except the waiting mark's blink | screen shake, particles |

Checked at 320 × 568, 375 × 667 and 390 × 844 on the phone, at 1366 × 768 on the stage, in Portuguese, Spanish and French, and with reduced motion (every new animation has a still state).

## provisional complements

Nothing below exists in the Figma library. Each piece is built from flat shapes in palette tones, in named layers (`data-layer`), so an illustrator can replace it piece by piece. They are not official assets.

| complement | file | where |
| --- | --- | --- |
| dish | `src/art/Dish.tsx` | bancada slots, stage and phone |
| cake stand | `src/art/scene/Pedestal.tsx` | ojos niches |
| low display stand, sweet contact shadow | `src/art/scene/DisplayStand.tsx` | bancada composition on the stage |
| cake cover | `src/art/scene/Cloche.tsx` | ojos covers (steep sides so it hides any sweet's whole box) |
| awning, wall shelf, jar, plant, rolling pin, towel, cabinet front | `src/art/scene/parts.tsx` | all scenes |
| tiles, arched window, pendant lamp, glass dome, side table, doily, plate stack, utensil pot, trailing plant, bowl, card pile, contact shadow | `src/art/scene/room.tsx` | all scenes |
| phone station strips | `src/art/scene/StationStrips.tsx` | bancada on the phone |
| card edge | `src/stage/CardsBoard.module.css` | stage card (biscuit under cream, rose under guava) |

Props never include sweets: in ojos and la bancada an extra sweet in the room could be mistaken for part of the challenge.

The 32 independent action masters live under `Illustration / Cocina / [verbo]` in [03 · brand assets](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=706-25580). The exports in `public/art/cards/` retain the component viewBox, paths and internal artwork, with the surrounding library board removed. The server catalog binds a stable card ID to its SVG. The stage decodes the current action in preparation. Both surfaces fit the original composition inside a reserved area on the guava back. Their HTML supplies the words and the flip. The Portuguese image description identifies the illustrated action. The verb-to-node and file digest record is in `server/test/card-masters.json`.

## outside references

| reference | what was checked | principle | where it lands | what we don't take |
| --- | --- | --- | --- | --- |
| @online.by.annie, cake and cookie sites (two Instagram reels) | only the cover frame and caption of each; the posts answer 429 to automated access and the video was not watched | ingredients and products as the controls themselves, an obvious destination (a box being filled), progress next to the destination, the instruction written next to the object | bancada: sweets are the things you move, dishes are the destinations, the count of places and pieces sits next to the tray | photographic and 3D rendering, gingham textures, script type, glass, e-commerce panels |
| Aurélia Durand site by Granyon | the live case page (hero and first sections) and its written case | characters and color fields are the structure of the page, not pictures placed on it | Ramiro enters from the edge and crosses color planes; the vote is a shopfront with a window per game | page-wide wavy transitions and cursor play |
| Agency Eats by Isadora | the live page at desktop width | food at large scale against heavy type, one dominant object per section | each game screen has one dominant object: three sweets, one tray, one card | the dark background and dense patterns |
| Jackbox "how to play" | the page text only; the video sits behind a cookie wall | a shared screen plus phones works when joining is one code and the host screen explains the room | QR plus a typed code, seats filling on the stage, a phone that always says where to look | their scoring, speed and audience play |
| Paper Planes, Active Theory / Google | the experiment page description only | a private gesture becomes a shared event | private answers become a collective reveal on the stage | 3D and physics |
| Puzzle Party, Google Arts & Culture | the page description only; the game didn't load here | pieces read better against a surface that contrasts with them; the full picture is revealed at the end | sweets on a cream tray over moss; the reveal shows the right composition next to each attempt | free rotation and grouping of pieces |
| Typographic Superpower Game, OddBird for Adobe | the case study page | type is the interactive object | Allo Black carries the verb and the winner's name | the quiz framing and badges |
| The Journey of the Spanish Words | the experiment page description | meaning lands better after curiosity | the verb first, the meaning only after the turn | AI-driven links: our validation is deterministic |
| Planetoño by tubik | the case page | each step of a sequence has its own intensity | the lobby prepares, the lead-in builds, the challenge focuses, the reveal satisfies, the result is the one ink screen | three.js, Rive, scroll-driven 3D |

Awards were not taken as evidence of usability. Each principle had to fit the rules, the phones people bring to a fair, the palette's contrast rules and the cost of building and testing it.

## reception and farewell scenes

The lobby uses the native vector group [782:15410](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=782-15410) as a single external SVG. The landscape crop covers the viewport. The invitation and access controls follow the arches in the 1672 × 941 drawing. On portrait displays the signature and seats lead into a full-width reception window. The left column hosts the live Ramiro pose, the middle arch holds the invitation and seats, and the right arch frames a dynamically generated opaque QR with a four-module quiet zone. The occupancy and language controls sit on the counter front. The invitation centres on the middle opening. Seat markers and names share a reading edge. The lobby still works on its solid fallback while the drawing is unavailable.

The public home at `/` implements [the interactive landing poster, 797:11515](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=797-11515). The poster was flattened with Ramiro baked into its shapes, so the page uses `public/art/scene/landing-cena.svg`: the same 1920 × 1080 poster without his 81 paths, the arch band, pillars and wall rebuilt inside his silhouette from edges measured on the drawing (two passes keep the artist's order, where pieces of the arch and the bottle cap were laid over his hair). Ramiro is the isolated welcome pose, which is the same drawing, set at `translate(948 145.3) scale(.787)` in poster coordinates and animated by the rig; the same scene, clipped below the counter top (y 781), is drawn again over him so he always stands behind the counter. The welcome master differs from the poster's in small details (the striped shirt is a stronger pink, the hem behind the counter is drawn differently); the welcome master wins. It is generated by `scripts/landing-cena.mjs`. The signature, invitation and two illustrated links are HTML. The notebook opens the stage and the phone opens code entry. Portrait moves the editorial text above the landscape and stacks the links on smaller screens.

The stage and phone thank-you screens use [the separate bakery scenery, 787:16026](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=787-16026). An independent approval pose stands at the left. The pink wall holds the farewell, with the next-round instruction on the counter. Portrait keeps the localized title above the bakery and Ramiro’s line inside the arch. Cancellation and departure retain their distinct functional copy.

## editorial alignment

Use the inherited `text-align: start` for headings, descriptions, instructions, status messages and dialogue. All four supported languages read left to right. Position the whole column in the clear part of the illustration, then line its contents up to one leading edge. Apply the same rule to SVG copy, including the kitchen order ticket. When the composition reflows, keep a readable column and its gutters.

For vertical placement, measure the visible opening at the width occupied by the text. Project its upper and lower bounds through the same scale and crop as the artwork. Centre the complete group at its natural height so a translated heading or an extra line of instructions can grow in both directions. The landing uses the cream arch down to the counter lip, the reception uses the arch shoulders down to the glass dome, and the farewell uses the valance down to the pastry. In portrait the farewell gives the heading its own surface and centres Ramiro’s line between the valance and his pose. On the cards table the tile rail defines the lower edge of the results area.

A compact control can centre its label within its target. Code cells, seat markers, countdowns and vitrine tags centre on the slot or sweet they identify. The timer keeps a fixed numeric edge as the seconds change. Illustrations, QR codes and signatures can also sit centrally within their own panels.
