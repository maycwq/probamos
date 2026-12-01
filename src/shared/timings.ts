// Operational parameters named in the spec (09 · aceitação, parâmetros).
// They are configurable without reopening the rules, they are the same for every
// competitor, and the server is the only clock that applies them.
// None of these defaults comes from a test with visitors yet.

export interface Timings {
  voteWindow: number;
  /** After the vote: how to play, on stage and phones, then the match starts. Nobody taps. */
  introHold: number;
  preloadTimeout: number;
  /** Countdown between "everyone has the assets" and the shared start. */
  leadIn: number;
  eyesObserve: number;
  eyesChange: number;
  eyesAnswer: number;
  bancadaAssemble: number;
  cardsGuess: number;
  cardsFlip: number;
  /** How long a reveal stays on screen before the next challenge is prepared. */
  revealHold: number;
  /** How long the final result stays up when there is no prize to hand out. */
  resultHold: number;
  /** How long a closed or cancelled round stays on the stage before the next one opens by itself. */
  nextRoundDelay: number;
  disconnectGrace: number;
  /** Pause before resuming once everyone is back, so nobody restarts mid-reconnect. */
  resumeDelay: number;
  /** A seat whose phone stays away this long in the lobby is freed for someone else. */
  lobbyGrace: number;
  /** A pause nobody resolves in this long ends the match without a winner; the next round opens. */
  abandonAfter: number;
}

export const DEFAULT_TIMINGS: Timings = {
  voteWindow: 30_000,
  introHold: 8_000,
  preloadTimeout: 15_000,
  leadIn: 3_000,
  eyesObserve: 6_000,
  eyesChange: 1_200,
  eyesAnswer: 15_000,
  bancadaAssemble: 75_000,
  cardsGuess: 30_000,
  cardsFlip: 900,
  revealHold: 6_000,
  resultHold: 60_000,
  nextRoundDelay: 8_000,
  disconnectGrace: 6_000,
  resumeDelay: 3_000,
  lobbyGrace: 45_000,
  abandonAfter: 60_000,
};
