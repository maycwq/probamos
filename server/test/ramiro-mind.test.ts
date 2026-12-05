import { describe, expect, it } from 'vitest';
import { lineParts, ramiroScene, VOICE } from '../../src/i18n/ramiro.ts';
import { BITS, TALK } from '../../src/i18n/ramiro-talk.ts';
import {
  CALLBACK_WINDOW, chooseBit, emptyMemory, gapAfter, noteBit, noteCue, orderFor, PACE, pickOption, plainLine, readingTime, surfaceTurn, weigh,
  type BitMeta, type Context, type Memory, type Pool,
} from '../../src/i18n/ramiro-mind.ts';
import { setup } from './harness.ts';

const languages = ['pt', 'es', 'en', 'fr'] as const;
const repertoire = BITS as Record<string, BitMeta>;
const MINUTE = 60_000;

/** The same dice every run. */
function dice(seed = 7) {
  let h = seed;
  return () => ((h = (Math.imul(h, 1103515245) + 12345) >>> 0) / 2 ** 32);
}

function ctx(pool: Pool, now: number, extra: Partial<Context> = {}): Context {
  return { pool, surface: 'stage', now, hour: 15, day: 3, visit: [], ...extra };
}

/** Lets a place run as the hook would: speak, remember, wait the pace's gap, again. */
function run(lang: (typeof languages)[number], pool: Pool, minutes: number, start = 0, memory: Memory = emptyMemory(), extra: Partial<Context> = {}) {
  const pace = PACE.pairing;
  const rand = dice();
  const said: string[] = [];
  const visit: string[] = [];
  let now = start + pace.first;
  while (now < start + minutes * MINUTE) {
    const bit = chooseBit(repertoire, TALK[lang] as Record<string, string>, ctx(pool, now, { visit, ...extra }), memory, rand);
    if (bit) {
      memory = noteBit(memory, bit.id, repertoire[bit.id]!, now);
      said.push(bit.id);
      visit.push(bit.id);
    }
    now += readingTime(bit?.line ?? '', 'stage') + gapAfter(pace, said.length, rand);
  }
  return { said, memory };
}

