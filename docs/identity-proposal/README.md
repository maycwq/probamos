# identity proposal · not official

Proposal of 24 December 2026 for the wordmark, Ramiro, the twelve sweets and the graphic system. **Nothing here is used by the app.** The official masters stay in `public/art` until the direction is approved. Open `index.html` through any static server at the repository root (`npx vite` serves it at `/docs/identity-proposal/index.html`) to compare, or the page "proposta · identidade (não oficial)" in Figma.

## What the audit measured

| | official | proposal |
|---|---|---|
| Ramiro, distinct fills across drawings | 211 in 13 | 28 in 10 |
| Ramiro, paths per drawing | 60 to 302 | 71 to 107 |
| Ramiro, segments per drawing | about 1,300 to 2,600 | 937 to 1,361 |
| sweets, segments per drawing | 281 to 2,985 | 172 to 1,189 |
| wordmark | one path, 159 segments, 29 small kinks | ten paths, 171 segments |

Worth keeping: the cloud of hair with three hooks, the diagonal jaw, the horseshoe beard, the flared feet of the letters, the tail of the m.

## The idea

A Spanish question has two signs with something in between, as an alfajor has two lids with a filling. Everything is drawn from that:

- **Signature.** The `?` is exactly the `¿` turned half a circle. The signs open, the word is inside.
- **Layers.** Each sweet becomes a stack of bands, lid to lid. It makes posters, packaging and transitions without Ramiro. Some stacks look alike, so the name is always written.
- **Crimp.** One scalloped edge for biscuit, awning, apron and seal.
- **Hook.** The curl of the `¿` returns in Ramiro's forelock and moustache.

This is the drawing side of [the show](../the-show.md); it does not replace it.

## Ramiro: four directions

| | change | verdict |
|---|---|---|
| A | same face, clean curves | too little to act with |
| B | new head | acts well, loses the cloud and the jaw |
| C | tiny head, huge body | another person |
| **D** | official silhouette, features of B | recommended |

D is one drawing with numeric parameters (line of action, hinged lids, brows, mouth, moustache tips, elbows, wrists), so a pose is data and any two poses interpolate. The ten in `source/poses.js` oppose what he feels to what he performs: "de verdad" against "para la galería", "nadie mira" against "la vitrina".

## Motion

`source/motion.js` is a pure function of time. Each channel follows its target on its own spring: eyes first, head after, hands later, and the hair only reacts to the head. Before a big change he gathers the other way. When he is caught, only the lids move.

## Colour and type

The ten brand primitives do not change. Measured contrast: cream on tomato 3.1 and rose on guava 3.0, large type only; cream on rose 5.5, guava on plum 5.0, ink on guava 7.5. Allo stays: it covers every accent of the four languages.

## Two voices

The brand invites and explains, short, in the player's language, and never lies. Ramiro goes truth, filling, truth: a fact, a tall tale in the middle, and an ending as if nothing happened.

## Open

- To decide: whether D is still Ramiro, whether the redrawn wordmark becomes the main one, whether layers and crimp become the base.
- Not verified: recognition and taste with people, print, Spanish and French copy with native speakers. The reference sites could not be opened here, only search summaries.
- After approval: replace the masters, port the ten poses to the rig in the app, redo every situation the 13 official drawings cover, complete the icon set.

## Making files

`node source/export.mjs` writes `svg/`. `cd source && python3 -I type.py` regenerates `type.js` after a change in `strings.json` (needs `fonttools`, `brotli`, `uharfbuzz`); it sets Allo as outlines.
