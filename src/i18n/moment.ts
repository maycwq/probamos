import type { SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { SWEETS } from '../shared/sweets.ts';
import type { Dict } from './ui.ts';

/**
 * The thing people will talk about when a match ends. This device remembers the
 * reveals it has shown and, at the result, picks the one fact worth a comment:
 * something only one person got, something that fooled the whole table, or a match
 * without a slip. It uses only what every screen already made public (who got it,
 * never what anyone wrote or chose), and says nothing when it missed a round.
 */
interface Beat { hits: SeatIndex[]; players: SeatIndex[]; what: string; meaning: string }
export interface Story { session: string; beats: Record<string, Beat> }

export function remember(story: Story | null, session: SessionView): Story | null {
  const c = session.challenge;
  const d = c?.data;
  if (session.phase !== 'reveal' || !c || !d?.reveal || c.tiebreak) return story;
  const kept = story?.session === session.sessionId ? story : { session: session.sessionId, beats: {} };
  if (kept.beats[c.challengeId]) return kept;
  const players = session.seats.filter(s => s.inPlay).map(s => s.seat);
  let hits: SeatIndex[] = [];
  let what = '';
  let meaning = '';
  if (d.game === 'eyes' && d.reveal) {
    const { answers, correct } = d.reveal;
    hits = players.filter(p => answers[p] === correct);
    what = SWEETS[d.sweets[correct]].name;
  } else if (d.game === 'bancada' && d.reveal) {
    const { correctSlots } = d.reveal;
    hits = players.filter(p => correctSlots[p]?.length === d.board.slots.length);
  } else if (d.game === 'cards' && d.reveal) {
    const { accepted } = d.reveal;
    hits = players.filter(p => accepted[p]);
    what = d.card.lemmaEs;
    meaning = d.reveal.canonicalPt;
  }
  return { ...kept, beats: { ...kept.beats, [c.challengeId]: { hits, players, what, meaning } } };
}

export function matchMoment(story: Story | null, session: SessionView, t: Dict): string {
  const result = session.result;
  if (!result || story?.session !== session.sessionId) return '';
  const beats = Object.values(story.beats);
  if (!beats.length || beats.length !== session.rounds) return '';
  const m = t.outcome.moment;
  const { game, winnerSeat } = result;
  const name = (seat: SeatIndex) => session.seats.find(s => s.seat === seat)?.nickname ?? '';
  if (beats.every(b => b.hits.length === b.players.length)) return m.everyone[game];
  // The winner already has the page: the moment goes to someone else whenever it can.
  const solo = beats.filter(b => b.hits.length === 1 && b.players.length > 1);
  const one = solo.find(b => b.hits[0] !== winnerSeat) ?? solo[0];
  const who = one && name(one.hits[0]!);
  if (game === 'bancada') return who ? m.flawless(who) : '';
  if (one && who) return m.only[game](who, one.what, one.meaning);
  const fooled = beats.find(b => b.hits.length === 0);
  return fooled ? m.nobody[game](fooled.what, fooled.meaning) : '';
}
