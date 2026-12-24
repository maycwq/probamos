import type { RamiroAct } from '../Ramiro.tsx';
import { REST, shoulders, type Foot, type Placed, type Pose, type XY } from './draw/figure.ts';
import { ACTS } from './draw/performances.ts';

// Ramiro as an actor. The body is driven by a few channels (crouch, lean, head,
// arms, eyes, mouth, a hop) that authored beats write with real timing:
// anticipation, the action, overshoot, settle. They are added to the performance he
// is in, which is a set of numbers too: changing performance is the body going there,
// each part at its own speed. Everything that hangs from him (hair, moustache,
// earring, apron bow, towel) is not authored at all: it is a spring that trails
// the world position of what it hangs from, so it lags, overshoots and settles
// on its own, and every beat gets its follow-through for free.
//
// Sign conventions, in the drawing's units: y grows downward; rotations are
// clockwise-positive. Ramiro faces left, so a positive head angle lifts his chin
// and a positive lean throws his chest back.

export type Beat =
  | 'swap'
  | 'swap-big'
  | 'nod'
  | 'flourish'
  | 'hop'
  | 'celebrate'
  | 'toss'
  | 'puff'
  | 'twitch'
  | 'glance'
  | 'double-take'
  | 'shake'
  | 'lean-in'
  | 'hum'
  | 'gasp'
  | 'sigh'
  | 'shrug'
  | 'talk';

/** How much he does on his own between events. */
export type Temper = 'show' | 'lively' | 'watch' | 'calm';

export interface Channels {
  x: number;
  y: number;
  rot: number;
  crouch: number;
  lean: number;
  head: number;
  arm0: number;
  arm1: number;
  px: number;
  py: number;
  blink: number;
  /** the lower lid rising on its own: a squint, a smile pushing the cheek up */
  lower: number;
  /** both brows, up */
  brow: number;
  /** speech: how much of the mouth belongs to the words, and how open it is */
  say: number;
  mouth: number;
}

/**
 * The kinds of blink: closing, held and opening times (s), how far the upper lid comes,
 * how far the lower one rises to meet it, and the head's answer (deg). The face acts as
 * one: lids that close fast and open slower, a narrowing made by both lids, a head that
 * barely follows.
 */
type BlinkKind = 'quick' | 'double' | 'linger' | 'squint' | 'knowing';
const BLINKS: Record<Exclude<BlinkKind, 'double'>, { close: number; hold: number; open: number; depth: number; lower: number; head: number }> = {
  // involuntary: snaps shut in a few frames, holds one, opens a touch slower
  quick: { close: 0.06, hold: 0.04, open: 0.13, depth: 1, lower: 0, head: -0.2 },
  // content, savouring: down slower, a beat shut, up slower
  linger: { close: 0.12, hold: 0.26, open: 0.28, depth: 1, lower: 0, head: -0.6 },
  // suspicious: both lids narrow the eye and hold it there while he weighs it
  squint: { close: 0.18, hold: 0.8, open: 0.3, depth: 0.32, lower: 0.55, head: 0.4 },
  // smug, a little mocking: heavy upper lids, the cheeks just lifting the lower ones
  knowing: { close: 0.22, hold: 0.5, open: 0.34, depth: 0.5, lower: 0.25, head: 0.9 },
};
/** Which blink, for the moment he's in. */
function pickBlink(act: RamiroAct, r: number): BlinkKind {
  const mix: Array<[BlinkKind, number]> =
    act === 'doubt' || act === 'suspense' || act === 'hint' || act === 'focus'
      ? [['quick', 0.5], ['double', 0.1], ['squint', 0.3], ['knowing', 0.1]]
      : act === 'reveal' || act === 'explain' || act === 'approve' || act === 'idea'
        ? [['quick', 0.58], ['double', 0.12], ['linger', 0.12], ['knowing', 0.18]]
        : act === 'victory' || act === 'encourage' || act === 'welcome'
          ? [['quick', 0.56], ['double', 0.14], ['linger', 0.22], ['knowing', 0.08]]
          : [['quick', 0.66], ['double', 0.16], ['linger', 0.12], ['squint', 0.06]];
  for (const [kind, w] of mix) {
    if (r < w) return kind;
    r -= w;
  }
  return 'quick';
}
/** A blink's lid at time u: closing accelerates (eased in), opening decelerates (eased out). */
function blinkAt(k: (typeof BLINKS)[keyof typeof BLINKS], u: number) {
  if (u < k.close) {
    const e = u / k.close;
    return k.depth * e * e;
  }
  if (u < k.close + k.hold) return k.depth;
  const e = Math.min(1, (u - k.close - k.hold) / k.open);
  return k.depth * (1 - (1 - (1 - e) * (1 - e)));
}

const ZERO: Channels = { x: 0, y: 0, rot: 0, crouch: 0, lean: 0, head: 0, arm0: 0, arm1: 0, px: 0, py: 0, blink: 0, lower: 0, brow: 0, say: 0, mouth: 0 };
type Ch = keyof Channels;

type Ease = 'in' | 'out' | 'io' | 'lin' | 'back';
type Key = readonly [t: number, v: number, e?: Ease];
type Track = Partial<Record<Ch, readonly Key[]>>;
type Kick = readonly [t: number, what: 'hair' | 'stache' | 'bow' | 'blink', x: number, y: number];

interface Clip {
  dur: number;
  tracks: Track;
  kicks?: readonly Kick[];
  /** the moment a pose swap hides inside the motion */
  swapAt?: number;
}

const EASE: Record<Ease, (t: number) => number> = {
  in: (t) => t * t * t,
  out: (t) => 1 - (1 - t) ** 3,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  lin: (t) => t,
  back: (t) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
};

