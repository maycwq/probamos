# identity

Approved on 24 December 2026. This is how ¿probamos? looks and why; `index.html` is the guide with every rule drawn and Ramiro acting live. With the dev client running (`npm run dev:client`) it is at `/docs/identity/index.html`.

## the idea

A Spanish question has two signs with something in between, as an alfajor has two lids with a filling. Everything is drawn from that.

- **Signs.** The `?` is exactly the `¿` turned half a circle. They open, the word is inside.
- **Layers.** Each sweet becomes a stack of bands, lid to lid: posters, packaging, transitions, without Ramiro. Some stacks look alike, so the name is always written.
- **Crimp.** One scalloped edge for biscuit, awning, apron and seal.
- **Hook.** The curl of the `¿` returns in Ramiro's forelock and moustache.

This is the drawing side of [the show](../the-show.md).

## signature

| version | for |
|---|---|
| main, horizontal | screens, banners, headers |
| opening, large signs | video, first screen, the entrance |
| vertical, two steps | poster, badge, tall formats |
| signs, icon, avatar, seal | where the word has already been read |

Clear space is the dot of the `¿` on every side. Below 160 px wide, use the icon. Ink on light grounds, cream on ink, plum or rose. Never stretch it, crop its signs or set the name in Allo.

## Ramiro

Someone who controls himself badly: he feels one thing and performs another. He is one drawing with numeric parameters (`src/art/ramiro/draw/figure.ts`), so a pose is data and any two poses interpolate. There are 29 in `performances.ts`: 13 the game plays (`ACTS`), 8 scenes for pieces (`SCENES`) and 8 that complete the sheet of 21 (`PORTRAITS`).

- One intention per piece, one Ramiro per scene.
- Full figure, below the belt or at the collar. Hands, moustache and the cloud of hair stay whole.
- **Anatomy.** Hair to chin is a third of his height and the head sits over the shoulders, on a short neck. The trunk is one volume down to the hem of the apron, widest at the belly. Upper arm and forearm have a fixed length (`bones` in `figure.ts`): a pose places the hand and says to which side the elbow points, and an elbow drops unless the gesture lifts it. Feet open outwards; a hand on the hip goes behind it.
- **The lash is the edge of the upper lid**, thickening to a flick at the outer corner. It travels with the lid. Never draw it as a stroke beside the eye.
- How he moves is in [motion](../motion.md); how he talks, in [ramiro](../ramiro.md).

## colour and type

Ten primitives, no gradients. One ground leads, ink writes, a third colour calls. Measured contrast: ink on cream 14.1, ink on guava 7.5, cream on plum 9.4, cream on rose 5.5, guava on plum 5.0; cream on tomato 3.1 and rose on guava 3.0 are for large titles only.

Allo: Black in lower case for titles, Bold for labels, Regular for the rest.

## two voices

The brand invites and explains, short, in the player's language, and never lies. Ramiro goes truth, filling, truth: a fact, a tall tale, and an ending as if nothing happened. Rules never pass through him.

## making files

Change the drawing, never the exported file.

| command | writes |
|---|---|
| `node scripts/brand/build.mjs masters` | `public/art`: signature, icons, sweets, Ramiro, the home scene, and their measures in `src/art` |
| `node scripts/brand/build.mjs kit` | `svg/`: signature versions, scenes, layers, icons, posters, patterns |
| `node scripts/brand/cards.mjs` | the 32 cooking cards and their digests |

Without an argument the first writes both. `cd scripts/brand && python3 -I type.py` regenerates `type.js` after a change in `strings.json` (needs `fonttools`, `brotli`, `uharfbuzz`); it sets Allo as outlines.

In Figma: signature, colour, type, graphics, voice, pieces and brand components on [marca](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=10-3); the drawings on [universo ilustrativo](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=10-5) and [ramiro](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=893-36547); files ready to export on [assets](https://www.figma.com/design/tl4WTXeOWDWKUZEbFZyDiG/?node-id=893-36550). The file keeps only the current version.

## limits

- No print proof. Check colour, bleed and ink gain with the printer.
- Recognition and taste were not tested with people. Spanish and French copy need a native reader.
- Still in the earlier drawing: the lobby and farewell scenery, the notebook and phone of the home, and the 24 monochrome sweets in Figma.
