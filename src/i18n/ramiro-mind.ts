import type { RamiroAct } from '../art/Ramiro.tsx';
import type { GameId } from '../shared/rules.ts';

/**
 * How Ramiro decides what to say when nobody asked him anything.
 *
 * The lines are authored (ramiro-talk.ts); this file only chooses. It works like
 * a rule-based dialogue system: every bit declares where it fits and what it
 * needs, the device remembers what was said, and the most fitting bit that has
 * not been heard lately wins, with a little chance so he never sounds scheduled.
 * Pure functions: the clock, the memory and the dice come from outside.
 */

/** Where an aside can happen. Never during a challenge, a pause or a technical state. */
export type Pool =
  | 'pairing' // a big screen alone with its QR code
  | 'room' // a big screen in a room's lobby
  | 'back' // the same lobby, right after a match in that room
  | 'left' // someone just left the lobby
  | 'phone' // a phone's lobby when no big screen is watching
  | 'locked' // a phone that answered and waits for the others
  | 'result' // after the result line, while people look at the scores
  | 'home' // the landing page
  | 'silence'; // the last word before he lets the quiet be

/** What kind of bit it is: the rhythm rules read this, not the words. */
export type Kind =
  | 'quip' // an observation
  | 'tale' // a tall tale told with total conviction
  | 'word' // a misunderstanding between languages, a mangled idiom
  | 'dry' // a short, plain, surprisingly normal line
  | 'time' // something only true now: the hour, the day
  | 'callback' // something that happened earlier, here
  | 'silence';

export type Outcome = 'won' | 'lost' | 'draw';
export type Topic = 'create' | 'join' | 'stage';

export interface BitMeta {
  pools: readonly Pool[];
  kind: Kind;
  act?: RamiroAct;
  /** A chapter of a running story: told in order, one per sitting, on this device. */
  saga?: readonly [string, number];
  /** Only right after one of these was said here (a cue in this room, or another bit). */
  after?: readonly string[];
  /** Lobby occupancy this bit is about. */
  seats?: readonly number[];
  /** Local hours [from, to), wrapping past midnight when from > to. */
  hours?: readonly [number, number];
  days?: readonly number[];
  outcome?: readonly Outcome[];
  games?: readonly GameId[];
  surface?: 'stage' | 'phone';
  topic?: Topic;
  /** Only as the first thing said in a place. */
  opener?: boolean;
}

export interface Said { at: number; room?: string }
export interface Memory {
  said: Record<string, Said>;
  /** Event cues: the line this device already chose for an event, so a re-render or a reload keeps it. */
  choices: Record<string, { i: number; at: number }>;
}

export interface Context {
  pool: Pool;
  surface: 'stage' | 'phone' | 'home';
  now: number;
  hour: number;
  day: number;
  room?: string;
  seats?: number;
  outcome?: Outcome;
  game?: GameId;
  topic?: Topic;
  /** Bits said since this place opened, oldest first. */
  visit: readonly string[];
}

export interface Bit { id: string; line: string; act: RamiroAct; kind: Kind }

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
/** A callback is about something people still remember. */
export const CALLBACK_WINDOW = 45 * MINUTE;
/** Before this, a bit is not repeated on the same device unless nothing else fits. */
const COOLDOWN = { stage: 3 * HOUR, phone: 12 * HOUR, home: 12 * HOUR };
/** A story left half-told for longer than this starts over. */
const SAGA_MEMORY = 12 * HOUR;

const DEFAULT_ACT: Record<Kind, RamiroAct> = {
  quip: 'idea', tale: 'explain', word: 'suspense', dry: 'doubt', time: 'welcome', callback: 'suspense', silence: 'wait',
};

export const sagaKey = (name: string, chapter: number) => `saga:${name}:${chapter}`;

