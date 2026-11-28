import type { SweetId } from '../shared/sweets.ts';

// Measured on the official masters in public/art/sweets: width over height of
// the drawing, and its bottom profile, the lowest painted row in each twentieth
// of the width (as a fraction of the height; 1 is the bottom edge). Every master
// is cropped to its drawing. Scenes use the profile to seat a sweet and to draw
// its contact shadow along the real base instead of a generic oval.

export const SWEET_SHAPE: Record<SweetId, { aspect: number; bottom: number[] }> = {
  maicena: { aspect: 1.147, bottom: [0.82, 0.86, 0.91, 0.94, 0.95, 0.98, 0.98, 0.99, 0.99, 1, 1, 1, 0.98, 0.98, 0.97, 0.95, 0.92, 0.9, 0.85, 0.79] },
  chocolate: { aspect: 1.203, bottom: [0.81, 0.86, 0.91, 0.93, 0.95, 0.98, 0.98, 0.98, 0.99, 1, 1, 0.99, 0.97, 0.96, 0.96, 0.93, 0.89, 0.86, 0.81, 0.75] },
  santafesino: { aspect: 1.451, bottom: [0.87, 0.92, 0.95, 0.96, 0.98, 0.99, 0.99, 1, 1, 1, 1, 1, 0.99, 0.99, 0.98, 0.96, 0.95, 0.93, 0.9, 0.84] },
  cordobes: { aspect: 1.145, bottom: [0.81, 0.85, 0.91, 0.93, 0.95, 0.97, 0.99, 0.99, 0.99, 1, 1, 1, 0.98, 0.97, 0.97, 0.95, 0.92, 0.9, 0.85, 0.81] },
  'frutas-del-bosque': { aspect: 1.169, bottom: [0.81, 0.85, 0.91, 0.94, 0.94, 0.97, 0.99, 0.99, 0.99, 1, 1, 0.99, 0.98, 0.98, 0.97, 0.94, 0.92, 0.9, 0.85, 0.8] },
  'clasico-negro': { aspect: 1.28, bottom: [0.75, 0.85, 0.88, 0.91, 0.96, 0.97, 0.98, 0.97, 0.99, 1, 1, 0.99, 0.97, 0.97, 0.97, 0.95, 0.91, 0.88, 0.84, 0.75] },
  'clasico-blanco': { aspect: 1.233, bottom: [0.78, 0.83, 0.89, 0.92, 0.93, 0.97, 0.98, 0.98, 0.99, 1, 1, 0.99, 0.98, 0.98, 0.96, 0.93, 0.92, 0.89, 0.83, 0.78] },
  marmolado: { aspect: 1.166, bottom: [0.82, 0.86, 0.92, 0.94, 0.95, 0.98, 0.99, 0.99, 0.99, 1, 1, 0.99, 0.97, 0.97, 0.97, 0.94, 0.91, 0.9, 0.85, 0.8] },
  hojarasca: { aspect: 1.807, bottom: [0.78, 0.87, 0.89, 0.93, 0.96, 0.96, 0.97, 0.98, 1, 1, 1, 0.98, 0.98, 0.98, 0.95, 0.93, 0.92, 0.88, 0.85, 0.77] },
  principe: { aspect: 1.26, bottom: [0.81, 0.88, 0.92, 0.95, 0.97, 0.98, 0.99, 1, 1, 1, 1, 1, 0.99, 0.98, 0.97, 0.96, 0.94, 0.91, 0.87, 0.82] },
  churin: { aspect: 1.451, bottom: [0.91, 0.95, 0.98, 0.98, 0.99, 1, 1, 0.99, 0.98, 0.98, 0.96, 0.91, 0.84, 0.59, 0.59, 0.58, 0.55, 0.55, 0.5, 0.47] },
  'king-kong': { aspect: 1.245, bottom: [0.89, 0.93, 0.97, 1, 1, 1, 0.98, 0.98, 0.97, 0.96, 0.94, 0.94, 0.93, 0.92, 0.91, 0.9, 0.88, 0.88, 0.87, 0.86] },
};

/** The part of the bottom profile that rests on the surface: the run around the lowest point. */
export function contactLine(id: SweetId, minDepth = 0.86): [number, number][] {
  const p = SWEET_SHAPE[id].bottom;
  const low = p.indexOf(Math.max(...p));
  let a = low;
  let b = low;
  while (a > 0 && (p[a - 1] ?? 0) >= minDepth) a--;
  while (b < p.length - 1 && (p[b + 1] ?? 0) >= minDepth) b++;
  const pts: [number, number][] = [];
  for (let k = a; k <= b; k++) pts.push([(k + 0.5) / p.length, p[k] ?? 1]);
  return pts;
}
