import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CARDS_CATALOG } from '../content/cards.ts';
import { CardDealer } from '../games/card-dealer.ts';
import { seeded } from './harness.ts';

const masters: Record<string, { node: string; sha256: string }> = JSON.parse(
  readFileSync(new URL('./card-masters.json', import.meta.url), 'utf8'),
);
const ids = CARDS_CATALOG.map(card => card.cardId);
const art = new URL('../../public/art/cards/', import.meta.url);

describe('official Cocina components', () => {
  it('binds all 32 Spanish lemmas to their named, isolated Figma vectors', () => {
    expect(Object.keys(masters)).toHaveLength(32);
    expect(new Set(Object.values(masters).map(master => master.node)).size).toBe(32);
    expect(CARDS_CATALOG.map(card => card.lemmaEs).sort()).toEqual(Object.keys(masters).sort());
    expect(new Set(ids).size).toBe(32);
    expect(readdirSync(art).sort()).toEqual(ids.map(id => id.slice(5) + '.svg').sort());
    for (const card of CARDS_CATALOG) {
      const filename = card.cardId.slice(5) + '.svg';
      const svg = readFileSync(new URL(filename, art), 'utf8');
      expect(card.illustrationRef).toBe('/art/cards/' + filename);
      expect(svg).toContain('id="Illustration / Cocina / ' + card.lemmaEs + '"');
      expect(svg).not.toContain('32 masters');
      expect(createHash('sha256').update(svg).digest('hex')).toBe(masters[card.lemmaEs]!.sha256);
      expect(card.acceptedPt).toContain(card.canonicalPt);
    }
  });
});

describe('private match deck', () => {
  it('produces each permutation exactly once across all possible choices for a small deck', () => {
    const permutations = new Set<string>();
    for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 2; c++) {
      const choices = [a, b, c];
      const bounds: number[] = [];
      const draw = new CardDealer(limit => { bounds.push(limit); return choices.shift()!; }).deal(['a','b','c','d']);
      permutations.add(Array.from({ length: 4 }, draw).join(''));
      expect(bounds).toEqual([4, 3, 2]);
      expect(draw()).toBeUndefined();
    }
    expect(permutations.size).toBe(24);
  });

  it('samples the whole vocabulary across consecutive short games, deferring the last five actual draws', () => {
    const random = seeded(35);
    const station = new CardDealer(limit => Math.floor(random() * limit));
    let previous: string[] = [];
    const visited = new Set<string>();
    const orders = new Set<string>();
    for (let match = 0; match < 100; match++) {
      const draw = station.deal(ids);
      const hand = Array.from({ length: 5 }, () => draw()!);
      expect(new Set(hand).size).toBe(5);
      expect(hand.some(id => previous.includes(id))).toBe(false);
      hand.forEach(id => visited.add(id));
      orders.add(hand.join(','));
      previous = hand;
    }
    expect(orders.size).toBe(100);
    expect(visited.size).toBe(32);
    const full = station.deal(ids);
    const all = Array.from({ length: 32 }, () => full()!);
    expect(new Set(all)).toEqual(new Set(ids));
    expect(new Set(all.slice(-5))).toEqual(new Set(previous));
    expect(full()).toBeUndefined();
  });
});
