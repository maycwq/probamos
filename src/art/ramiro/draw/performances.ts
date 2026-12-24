import type { Pose } from './figure.ts';

// What he does with his body: every performance is a set of numbers for the same drawing.
// The first thirteen are the ones the game plays (src/art/Ramiro.tsx says when); the rest
// are scenes of the brand, for posters and pieces.

export const ACTS = {
  // Come in: both arms open the shop.
  welcome: {
    lean: 0.85, hip: -0.7, sh: -5, hr: 7, hx: 8, sway: 0.4, lidN: 0, lidF: 0, brN: 0.6, brF: 0.6, px: -0.3, open: 0.62, smile: 1, stN: 0.6, stF: 0.6,
    fe: [414, 858], fw: [248, 690], fh: 'invite', fr: 24, fb: 1, ne: [1266, 1020], nw: [1470, 962], nh: 'open', nr: 8, lf: [540, 1840, 0], rf: [1002, 1840, 0],
  },
  // One thing, with a finger up and the other hand serving it.
  explain: {
    lean: 0.5, hip: -0.5, sh: -4, hr: 9, sway: 0.2, lidN: 1, lidF: 1, brN: 0.55, brF: 0.55, open: 0.52, smile: 0.9, stN: 0.4, stF: 0.4,
    fe: [388, 912], fw: [352, 642], fh: 'point', fb: 1, ne: [1240, 1050], nw: [1002, 1008], nh: 'open', nz: -0.92, nr: -6,
  },
  // Look inside: he holds it low, bends over it and points at the filling.
  focus: {
    lean: -1.15, hip: 1, sh: 3, hr: -7, hx: -34, hy: 26, sway: -0.3, lidN: 0.3, lidF: 0.3, px: -0.75, py: 0.6, brN: -0.1, brF: 0.45, brNt: 0.35, smile: 0.9, mw: 0.9, stN: 0.4, stF: 0.2,
    fe: [352, 1020], fw: [236, 900], fh: 'invite', fr: 26, sweet: 1.04, ne: [1114, 1086], nw: [834, 976], nh: 'point', nr: -12, nz: -0.92, nf: 1, lf: [440, 1840, 0], rf: [1022, 1840, 0],
  },
  // Hold on: a hand beside the mouth, a secret, the other already saying "perfect".
  wait: {
    lean: -0.5, hip: 0.6, sh: 3, hr: -3, hx: -12, lidN: 0.12, lidF: 0.12, px: 0.62, py: 0.05, brN: 0.6, brF: 0.1, brNt: -0.2, brFt: 0.5, open: 0.4, smile: 0.7, stN: 0.6, stF: 0.2,
    fe: [470, 1010], fw: [520, 790], fh: 'whisper', fr: 6, fo: 1, ne: [1190, 960], nw: [970, 940], nh: 'ring', nr: 20, nz: 0.86, no: 0,
  },
  // Watch the texture: the alfajor against the light, a finger on the chin.
  hint: {
    lean: -0.4, hip: 0.5, sh: -2, hr: 2, hx: -10, sway: -0.1, lidN: 0.34, lidF: 0.34, px: -0.85, py: -0.05, brN: 0.55, brF: -0.1, brFt: 0.3, smile: 0.2, mw: 0.62, stN: 0.1, stF: 0.3,
    fe: [352, 950], fw: [258, 720], fh: 'hold', fr: 4, sweet: 0.98, fb: 1, ne: [1060, 1030], nw: [905, 850], nh: 'chin', nr: 0, nz: 1, no: 1, nf: 1, lf: [530, 1840, 0], rf: [1022, 1840, 0],
  },
  // The verdict, and he already knows it.
  suspense: {
    lean: 0.6, hip: -0.6, sh: -4, hr: 10, sway: 0.3, lidN: 0.52, lidF: 0.52, px: -0.4, py: 0.3, brN: 0.5, brF: 0.5, brNt: -0.15, smile: 0.7, mw: 0.8, stN: 0.7, stF: 0.7,
    fe: [372, 930], fw: [322, 690], fh: 'pinch', fr: 0, fz: 0.78, fb: 1, ne: [1290, 930], nw: [1100, 1000], nh: 'fist2', nr: 0, nf: -1,
  },
  // Arms crossed. He would like to see that again.
  doubt: {
    lean: 0.7, hip: 0.3, str: 0.2, hr: 6, hy: -6, lidN: 0.46, lidF: 0.46, px: -0.62, py: 0.1, brN: 0.55, brF: -0.4, brFt: 0.6, brNt: -0.1, smile: -0.5, mw: 0.62, stN: 0, stF: -0.2,
    fe: [660, 1030], fw: [905, 1000], fh: 'fist2', fr: 0, ne: [1080, 1020], nw: [862, 930], nh: 'whisper', nr: 6, nz: -0.86, nf: 1, no: 1, lf: [590, 1840, 0], rf: [962, 1840, 0], fz: 0.85,
  },
  // Hands to his face, one foot in the air.
  surprise: {
    lean: 0.7, hip: -0.5, sh: -2, str: 0.3, hr: 7, sway: 0.6, lidN: 0, lidF: 0, ps: 0.86, px: -0.2, py: -0.2, brN: 0.95, brF: 0.95, open: 0.8, smile: 0.9, mw: 0.9, stN: 0.9, stF: 0.9,
    fe: [540, 965], fw: [690, 770], fh: 'cheekF', fr: 2, fo: 1, ne: [1180, 1010], nw: [1045, 815], nh: 'cheekN', nr: 12, nf: 1, no: 1, lf: [640, 1840, 0], rf: [1262, 1600, -74, 950, 1604], tail: 0.4,
  },
  // Eureka, and it is edible.
  idea: {
    lean: 0.9, hip: -0.8, sh: -5, str: 0.2, hr: 8, sway: 0.5, lidN: 0, lidF: 0, px: -0.5, py: -0.3, ps: 0.94, brN: 0.95, brF: 0.95, open: 0.5, smile: 0.2, mw: 0.72, stN: 0.7, stF: 0.7,
    fe: [372, 850], fw: [292, 580], fh: 'hold', fr: 0, sweet: 1, sr: 6, fb: 1, ne: [1294, 1000], nw: [1414, 810], nh: 'spread', nr: 18, lf: [430, 1800, -14], rf: [1012, 1840, 0], tail: 0.3, bx: 250, by: 520, bd: 4, burst: 1,
  },
  // Ladies and gentlemen: this.
  reveal: {
    lean: 1.05, hip: -0.9, sh: -6, str: 0.2, hr: 11, sway: 0.7, lidN: 1, lidF: 1, lowN: 0.1, lowF: 0.1, brN: 0.7, brF: 0.7, open: 0.66, smile: 1, stN: 0.9, stF: 0.9,
    fe: [394, 880], fw: [256, 720], fh: 'invite', fr: 26, sweet: 1.1, sr: -2, fb: 1, ne: [1274, 990], nw: [1480, 1020], nh: 'open', nr: -4, lf: [480, 1840, 0], rf: [1042, 1840, 0], tail: 0.4, bx: 176, by: 620, bd: 0, burst: 1,
  },
  // He won. (You did, but he won.)
  victory: {
    lean: 1.1, hip: -0.9, sh: -7, str: 0.4, hr: 12, sway: 0.9, lidN: 1, lidF: 1, lowN: 0.62, lowF: 0.62, brN: 0.8, brF: 0.8, open: 1, smile: 1, mw: 1.05, stN: 1, stF: 1,
    fe: [374, 790], fw: [322, 530], fh: 'fist', fr: 0, fb: 1, ne: [1304, 970], nw: [1444, 770], nh: 'fist', nz: -1, nr: -4, lf: [640, 1840, 0], rf: [1250, 1700, -40, 985, 1596], tail: 0.7, bx: 440, by: 520, bd: 26, burst: 0.9,
  },
  // Approved. In writing, if necessary.
  approve: {
    lean: 0.95, hip: -0.7, sh: -5, hr: 9, sway: 0.5, lidN: 1, lidF: 1, lowN: 0.6, lowF: 0.6, brN: 0.7, brF: 0.7, open: 0.8, smile: 1, stN: 0.8, stF: 0.8,
    fe: [382, 900], fw: [284, 696], fh: 'thumb', fz: 0.94, fb: 1, ne: [1290, 930], nw: [1104, 1000], nh: 'fist2', nr: 0, bx: 226, by: 560, bd: -4, burst: 0.9, nf: -1,
  },
  // Again. With the heart, this time.
  encourage: {
    lean: 0.2, hip: 0.4, sh: 3, hr: 1, hx: -8, lidN: 0, lidF: 0, px: 0.3, py: -0.1, brN: 0.85, brF: 0.85, brNt: -0.6, brFt: -0.6, open: 0.34, smile: 0.3, mw: 0.8, stN: 0.2, stF: 0.2,
    fe: [470, 980], fw: [680, 880], fh: 'chest', fr: 4, ne: [1274, 1000], nw: [1404, 770], nh: 'wave', nr: 6, lf: [570, 1840, 0], rf: [1032, 1840, 0],
  },
} satisfies Record<string, Partial<Pose>>;