function sample(keys: readonly Key[], t: number): number {
  if (!keys.length) return 0;
  const first = keys[0]!;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < keys.length; i++) {
    const b = keys[i]!;
    if (t <= b[0]) {
      const a = keys[i - 1]!;
      const u = (t - a[0]) / (b[0] - a[0] || 1);
      return a[1] + (b[1] - a[1]) * EASE[b[2] ?? 'io'](u);
    }
  }
  return keys[keys.length - 1]![1];
}

// Smooth noise that never repeats: drift for idle life, wind for the hair.
function hash(n: number) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x: number) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
}

/**
 * The repertoire. Times in seconds. Amplitudes are in the drawing's units and
 * degrees, tuned on the 1300-unit-tall masters. Each beat has a shape of its own:
 * a nod is quick and small, a hair toss whips and preens, a hop crouches first
 * and lands heavy, a hum sways to a tango nobody else hears.
 */
function clip(beat: Beat, raise: readonly number[], rnd: () => number, param = 0): Clip {
  const r0 = raise[0] ?? 0;
  const r1 = raise[1] ?? 0;
  switch (beat) {
    case 'swap':
      return {
        dur: 0.85,
        swapAt: 0.17,
        tracks: {
          crouch: [[0, 0], [0.17, 24, 'in'], [0.34, -11, 'out'], [0.54, 4], [0.8, 0]],
          head: [[0, 0], [0.17, -3, 'in'], [0.36, 3.6, 'out'], [0.6, -1], [0.85, 0]],
          lean: [[0, 0], [0.17, -1.3, 'in'], [0.38, 1.4, 'out'], [0.64, -0.4], [0.85, 0]],
        },
        kicks: [[0.17, 'hair', 0, -60]],
      };
    case 'swap-big':
      return {
        dur: 1.05,
        swapAt: 0.2,
        tracks: {
          crouch: [[0, 0], [0.2, 38, 'in'], [0.36, -16, 'out'], [0.62, 10, 'in'], [0.78, -3, 'out'], [1.0, 0]],
          y: [[0, 0], [0.2, 0], [0.38, -46, 'out'], [0.6, 0, 'in']],
          head: [[0, 0], [0.2, -5, 'in'], [0.4, 6, 'out'], [0.66, -2.4], [0.95, 0]],
          lean: [[0, 0], [0.2, -2, 'in'], [0.4, 2.4, 'out'], [0.68, -0.8], [1.0, 0]],
        },
        kicks: [[0.2, 'hair', 0, -90], [0.6, 'bow', 0, 70], [0.6, 'stache', 0, 50]],
      };
    case 'nod':
      return {
        dur: 0.7,
        tracks: {
          head: [[0, 0], [0.08, 1.5, 'out'], [0.2, -5, 'in'], [0.42, 1.2, 'out'], [0.66, 0]],
          crouch: [[0, 0], [0.2, 7, 'in'], [0.45, -1, 'out'], [0.7, 0]],
        },
        kicks: [[0.2, 'stache', 0, 40]],
      };
    case 'flourish': {
      // The arm that tells the story: back a little, then up past the mark, and home.
      // (a hand held to the face hands the story to the other one)
      const want = param === 1 && raise.length > 1 ? 1 : 0;
      const free = (i: number) => Math.abs(raise[i] ?? 0);
      const i = raise.length > 1 && free(want) < 0.5 && free(1 - want) > free(want) ? 1 - want : want;
      const a = i === 1 ? 'arm1' : 'arm0';
      const s = raise[i] || 1;
      return {
        dur: 1.1,
        tracks: {
          [a]: [[0, 0], [0.13, -2.5 * s, 'io'], [0.32, 8 * s, 'out'], [0.56, -2 * s], [0.82, 0.6 * s], [1.05, 0]],
          lean: [[0, 0], [0.13, 0.8], [0.34, -1.8, 'out'], [0.8, 0.3], [1.05, 0]],
          head: [[0, 0], [0.18, -1], [0.38, 3, 'out'], [0.84, -0.5], [1.1, 0]],
          crouch: [[0, 0], [0.13, 5], [0.34, -5, 'out'], [0.8, 0]],
        },
        kicks: [[0.32, 'hair', -30, -30]],
      };
    }
    case 'hop':
      return {
        dur: 0.95,
        tracks: {
          crouch: [[0, 0], [0.15, 26, 'in'], [0.28, -8, 'out'], [0.5, -3], [0.57, 20, 'out'], [0.85, 0]],
          y: [[0, 0], [0.15, 0], [0.34, -62, 'out'], [0.52, 0, 'in']],
          lean: [[0, 0], [0.15, -1], [0.34, 1.6], [0.57, -1.1], [0.9, 0]],
          head: [[0, 0], [0.15, -2.4], [0.34, 3.4], [0.58, -2.6], [0.92, 0]],
        },
        kicks: [[0.52, 'bow', 0, 60], [0.52, 'stache', 0, 60]],
      };
    case 'celebrate':
      return {
        dur: 1.9,
        tracks: {
          crouch: [[0, 0], [0.15, 28, 'in'], [0.28, -8, 'out'], [0.52, 20, 'out'], [0.7, 26, 'in'], [0.84, -9, 'out'], [1.1, 22, 'out'], [1.45, 0]],
          y: [[0, 0], [0.15, 0], [0.33, -70, 'out'], [0.52, 0, 'in'], [0.7, 0], [0.9, -84, 'out'], [1.1, 0, 'in']],
          rot: [[0, 0], [0.33, -1.2], [0.52, 0], [0.9, 1.4], [1.1, 0]],
          arm0: [[0, 0], [0.15, -3 * r0], [0.33, 9 * r0, 'out'], [0.6, 0], [0.9, 11 * r0, 'out'], [1.25, -2 * r0], [1.6, 0]],
          arm1: [[0, 0], [0.3, -3 * r1], [0.5, 7 * r1, 'out'], [0.8, 0], [1.05, 9 * r1, 'out'], [1.4, 0]],
          head: [[0, 0], [0.15, -3], [0.33, 5], [0.55, -2], [0.9, 6], [1.15, -3], [1.55, 0]],
          blink: [[0, 0], [0.3, 0], [0.42, 1, 'out'], [1.35, 1], [1.5, 0]],
        },
        kicks: [[0.52, 'bow', 0, 70], [1.1, 'bow', 0, 80], [1.1, 'stache', 0, 70]],
      };
    case 'toss':
      // Vanity: chin down, then a whip back so the hair flies, eyes closing in satisfaction.
      return {
        dur: 1.35,
        tracks: {
          head: [[0, 0], [0.15, -3.8, 'io'], [0.31, 9.5, 'out'], [0.62, -1.8], [0.98, 0.5], [1.3, 0]],
          lean: [[0, 0], [0.15, -1.2], [0.31, 2.4, 'out'], [0.74, -0.3], [1.2, 0]],
          crouch: [[0, 0], [0.15, 7], [0.31, -7, 'out'], [0.7, 1], [1.1, 0]],
          blink: [[0, 0], [0.3, 0], [0.44, 0.88, 'out'], [0.98, 0.88], [1.16, 0]],
        },
        kicks: [[0.3, 'hair', 70, -70]],
      };
    case 'puff':
      // Pride: the chest rises and the chin follows, held a little too long, then the air goes.
      return {
        dur: 2.0,
        tracks: {
          lean: [[0, 0], [0.24, 2.8, 'out'], [1.25, 2.4, 'lin'], [1.5, -0.8, 'io'], [1.9, 0]],
          crouch: [[0, 0], [0.24, -11, 'out'], [1.25, -10, 'lin'], [1.5, 5, 'io'], [1.9, 0]],
          head: [[0, 0], [0.28, 3.8, 'out'], [1.25, 3.2, 'lin'], [1.52, -1.8], [1.95, 0]],
          blink: [[0, 0], [0.26, 0], [0.42, 0.72, 'out'], [1.15, 0.72], [1.32, 0]],
        },
        kicks: [[1.5, 'stache', 0, 30]],
      };
    case 'twitch':
      // A lorota is forming: one face, all at once. The eyes slide sideways under lids
      // gone heavy, the cheeks lift the lower ones a touch, the head cocks. The face itself
      // (moustache, nose, beard) stays put: the look is in the eyes and the tilt.
      return {
        dur: 1.25,
        tracks: {
          px: [[0, 0], [0.07, 0.85, 'out'], [0.95, 0.85], [1.1, 0]],
          brow: [[0, 0], [0.1, 0.35, 'out'], [0.95, 0.35], [1.15, 0]],
          py: [[0, 0], [0.07, -0.3], [0.95, -0.3], [1.1, 0]],
          head: [[0, 0], [0.12, 1.4], [0.95, 1.1], [1.2, 0]],
          blink: [[0, 0], [0.1, 0.36, 'out'], [0.95, 0.36], [1.12, 0, 'io']],
          lower: [[0, 0], [0.12, 0.3, 'out'], [0.95, 0.3], [1.14, 0, 'io']],
        },
      };
    case 'glance': {
      const d = param || (rnd() < 0.5 ? -1 : 1);
      return {
        dur: 1.3,
        tracks: {
          px: [[0, 0], [0.07, 0.9 * d, 'out'], [1.05, 0.9 * d], [1.2, 0]],
          py: [[0, 0], [0.07, (rnd() - 0.6) * 0.6], [1.05, 0], [1.2, 0]],
          head: [[0, 0], [0.12, 0], [0.32, -1.4 * d, 'out'], [1.05, -1.1 * d], [1.3, 0]],
        },
      };
    }
    case 'double-take':
      return {
        dur: 1.95,
        tracks: {
          px: [[0, 0], [0.08, 0.9], [0.4, 0.9], [0.5, 0], [0.74, 0], [0.8, 0.95, 'out'], [1.6, 0.95], [1.75, 0]],
          head: [[0, 0], [0.74, 0], [0.82, -1.2], [0.95, 4.6, 'out'], [1.6, 3.4], [1.9, 0]],
          crouch: [[0, 0], [0.74, 0], [0.82, 9, 'in'], [0.95, -9, 'out'], [1.4, 0]],
          blink: [[0, 0], [0.68, 0], [0.72, 1, 'lin'], [0.78, 0]],
          brow: [[0, 0], [0.78, 0], [0.9, 0.7, 'back'], [1.5, 0.5], [1.85, 0]],
        },
        kicks: [[0.95, 'hair', 0, -50], [0.95, 'stache', 0, -60]],
      };
    case 'shake':
      return {
        dur: 0.95,
        tracks: {
          head: [[0, 0], [0.1, -3.2], [0.22, 3.2], [0.34, -2.6], [0.47, 1.8], [0.62, -0.6], [0.85, 0]],
          blink: [[0, 0], [0.06, 0.6], [0.7, 0.6], [0.85, 0]],
        },
      };
    case 'lean-in':
      // Conspiratorial: forward toward whoever is watching, eyes on them, then back with a wink of the body.
      return {
        dur: 2.25,
        tracks: {
          lean: [[0, 0], [0.28, -3.4, 'out'], [1.55, -3.1, 'lin'], [1.85, 0.7], [2.2, 0]],
          crouch: [[0, 0], [0.28, 11, 'out'], [1.55, 10, 'lin'], [1.85, -3], [2.2, 0]],
          head: [[0, 0], [0.32, -2.2], [1.55, -1.8], [1.88, 1], [2.2, 0]],
          px: [[0, 0], [0.22, -0.7], [1.5, -0.7], [1.7, 0]],
          py: [[0, 0], [0.22, 0.3], [1.5, 0.3], [1.7, 0]],
          blink: [[0, 0], [1.52, 0], [1.6, 1, 'lin'], [1.7, 0]],
        },
      };
    case 'hum': {
      // A little tango only he can hear: eyes closed, four beats of hip and head.
      const b = 0.48;
      const crouch: Key[] = [[0, 0]];
      const lean: Key[] = [[0, 0]];
      const head: Key[] = [[0, 0]];
      for (let i = 0; i < 4; i++) {
        const s = i % 2 ? 1 : -1;
        crouch.push([0.1 + i * b, 8, 'in'], [0.1 + i * b + b * 0.55, -2, 'out']);
        lean.push([0.1 + i * b + b * 0.5, 1.7 * s, 'io']);
        head.push([0.18 + i * b + b * 0.5, -2 * s, 'io']);
      }
      const end = 0.1 + 4 * b;
      crouch.push([end + 0.3, 0]);
      lean.push([end + 0.35, 0]);
      head.push([end + 0.4, 0]);
      return {
        dur: end + 0.45,
        tracks: { crouch, lean, head, blink: [[0, 0], [0.12, 0.92, 'out'], [end, 0.92], [end + 0.18, 0]] },
      };
    }
    case 'gasp':
      return {
        dur: 1.1,
        tracks: {
          crouch: [[0, 0], [0.06, 4], [0.16, -15, 'out'], [0.6, -11, 'lin'], [0.95, 0]],
          head: [[0, 0], [0.16, 5.5, 'out'], [0.6, 4.2], [1.0, 0]],
          lean: [[0, 0], [0.16, 2, 'out'], [0.6, 1.4], [1.0, 0]],
          arm0: [[0, 0], [0.16, 4 * r0, 'out'], [0.6, 3 * r0], [1.0, 0]],
          arm1: [[0, 0], [0.2, 4 * r1, 'out'], [0.6, 3 * r1], [1.05, 0]],
          brow: [[0, 0], [0.12, 0.8, 'out'], [0.6, 0.6], [1.0, 0]],
          say: [[0, 0], [0.08, 1], [0.7, 1], [1.0, 0]],
          mouth: [[0, 0], [0.14, 0.8, 'out'], [0.6, 0.5], [1.0, 0]],
        },
        kicks: [[0.16, 'hair', 0, -70], [0.16, 'stache', 0, -80]],
      };
    case 'sigh':
      return {
        dur: 2.0,
        tracks: {
          crouch: [[0, 0], [0.55, -7, 'io'], [1.35, 9, 'io'], [1.95, 0, 'io']],
          head: [[0, 0], [0.55, 2.4], [1.35, -3.2], [1.95, 0]],
          lean: [[0, 0], [0.55, 0.8], [1.35, -1], [1.95, 0]],
          blink: [[0, 0], [0.9, 0], [1.05, 0.8], [1.5, 0.8], [1.7, 0]],
        },
      };
    case 'shrug':
      return {
        dur: 1.15,
        tracks: {
          crouch: [[0, 0], [0.12, 4], [0.3, -9, 'out'], [0.75, -7], [1.1, 0]],
          head: [[0, 0], [0.3, -3.5, 'out'], [0.75, -3], [1.1, 0]],
          arm0: [[0, 0], [0.3, 3.5 * r0, 'out'], [0.75, 3 * r0], [1.1, 0]],
          arm1: [[0, 0], [0.3, 3.5 * r1, 'out'], [0.75, 3 * r1], [1.1, 0]],
          px: [[0, 0], [0.25, -0.5], [0.8, -0.5], [1.0, 0]],
          py: [[0, 0], [0.25, -0.6], [0.8, -0.6], [1.0, 0]],
        },
      };
    case 'talk': {
      // Speech: the mouth goes at the pace of syllables, the head finds the stresses, the
      // brows lift with them, and the first word comes with a gesture. param is the length
      // in seconds.
      const dur = Math.max(0.6, param);
      const head: Key[] = [[0, 0]];
      const crouch: Key[] = [[0, 0]];
      const lean: Key[] = [[0, 0], [0.18, -1.4, 'out']];
      const kicks: Kick[] = [];
      const mouth: Key[] = [[0, 0]];
      const brow: Key[] = [[0, 0]];
      for (let m = 0.04; m < dur - 0.16; ) {
        const step = 0.09 + rnd() * 0.07;
        mouth.push([m + step * 0.45, 0.22 + rnd() * 0.56, 'out'], [m + step, rnd() < 0.3 ? 0 : 0.1, 'io']);
        m += step + (rnd() < 0.1 ? 0.12 : 0);
      }
      mouth.push([dur, 0]);
      let t = 0.12;
      let s = 1;
      while (t < dur - 0.3) {
        const amp = 1.2 + rnd() * 2.6;
        head.push([t, -amp * s, 'out'], [t + 0.12, amp * 0.3 * s, 'io']);
        crouch.push([t, 4 + rnd() * 3, 'out'], [t + 0.14, 0, 'io']);
        if (amp > 2.6) brow.push([t, 0.4, 'out'], [t + 0.16, 0.05, 'io']);
        t += 0.17 + rnd() * 0.2;
        if (rnd() < 0.18) t += 0.25; // a breath between phrases
        s = rnd() < 0.7 ? -s : s;
      }
      head.push([dur, 0]);
      crouch.push([dur, 0]);
      brow.push([dur, 0]);
      lean.push([dur - 0.3, -0.8], [dur, 0]);
      const a = r1 && rnd() < 0.5 ? 'arm1' : 'arm0';
      const sa = (a === 'arm1' ? r1 : r0) || 0;
      return {
        dur,
        tracks: {
          head,
          crouch,
          lean,
          mouth,
          brow,
          say: [[0, 0], [0.06, 1], [dur - 0.08, 1], [dur, 0]],
          [a]: [[0, 0], [0.1, -2 * sa], [0.3, 5 * sa, 'out'], [0.62, -1 * sa], [0.9, 0]],
        },
        kicks,
      };
    }
  }
}

