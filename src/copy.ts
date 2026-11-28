// Interface copy in pt-BR. Functional text resolves the action on its own;
// Ramiro's lines are optional and go first when space is short (05 · verbal identity).

import type { GameId } from './shared/rules.ts';

export interface GameCopy {
  name: string;
  verb: string;
  rounds: (n: number) => string;
  /** One line for the stage before the match. */
  rule: string;
  /** One line for the phone, at the moment of the action. */
  howTo: string;
  scoring: string;
  surface: 'lilac' | 'moss' | 'butter';
}

export const GAMES: Record<GameId, GameCopy> = {
  eyes: {
    name: 'ojos de confitero',
    verb: 'observar',
    rounds: (n) => `${n} desafios`,
    rule: 'Três doces no palco. Um deles muda. Aponte qual no celular.',
    howTo: 'Toque na posição do doce que mudou e confirme.',
    scoring: '1 ponto por acerto. Responder rápido não vale mais.',
    surface: 'lilac',
  },
  bancada: {
    name: 'la bancada',
    verb: 'reconstruir',
    rounds: (n) => `${n} montagens`,
    rule: 'Olhe a bandeja do palco e monte igual no celular.',
    howTo: 'Arraste cada doce até o lugar dele, ou toque no doce e depois no lugar.',
    scoring: '1 ponto por doce no lugar certo. Dá para corrigir até confirmar.',
    surface: 'moss',
  },
  cards: {
    name: 'cartas de verbos culinários',
    verb: 'adivinhar',
    rounds: (n) => `${n} cartas`,
    rule: 'Um verbo em espanhol. Escreva no celular o que ele quer dizer.',
    howTo: 'Escreva em português o que o verbo significa e confirme.',
    scoring: '1 ponto por significado certo. Sinônimos aprovados valem.',
    surface: 'butter',
  },
};

export const PAUSE_REASON = {
  connection: (who: string) => `${who} perdeu a conexão.`,
  stage: () => 'O palco perdeu a conexão.',
  assets: (who: string) => (who ? `O celular de ${who} não terminou de carregar o desafio.` : 'O palco não terminou de carregar o desafio.'),
  operator: () => 'A equipe pausou a partida.',
  server: () => 'O servidor ficou indisponível.',
} as const;

export const ENDED_REASON: Record<string, string> = {
  'participant-left': 'Alguém saiu da disputa. Sem vencedor nesta rodada.',
  operator: 'A equipe cancelou a rodada. Sem vencedor.',
  failures: 'A conexão falhou vezes demais para a disputa continuar justa. Sem vencedor.',
  'no-content': 'Acabaram os desafios preparados para esta partida. Sem vencedor.',
};

export function listNames(names: string[]): string {
  if (names.length <= 1) return names[0] ?? '';
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`;
}

const SLOT_LABELS: Record<string, string> = {
  centro: 'no centro',
  'alto-esquerda': 'no alto, à esquerda',
  'baixo-esquerda': 'embaixo, à esquerda',
  direita: 'à direita',
  alto: 'no alto',
  'baixo-centro': 'embaixo, no centro',
  'baixo-direita': 'embaixo, à direita',
};

/** Spoken position of a bancada slot, for screen readers and announcements. */
export function slotLabel(slotId: string): string {
  return SLOT_LABELS[slotId] ?? slotId.replace(/-/g, ' ');
}
