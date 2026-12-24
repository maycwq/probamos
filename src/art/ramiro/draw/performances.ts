import type { Pose } from './figure.ts';

// What he does with his body: every performance is a set of numbers for the same drawing.
// The first thirteen are the ones the game plays (src/art/Ramiro.tsx says when); the rest
// are scenes of the brand, for posters and pieces.

export const ACTS = {
  // Come in: both arms open the shop.
  welcome: {
    lean: 0.85, hip: -0.7, sh: -5, hr: 7, hx: 8, sway: 0.4, lidN: 0, lidF: 0, brN: 0.6, brF: 0.6, px: -0.3, open: 0.62, smile: 1, stN: 0.6, stF: 0.6,
    fe: [392, 968], fw: [226, 800], fh: 'invite', fr: 24, fb: 1, ne: [1232, 1130], nw: [1436, 1072], nh: 'open', nr: 8, lf: [540, 1840, 0], rf: [940, 1840, 0],
  },
  // One thing, with a finger up and the other hand serving it.
  explain: {
    lean: 0.5, hip: -0.5, sh: -4, hr: 9, sway: 0.2, lidN: 1, lidF: 1, brN: 0.55, brF: 0.55, open: 0.52, smile: 0.9, stN: 0.4, stF: 0.4,
    fe: [366, 1022], fw: [330, 752], fh: 'point', fb: 1, ne: [1206, 1160], nw: [968, 1118], nh: 'open', nz: -0.92, nr: -6,
  },
  // Look inside: he holds it low, bends over it and points at the filling.
  focus: {
    lean: -1.15, hip: 1, sh: 3, hr: -7, hx: -34, hy: 26, sway: -0.3, lidN: 0.3, lidF: 0.3, px: -0.75, py: 0.6, brN: -0.1, brF: 0.45, brNt: 0.35, smile: 0.9, mw: 0.9, stN: 0.4, stF: 0.2,
    fe: [330, 1130], fw: [214, 1010], fh: 'invite', fr: 26, sweet: 1.04, ne: [1080, 1196], nw: [800, 1086], nh: 'point', nr: -12, nz: -0.92, nf: 1, lf: [440, 1840, 0], rf: [960, 1840, 0],
  },
  // Hold on: a hand beside the mouth, a secret, the other already saying "perfect".
  wait: {
    lean: -0.5, hip: 0.6, sh: 3, hr: -3, hx: -12, lidN: 0.12, lidF: 0.12, px: 0.62, py: 0.05, brN: 0.6, brF: 0.1, brNt: -0.2, brFt: 0.5, open: 0.4, smile: 0.7, stN: 0.6, stF: 0.2,
    fe: [330, 1130], fw: [404, 880], fh: 'whisper', fr: 2, fo: 1, ne: [1236, 1120], nw: [1040, 1010], nh: 'ring', nr: 20, nz: 0.86, no: 0,
  },
  // Watch the texture: the alfajor against the light, a finger on the chin.
  hint: {
    lean: -0.4, hip: 0.5, sh: -2, hr: 2, hx: -10, sway: -0.1, lidN: 0.34, lidF: 0.34, px: -0.85, py: -0.05, brN: 0.55, brF: -0.1, brFt: 0.3, smile: 0.2, mw: 0.62, stN: 0.1, stF: 0.3,
    fe: [330, 1060], fw: [236, 830], fh: 'hold', fr: 4, sweet: 0.98, fb: 1, ne: [1150, 1180], nw: [828, 936], nh: 'chin', nr: -2, nz: 1, no: 1, nf: 1, lf: [530, 1840, 0], rf: [960, 1840, 0],
  },
  // The verdict, and he already knows it.
  suspense: {
    lean: 0.6, hip: -0.6, sh: -4, hr: 10, sway: 0.3, lidN: 0.52, lidF: 0.52, px: -0.4, py: 0.3, brN: 0.5, brF: 0.5, brNt: -0.15, smile: 0.7, mw: 0.8, stN: 0.7, stF: 0.7,
    fe: [350, 1040], fw: [300, 800], fh: 'pinch', fr: 0, fz: 0.78, fb: 1,
  },
  // Arms crossed. He would like to see that again.
  doubt: {
    lean: 0.7, hip: 0.3, str: 0.2, hr: 6, hy: -6, lidN: 0.46, lidF: 0.46, px: -0.62, py: 0.1, brN: 0.55, brF: -0.4, brFt: 0.6, brNt: -0.1, smile: -0.5, mw: 0.62, stN: 0, stF: -0.2,
    fe: [452, 1136], fw: [952, 1120], fh: 'fist', fr: 0, ne: [1186, 1140], nw: [790, 1040], nh: 'whisper', nr: 14, nz: -0.86, nf: 1, no: 1, lf: [590, 1840, 0], rf: [900, 1840, 0],
  },
  // Hands to his face, one foot in the air.
  surprise: {
    lean: 0.7, hip: -0.5, sh: -2, str: 0.3, hr: 7, sway: 0.6, lidN: 0, lidF: 0, ps: 0.86, px: -0.2, py: -0.2, brN: 0.95, brF: 0.95, open: 0.8, smile: 0.9, mw: 0.9, stN: 0.9, stF: 0.9,
    fe: [440, 1150], fw: [520, 872], fh: 'cheekF', fr: -4, fo: 1, ne: [1170, 1170], nw: [926, 884], nh: 'cheekN', nr: 10, nf: 1, no: 1, lf: [640, 1840, 0], rf: [1262, 1600, -74, 926, 1604], tail: 0.4,
  },
  // Eureka, and it is edible.
  idea: {
    lean: 0.9, hip: -0.8, sh: -5, str: 0.2, hr: 8, sway: 0.5, lidN: 0, lidF: 0, px: -0.5, py: -0.3, ps: 0.94, brN: 0.95, brF: 0.95, open: 0.5, smile: 0.2, mw: 0.72, stN: 0.7, stF: 0.7,
    fe: [350, 960], fw: [270, 690], fh: 'hold', fr: 0, sweet: 1, sr: 6, fb: 1, ne: [1260, 1110], nw: [1380, 920], nh: 'spread', nr: 18, lf: [430, 1800, -14], rf: [950, 1840, 0], tail: 0.3, bx: 250, by: 520, bd: 4, burst: 1,
  },
  // Ladies and gentlemen: this.
  reveal: {
    lean: 1.05, hip: -0.9, sh: -6, str: 0.2, hr: 11, sway: 0.7, lidN: 1, lidF: 1, lowN: 0.1, lowF: 0.1, brN: 0.7, brF: 0.7, open: 0.66, smile: 1, stN: 0.9, stF: 0.9,
    fe: [372, 990], fw: [234, 830], fh: 'invite', fr: 26, sweet: 1.1, sr: -2, fb: 1, ne: [1240, 1100], nw: [1446, 1130], nh: 'open', nr: -4, lf: [480, 1840, 0], rf: [980, 1840, 0], tail: 0.4, bx: 176, by: 620, bd: 0, burst: 1,
  },
  // He won. (You did, but he won.)
  victory: {
    lean: 1.1, hip: -0.9, sh: -7, str: 0.4, hr: 12, sway: 0.9, lidN: 1, lidF: 1, lowN: 0.62, lowF: 0.62, brN: 0.8, brF: 0.8, open: 1, smile: 1, mw: 1.05, stN: 1, stF: 1,
    fe: [352, 900], fw: [300, 640], fh: 'fist', fr: 0, fb: 1, ne: [1270, 1080], nw: [1410, 880], nh: 'fist', nz: -1, nr: -4, lf: [640, 1840, 0], rf: [1030, 1724, 20, 1092, 1506], tail: 0.7, bx: 440, by: 520, bd: 26, burst: 0.9,
  },
  // Approved. In writing, if necessary.
  approve: {
    lean: 0.95, hip: -0.7, sh: -5, hr: 9, sway: 0.5, lidN: 1, lidF: 1, lowN: 0.6, lowF: 0.6, brN: 0.7, brF: 0.7, open: 0.8, smile: 1, stN: 0.8, stF: 0.8,
    fe: [360, 1010], fw: [262, 806], fh: 'thumb', fz: 0.94, fb: 1, ne: [1270, 1120], nw: [1096, 1206], nh: 'fist2', nr: 14, bx: 226, by: 560, bd: -4, burst: 0.9,
  },
  // Again. With the heart, this time.
  encourage: {
    lean: 0.2, hip: 0.4, sh: 3, hr: 1, hx: -8, lidN: 0, lidF: 0, px: 0.3, py: -0.1, brN: 0.85, brF: 0.85, brNt: -0.6, brFt: -0.6, open: 0.34, smile: 0.3, mw: 0.8, stN: 0.2, stF: 0.2,
    fe: [360, 1120], fw: [590, 1050], fh: 'chest', fr: 4, ne: [1240, 1110], nw: [1370, 880], nh: 'wave', nr: 6, lf: [570, 1840, 0], rf: [970, 1840, 0],
  },
} satisfies Record<string, Partial<Pose>>;

