import { describe, expect, it } from 'vitest';
import { matchMoment, remember, type Story } from '../../src/i18n/moment.ts';
import { UI } from '../../src/i18n/ui.ts';
import type { SessionView } from '../../src/shared/protocol.ts';

const seats = (['Ana', 'Bruno', 'Sol'] as const).map((nickname, seat) => ({ seat, nickname, inPlay: true }));
const base = { sessionId: 's1', seats, rounds: 2 };
const cards = (n: number, accepted: Record<number, boolean>, tiebreak = false) => ({
  ...base, phase: 'reveal',
  challenge: { challengeId: `c${n}`, number: n, tiebreak, data: { game: 'cards', card: { lemmaEs: `verbo${n}` }, reveal: { canonicalPt: `sentido${n}`, accepted } } },
}) as unknown as SessionView;
const result = (winnerSeat: number | null, game = 'cards') => ({ ...base, phase: 'result', result: { game, winnerSeat } }) as unknown as SessionView;
const play = (...views: SessionView[]) => views.reduce<Story | null>(remember, null);

describe('match moment', () => {
  it('prefers what only someone other than the winner got', () => {
    const story = play(cards(1, { 0: true, 1: false, 2: false }), cards(2, { 0: false, 1: true, 2: false }));
    expect(matchMoment(story, result(0), UI.pt)).toBe('só Bruno sabia: verbo2 é sentido2.');
  });
  it('tells what fooled the table, and a perfect match', () => {
    expect(matchMoment(play(cards(1, { 0: true, 1: true, 2: true }), cards(2, {})), result(0), UI.en)).toBe('verb of the match: nobody knew verbo2 is sentido2.');
    const all = { 0: true, 1: true, 2: true };
    expect(matchMoment(play(cards(1, all), cards(2, all)), result(null), UI.es)).toBe(UI.es.outcome.moment.everyone.cards);
  });
  it('stays quiet when a round was missed, for another match, and ignores tiebreaks and repeats', () => {
    const one = cards(1, { 0: true });
    expect(matchMoment(play(one, one, cards(9, { 1: true }, true)), result(0), UI.pt)).toBe('');
    expect(matchMoment(play(one, cards(2, { 0: true })), { ...result(0), sessionId: 's2' }, UI.pt)).toBe('');
    expect(matchMoment(null, result(0), UI.pt)).toBe('');
  });
});
