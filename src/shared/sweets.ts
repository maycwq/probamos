// The 12 official colored masters (Figma 03 · brand assets, node 548:1435).
// Files in public/art/sweets are the component groups exported from Figma with
// no path changes; first-level layers keep their names as data-layer.

export const SWEET_IDS = [
  'maicena', 'chocolate', 'santafesino', 'cordobes',
  'frutas-del-bosque', 'clasico-negro', 'clasico-blanco', 'marmolado',
  'hojarasca', 'principe', 'churin', 'king-kong',
] as const;
export type SweetId = (typeof SWEET_IDS)[number];

export interface Sweet {
  id: SweetId;
  name: string;
  origin: string;
  figmaNode: string;
  /** Exported SVG size; the aspect ratio is what layouts rely on. */
  width: number;
  height: number;
}

export const SWEETS: Record<SweetId, Sweet> = {
  maicena: { id: 'maicena', name: 'maicena', origin: 'argentina', figmaNode: '503:2429', width: 1043, height: 909 },
  chocolate: { id: 'chocolate', name: 'chocolate', origin: 'argentina', figmaNode: '503:2428', width: 1053, height: 875 },
  santafesino: { id: 'santafesino', name: 'santafesino', origin: 'argentina', figmaNode: '503:2426', width: 1059, height: 730 },
  cordobes: { id: 'cordobes', name: 'cordobés', origin: 'argentina', figmaNode: '503:2427', width: 1029, height: 899 },
  'frutas-del-bosque': { id: 'frutas-del-bosque', name: 'frutas del bosque', origin: 'argentina', figmaNode: '503:2434', width: 1042, height: 891 },
  'clasico-negro': { id: 'clasico-negro', name: 'clásico negro', origin: 'uruguay', figmaNode: '503:2425', width: 1055, height: 824 },
  'clasico-blanco': { id: 'clasico-blanco', name: 'clásico blanco', origin: 'uruguay', figmaNode: '503:2435', width: 1041, height: 844 },
  marmolado: { id: 'marmolado', name: 'marmolado', origin: 'uruguay', figmaNode: '503:2436', width: 1039, height: 891 },
  hojarasca: { id: 'hojarasca', name: 'hojarasca', origin: 'chile', figmaNode: '503:2430', width: 1028, height: 569 },
  principe: { id: 'principe', name: 'príncipe', origin: 'chile', figmaNode: '503:2431', width: 1071, height: 850 },
  churin: { id: 'churin', name: 'churín', origin: 'perú', figmaNode: '503:2432', width: 942, height: 649 },
  'king-kong': { id: 'king-kong', name: 'king kong', origin: 'perú', figmaNode: '503:2433', width: 1067, height: 857 },
};

export function sweetUrl(id: SweetId): string {
  return `/art/sweets/${id}.svg`;
}

export function isSweetId(value: unknown): value is SweetId {
  return typeof value === 'string' && (SWEET_IDS as readonly string[]).includes(value);
}