export const SCENES = {
  lorota: {
    lean: -0.2, hip: 0.7, sh: 5, hr: -2, hx: -16, lidN: 0.12, lidF: 0.12, px: 0.72, brN: 0.75, brF: 0.35, brNt: -0.2, open: 0.42, smile: 0.6, stN: 0.4, stF: 0.4, swing: -0.4,
    fe: [470, 980], fw: [680, 880], fh: 'chest', fr: 6, ne: [1284, 990], nw: [1324, 740], nh: 'ring', nr: -4, nz: -0.9, rf: [1022, 1840, 0],
  },
  escapo: {
    lean: 0.25, hip: -0.2, str: -0.4, hr: -6, hy: 48, hx: 14, lidN: 0, lidF: 0, ps: 0.72, px: 0.85, py: 0.15, brN: 0.8, brF: 0.85, brNt: -0.75, brFt: -0.75, smile: -0.6, mw: 0.42, stN: -1, stF: -1, sway: -0.5,
    fe: [432, 1050], fw: [712, 866], fh: 'cheekF', fr: 4, fo: 1, ne: [1224, 1050], nw: [1014, 980], nh: 'fist2', nr: 0, nz: 0.9, lf: [620, 1840, 0], rf: [942, 1840, 0],
  },
  ojo: {
    lean: -0.9, hip: 0.7, sh: -3, hr: -4, hx: -30, hy: 20, lidN: 0.56, lidF: 0, lowF: 0, px: -0.1, py: 0.05, brN: -0.35, brF: 0.7, brFt: 0, smile: 0.7, mw: 0.8, stN: 0.5, stF: -0.2, swing: 0.4,
    fe: [300, 990], fw: [436, 772], fh: 'point', fz: 0.95, fr: 10, ne: [1270, 930], nw: [1080, 1000], nh: 'fist2', nr: 0, nz: 1, nf: -1, no: 0, lf: [540, 1840, 0], rf: [1062, 1840, 0], fb: 0, lowN: 0.25, brNt: 0.7, fo: 1,
  },
  indignado: {
    lean: 1.2, hip: -0.8, sh: -6, str: 0.35, hr: 14, hy: -14, lidN: 1, lidF: 1, brN: 0.25, brF: 0.2, brNt: 0.8, brFt: 0.8, smile: -0.7, mw: 0.66, stN: 1, stF: 1, sway: 0.5, swing: -0.5,
    fe: [430, 920], fw: [622, 1000], fh: 'fist2', fz: -0.95, fr: 0, ne: [1330, 930], nw: [1130, 1000], nh: 'fist2', nr: 0, fb: 1, nf: -1,
  },
  carcajada: {
    lean: 1.5, hip: -1, sh: -8, hr: 15, lidN: 1, lidF: 1, lowN: 0.62, lowF: 0.62, brN: 0.8, brF: 0.8, open: 1.05, smile: 1, mw: 1.12, stN: 0.9, stF: 0.9, sway: 1, swing: -0.7, breath: 1,
    fe: [540, 950], fw: [730, 1075], fh: 'chest', fr: -45, ne: [1364, 930], nw: [1434, 690], nh: 'spread', nr: 4, lf: [510, 1840, 0], rf: [992, 1822, 10], tail: 0.6,
  },
  nadieMira: {
    lean: 0.1, hip: 0.8, sh: 5, str: -0.2, hr: -6, hy: 18, lidN: 0.5, lidF: 0.5, px: -0.6, py: 0.4, brN: -0.05, brF: 0.1, smile: 0.2, mw: 0.75, stF: 0.5,
    fe: [352, 990], fw: [442, 740], fh: 'pinch', fr: 6, fz: -0.74, fo: 1, ne: [1262, 930], nw: [1078, 1010], nh: 'fist2', nr: 0, rf: [1052, 1840, 0], nf: -1,
  },
  galeria: {
    lean: 1.4, hip: -1, sh: -7, str: 0.4, hr: 13, lidN: 1, lidF: 0.05, lowN: 0.3, px: 0.6, brN: 0.2, brF: 0.9, open: 0.8, smile: 0.95, stN: 1, stF: 1, sway: 1, swing: -0.8,
    fe: [322, 790], fw: [236, 530], fh: 'spread', fz: -1, fr: -6, fb: 1, ne: [1374, 790], nw: [1474, 540], nh: 'spread', nr: 6, lf: [470, 1840, 0], rf: [1102, 1824, 10], tail: 0.8,
  },
  sabor: {
    lean: 0.8, hip: -0.6, sh: -4, hr: 10, lidN: 1, lidF: 1, brN: 0.55, brF: 0.55, brNt: -0.3, brFt: -0.3, smile: 0.9, mw: 0.6, stN: 0.7, stF: 0.7,
    fe: [352, 950], fw: [352, 720], fh: 'ring', fr: 10, fz: 0.95, fb: 1, ne: [1290, 930], nw: [1100, 1000], nh: 'fist2', nr: 0, nf: -1,
  },
} satisfies Record<string, Partial<Pose>>;