interface Playing {
  clip: Clip;
  start: number;
  kicked: number;
  beat: Beat;
}

interface Spring {
  x: number;
  y: number;
  vx: number;
  vy: number;
  ax: number;
  ay: number;
  init: boolean;
}
const spring = (): Spring => ({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, init: false });

/** A point that hangs from an anchor: it follows the anchor's world position with a lag. */
function follow(s: Spring, ax: number, ay: number, k: number, c: number, dt: number) {
  if (!s.init) {
    s.x = ax;
    s.y = ay;
    s.init = true;
  }
  const fx = -k * (s.x - ax) - c * s.vx;
  const fy = -k * (s.y - ay) - c * s.vy;
  s.vx += fx * dt;
  s.vy += fy * dt;
  s.x += s.vx * dt;
  s.y += s.vy * dt;
  s.ax = ax;
  s.ay = ay;
}

const TEMPERS: Record<Temper, { every: [number, number]; beats: Partial<Record<Beat, number>> }> = {
  show: { every: [4.2, 7.5], beats: { toss: 3, twitch: 3, hum: 2, glance: 2, 'double-take': 1.4, puff: 2, flourish: 2.4, 'lean-in': 1.6, hop: 0.6 } },
  lively: { every: [6.5, 11], beats: { toss: 2, twitch: 3, glance: 3, puff: 1.2, flourish: 1.6, nod: 0.8, 'lean-in': 0.8 } },
  watch: { every: [5.5, 10], beats: { glance: 4, twitch: 1.2, nod: 0.6 } },
  calm: { every: [9, 15], beats: { glance: 3, sigh: 1 } },
};