export const SCENES = {
  lorota: {
    lean: -0.2, hip: 0.7, sh: 5, hr: -2, hx: -16, lidN: 0.12, lidF: 0.12, px: 0.72, brN: 0.75, brF: 0.35, brNt: -0.2, open: 0.42, smile: 0.6, stN: 0.4, stF: 0.4, swing: -0.4,
    fe: [350, 1120], fw: [588, 1050], fh: 'chest', fr: 6, ne: [1250, 1100], nw: [1290, 850], nh: 'ring', nr: -4, nz: -0.9, rf: [960, 1840, 0],
  },
  escapo: {
    lean: 0.25, hip: -0.2, str: -0.4, hr: -6, hy: 48, hx: 14, lidN: 0, lidF: 0, ps: 0.72, px: 0.85, py: 0.15, brN: 0.8, brF: 0.85, brNt: -0.75, brFt: -0.75, smile: -0.6, mw: 0.42, stN: -1, stF: -1, sway: -0.5,
    fe: [410, 1160], fw: [540, 950], fh: 'cheekF', fr: 4, fo: 1, ne: [1190, 1160], nw: [980, 1090], nh: 'fist2', nr: 0, nz: 0.9, lf: [620, 1840, 0], rf: [880, 1840, 0],
  },
  ojo: {
    lean: -0.9, hip: 0.7, sh: -3, hr: -4, hx: -30, hy: 20, lidN: 0, lidF: 0.56, lowF: 0.25, px: -0.1, py: 0.05, brN: 0.7, brF: -0.45, brFt: 0.7, smile: 0.7, mw: 0.8, stN: 0.5, stF: -0.2, swing: 0.4,
    fe: [350, 1120], fw: [470, 1200], fh: 'fist2', fz: -0.95, fr: -10, ne: [1120, 1090], nw: [812, 742], nh: 'point', nr: 2, nz: -0.9, nf: 1, no: 1, lf: [540, 1840, 0], rf: [1000, 1840, 0],
  },
  indignado: {
    lean: 1.2, hip: -0.8, sh: -6, str: 0.35, hr: 14, hy: -14, lidN: 1, lidF: 1, brN: 0.25, brF: 0.2, brNt: 0.8, brFt: 0.8, smile: -0.7, mw: 0.66, stN: 1, stF: 1, sway: 0.5, swing: -0.5,
    fe: [366, 1110], fw: [516, 1200], fh: 'fist2', fz: -0.95, fr: -14, ne: [1290, 1100], nw: [1110, 1190], nh: 'fist2', nr: 14,
  },
  carcajada: {
    lean: 1.5, hip: -1, sh: -8, hr: 15, lidN: 1, lidF: 1, lowN: 0.62, lowF: 0.62, brN: 0.8, brF: 0.8, open: 1.05, smile: 1, mw: 1.12, stN: 0.9, stF: 0.9, sway: 1, swing: -0.7, breath: 1,
    fe: [360, 1150], fw: [560, 1216], fh: 'chest', fr: -4, ne: [1330, 1040], nw: [1400, 800], nh: 'spread', nr: 4, lf: [510, 1840, 0], rf: [930, 1822, -10], tail: 0.6,
  },
  nadieMira: {
    lean: 0.1, hip: 0.8, sh: 5, str: -0.2, hr: -6, hy: 18, lidN: 0.5, lidF: 0.5, px: -0.6, py: 0.4, brN: -0.05, brF: 0.1, smile: 0.2, mw: 0.75, stF: 0.5,
    fe: [330, 1100], fw: [420, 850], fh: 'pinch', fr: 6, fz: -0.74, fo: 1, ne: [1260, 1140], nw: [1090, 1206], nh: 'fist2', nr: 14, rf: [990, 1840, 0],
  },
  galeria: {
    lean: 1.4, hip: -1, sh: -7, str: 0.4, hr: 13, lidN: 1, lidF: 0.05, lowN: 0.3, px: 0.6, brN: 0.2, brF: 0.9, open: 0.8, smile: 0.95, stN: 1, stF: 1, sway: 1, swing: -0.8,
    fe: [300, 900], fw: [214, 640], fh: 'spread', fz: -1, fr: -6, fb: 1, ne: [1340, 900], nw: [1440, 650], nh: 'spread', nr: 6, lf: [470, 1840, 0], rf: [1040, 1824, -10], tail: 0.8,
  },
  sabor: {
    lean: 0.8, hip: -0.6, sh: -4, hr: 10, lidN: 1, lidF: 1, brN: 0.55, brF: 0.55, brNt: -0.3, brFt: -0.3, smile: 0.9, mw: 0.6, stN: 0.7, stF: 0.7,
    fe: [330, 1060], fw: [330, 830], fh: 'ring', fr: 10, fz: 0.95, fb: 1, ne: [1270, 1120], nw: [1096, 1206], nh: 'fist2', nr: 14,
  },
} satisfies Record<string, Partial<Pose>>;

export type ActName = keyof typeof ACTS;
export type SceneName = keyof typeof SCENES;
