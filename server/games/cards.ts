import { CARD_LINES } from '../content/card-lines.ts';
import { normalizeGuess, sanitizeGuessInput } from '../../src/shared/guess.ts';
import type { CardsAnswer, CardsPublic } from '../../src/shared/protocol.ts';
import type { SeatIndex } from '../../src/shared/seats.ts';
import type { CardContent } from '../content/types.ts';
import type { GameEngine } from './types.ts';

export function createCardsEngine(catalog: CardContent[]): GameEngine {
  const byId = new Map(catalog.map((c) => [c.cardId, c]));
  const accepted = new Map(catalog.map((c) => [c.cardId, new Set(c.acceptedPt.map(normalizeGuess))]));
  const content = (id: string) => {
    const c = byId.get(id);
    if (!c) throw new Error(`unknown card ${id}`);
    return c;
  };

  const isAccepted = (cardId: string, guess: string) => accepted.get(cardId)?.has(normalizeGuess(guess)) ?? false;

  return {
    game: 'cards',
    acceptsDrafts: false,
    entries: () => catalog.map(({ cardId, status }) => ({ id: cardId, pool: 'shared', status })),

    schedule(run, startAt, t) {
      run.startAt = startAt;
      run.marks = {};
      run.deadlineAt = startAt + t.cardsGuess;
    },

    answersOpenAt: (run) => run.startAt ?? Infinity,

    validate(_run, payload) {
      const raw = (payload as Partial<CardsAnswer> | null)?.guess;
      if (typeof raw !== 'string') return null;
      const guess = sanitizeGuessInput(raw).trim();
      if (!guess) return null;
      return { payload: { guess }, key: guess };
    },

    score(run, participantId) {
      const answer = run.answers.get(participantId)?.payload as CardsAnswer | undefined;
      return answer && isAccepted(run.contentId, answer.guess) ? 1 : 0;
    },

    revealLead: (t) => t.cardsFlip,

    publicData(run, audience, seatOf): CardsPublic {
      const c = content(run.contentId);
      const data: CardsPublic = { game: 'cards', card: { cardId: c.cardId, lemmaEs: c.lemmaEs } };
      // The stage decodes the illustration while preparing, so the flip never waits on the network.
      if (audience === 'stage' && !run.closed && c.illustrationRef) data.illustrationPreload = c.illustrationRef;
      // The back of the card and the answer list exist only after the window closes.
      if (run.closed) {
        const acceptedBySeat: Partial<Record<SeatIndex, boolean>> = {};
        for (const pid of run.inPlay) {
          const seat = seatOf(pid);
          if (seat !== undefined) acceptedBySeat[seat] = (run.points?.get(pid) ?? 0) > 0;
        }
        data.reveal = {
          canonicalPt: c.canonicalPt,
          illustration: { ref: c.illustrationRef, status: c.illustrationStatus, descriptionPt: c.semanticScope },
          ...(audience === 'stage' && { stageLine: CARD_LINES[c.lemmaEs] }),
          flipEndsAt: run.marks.flipEndsAt ?? 0,
          accepted: acceptedBySeat,
        };
      }
      return data;
    },
  };
}