/** What each performance invites: crossed arms don't flourish, a celebration doesn't sigh. */
const AFFINITY: Partial<Record<RamiroAct, Partial<Record<Beat, number>>>> = {
  doubt: { twitch: 2.2, shake: 1.5, glance: 1.3, hum: 0, flourish: 0, hop: 0, 'lean-in': 0.6 },
  wait: { 'lean-in': 2, glance: 1.4, hum: 0.3, hop: 0 },
  suspense: { twitch: 2, glance: 2, toss: 0.6, hop: 0, hum: 0, flourish: 0, puff: 0.5 },
  victory: { hop: 3, toss: 1.5, hum: 1.5, puff: 1.5, sigh: 0 },
  reveal: { flourish: 2.5, puff: 1.5, hop: 1.2, sigh: 0 },
  approve: { nod: 2, puff: 2, hop: 1, sigh: 0 },
  surprise: { gasp: 2, hop: 1.5, 'double-take': 1.5, sigh: 0 },
  encourage: { sigh: 1.5, flourish: 1.6, shrug: 1.2, nod: 1 },
  idea: { flourish: 2, twitch: 1.5, gasp: 1, hop: 1 },
  explain: { flourish: 2.4, twitch: 1.6, nod: 1 },
  hint: { twitch: 2, glance: 2, 'lean-in': 1.4 },
  focus: { 'lean-in': 2, twitch: 1.4, glance: 1.6 },
  welcome: { flourish: 2.6, toss: 1.6, hum: 1.4, 'lean-in': 1.2 },
};

