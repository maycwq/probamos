import type { BancadaAnswer, BancadaPublic } from '../../src/shared/protocol.ts';
import type { SeatIndex } from '../../src/shared/seats.ts';
import type { BancadaContent } from '../content/types.ts';
import type { ChallengeRun, GameEngine } from './types.ts';

/**
 * A placement map is valid when every slot and piece exists and no piece sits
 * in two slots. Empty slots are allowed: an incomplete arrangement still counts.
 */
function cleanPlacements(content: BancadaContent, raw: unknown): Record<string, string> | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const slots = new Set(content.board.slots.map((s) => s.slotId));
  const pieces = new Set(content.pieces.map((p) => p.pieceId));
  const used = new Set<string>();
  const out: Record<string, string> = {};
  for (const [slotId, pieceId] of Object.entries(raw as Record<string, unknown>)) {
    if (!slots.has(slotId) || typeof pieceId !== 'string' || !pieces.has(pieceId)) return null;
    if (used.has(pieceId)) return null;
    used.add(pieceId);
    out[slotId] = pieceId;
  }
  return out;
}

function placementKey(placements: Record<string, string>): string {
  return Object.keys(placements).sort().map((k) => `${k}=${placements[k]}`).join('&');
}

export function createBancadaEngine(catalog: BancadaContent[]): GameEngine {
  const byId = new Map(catalog.map((c) => [c.id, c]));
  const content = (id: string) => {
    const c = byId.get(id);
    if (!c) throw new Error(`unknown bancada challenge ${id}`);
    return c;
  };

  /** Confirmed arrangement, or the last draft the server accepted before the deadline. */
  const finalPlacements = (run: ChallengeRun, participantId: string): Record<string, string> => {
    const committed = run.answers.get(participantId)?.payload as BancadaAnswer | undefined;
    return committed?.placements ?? run.drafts.get(participantId) ?? {};
  };

  return {
    game: 'bancada',
    acceptsDrafts: true,
    entries: () => catalog.map(({ id, pool, status }) => ({ id, pool, status })),

    schedule(run, startAt, t) {
      run.startAt = startAt;
      run.marks = {};
      run.deadlineAt = startAt + t.bancadaAssemble;
    },

    answersOpenAt: (run) => run.startAt ?? Infinity,

    validate(run, payload) {
      const placements = cleanPlacements(content(run.contentId), (payload as Partial<BancadaAnswer> | null)?.placements);
      if (!placements) return null;
      return { payload: { placements }, key: placementKey(placements) };
    },

    validateDraft: (run, placements) => cleanPlacements(content(run.contentId), placements),

    // +1 per piece in its exact slot. No partial credit inside a slot, no speed bonus.
    score(run, participantId) {
      const placed = finalPlacements(run, participantId);
      const answer = content(run.contentId).answerMap;
      return Object.entries(answer).filter(([slotId, pieceId]) => placed[slotId] === pieceId).length;
    },

    revealLead: () => 0,

    disclosures: (run) => (run.startAt === undefined ? [] : [run.startAt]),

    publicData(run, now, seatOf): BancadaPublic {
      const c = content(run.contentId);
      const data: BancadaPublic = { game: 'bancada', board: c.board, pieces: c.pieces };
      // The order is the same for everyone and appears with the clock: on the big screen,
      // on every phone (which alternates it with its own bench), never before.
      if ((run.startAt !== undefined && now >= run.startAt) || run.closed) data.reference = c.answerMap;
      if (run.closed) {
        const placements: Partial<Record<SeatIndex, Record<string, string>>> = {};
        const correctSlots: Partial<Record<SeatIndex, string[]>> = {};
        for (const pid of run.inPlay) {
          const seat = seatOf(pid);
          if (seat === undefined) continue;
          const placed = finalPlacements(run, pid);
          placements[seat] = placed;
          correctSlots[seat] = Object.keys(c.answerMap).filter((slotId) => placed[slotId] === c.answerMap[slotId]);
        }
        data.reveal = { answerMap: c.answerMap, placements, correctSlots };
      }
      return data;
    },
  };
}
