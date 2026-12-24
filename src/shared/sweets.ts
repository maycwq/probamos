// The 12 official colored masters (Figma, universo ilustrativo, component "doce").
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
  maicena: { id: 'maicena', name: 'maicena', origin: 'argentina', figmaNode: '503:2429', width: 621, height: 510 },
  chocolate: { id: 'chocolate', name: 'chocolate', origin: 'argentina', figmaNode: '503:2428', width: 648, height: 450 },
  santafesino: { id: 'santafesino', name: 'santafesino', origin: 'argentina', figmaNode: '503:2426', width: 623, height: 481 },
  cordobes: { id: 'cordobes', name: 'cordobés', origin: 'argentina', figmaNode: '503:2427', width: 655, height: 504 },
  'frutas-del-bosque': { id: 'frutas-del-bosque', name: 'frutas del bosque', origin: 'argentina', figmaNode: '503:2434', width: 623, height: 520 },
  'clasico-negro': { id: 'clasico-negro', name: 'clásico negro', origin: 'uruguay', figmaNode: '503:2425', width: 615, height: 418 },
  'clasico-blanco': { id: 'clasico-blanco', name: 'clásico blanco', origin: 'uruguay', figmaNode: '503:2435', width: 615, height: 418 },
  marmolado: { id: 'marmolado', name: 'marmolado', origin: 'uruguay', figmaNode: '503:2436', width: 619, height: 498 },
  hojarasca: { id: 'hojarasca', name: 'hojarasca', origin: 'chile', figmaNode: '503:2430', width: 607, height: 375 },
  principe: { id: 'principe', name: 'príncipe', origin: 'chile', figmaNode: '503:2431', width: 614, height: 574 },
  churin: { id: 'churin', name: 'churín', origin: 'perú', figmaNode: '503:2432', width: 658, height: 549 },
  'king-kong': { id: 'king-kong', name: 'king kong', origin: 'perú', figmaNode: '503:2433', width: 612, height: 494 },
};

export function sweetUrl(id: SweetId): string {
  return `/art/sweets/${id}.svg`;
}

export function isSweetId(value: unknown): value is SweetId {
  return typeof value === 'string' && (SWEET_IDS as readonly string[]).includes(value);
}