/** What the drawing needs for one frame: the pose, and the whole body's hop and turn around the feet. */
export interface Frame {
  pose: Pose;
  x: number;
  y: number;
  rot: number;
}

/** The beats were tuned on drawings 1300 units tall; this one is 1838. */
const S = 1.4;

// How each part of him travels when the performance changes: frequency (rad/s) and
// damping. The hips go first and the hands arrive last and overshoot; the face is quick.
type Num = { [K in keyof Pose]: Pose[K] extends number ? K : never }[keyof Pose];
const BODY: readonly Num[] = ['lean', 'hip', 'sh', 'str', 'swing'];
const HEAD: readonly Num[] = ['hx', 'hy', 'hr', 'sway'];
const FACE: readonly Num[] = ['lidN', 'lidF', 'lowN', 'lowF', 'px', 'py', 'ps', 'brN', 'brF', 'brNt', 'brFt', 'open', 'smile', 'mw', 'stN', 'stF'];
const HANDS_: readonly Num[] = ['nr', 'nz', 'fr', 'fz', 'sweet', 'sr', 'bx', 'by', 'bd', 'burst', 'tail'];
const TRAVEL: readonly (readonly [readonly Num[], number, number])[] = [[BODY, 15, 0.72], [HEAD, 13, 0.6], [FACE, 26, 0.9], [HANDS_, 17, 0.62]];
const LIMBS = [['fe', 16, 0.72], ['fw', 14, 0.6], ['ne', 16, 0.72], ['nw', 14, 0.6], ['lf', 22, 0.95], ['rf', 22, 0.95]] as const;

