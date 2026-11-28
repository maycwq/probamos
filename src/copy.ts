// Language-independent bits of the interface. Every text lives in src/i18n:
// functional copy in ui.ts (four languages), Ramiro's optional lines in ramiro.ts.

import type { GameId } from './shared/rules.ts';

export const GAME_SURFACE: Record<GameId, 'lilac' | 'moss' | 'butter'> = { eyes: 'lilac', bancada: 'moss', cards: 'butter' };

export { listNames, slotLabel } from './i18n/lang.tsx';
