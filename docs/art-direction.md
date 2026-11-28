# art direction notes

The identity comes from the Figma file. This page records how the illustrated universe is used as the place where the games happen, which outside references informed that, and which visual complements are provisional.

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
| **ojos de confitero** | a lilac pastry shop: a plum vitrine standing on the floor, with an awning, three arched niches (molding, recessed back wall, a small lamp and its pool of light, glass highlights), stands on the niche floor, a wooden shelf with thickness and a cabinet with price tags. Two windows, a side table with a jar and plates, a floor plant. The vitrine casts its shadow on the wall. | the three niches, stands, lamps and covers are identical and never move; only the covers drop, together. A pixel test paints every sweet green and checks that no green pixel survives under the covers at 1280×800, 1366×768, 1440×900 and 1920×1080. At the reveal the changed niche lights up butter and its tag shows the sweet from before. |
| **la bancada** (stage) | a kitchen in one simplified oblique perspective: depth recedes up and to the right, so the right-hand side faces show and the left ones don't. Back to front: the wall with a window and a shelf, a back counter along it (wooden top with a utensil pot, plates and a jar, butter cabinet), a checkered floor, the island, sized to the composition it holds (marble top, slab, terracotta cabinet, shaded side face, its shadow on the floor), each sweet seated on a low cake stand (plate with thickness, stem, foot) with a bowl and a rolling pin at opposite corners, a towel over the slab, and a floor plant framing the left. Ramiro stands full length on the floor beside the island, at counter scale (the worktop at his hip), with his shadow on the tiles. At the reveal each attempt hangs as an order ticket on a rail across the island front and Ramiro gives a thumbs up, or encourages when nobody got all of it. | the island top is the composition area: the slot geometry is mapped onto it unsheared, so it reads exactly like each phone. Each stand sits on a darker contact core and throws its plate's shadow to the right on the marble; each sweet's contact shadow on its plate follows the measured base of its master (`src/art/sweetShape.ts`), so it rests instead of hovering. The stand keeps the whole silhouette in view. The text sits on the wall above Ramiro. The sweets keep hero scale (about the size of Ramiro's head), as in the poster, and the room is scaled to them. |
| **la bancada** (phone) | the same construction, edge to edge: a strip of wall with the window, the back counter with a jar, plates and a plant on its wooden top, then the worktop, a terracotta tray with the waiting pieces, the slab and the cabinet with a towel. | wall and front are drawings with no pointer events; the worktop content keeps the slot hitboxes, selection, drag, tap, undo and confirm. At 390 × 844 the undo button stays above the confirm bar. |
| **cartas** | a butter kitchen: tiled backsplash, an arched window, a shelf with jars and a plant, a counter with a plum cabinet, a bowl of dough, a utensil pot and a pile of recipe cards. The card stands on a wooden easel and casts its shadow on the tiles. | the card is still HTML so it can turn; the easel lip is drawn in a layer in front of it. Ramiro rises from behind the counter only after the card lands. |
| **result** | Ramiro's stage: an arched proscenium with a valance and pennants, a round platform with steps, a spotlight on the backdrop; Ramiro celebrates on the platform with the maicena on its stand beside him. | a technical draw shows Ramiro in doubt and the stand empty: the alfajor stays at the stand. The winner, scores and check code stay on the plain ink half. |
| **entry, nickname, reconnection, staff** | plain interface | a scene would add nothing to typing a code or confirming a delivery |

## provisional complements

Nothing below exists in the Figma library. Each piece is built from flat shapes in palette tones, in named layers (`data-layer`), so an illustrator can replace it piece by piece. They are not official assets.

| complement | file | where |
| --- | --- | --- |
| dish | `src/art/Dish.tsx` | bancada slots, stage and phone |
| cake stand | `src/art/scene/Pedestal.tsx` | ojos niches, result prize |
| low display stand, sweet contact shadow | `src/art/scene/DisplayStand.tsx` | bancada composition on the stage, result prize |
| cake cover | `src/art/scene/Cloche.tsx` | ojos covers (steep sides so it hides any sweet's whole box) |
| awning, wall shelf, jar, plant, rolling pin, towel, cabinet front | `src/art/scene/parts.tsx` | all scenes |
| tiles, arched window, pendant lamp, glass dome, side table, doily, plate stack, utensil pot, trailing plant, bowl, card pile, contact shadow | `src/art/scene/room.tsx` | all scenes |
| phone station strips | `src/art/scene/StationStrips.tsx` | bancada on the phone |
| card edge | `src/stage/CardsBoard.module.css` | stage card (biscuit under cream, rose under guava) |

Props never include sweets: in ojos and la bancada an extra sweet in the room could be mistaken for part of the challenge.

The action illustrations for the cards will be supplied. To integrate one, place it in `public/art/cards/`, set `illustrationRef` and `illustrationStatus: 'approved'` on the card in `server/content/cards.ts`. The stage already preloads it during preparation; phones never receive it before the flip.

## outside references

| reference | what was checked | principle | where it lands | what we don't take |
| --- | --- | --- | --- | --- |
| @online.by.annie, cake and cookie sites (two Instagram reels) | only the cover frame and caption of each; the posts answer 429 to automated access and the video was not watched | ingredients and products as the controls themselves, an obvious destination (a box being filled), progress next to the destination, the instruction written next to the object | bancada: sweets are the things you move, dishes are the destinations, the count of places and pieces sits next to the tray | photographic and 3D rendering, gingham textures, script type, glass, e-commerce panels |
| Aurélia Durand site by Granyon | the live case page (hero and first sections) and its written case | characters and color fields are the structure of the page, not pictures placed on it | Ramiro enters from the edge and crosses color planes; sweets bleed out of the vote bands | page-wide wavy transitions and cursor play |
| Agency Eats by Isadora | the live page at desktop width | food at large scale against heavy type, one dominant object per section | each game screen has one dominant object: three sweets, one tray, one card | the dark background and dense patterns |
| Jackbox "how to play" | the page text only; the video sits behind a cookie wall | a shared screen plus phones works when joining is one code and the host screen explains the room | QR plus a typed code, seats filling on the stage, a phone that always says where to look | their scoring, speed and audience play |
| Paper Planes, Active Theory / Google | the experiment page description only | a private gesture becomes a shared event | private answers become a collective reveal on the stage | 3D and physics |
| Puzzle Party, Google Arts & Culture | the page description only; the game didn't load here | pieces read better against a surface that contrasts with them; the full picture is revealed at the end | sweets on a cream tray over moss; the reveal shows the right composition next to each attempt | free rotation and grouping of pieces |
| Typographic Superpower Game, OddBird for Adobe | the case study page | type is the interactive object | Allo Black carries the verb and the winner's name | the quiz framing and badges |
| The Journey of the Spanish Words | the experiment page description | meaning lands better after curiosity | the verb first, the meaning only after the turn | AI-driven links: our validation is deterministic |
| Planetoño by tubik | the case page | each step of a sequence has its own intensity | the lobby prepares, the lead-in builds, the challenge focuses, the reveal satisfies, the result is the one ink screen | three.js, Rive, scroll-driven 3D |

Awards were not taken as evidence of usability. Each principle had to fit the rules, the phones people bring to a fair, the palette's contrast rules and the cost of building and testing it.
