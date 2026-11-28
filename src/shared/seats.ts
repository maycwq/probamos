// Participant markers: letter + shape + color, fixed by the server per seat.
// The spec requires the three together and never color alone. It does not
// define shapes or colors; the choice is recorded in docs/product-decisions.md.

export type SeatIndex = 0 | 1 | 2;
export const SEATS: readonly SeatIndex[] = [0, 1, 2];

export type MarkerShape = 'circle' | 'square' | 'triangle';
export type MarkerColor = 'guava' | 'butter' | 'lilac';

export interface Marker {
  letter: 'A' | 'B' | 'C';
  shape: MarkerShape;
  color: MarkerColor;
  /** Spoken form for screen readers. */
  label: string;
}

export const MARKERS: Record<SeatIndex, Marker> = {
  0: { letter: 'A', shape: 'circle', color: 'guava', label: 'A, círculo' },
  1: { letter: 'B', shape: 'square', color: 'butter', label: 'B, quadrado' },
  2: { letter: 'C', shape: 'triangle', color: 'lilac', label: 'C, triângulo' },
};

export function fallbackNickname(seat: SeatIndex): string {
  return `jogador ${seat + 1}`;
}
