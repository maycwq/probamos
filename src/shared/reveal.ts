import type { SessionView } from './protocol.ts';

/** The scene leads. Score, private verdict and host follow the same server clock.
 * Short rehearsal holds scale down the beat; reconnecting never restarts it. */
export function verdictVisible(session: SessionView, now: number): boolean {
  const data = session.challenge?.data;
  if (session.phase !== 'reveal' || !data?.reveal || session.revealUntil === undefined) return false;
  if (data.game === 'cards') return now >= data.reveal!.flipEndsAt;
  const hold = session.timings.revealHold;
  const beat = data.game === 'eyes' ? 820 : 600;
  return now >= session.revealUntil - hold + Math.min(beat, hold / 3);
}
