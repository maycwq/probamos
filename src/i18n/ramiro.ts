import { verdictVisible } from '../shared/reveal.ts';
import { SWEETS } from '../shared/sweets.ts';
import type { Lang } from './lang.tsx';
import type { SessionView, YouView } from '../shared/protocol.ts';
import type { RamiroAct } from '../art/Ramiro.tsx';
import { pickOption, surfaceTurn, type Recall } from './ramiro-mind.ts';

import { VOICE } from './ramiro-voice.ts';

// The lines for game events live in ramiro-voice.ts, his own asides in ramiro-talk.ts,
// and how he chooses among them in ramiro-mind.ts. This file decides which event a
// surface is reacting to, and which of its lines to use.
export { VOICE };

type Cue = keyof typeof VOICE.pt;
type Scene = 'lobby' | 'voting' | 'choice' | 'locked' | 'reveal' | 'result' | 'farewell';
export interface Performance { id: string; line: string; act: RamiroAct; intensity: 1 | 2 | 3; cue?: string }

/** The memory this browser keeps of what Ramiro said (ramiroMemory.ts); none on the server or in tests. */
let deviceRecall: Recall | undefined;
export function setDeviceRecall(recall: Recall | undefined) { deviceRecall = recall; }

// One performance per surface. Technical and concentration phases have no cue.
export function ramiroScene(lang: Lang, session: SessionView, scene: Scene, you?: YouView, now = -Infinity, recall: Recall | undefined = deviceRecall): Performance | null {
  const game = session.game ?? session.result?.game;
  const c = session.challenge;
  let sweet: string | undefined;
  let specificLine: string | undefined;
  let cue: Cue;
  let act: RamiroAct = 'explain';
  if (session.phase === 'paused' || session.phase === 'cancelled') return null;
  if (you?.committed && 'pass' in you.committed && (scene === 'locked' || scene === 'reveal')) return null;
  if (scene === 'lobby') {
    if (session.phase !== 'lobby' || !session.eligibleGames.length || session.seats.length >= 3) return null;
    cue = session.seats.length === 2 ? 'lobby-pair' : session.seats.length === 1 ? 'lobby-one' : 'reception';
    act = cue === 'lobby-pair' ? 'approve' : 'welcome';
  } else if (scene === 'voting') {
    // He sees who has voted, as everyone does, and never what: no vote reaches this line.
    if (session.phase !== 'voting') return null;
    const missing = session.seats.filter(s => !s.voted).length;
    cue = missing === 1 && session.seats.length > 1 ? 'voting-last' : 'voting';
    act = cue === 'voting-last' ? 'wait' : 'welcome';
  } else if (!game) return null;
  else if (scene === 'choice') {
    const vote = session.vote;
    if (session.phase !== 'ready' || !vote?.closed || vote.selected !== game) return null;
    cue = vote.eligible.length === 1 ? 'vote-only' : vote.drawn && vote.tally?.[game] ? 'vote-tie' : `chosen-${game}`;
    act = cue === 'vote-tie' ? 'surprise' : game === 'cards' ? 'idea' : game === 'eyes' ? 'hint' : 'focus';
  } else if (scene === 'locked') {
    if (!you?.committed || session.phase !== 'active') return null;
    cue = `locked-${game}`;
    act = 'wait';
  } else if (scene === 'reveal') {
    if (session.phase !== 'reveal' || !c?.data.reveal) return null;
    const d = c.data;
    if (d.game !== game || !verdictVisible(session, now) || (you && !session.seats.some(s => s.seat === you.seat && s.inPlay))) return null;
    const players = session.seats.filter(s => s.inPlay);
    if (!players.length || now >= session.revealUntil!) return null;
    if (you) {
      if (you.lastPoints === undefined) return null;
      let empty = !you.committed;
      if (d.game === 'bancada') empty = !Object.keys(d.reveal?.placements[you.seat] ?? {}).length;
      const full = d.game === 'bancada' ? you.lastPoints === d.board.slots.length : you.lastPoints > 0;
      cue = empty ? `${game}-empty` : full ? `${game}-right` : game === 'bancada' && (you.lastPoints ?? 0) > 0 ? 'bancada-part' : `${game}-miss`;
      act = full || cue === 'bancada-part' ? 'approve' : empty ? 'explain' : 'encourage';
    } else if (d.game === 'eyes' && d.reveal) {
      if (!Object.values(d.reveal.answers).some(answer => answer != null)) return null;
      sweet = SWEETS[d.sweets[d.reveal.correct]].name;
      const hits = players.filter(s => d.reveal!.answers[s.seat] === d.reveal!.correct).length;
      cue = hits === players.length ? 'eyes-all' : hits === 1 ? 'eyes-one' : hits > 0 ? 'eyes-found' : 'eyes-missed';
      act = 'surprise';
    } else if (d.game === 'bancada' && d.reveal) {
      if (!Object.values(d.reveal.placements).some(plate => plate && Object.keys(plate).length)) return null;
      const counts = players.map(s => d.reveal!.correctSlots[s.seat]?.length ?? 0);
      cue = counts.every(n => n === d.board.slots.length) ? 'bancada-all' : counts.some(n => n === d.board.slots.length) ? 'bancada-perfect' : counts.some(n => n > 0) ? 'bancada-partial' : 'bancada-none';
      act = cue === 'bancada-perfect' || cue === 'bancada-all' ? 'reveal' : cue === 'bancada-partial' ? 'approve' : 'explain';
    } else {
      cue = 'cards-reveal'; act = 'idea';
      if (d.game === 'cards') {
        const line = d.reveal?.stageLine?.[lang];
        if (players.length && players.every(s => d.reveal!.accepted[s.seat]) && c.number % 2 === 0) cue = 'cards-all';
        else specificLine = line;
      }
    }
  } else if (scene === 'result') {
    if (!session.result || session.phase !== 'result') return null;
    if (now >= session.result.finalizedAt + 12_000) return null;
    const won = !you || session.result.winnerSeat === you.seat;
    cue = session.result.resolution?.method === 'final-draw' ? 'final-draw' : session.result.technicalDraw ? 'draw' : won && session.result.tiebreaksUsed ? 'win-extra' : won ? `win-${game}` : `lost-${game}`;
    act = cue === 'draw' || cue === 'final-draw' ? 'doubt' : won ? 'victory' : 'encourage';
  } else {
    if (session.phase !== 'closed' && session.phase !== 'result') return null;
    cue = `farewell-${game}`; act = 'approve';
  }
  const options = VOICE[lang][cue];
  // Rounds turn the order (no repeat inside a match); each surface starts elsewhere in it
  // (the stage and every phone never say the same line at the same moment).
  const perRound = scene === 'reveal' || scene === 'locked';
  const round = perRound ? (c?.number ?? 1) - 1 + (c?.tiebreak ? 1 : 0) : 0;
  const event = [session.sessionId, scene, perRound ? c?.challengeId : '', you?.seat ?? 'stage', cue].join('/');
  const index = pickOption(session.sessionId + cue, options.length, round + surfaceTurn(options.length, you?.seat), event, i => `${lang}:${cue}:${i}`, recall, {
    // The big screen and the phones split what they both say between matches.
    side: perRound || scene === 'farewell' || cue.startsWith('lost-') ? undefined : you ? 'phone' : 'stage',
    // A phone that has used up its reactions to one kind of moment just looks, until the next match.
    used: you && perRound && !specificLine ? recall?.used?.(session.sessionId, cue) : undefined,
  });
  if (index === null) return { id: `${event}/quiet`, cue, intensity: 1, line: '', act };
  const line = specificLine ?? options[index]!;
  const intensity = scene === 'result' && (act === 'victory' || act === 'doubt') ? 3 : scene === 'reveal' || scene === 'choice' ? 2 : 1;
  return { id: `${event}/${index}`, cue, intensity, line: sweet ? line.replace('{sweet}', sweet) : line, act };
}

