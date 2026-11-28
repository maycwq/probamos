# art direction notes

The identity comes from the Figma file. This page records how the illustrated universe is used as the place where the games happen, which outside references informed that, and which visual complements are provisional.

## the language of the masters

Measured on the components, not assumed:

- **Sweets** are flat fills built up in tonal passes. Their contours are 2 px strokes on a drawing about 1000 px wide (about 0.2% of the width, invisible at screen size), always in a darker or lighter tone of the material they sit on (`#aa5125` on dulce de leche, `#d7a286` on biscuit), never ink. No gradients, no effects, no cast shadows.
- **Ramiro** has no strokes at all. His contour is a filled shape in dark plum (`#602445`, `#6d2a4f`), also flat.
- The spec's own examples place sweets directly on flat color planes with a label underneath; the official card is a cream front with the verb and a guava back with the meaning.

So inside a scene nothing is outlined in ink. Ink outlines in the games mean feedback only: a target while a piece is held, the slot under the finger, right and wrong.

## where scenes help, and where they don't

| surface | decision | why |
| --- | --- | --- |
| **la bancada** | the most integrated scene: a moss bench, a cream tray with a biscuit edge, one butter dish per slot; loose sweets wait on the bench in front of the tray; on the stage Ramiro presents the tray from beside it | the mechanic is spatial. An empty dish says "a sweet goes here" better than a dashed box, and source and destination read as one place. The slot button is still the whole slot, tap-to-place still works, and outlines appear when a piece is held |
| **ojos de confitero** | a framed composition, not a scene: the lilac plane, three sweets at equal size on one cream counter, numbers below; identical lids for the start and the change | the challenge is memory of three images. Anything decorative near one position could read as a hint, and nothing in the background may move. Ramiro stays out of the challenge |
| **cartas** | editorial and typographic: Allo carries the front; the back follows the spec (guava, meaning, illustration area); the turn lifts, turns and settles; Ramiro reacts once it lands | the discovery is the content. The action illustrations are a production dependency and the card shows their place as "em produção" until they arrive |
| **stage moments** | Ramiro welcomes in the lobby, presents each game in a different pose and side, waits during pauses, celebrates or doubts at the result | the stage is watched from a distance by people who just arrived; one character moment per state is enough |
| **entry, nickname, reconnection, staff** | plain interface | a scene would add nothing to typing a code or confirming a delivery |

## provisional complements

There is no dish, tray or card edge in the Figma library. These were built as the smallest possible shapes, only from palette colors, flat, without outlines or shadows. They are not official assets and should be replaced or approved by the illustrator.

| complement | where | built as | what an illustrated version should follow |
| --- | --- | --- | --- |
| dish | bancada slots, stage and phone | two ellipses: butter surface, biscuit rim | the sweets' lower rims and scalloped edges; tonal contour, no ink |
| tray edge | bancada composition area | a flat biscuit band under the cream tray | the hojarasca and king kong slab edges |
| card edge | stage card | a flat band one tone darker than the face (biscuit under cream, rose under guava) | the physical card design once it exists |

Not built, on purpose: a counter or display case, a cloche for ojos, kitchen props, backgrounds. Each would be a new illustration that has to come from the same hand as Ramiro. If one is commissioned later, the most useful is a bancada surface (counter or tray) that respects the slot geometry in `server/content/bancada.ts`.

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