/** The rest of the official sheet: poses for texts, posters and presentations. */
export const PORTRAITS = {
  // An alfajor deserves manners.
  elegante: {
    lean: 0.7, hip: -0.7, sh: -3, str: 0.2, hr: 12, sway: 0.2, lidN: 0.62, lidF: 0.62, px: -0.7, py: 0.1, brN: 0.7, brF: 0.6, brNt: -0.2, smile: 0.6, mw: 0.7, stN: 0.7, stF: 0.7,
    fe: [372, 900], fw: [272, 690], fh: 'hold', fr: 0, sweet: 1, fb: 1, ne: [1240, 1050], nw: [1002, 1008], nh: 'open', nz: -0.92, nr: -6,
  },
  // Love at first bite, before the bite.
  encanto: {
    lean: 1.15, hip: -1, sh: -7, str: 0.4, hr: 13, sway: 0.8, lidN: 0, lidF: 0, ps: 1.12, px: -0.75, py: -0.35, brN: 0.9, brF: 0.9, brNt: -0.35, brFt: -0.35, open: 0.45, smile: 1, mw: 0.85, stN: 0.9, stF: 0.9,
    fe: [352, 790], fw: [272, 510], fh: 'hold', fr: 4, sweet: 1.04, sr: 5, fb: 1, ne: [1304, 950], nw: [1454, 740], nh: 'open', nr: -26, lf: [450, 1822, -8], rf: [1052, 1840, 0], tail: 0.6, bx: 230, by: 446, bd: 4, burst: 0.9,
  },
  // The curtain falls and he has not.
  euforia: {
    lean: 1.5, hip: -1.1, sh: -8, str: 0.5, hr: 16, sway: 1, lidN: 1, lidF: 1, lowN: 0.6, lowF: 0.6, brN: 0.9, brF: 0.9, open: 0.95, smile: 1, mw: 1.05, stN: 1, stF: 1, swing: -0.7,
    fe: [342, 770], fw: [284, 500], fh: 'spread', fz: -1, fr: 6, fb: 1, ne: [1324, 980], nw: [1504, 900], nh: 'open', nr: -6, lf: [700, 1840, 0], rf: [1262, 1650, -54, 984, 1590], tail: 0.8,
  },
  // Here it is. A hand on his heart, in case it stops.
  revelado: {
    lean: 0.95, hip: -0.8, sh: -5, str: 0.2, hr: 9, sway: 0.5, lidN: 0.08, lidF: 0.08, px: 0.62, py: 0, brN: 0.85, brF: 0.6, open: 0.62, smile: 1, stN: 0.8, stF: 0.8,
    fe: [372, 830], fw: [268, 590], fh: 'hold', fr: 0, sweet: 1.1, fb: 1, ne: [1224, 1070], nw: [854, 950], nh: 'whisper', nr: 0, nz: -0.86, nf: 1, no: 1, lf: [450, 1820, -10], rf: [1042, 1840, 0], tail: 0.4, bx: 214, by: 508, bd: -4, burst: 1,
  },
  // The secret of the alfajor: he will tell anyone.
  segredo: {
    lean: -0.3, hip: 0.6, sh: 4, hr: -2, hx: -10, lidN: 0.2, lidF: 0.2, px: 0.7, py: 0.05, brN: 0.8, brF: 0.2, brFt: 0.4, brNt: -0.2, open: 0.3, smile: 0.9, mw: 0.85, stN: 0.6, stF: 0.3,
    fe: [352, 950], fw: [258, 740], fh: 'hold', fr: 2, sweet: 1, fb: 1, ne: [1314, 980], nw: [1270, 720], nh: 'point', nr: 4, nz: -0.96, lf: [530, 1840, 0], rf: [1022, 1840, 0],
  },
  // Perfect. He checked it against himself.
  perfecto: {
    lean: 1, hip: -0.8, sh: -5, hr: 12, sway: 0.4, lidN: 1, lidF: 1, brN: 0.6, brF: 0.6, brNt: -0.2, brFt: -0.2, open: 0.2, smile: 1, mw: 0.75, stN: 0.9, stF: 0.9,
    fe: [362, 880], fw: [302, 630], fh: 'ring', fr: 0, fz: 0.95, fb: 1, ne: [1290, 930], nw: [1106, 1000], nh: 'fist2', nr: 0, lf: [480, 1840, 0], rf: [1032, 1840, 0], nf: -1,
  },
  // Do not interrupt them.
  enamorado: {
    lean: 0.5, hip: -0.4, sh: 2, hr: 4, hx: -8, hy: 10, sway: 0.3, lidN: 1, lidF: 1, lowN: 0.45, lowF: 0.45, brN: 0.5, brF: 0.5, brNt: -0.5, brFt: -0.5, smile: 1, mw: 0.7, stN: 0.6, stF: 0.6,
    fe: [392, 1030], fw: [402, 820], fh: 'hold', fr: 10, sweet: 1.04, sr: 6, fb: 1, ne: [1194, 1080], nw: [834, 950], nh: 'whisper', nr: 0, nz: -0.86, nf: 1, no: 1, lf: [640, 1840, 0], rf: [1262, 1600, -74, 926, 1604], tail: 0.4,
  },
  // Try this one. It was going to be his.
  prova: {
    lean: -0.55, hip: 0.7, sh: 3, hr: -3, hx: -24, hy: 10, lidN: 0.05, lidF: 0.05, px: -0.55, py: 0.1, brN: 0.8, brF: 0.8, brNt: -0.2, open: 0.55, smile: 1, stN: 0.7, stF: 0.7,
    fe: [322, 970], fw: [182, 850], fh: 'invite', fr: 26, sweet: 1.16, ne: [1284, 990], nw: [1464, 900], nh: 'open', nr: -10, lf: [450, 1840, 0], rf: [1042, 1840, 0],
  },
} satisfies Record<string, Partial<Pose>>;

export type ActName = keyof typeof ACTS;
export type SceneName = keyof typeof SCENES;