/** An event id, back into what memory needs: the event, the cue and which option was said. */
export function parseEvent(id: string): { event: string; cue: string; index: number } | null {
  const parts = id.split('/');
  if (parts.length !== 6 || id.startsWith('talk')) return null;
  const index = Number(parts[5]);
  return Number.isInteger(index) ? { event: parts.slice(0, 5).join('/'), cue: parts[4]!, index } : null;
}

export interface LinePart { text: string; es: boolean; lang?: 'es' | 'pt'; beat: number; term?: true }

/**
 * A line, as said: *…* is Spanish and ~…~ Portuguese (both in rose, with their
 * language), _…_ a Spanish name or studied word (in ink, tagged Spanish), and
 * each | is a beat, so what follows lands after a breath.
 */
export function lineParts(line: string): LinePart[] {
  const parts: LinePart[] = [];
  let beat = 0;
  for (const piece of line.split(/(\*[^*]+\*|~[^~]+~|_[^_]+_|\s*\|\s*)/)) {
    if (!piece) continue;
    if (/^\s*\|\s*$/.test(piece)) { beat++; parts.push({ text: ' ', es: false, beat }); }
    else if (piece.startsWith('*')) parts.push({ text: piece.slice(1, -1), es: true, lang: 'es', beat });
    else if (piece.startsWith('~')) parts.push({ text: piece.slice(1, -1), es: false, lang: 'pt', beat });
    else if (/^_[^_]+_$/.test(piece)) parts.push({ text: piece.slice(1, -1), es: true, lang: 'es', beat, term: true });
    else parts.push({ text: piece, es: false, beat });
  }
  return parts;
}