const poseOf = (act: RamiroAct): Pose => ({ ...REST, ...(ACTS[act] as Partial<Pose>) });

/** A foot with its knee written down, so a standing leg can become a lifted one. */
const foot = (a: Foot): number[] => [...a];

export class RamiroActor {
  act: RamiroAct;
  temper: Temper = 'lively';
  look = 0;
  onSwap: (act: RamiroAct) => void = () => {};
  /** the performance he is going to, and the numbers on their way there */
  private goal: Pose;
  private now: Pose;
  private speed = new Map<string, number[]>();
  private t = 0;
  private seed: number;
  private playing: Playing[] = [];
  private pendingSwap: RamiroAct | null = null;
  private nextIdle = 3;
  private nextBlink = 1.2;
  private blinks: Array<{ at: number; kind: BlinkKind }> = [];
  private lastBeat: Beat | null = null;
  private pupil = { x: 0, y: 0, tx: 0, ty: 0, next: 2 };
  private hair = spring();
  private stache = spring();
  private bow = spring();
  private ear = spring();
  /** where the last frame put his head: what hangs follows it */
  private head = { x: 790, y: 770, tilt: 4 };
  private frame: Frame;

  constructor(act: RamiroAct, seed = Math.random() * 1000) {
    this.act = act;
    this.seed = seed;
    this.goal = poseOf(act);
    this.now = { ...this.goal };
    this.frame = { pose: this.now, x: 0, y: 0, rot: 0 };
    this.nextIdle = 2.5 + this.rnd() * 3;
  }

  private rnd() {
    this.seed = (this.seed * 9301 + 49297) % 233280;
    return this.seed / 233280;
  }

  /** How free each arm is, far and near: a hand on the hip, the chin or a cheek barely leaves it. */
  private free(): readonly [number, number] {
    const g = this.goal;
    return [g.fo || g.fh === 'fist2' || g.fh === 'chest' ? 0.15 : 1, g.no || g.nh === 'fist2' ? 0.15 : 1];
  }

  /** Which way each arm goes when it rises (the side of the shoulder its hand is on) and how far. */
  private raise(): number[] {
    const [far, near] = this.free();
    const [sf, sn] = shoulders(this.goal);
    return [(this.goal.fw[0] < sf[0] ? 1 : -1) * far, (this.goal.nw[0] < sn[0] ? 1 : -1) * near];
  }

  busy(): boolean {
    return this.playing.some((p) => p.beat !== 'talk' || this.playing.length > 1);
  }

  play(beat: Beat, param = 0, delay = 0) {
    const c = clip(beat, this.raise(), () => this.rnd(), param);
    this.playing.push({ clip: c, start: this.t + delay, kicked: 0, beat });
    this.lastBeat = beat;
    // A beat resets the clock of spontaneous behaviour: he never interrupts himself.
    this.nextIdle = Math.max(this.nextIdle, this.t + delay + c.dur + 1.5 + this.rnd() * 2);
  }

  /** Change performance: the body gathers itself first, then goes. */
  swap(act: RamiroAct, big: boolean) {
    this.playing = this.playing.filter((p) => p.beat === 'talk');
    this.pendingSwap = act;
    this.play(big ? 'swap-big' : 'swap');
  }

  /** The new performance: hands change shape as they leave, everything else travels. */
  private go(act: RamiroAct) {
    this.act = act;
    this.goal = poseOf(act);
    const { goal, now } = this;
    const had = now.sweet;
    now.fh = goal.fh;
    now.nh = goal.nh;
    now.fo = goal.fo;
    now.no = goal.no;
    now.fb = goal.fb;
    now.nf = goal.nf;
    // a mirrored hand turns over at once: halfway it would be a sliver
    if (Math.sign(now.fz) !== Math.sign(goal.fz)) now.fz = goal.fz;
    if (Math.sign(now.nz) !== Math.sign(goal.nz)) now.nz = goal.nz;
    // the alfajor grows out of the palm, and is simply gone when the hand has something else to do
    if (goal.sweet && !had) now.sweet = 0.2;
    if (!goal.sweet) now.sweet = 0;
    if (goal.burst && !now.burst) {
      now.bx = goal.bx;
      now.by = goal.by;
      now.bd = goal.bd;
    }
    if (goal.lf.length !== now.lf.length) now.lf = goal.lf;
    if (goal.rf.length !== now.rf.length) now.rf = goal.rf;
    this.blinks.push({ at: this.t, kind: 'quick' });
  }

  private step(key: string, i: number, x: number, to: number, w: number, z: number, dt: number): number {
    let v = this.speed.get(key);
    if (!v) this.speed.set(key, (v = []));
    let s = v[i] ?? 0;
    // two half steps keep the stiff ones quiet at 20 frames a second
    for (let k = 0; k < 2; k++) {
      s += (w * w * (to - x) - 2 * z * w * s) * (dt / 2);
      x += s * (dt / 2);
    }
    v[i] = s;
    return x;
  }

  private travel(dt: number) {
    const { now, goal } = this;
    for (const [keys, w, z] of TRAVEL) for (const k of keys) now[k] = this.step(k, 0, now[k], goal[k], w, z, dt);
    for (const [k, w, z] of LIMBS) {
      const to = foot(goal[k] as unknown as Foot);
      const from = foot(now[k] as unknown as Foot);
      (now as unknown as Record<string, number[]>)[k] = to.map((v, i) => this.step(k, i, from[i] ?? v, v, w, z, dt));
    }
  }