describe('the repertoire', () => {
  it('only uses known bits, with readable marks and at most one switch of language per line', () => {
    for (const lang of languages) {
      for (const [id, line] of Object.entries(TALK[lang])) {
        expect(repertoire[id], `${lang}:${id}`).toBeDefined();
        expect(lineParts(line!).map(p => p.text).join('')).toEqual(plainLine(line!));
        expect(lineParts(line!).filter(p => p.lang).length, `${lang}:${id}`).toBeLessThanOrEqual(1);
        expect((line!.match(/[*~]/g) ?? []).length % 2, `${lang}:${id}`).toBe(0);
        const words: string[] = plainLine(line!).match(/\p{L}+/gu) ?? [];
        expect(words.filter(w => w !== w.toLowerCase() && w !== 'I'), `${lang}:${id}`).toEqual([]);
      }
      for (const options of Object.values(VOICE[lang])) {
        expect(options.length).toBeGreaterThanOrEqual(2);
        for (const line of options) expect(lineParts(line).filter(p => p.lang).length, line).toBeLessThanOrEqual(1);
      }
      // The stage and up to three phones start at different options when someone arrives.
      expect(VOICE[lang]['lobby-one'].length).toBeGreaterThanOrEqual(4);
      expect(VOICE[lang]['lobby-pair'].length).toBeGreaterThanOrEqual(4);
    }
  });

  it('has enough to say in every place, in every language', () => {
    const count = (lang: (typeof languages)[number], pool: Pool, extra: Partial<Context> = {}) =>
      Object.keys(TALK[lang]).filter(id => {
        const m = repertoire[id]!;
        return m.pools.includes(pool) && !m.saga?.[1]?.toString().match(/[2-9]/) && !m.after && !m.topic
          && (!m.seats || !extra.seats || m.seats.includes(extra.seats)) && !m.hours && !m.days
          && (!m.outcome || !extra.outcome || m.outcome.includes(extra.outcome)) && (!m.surface || m.surface === (extra.surface ?? 'stage'))
          && (!m.games || !extra.game || m.games.includes(extra.game));
      }).length;
    for (const lang of languages) {
      expect(count(lang, 'pairing')).toBeGreaterThanOrEqual(30);
      expect(count(lang, 'room', { seats: 1 })).toBeGreaterThanOrEqual(25);
      expect(count(lang, 'room', { seats: 2 })).toBeGreaterThanOrEqual(25);
      expect(count(lang, 'phone')).toBeGreaterThanOrEqual(20);
      expect(count(lang, 'home')).toBeGreaterThanOrEqual(25);
      expect(count(lang, 'left')).toBeGreaterThanOrEqual(3);
      expect(count(lang, 'silence')).toBeGreaterThanOrEqual(3);
      expect(count(lang, 'locked', { game: 'bancada', surface: 'phone' })).toBeGreaterThanOrEqual(3);
      expect(count(lang, 'result', { outcome: 'won', surface: 'stage' })).toBeGreaterThanOrEqual(3);
      expect(count(lang, 'result', { outcome: 'lost', surface: 'phone' })).toBeGreaterThanOrEqual(3);
      expect(count(lang, 'result', { outcome: 'draw', surface: 'stage' })).toBeGreaterThanOrEqual(2);
      expect(count(lang, 'result', { outcome: 'draw', surface: 'phone' })).toBeGreaterThanOrEqual(2);
      for (const topic of ['create', 'join', 'stage']) {
        expect(Object.keys(TALK[lang]).filter(id => repertoire[id]!.topic === topic).length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  it('calls back only to things that exist', () => {
    const cues = new Set([...Object.keys(VOICE.pt), 'result'].map(c => 'cue:' + c));
    for (const meta of Object.values(repertoire)) {
      for (const key of meta.after ?? []) expect(cues.has(key) || repertoire[key.replace('talk:', '')] !== undefined, key).toBe(true);
    }
  });
});

describe('choosing what to say', () => {
  it('opens with an opener or the hour, never with a tall tale', () => {
    for (const lang of languages) for (let seed = 1; seed < 40; seed++) {
      const bit = chooseBit(repertoire, TALK[lang] as Record<string, string>, ctx('pairing', 10 * MINUTE), emptyMemory(), dice(seed))!;
      expect(['quip', 'time'], `${lang}:${bit.id}`).toContain(repertoire[bit.id]!.kind);
    }
  });

  it('does not repeat itself in three hours alone at a stand, and keeps varying its rhythm', () => {
    for (const lang of languages) {
      const { said } = run(lang, 'pairing', 180);
      expect(said.length).toBeGreaterThan(30);
      expect(new Set(said).size).toBe(said.length);
      const kinds = said.map(id => repertoire[id]!.kind);
      const tales = kinds.filter((k, i) => k === 'tale' && kinds[i - 1] === 'tale').length;
      expect(tales).toBeLessThanOrEqual(2);
      const mixed = said.map(id => /[*~]/.test(TALK[lang][id as keyof typeof TALK.pt]!));
      expect(mixed.filter(Boolean).length / said.length).toBeLessThan(0.6);
    }
  });

  it('tells a story in order, one chapter at a time, and starts over after a long break', () => {
    for (const lang of languages) {
      const { said, memory } = run(lang, 'pairing', 240);
      for (const saga of ['anselmo', 'migalha', 'queijo']) {
        const chapters = said.filter(id => repertoire[id]!.saga?.[0] === saga).map(id => repertoire[id]!.saga![1]);
        expect(chapters, `${lang}:${saga}`).toEqual(chapters.map((_, i) => i + 1));
        expect(chapters.length).toBeGreaterThan(0);
      }
      // A day later the stories are new again: chapter one is back on the menu.
      const later = run(lang, 'pairing', 120, 26 * 60 * MINUTE, memory).said;
      expect(later.some(id => repertoire[id]!.saga?.[1] === 1)).toBe(true);
    }
  });

  it('calls back to a match only in the same room, while people still remember it', () => {
    const lines = TALK.pt as Record<string, string>;
    let memory = noteCue(emptyMemory(), 'e', 'pt:eyes-missed:0', 'eyes-missed', 0, 0, 'ROOMA');
    memory = noteCue(memory, 'r', 'pt:win-eyes:0', 'win-eyes', 0, 1000, 'ROOMA');
    const back = (room: string, now: number) => chooseBit(repertoire, lines, ctx('back', now, { room }), memory, dice());
    expect(back('ROOMA', 5 * MINUTE)?.id).toMatch(/^back-/);
    expect(back('ROOMB', 5 * MINUTE)).toBeNull();
    expect(back('ROOMA', CALLBACK_WINDOW + 2000)).toBeNull();
    const ids = new Set(Array.from({ length: 30 }, (_, i) => chooseBit(repertoire, lines, ctx('back', 5 * MINUTE, { room: 'ROOMA' }), memory, dice(i + 1))!.id));
    expect([...ids].every(id => ['back-eyes-win', 'back-eyes-missed', 'back-any-1', 'back-any-2'].includes(id))).toBe(true);
  });

  it('keeps a running gag for after its setup', () => {
    const lines = TALK.pt as Record<string, string>;
    const fresh = emptyMemory();
    for (let seed = 1; seed < 60; seed++) {
      expect(chooseBit(repertoire, lines, ctx('room', 10 * MINUTE, { seats: 2, visit: ['dry-hi'] }), fresh, dice(seed))!.id).not.toBe('abacaxi-again');
    }
    const memory = noteBit(fresh, 'abacaxi', repertoire.abacaxi!, 9 * MINUTE);
    const calls = Array.from({ length: 40 }, (_, i) => chooseBit(repertoire, lines, ctx('room', 12 * MINUTE, { seats: 2, visit: ['abacaxi', 'dry-hi'] }), memory, dice(i + 1))!.id);
    expect(calls).toContain('abacaxi-again');
  });

  it('finds lines for the hour, the day and who is in the lobby', () => {
    const lines = TALK.pt as Record<string, string>;
    const pick = (extra: Partial<Context>) => Array.from({ length: 80 }, (_, i) => chooseBit(repertoire, lines, ctx('room', 10 * MINUTE, { visit: ['dry-hi'], ...extra }), emptyMemory(), dice(i + 1))!.id);
    expect(pick({ seats: 1, hour: 2 })).toContain('time-late');
    expect(pick({ seats: 1, hour: 2 })).not.toContain('time-morning');
    expect(pick({ seats: 1 }).some(id => id.startsWith('room-pair'))).toBe(false);
    expect(pick({ seats: 2 }).some(id => id.startsWith('room-one'))).toBe(false);
  });

  it('paces itself: a breath per beat, slower and slower, then rest or silence', () => {
    expect(readingTime('oi.')).toBeGreaterThanOrEqual(3_200);
    expect(readingTime('uma frase bem mais comprida que a outra, | com uma pausa no meio')).toBeGreaterThan(readingTime('uma frase bem mais comprida que a outra, com uma pausa no meio'));
    expect(readingTime('x'.repeat(400))).toBeLessThanOrEqual(10_500 + 1_200);
    const mid = () => 0.5;
    expect(gapAfter(PACE.room, 1, mid)).toBeLessThan(gapAfter(PACE.room, 3, mid));
    expect(gapAfter(PACE.phone, PACE.phone.cap, mid)).toBe(Infinity);
    expect(gapAfter(PACE.pairing, PACE.pairing.cap, mid)).toBeGreaterThanOrEqual(40_000);
    expect(gapAfter(PACE.room, PACE.room.cap, mid)).toBeGreaterThanOrEqual(40_000);
  });
});

describe('lines for events', () => {
  it('never repeats a cue inside a match and never says the same as the stage on a phone', () => {
    for (const n of [2, 3, 4, 5]) {
      const seen = Array.from({ length: n }, (_, round) => pickOption('s1cue', n, round, 'e', i => String(i)));
      expect(new Set(seen).size).toBe(n);
    }
    const stage = pickOption('s1cue', 4, 0, 'e', i => String(i));
    for (const seat of [0, 1, 2]) expect(pickOption('s1cue', 4, 1 + seat, 'e', i => String(i))).not.toBe(stage);
    expect(orderFor('a', 5)).toEqual(orderFor('a', 5));
  });

  it('prefers the line this device has gone longest without, and keeps a chosen line for its event', () => {
    const said: Record<string, number> = { '0': 50, '1': 10, '2': 90 };
    const recall = (chosen?: number) => ({ chosen: () => chosen, saidAt: (k: string) => said[k] });
    expect(pickOption('seed', 4, 0, 'e', i => String(i), recall())).toBe(3);
    said['3'] = 70;
    expect(pickOption('seed', 4, 0, 'e', i => String(i), recall())).toBe(1);
    expect(pickOption('seed', 4, 0, 'e', i => String(i), recall(2))).toBe(2);
  });

  it('splits a cue the screen and the phones both say, whatever each device remembers', () => {
    for (const n of [2, 3, 4]) {
      const said: Record<string, number> = {};
      const recall = { chosen: () => undefined, saidAt: (k: string) => said[k] };
      const stage = new Set<number>();
      const phone = new Set<number>();
      for (let turn = 0; turn < 8; turn++) {
        const s = pickOption('seat', n, turn, 's' + turn, i => 's' + i, recall, { side: 'stage' })!;
        said['s' + s] = turn;
        stage.add(s);
        for (const seat of [0, 1, 2]) {
          const p = pickOption('seat', n, turn + surfaceTurn(n, seat), 'p' + turn + seat, i => 'p' + i, recall, { side: 'phone' })!;
          said['p' + p] = turn;
          phone.add(p);
        }
      }
      expect([...stage].filter(i => phone.has(i))).toEqual([]);
      expect(stage.size + phone.size).toBe(n);
    }
  });

  it('starts every phone away from the stage, even with two options', () => {
    for (const n of [2, 3, 4]) {
      for (const turn of [0, 1, 2]) {
        const stage = pickOption('x', n, turn, 'e', i => String(i));
        for (const seat of [0, 1, 2]) expect(pickOption('x', n, turn + surfaceTurn(n, seat), 'e', i => String(i))).not.toBe(stage);
      }
    }
  });

  it('lets a moment pass on a phone that has used up its reactions to it in a match', () => {
    const recall = (chosen?: number) => ({ chosen: () => chosen, saidAt: () => undefined });
    expect(pickOption('q', 3, 0, 'e', i => String(i), recall(), { used: new Set([0, 1]) })).not.toBeNull();
    expect(pickOption('q', 3, 0, 'e', i => String(i), recall(), { used: new Set([0, 1, 2]) })).toBeNull();
    // A line already chosen for this very moment stays, even once the rest are used.
    expect(pickOption('q', 3, 0, 'e', i => String(i), recall(1), { used: new Set([0, 1, 2]) })).toBe(1);
  });

  it('remarks on the hour once, not like a clock', () => {
    const hour = 60 * 60_000;
    const at: Context = { pool: 'pairing', surface: 'stage', now: hour, hour: 1, day: 6, visit: ['x'] };
    const lines = TALK.pt as Record<string, string>;
    const weekend = (memory: Memory) => weigh('time-weekend', repertoire['time-weekend']!, lines['time-weekend']!, at, memory, lines, repertoire);
    const before = weekend(emptyMemory());
    const after = weekend(noteBit(emptyMemory(), 'time-late', repertoire['time-late']!, hour - 60_000));
    expect(after).toBeLessThan(before * 0.1);
  });

  it('gives the stage and a phone different welcomes in the same lobby', () => {
    const env = setup();
    const ana = env.phone('Ana');
    const view = ana.view();
    for (const lang of languages) {
      const stage = ramiroScene(lang, env.stage.view().session!, 'lobby')!;
      const phone = ramiroScene(lang, view.session!, 'lobby', view.you)!;
      expect(phone.id.split('/')[4]).toBe('lobby-one');
      expect(phone.line).not.toBe(stage.line);
    }
  });
});