/** The chapter this device is ready to hear for a story, or 0 if not now. */
function nextChapter(name: string, memory: Memory, now: number): number {
  let told = 0;
  for (let ch = 1; ; ch++) {
    const s = memory.said[sagaKey(name, ch)];
    const previous = ch > 1 ? memory.said[sagaKey(name, ch - 1)] : undefined;
    if (!s || now - s.at > SAGA_MEMORY || (previous && s.at < previous.at)) break;
    told = ch;
  }
  if (told === 0) return 1;
  // A story needs a breath between chapters, or it is a monologue.
  return now - memory.said[sagaKey(name, told)]!.at < 90_000 ? 0 : told + 1;
}

function inHours(hours: readonly [number, number], hour: number) {
  const [from, to] = hours;
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/** Was one of these said lately, here? Game cues belong to their room; bits to the device. */
function remembered(keys: readonly string[], memory: Memory, ctx: Context) {
  return keys.some(key => {
    const s = memory.said[key];
    return !!s && ctx.now - s.at < CALLBACK_WINDOW && (!key.startsWith('cue:') || (!!ctx.room && s.room === ctx.room));
  });
}

export function fits(meta: BitMeta, ctx: Context, memory: Memory): boolean {
  if (!meta.pools.includes(ctx.pool)) return false;
  if (meta.surface && meta.surface !== ctx.surface) return false;
  if (meta.seats && (ctx.seats === undefined || !meta.seats.includes(ctx.seats))) return false;
  if (meta.hours && !inHours(meta.hours, ctx.hour)) return false;
  if (meta.days && !meta.days.includes(ctx.day)) return false;
  if (meta.outcome && (!ctx.outcome || !meta.outcome.includes(ctx.outcome))) return false;
  if (meta.games && (!ctx.game || !meta.games.includes(ctx.game))) return false;
  if ((meta.topic ?? null) !== (ctx.topic ?? null)) return false;
  if (meta.opener && ctx.visit.length > 0) return false;
  if (meta.after && !remembered(meta.after, memory, ctx)) return false;
  if (meta.saga && nextChapter(meta.saga[0], memory, ctx.now) !== meta.saga[1]) return false;
  return true;
}

const mixes = (line: string) => /[*~]/.test(line);

/**
 * The weight of a bit right now. Freshness first: something this device said within
 * its cooldown weighs nothing, so he would rather keep quiet than repeat himself.
 * Then rhythm: no two tales in a
 * row, no two language switches in a row, no opening with a monologue; a callback
 * or the next chapter of a story beats a random thought.
 */
export function weigh(id: string, meta: BitMeta, line: string, ctx: Context, memory: Memory, lines: Record<string, string>, repertoire: Record<string, BitMeta>): number {
  const said = memory.said[`talk:${id}`];
  let w = 1;
  if (said) {
    const age = ctx.now - said.at;
    if (age < COOLDOWN[ctx.surface]) return 0;
    w *= 0.6;
  }
  const last = ctx.visit.at(-1);
  const lastKind = last ? repertoire[last]?.kind : undefined;
  if (lastKind && lastKind === meta.kind && meta.kind !== 'dry') w *= 0.15;
  if (last && mixes(line) && mixes(lines[last] ?? '')) w *= 0.25;
  if (ctx.visit.length === 0 && (meta.kind === 'tale' || meta.kind === 'word')) w *= 0.3;
  if (ctx.visit.length === 0 && meta.kind === 'time') w *= 3;
  // One remark about the hour is an observation; two in half an hour is a clock.
  if (meta.kind === 'time' && Object.entries(repertoire).some(([other, m]) => m.kind === 'time' && ctx.now - (memory.said[`talk:${other}`]?.at ?? -Infinity) < 30 * MINUTE)) w *= 0.05;
  if (meta.opener) w *= 6;
  if (meta.kind === 'callback') w *= ctx.visit.some(v => repertoire[v]?.kind === 'callback') ? 0.4 : 4;
  if (meta.saga && meta.saga[1] > 1) w *= 3;
  if (meta.kind === 'dry' && last && (lines[last]?.length ?? 0) > 70) w *= 2;
  return w;
}

/** One weighted draw among the bits that fit. Null when nothing fits: then he keeps quiet. */
export function chooseBit(
  repertoire: Record<string, BitMeta>,
  lines: Record<string, string>,
  ctx: Context,
  memory: Memory,
  rand: () => number,
): Bit | null {
  const candidates: [string, BitMeta, number][] = [];
  for (const [id, meta] of Object.entries(repertoire)) {
    const line = lines[id];
    if (!line || ctx.visit.includes(id) || !fits(meta, ctx, memory)) continue;
    candidates.push([id, meta, weigh(id, meta, line, ctx, memory, lines, repertoire)]);
  }
  if (!candidates.length) return null;
  // The first thing said in a place is an opener when there is a fresh one (or the hour).
  const openers = candidates.filter(c => (c[1].opener || c[1].kind === 'time') && c[2] >= 0.5);
  if (ctx.visit.length === 0 && openers.some(c => c[1].opener)) candidates.splice(0, candidates.length, ...openers);
  // The likely ones; nothing he said recently (weight 0) is ever drawn.
  const best = Math.max(...candidates.map(c => c[2]));
  if (best <= 0) return null;
  const pool = candidates.filter(c => c[2] > 0 && c[2] >= best * 0.02);
  const total = pool.reduce((sum, c) => sum + c[2], 0);
  let roll = rand() * total;
  const [id, meta] = pool.find(c => (roll -= c[2]) < 0) ?? pool.at(-1)!;
  return { id, line: lines[id]!, act: meta.act ?? DEFAULT_ACT[meta.kind], kind: meta.kind };
}

/** What saying a bit writes to memory. */
export function noteBit(memory: Memory, id: string, meta: BitMeta, now: number, room?: string): Memory {
  const said = { ...memory.said, [`talk:${id}`]: { at: now, room } };
  if (meta.saga) said[sagaKey(meta.saga[0], meta.saga[1])] = { at: now, room };
  return { ...memory, said };
}

/** What a line from a game event writes: the line itself, and its cue for later callbacks. */
export function noteCue(memory: Memory, event: string, lineKey: string, cue: string, index: number, now: number, room?: string): Memory {
  const said = { ...memory.said, [`line:${lineKey}`]: { at: now, room }, [`cue:${cue}`]: { at: now, room } };
  if (RESULT_CUES.test(cue)) said['cue:result'] = { at: now, room };
  return { said, choices: { ...memory.choices, [event]: { i: index, at: now } } };
}

const RESULT_CUES = /^(win-|lost-|draw$|final-draw$)/;

/** Memory stays small: the most recent entries only. */
export function prune(memory: Memory, said = 400, choices = 120): Memory {
  const keep = <T extends { at: number }>(record: Record<string, T>, n: number) =>
    Object.fromEntries(Object.entries(record).sort((a, b) => b[1].at - a[1].at).slice(0, n));
  return { said: keep(memory.said, said), choices: keep(memory.choices, choices) };
}

export const emptyMemory = (): Memory => ({ said: {}, choices: {} });

/** Strip the authoring marks: what is actually said. */
export function plainLine(line: string): string {
  return line.replace(/\s*\|\s*/g, ' ').replace(/_([^_]+)_/g, '$1').replace(/[*~]/g, '').trim();
}

/**
 * How long a bubble stays: about three and a half words a second, a breath per
 * beat, never a flash and never a wall. Read from a sofa, the stage lingers a little.
 */
export function readingTime(line: string, surface: 'stage' | 'phone' | 'home' = 'phone'): number {
  const chars = plainLine(line).length;
  const beats = (line.match(/\|/g) ?? []).length;
  const ms = 1_200 + 52 * chars + BEAT_MS * beats;
  return Math.min(10_500, Math.max(3_200, ms)) + (surface === 'stage' ? 1_200 : 400);
}

/** The pause a `|` puts inside a line, before the rest lands. */
export const BEAT_MS = 500;

/**
 * Pacing per place: the first aside, then the gaps between asides (growing, so a
 * long wait does not become a long monologue), how many before he lets it be, and,
 * only for a screen waiting alone at its stand, the slow pace after that.
 */
export interface Pace { first: number; gaps: readonly number[]; cap: number; rest?: readonly [number, number]; silence?: boolean }
export const PACE: Record<'pairing' | 'room' | 'phone' | 'locked' | 'result-stage' | 'result-phone' | 'home', Pace> = {
  pairing: { first: 1_500, gaps: [5_000, 7_000, 9_000, 12_000, 15_000, 20_000], cap: 7, rest: [40_000, 70_000] },
  room: { first: 3_000, gaps: [5_000, 8_000, 11_000, 15_000, 20_000], cap: 6, silence: true, rest: [45_000, 75_000] },
  phone: { first: 3_000, gaps: [9_000, 14_000], cap: 3 },
  locked: { first: 2_500, gaps: [8_000], cap: 2 },
  'result-stage': { first: 0, gaps: [6_000, 9_000], cap: 3 },
  'result-phone': { first: 0, gaps: [8_000], cap: 2 },
  home: { first: 900, gaps: [5_000, 8_000, 12_000, 16_000], cap: 5 },
};

/** A gap with some give: ±20%, so the rhythm breathes instead of ticking. */
export function gapAfter(pace: Pace, step: number, rand: () => number): number {
  const base = step < pace.cap ? pace.gaps[Math.min(step - 1, pace.gaps.length - 1)] ?? pace.first : pace.rest ? pace.rest[0] + (pace.rest[1] - pace.rest[0]) * rand() : Infinity;
  return Math.round(base * (0.8 + 0.4 * rand()));
}

/** A seeded order of a cue's options: the same everywhere for one event, different per event. */
export function orderFor(seed: string, n: number): number[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.codePointAt(0)!, 16777619) >>> 0;
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    h = (Math.imul(h, 1103515245) + 12345) >>> 0;
    const j = h % (i + 1);
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order;
}