  update(dt: number): Frame {
    // rAF stamps can run behind performance.now() on the first frame; never step backwards or by nothing.
    dt = Math.min(Math.max(dt, 1 / 240), 1 / 20);
    this.t += dt;
    const t = this.t;
    const temper = TEMPERS[this.temper];
    const calm = this.temper === 'calm';
    this.travel(dt);
    const rest = this.now;

    // Idle: breath, a weight that never quite settles, a head that drifts.
    const energy = calm ? 0.6 : this.temper === 'watch' ? 0.8 : 1;
    const breath = Math.sin((t / 3.9) * Math.PI * 2);
    const out: Channels = { ...ZERO };
    out.crouch = breath * 1.6 * energy;
    out.head = Math.sin((t / 3.9) * Math.PI * 2 - 0.9) * 0.6 + noise(t * 0.23 + 11) * 1.5 * energy;
    out.lean = noise(t * 0.17 + 3) * 0.9 * energy;
    out.rot = noise(t * 0.11 + 7) * 0.2 * energy;
    out.arm0 = noise(t * 0.29 + 21) * 1.4 * energy;
    out.arm1 = noise(t * 0.26 + 33) * 1.4 * energy;

    // Eyes wander between beats, toward whatever the scene asks him to watch.
    if (t > this.pupil.next) {
      this.pupil.tx = this.look * 0.8 + (this.rnd() - 0.5) * (calm ? 0.5 : 0.9);
      this.pupil.ty = (this.rnd() - 0.6) * 0.5;
      if (this.rnd() < 0.35) {
        this.pupil.tx = this.look * 0.5;
        this.pupil.ty = 0;
      }
      this.pupil.next = t + 1.4 + this.rnd() * 3.2;
    }
    const pk = 1 - Math.exp(-dt * 22);
    this.pupil.x += (this.pupil.tx - this.pupil.x) * pk;
    this.pupil.y += (this.pupil.ty - this.pupil.y) * pk;
    out.px = this.pupil.x;
    out.py = this.pupil.y;

    // Blinks, each with its intention: most are the quick involuntary kind, some come
    // in pairs, some linger, and the moment colours the rest (a squint in doubt, a slow
    // knowing half-close when he's sure of himself). The head answers each one.
    if (t > this.nextBlink) {
      const kind = pickBlink(this.act, this.rnd());
      if (kind === 'double') {
        this.blinks.push({ at: t, kind: 'quick' }, { at: t + 0.26, kind: 'quick' });
      } else this.blinks.push({ at: t, kind });
      const held = BLINKS[kind === 'double' ? 'quick' : kind];
      this.nextBlink = t + held.close + held.hold + held.open + 1.8 + this.rnd() * 3.6;
    }
    this.blinks = this.blinks.filter((b) => {
      const k = BLINKS[b.kind as Exclude<BlinkKind, 'double'>];
      return t - b.at < k.close + k.hold + k.open;
    });
    for (const b of this.blinks) {
      const u = t - b.at;
      if (u < 0) continue;
      const k = BLINKS[b.kind as Exclude<BlinkKind, 'double'>];
      const v = blinkAt(k, u);
      out.blink = Math.max(out.blink, v);
      out.lower = Math.max(out.lower, k.lower * (v / k.depth));
      // (the head only accompanies the lids: a dip, or a tilt with the look)
      out.head += k.head * (v / k.depth);
    }

    // Beats on top, additive, so a nod inside a talk inside a breath all read.
    let swapNow = false;
    for (const pl of this.playing) {
      const u = t - pl.start;
      if (u < 0) continue;
      for (const [ch, keys] of Object.entries(pl.clip.tracks) as [Ch, Key[]][]) {
        if (ch === 'blink' || ch === 'lower' || ch === 'say' || ch === 'mouth') out[ch] = Math.max(out[ch], sample(keys, u));
        else if (ch === 'px' || ch === 'py') {
          // The beat takes the eyes from wherever they were wandering, and gives them back.
          const env = Math.max(0, Math.min(1, u / 0.07, (pl.clip.dur - u) / 0.2));
          out[ch] = out[ch] * (1 - env) + sample(keys, u);
        }
        else out[ch] += sample(keys, u);
      }
      const kicks = pl.clip.kicks ?? [];
      while (pl.kicked < kicks.length && kicks[pl.kicked]![0] <= u) {
        const [, what, kx, ky] = kicks[pl.kicked]!;
        const s = what === 'hair' ? this.hair : what === 'stache' ? this.stache : what === 'bow' ? this.bow : null;
        if (s) {
          s.vx += kx * S * 2;
          s.vy += ky * S * 2;
        }
        pl.kicked++;
      }
      if (pl.clip.swapAt !== undefined && this.pendingSwap && u >= pl.clip.swapAt) swapNow = true;
    }
    this.playing = this.playing.filter((pl) => t - pl.start < pl.clip.dur);
    // A hand on the chin or the cheeks holds the head: it tilts, it doesn't whip.
    const held = this.goal.no || this.goal.fo;
    if (held) out.head *= 0.45;

    if (swapNow && this.pendingSwap) {
      const act = this.pendingSwap;
      this.pendingSwap = null;
      this.go(act);
      this.onSwap(act);
    }

    // Spontaneous behaviour, by temper and by what this pose invites.
    if (t > this.nextIdle && !this.playing.length) {
      const aff = AFFINITY[this.act] ?? {};
      const options = Object.entries(temper.beats).map(([b, w]) => [b as Beat, (w ?? 0) * (aff[b as Beat] ?? 1) * (b === this.lastBeat ? 0.15 : 1)] as const);
      const total = options.reduce((s, [, w]) => s + w, 0);
      let pick = this.rnd() * total;
      for (const [b, w] of options) {
        pick -= w;
        if (pick <= 0) {
          this.play(b, b === 'flourish' ? Math.floor(this.rnd() * 2) : b === 'glance' ? (this.look || (this.rnd() < 0.5 ? -1 : 1)) : 0);
          break;
        }
      }
      this.nextIdle = Math.max(this.nextIdle, t + temper.every[0] + this.rnd() * (temper.every[1] - temper.every[0]));
    }

    // The channels, on the drawing.
    const q: Pose = { ...rest };
    q.sink = rest.sink + (out.crouch > 0 ? out.crouch * S : out.crouch * S * 0.35);
    q.str = rest.str - out.crouch * 0.016;
    q.lean = rest.lean + out.lean * 0.3;
    q.hip = rest.hip - out.lean * 0.12;
    q.sh = rest.sh - out.lean * 0.5;
    q.hr = rest.hr + out.head * 1.15;
    q.breath = breath * 0.5 * energy;
    const shutN = Math.max(rest.lidN, rest.lidN + (1 - rest.lidN) * out.blink);
    const shutF = Math.max(rest.lidF, rest.lidF + (1 - rest.lidF) * out.blink);
    q.lidN = shutN;
    q.lidF = shutF;
    // (lids already shut in a smile stay an arc: the lower one has nothing left to rise to)
    q.lowN = Math.max(rest.lowN, out.lower * 0.5 * (1 - rest.lidN));
    q.lowF = Math.max(rest.lowF, out.lower * 0.5 * (1 - rest.lidF));
    q.px = clampUnit(rest.px * 0.55 + out.px * 0.75);
    q.py = clampUnit(rest.py + out.py * 0.7);
    q.brN = rest.brN + out.brow * 0.6 - out.blink * 0.12;
    q.brF = rest.brF + out.brow * 0.5 - out.blink * 0.12;
    q.open = Math.max(0, rest.open * (1 - out.say) + (0.06 + out.mouth * 0.9) * out.say * (0.75 + rest.open * 0.3));
    q.smile = rest.smile;

    // Arms go with the shoulders, then turn around them; the hand lags its own arm.
    const s0 = shoulders(rest);
    const s1 = shoulders(q);
    const swingArm = (e: XY, w: XY, k: 0 | 1, deg: number): [XY, XY] => {
      const dx = s1[k][0] - s0[k][0];
      const dy = s1[k][1] - s0[k][1];
      const pivot = s0[k];
      const E = rotate(e[0], e[1], pivot[0], pivot[1], deg * 0.7);
      const H = rotate(w[0], w[1], pivot[0], pivot[1], deg * 1.15);
      const f = held ? 0.95 : 0.9;
      return [[E[0] + dx * f, E[1] + dy * f], [H[0] + dx * 0.85, H[1] + dy * f]];
    };
    [q.fe, q.fw] = swingArm(rest.fe, rest.fw, 0, out.arm0);
    [q.ne, q.nw] = swingArm(rest.ne, rest.nw, 1, out.arm1);
    q.fr = rest.fr + out.arm0 * 1.2;
    q.nr = rest.nr + out.arm1 * 1.2;
    q.bx = rest.bx + q.fw[0] - rest.fw[0];
    q.by = rest.by + q.fw[1] - rest.fw[1];

    // Everything that hangs: it follows its anchor's world position, late.
    const r = (this.head.tilt * Math.PI) / 180;
    const wx = this.head.x + out.x * S;
    const wy = this.head.y + out.y * S;
    const far = [wx + 260 * Math.cos(r) + 190 * Math.sin(r), wy + 260 * Math.sin(r) - 190 * Math.cos(r)] as const;
    follow(this.hair, far[0] + noise(t * 0.31 + 1) * 9, far[1] + noise(t * 0.27 + 41) * 6, 52, 6.4, dt);
    follow(this.stache, wx, wy, 190, 10, dt);
    follow(this.bow, s1[1][0] + out.x * S, s1[1][1] + (out.y + out.crouch) * S, 46, 5, dt);
    follow(this.ear, wx + 66 * Math.cos(r), wy + 66 * Math.sin(r), 74, 3, dt);
    const lag = (s: Spring, max: number): [number, number] => {
      const x = s.x - s.ax;
      const y = s.y - s.ay;
      const m = Math.hypot(x, y);
      return m > max ? [(x * max) / m, (y * max) / m] : [x, y];
    };
    const hair = lag(this.hair, 90);
    const tip = lag(this.stache, 40);
    const bow = lag(this.bow, 80);
    const ear = lag(this.ear, 60);
    q.sway = rest.sway + hair[0] / 62 + hair[1] / 70;
    q.stN = rest.stN - tip[1] / 26;
    q.stF = rest.stF - tip[1] / 26;
    q.tail = rest.tail + bow[0] / 40 - bow[1] / 90;
    q.ear = rest.ear - ear[0] * 0.55;

    const f = this.frame;
    f.pose = q;
    f.x = out.x * S;
    f.y = out.y * S;
    f.rot = out.rot;
    return f;
  }

  /** The drawing of the frame is done: remember where his head went. */
  seen(d: Placed) {
    this.head.x = d.head[0];
    this.head.y = d.head[1];
    this.head.tilt = d.tilt;
  }
}

const clampUnit = (v: number) => Math.max(-1, Math.min(1, v));

function rotate(x: number, y: number, cx: number, cy: number, deg: number): XY {
  if (!deg) return [x, y];
  const r = (deg * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  const dx = x - cx;
  const dy = y - cy;
  return [cx + dx * c - dy * s, cy + dx * s + dy * c];
}
