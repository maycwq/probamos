import type { RamiroAct } from '../Ramiro.tsx';

// Where Ramiro's joints are in each official performance, measured on the
// masters in their own units (the SVG viewBox). Only what the drawing cannot
// tell by itself is written here: the head, eyes, earring, sash and the shapes'
// colours are found in the paths themselves (model.ts). Nothing is redrawn:
// these points only say where the drawing may bend.
//
// x grows to the right; Ramiro faces left in every pose, so "forward" is -x.

type P = readonly [number, number];

export interface Arm {
  /** where the arm leaves the body: the bend happens around here */
  shoulder: P;
  /** the far end of the gesture (hand, fist, fingertip, the sweet held) */
  hand: P;
}

export interface Anatomy {
  /** contact point between the feet: the body never slides from here */
  ground: P;
  /** the belly's base: the upper body leans and crouches around it */
  hip: P;
  /** the head turns around it */
  neck: P;
  /** the two curled tips of the moustache */
  stache: readonly [P, P];
  arms: readonly Arm[];
  /** apron bow at the right hip, and how far its loose ends reach */
  bow?: { knot: P; reach: number };
  /** a bust (no legs in frame): the body only breathes, it never crouches or hops */
  bust?: boolean;
  /** the official alfajor laid over the drawn one: nudged, sized and turned to sit in the hand */
  prop?: { dx?: number; dy?: number; scale?: number; rot?: number };
}

export const ANATOMY: Record<RamiroAct, Anatomy> = {
  welcome: {
    ground: [400, 1330], hip: [470, 1000], neck: [560, 445],
    stache: [[548, 228], [702, 268]],
    arms: [{ shoulder: [360, 500], hand: [80, 225] }, { shoulder: [700, 600], hand: [1040, 640] }],
    bow: { knot: [760, 790], reach: 200 },
  },
  explain: {
    ground: [370, 1320], hip: [420, 1010], neck: [430, 440],
    stache: [[382, 232], [535, 268]],
    arms: [{ shoulder: [300, 540], hand: [210, 160] }, { shoulder: [700, 620], hand: [520, 640] }],
    bow: { knot: [650, 860], reach: 160 },
  },
  focus: {
    ground: [520, 1255], hip: [560, 960], neck: [500, 560],
    stache: [[388, 446], [552, 428]],
    arms: [{ shoulder: [420, 520], hand: [290, 380] }, { shoulder: [640, 660], hand: [270, 670] }],
    bow: { knot: [890, 640], reach: 170 },
  },
  wait: {
    ground: [380, 1365], hip: [430, 1060], neck: [330, 520],
    stache: [[163, 302], [355, 362]],
    arms: [{ shoulder: [180, 640], hand: [125, 430] }, { shoulder: [760, 560], hand: [540, 590] }],
    bow: { knot: [820, 745], reach: 170 },
  },
  hint: {
    ground: [470, 1290], hip: [520, 1000], neck: [480, 560],
    stache: [[332, 346], [508, 408]],
    arms: [{ shoulder: [230, 640], hand: [110, 300] }, { shoulder: [700, 650], hand: [420, 580] }],
    bow: { knot: [880, 640], reach: 150 },
  },
  suspense: {
    ground: [600, 1296], hip: [600, 1250], neck: [520, 860],
    stache: [[392, 480], [690, 560]],
    arms: [{ shoulder: [200, 1100], hand: [110, 640] }],
    bust: true,
  },
  doubt: {
    ground: [300, 1385], hip: [320, 1060], neck: [330, 440],
    stache: [[255, 292], [450, 286]],
    arms: [],
    bow: { knot: [590, 830], reach: 140 },
  },
  surprise: {
    ground: [260, 1335], hip: [280, 1000], neck: [330, 470],
    stache: [[300, 210], [462, 265]],
    arms: [{ shoulder: [150, 560], hand: [240, 300] }, { shoulder: [430, 570], hand: [430, 320] }],
    bow: { knot: [520, 760], reach: 150 },
  },
  idea: {
    ground: [330, 1335], hip: [420, 1030], neck: [470, 470],
    stache: [[490, 258], [600, 318]],
    arms: [{ shoulder: [280, 500], hand: [130, 210] }, { shoulder: [700, 650], hand: [940, 560] }],
    bow: { knot: [750, 820], reach: 170 },
  },
  reveal: {
    ground: [430, 1400], hip: [450, 1030], neck: [560, 420],
    stache: [[500, 208], [662, 258]],
    arms: [{ shoulder: [280, 520], hand: [90, 300] }, { shoulder: [760, 620], hand: [1070, 650] }],
    bow: { knot: [700, 820], reach: 170 },
  },
  victory: {
    ground: [330, 1375], hip: [330, 1000], neck: [440, 470],
    stache: [[370, 228], [540, 290]],
    arms: [{ shoulder: [260, 470], hand: [110, 130] }, { shoulder: [620, 640], hand: [850, 460] }],
    bow: { knot: [640, 830], reach: 180 },
  },
  approve: {
    ground: [380, 1405], hip: [440, 1040], neck: [450, 470],
    stache: [[390, 250], [562, 300]],
    arms: [{ shoulder: [300, 560], hand: [140, 260] }],
    bow: { knot: [790, 920], reach: 150 },
  },
  encourage: {
    ground: [450, 1380], hip: [380, 1060], neck: [400, 470],
    stache: [[350, 258], [482, 318]],
    arms: [{ shoulder: [200, 640], hand: [320, 600] }, { shoulder: [690, 620], hand: [940, 440] }],
    bow: { knot: [760, 880], reach: 160 },
  },
};
