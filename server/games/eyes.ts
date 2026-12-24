import type { EyesAnswer, EyesPublic } from '../../src/shared/protocol.ts';
import type { SeatIndex } from '../../src/shared/seats.ts';
import type { EyesContent } from '../content/types.ts';
import type { GameEngine } from './types.ts';

export function createEyesEngine(catalog: EyesContent[]): GameEngine {
  const byId = new Map(catalog.map((c) => [c.id, c]));
  const content = (id: string) => {
    const c = byId.get(id);
    if (!c) throw new Error(`unknown eyes challenge ${id}`);
    return c;
  };

  return {
    game: 'eyes',
    acceptsDrafts: false,
    entries: () => catalog.map(({ id, pool, status }) => ({ id, pool, status })),

    schedule(run, startAt, t) {
      const observeEndsAt = startAt + t.eyesObserve;
      const changeEndsAt = observeEndsAt + t.eyesChange;
      run.startAt = startAt;
      run.marks = { observeEndsAt, changeEndsAt };
      run.deadlineAt = changeEndsAt + t.eyesAnswer;
    },

    // Nobody can answer while the sweets are still on show or mid-change.
    answersOpenAt: (run) => run.marks.changeEndsAt ?? Infinity,

    validate(_run, payload) {
      const position = (payload as Partial<EyesAnswer> | null)?.position;
      if (position !== 0 && position !== 1 && position !== 2) return null;
      return { payload: { position }, key: String(position) };
    },

    score(run, participantId) {
      const answer = run.answers.get(participantId)?.payload as EyesAnswer | undefined;
      return answer && answer.position === content(run.contentId).target ? 1 : 0;
    },

    revealLead: () => 0,

    disclosures: (run) => [run.marks.observeEndsAt, run.marks.changeEndsAt].filter((at): at is number => at !== undefined),

    publicData(run, now, seatOf): EyesPublic {
      const c = content(run.contentId);
      const data: EyesPublic = {
        game: 'eyes',
        sweets: c.sweets,
        observeEndsAt: run.marks.observeEndsAt ?? 0,
        changeEndsAt: run.marks.changeEndsAt ?? 0,
      };
      // Every surface draws the vitrine, so nobody learns the change before the covers drop:
      // it arrives when the change starts, and the swap lands halfway through it.
      const changing = run.marks.observeEndsAt !== undefined && now >= run.marks.observeEndsAt;
      if (changing || run.closed) data.change = { position: c.target, variant: c.variant };
      if (run.closed) {
        const answers: Partial<Record<SeatIndex, 0 | 1 | 2 | null>> = {};
        for (const pid of run.inPlay) {
          const seat = seatOf(pid);
          if (seat === undefined) continue;
          const a = run.answers.get(pid)?.payload as EyesAnswer | undefined;
          answers[seat] = a ? a.position : null;
        }
        data.reveal = { correct: c.target, variant: c.variant, answers };
      }
      return data;
    },
  };
}