/** What a device remembers about event lines, read during render. */
export interface Recall {
  chosen(event: string): number | undefined;
  saidAt(lineKey: string): number | undefined;
  /** The options chosen for a cue in one session (match) on this device. */
  used?(session: string, cue: string): ReadonlySet<number>;
}

export interface PickOptions {
  /**
   * A cue both the big screen and the phones say (the lobby, the vote, the result) is
   * split between them: the stage keeps every other option of the seeded order, the
   * phones the rest. A phone never says what the screen said, now or a match ago.
   */
  side?: 'stage' | 'phone';
  /**
   * The options this device already used for this cue in this match. When it has used
   * them all, he lets the moment pass without words: the fourth "you missed" in a match
   * is better as a look.
   */
  used?: ReadonlySet<number>;
}

/**
 * Which option of a cue to use, or null to say nothing. Without memory: a seeded
 * order, rotated by round (no repeat inside a match) and by surface (the stage and each
 * phone do not say the same line at once). With memory: the line this device chose
 * before for the same event, or else the one it has gone longest without saying.
 */
export function pickOption(seed: string, n: number, turn: number, event: string, lineKey: (i: number) => string, recall?: Recall, options: PickOptions = {}): number | null {
  const order = orderFor(seed, n);
  const mine = options.side && n > 1 ? order.filter((_, k) => k % 2 === (options.side === 'stage' ? 0 : 1)) : order;
  const m = mine.length;
  const start = ((turn % m) + m) % m;
  const rotated = [...mine.slice(start), ...mine.slice(0, start)];
  if (!recall) return rotated[0]!;
  const kept = recall.chosen(event);
  if (kept !== undefined && kept < n) return kept;
  let best = rotated[0]!;
  let oldest = Infinity;
  for (const i of rotated) {
    const at = recall.saidAt(lineKey(i)) ?? -Infinity;
    if (at < oldest) { oldest = at; best = i; }
  }
  if (options.used && mine.every(i => options.used!.has(i))) return null;
  return best;
}

/** Turns for a surface: each phone starts away from the stage's option, whatever the count. */
export function surfaceTurn(n: number, seat?: number): number {
  return seat === undefined || n < 2 ? 0 : 1 + (seat % (n - 1));
}
