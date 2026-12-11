import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LangProvider } from '../../src/i18n/lang.tsx';
import { lineParts, ramiroScene, VOICE } from '../../src/i18n/ramiro.ts';
import { plainLine } from '../../src/i18n/ramiro-mind.ts';
import { SpeechText } from '../../src/ui/Speech.tsx';
import { CARDS_CATALOG } from '../content/cards.ts';
import { expectOk, setup, T, TestClient } from './harness.ts';

const languages = ['pt', 'es', 'en', 'fr'] as const;

describe('Ramiro follows the reveal', () => {
  it('keeps every performance readable as a static line in each language', () => {
    for (const lang of languages) {
      expect(Object.keys(VOICE[lang]).sort()).toEqual(Object.keys(VOICE.es).sort());
      for (const options of Object.values(VOICE[lang])) {
        expect(new Set(options).size).toBe(options.length);
        for (const line of options) expect(lineParts(line).map(part => part.text).join('')).toEqual(plainLine(line));
      }
    }
  });

  it('waits for the flip and keeps private guesses out of public performances', () => {
    const env = setup();
    const [a, b] = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame([a,b], 'cards');
    const id = env.ackAll([a,b]);
    env.clock.advance(T.leadIn);
    const initial = env.stage.view().session!;
    const data = initial.challenge!.data;
    if (data.game !== 'cards') throw new Error('expected a card');
    const word = CARDS_CATALOG.find(card => card.cardId === data.card.cardId)!.acceptedPt[0]!;
    a.send({ c: 'commit', challengeId: id, payload: { guess: word } });
    b.send({ c: 'commit', challengeId: id, payload: { guess: 'palpite privado' } });
    const reveal = env.stage.view().session!;
    for (const lang of languages) {
      expect(ramiroScene(lang, initial, 'reveal')).toBeNull();
      expect(ramiroScene(lang, reveal, 'reveal', undefined, env.clock.now())).toBeNull();
      const afterFlip = env.clock.now() + T.cardsFlip;
      const publicReaction = ramiroScene(lang, reveal, 'reveal', undefined, afterFlip);
      expect(publicReaction?.act).toBe('idea');
      expect(publicReaction?.line).not.toContain('palpite privado');
      expect(ramiroScene(lang, reveal, 'reveal', a.view().you, afterFlip)?.act).toBe('approve');
      expect(ramiroScene(lang, reveal, 'reveal', b.view().you, afterFlip)?.act).toBe('encourage');
      expect(ramiroScene(lang, { ...reveal, phase: 'paused' }, 'reveal')).toBeNull();
    }
  });
});

describe('performances belong to one event on one surface', () => {
  it('recognizes seats and a closed vote, keeping the same cue on a reconnect', () => {
    const env = setup();
    const lobby = () => ramiroScene('pt', env.stage.view().session!, 'lobby');
    expect(lobby()?.id).toContain('/reception/');
    const first = env.phone('María da Luz');
    const one = lobby();
    expect(one?.id).toContain('/lobby-one/');
    first.disconnect();
    expect(lobby()).toEqual(one);
    const returned = new TestClient(env.hub, 'play').hello({ resume: first.resume });
    const second = env.phone('Bruno');
    expect(lobby()?.id).toContain('/lobby-pair/');
    env.lock();
    returned.send({ c: 'vote', gameId: 'eyes' });
    expect(ramiroScene('en', env.stage.view().session!, 'choice')).toBeNull();
    second.send({ c: 'vote', gameId: 'cards' });
    const ready = env.stage.view().session!;
    expect(ramiroScene('en', ready, 'choice')?.id).toContain('/vote-tie/');
    expect(ramiroScene('fr', { ...ready, vote: { ...ready.vote!, eligible: [ready.game!] } }, 'choice')?.id).toContain('/vote-only/');
    expect(ramiroScene('pt', setup({ emptyCatalog: true }).stage.view().session!, 'lobby')).toBeNull();
  });

  it.each([0, 1, 2, 3])('recognizes %i correct eyes in a three-seat reveal', hits => {
    const env = setup();
    const phones = ['Sol','Luz','Flor'].map(env.phone);
    env.startGame(phones, 'eyes');
    const challengeId = env.ackAll(phones);
    env.clock.advance(T.leadIn + T.eyesObserve + T.eyesChange);
    const data = env.stage.view().session!.challenge!.data;
    if (data.game !== 'eyes') throw new Error('expected eyes');
    const correct = data.change!.position;
    phones.forEach((p, index) => p.send({ c: 'commit', challengeId, payload: { position: index < hits ? correct : (correct + 1) % 3 as 0 | 1 | 2 } }));
    const view = env.stage.view().session!;
    const start = env.clock.now();
    expect(ramiroScene('es', view, 'reveal', undefined, start)).toBeNull();
    const reaction = ramiroScene('es', view, 'reveal', undefined, start + 820)!;
    expect(reaction.id).toContain('/' + ['eyes-missed','eyes-one','eyes-found','eyes-all'][hits] + '/');
    expect(ramiroScene('es', { ...view, rev: view.rev+1 }, 'reveal', undefined, start + 920)).toEqual(reaction);
    const next = { ...view, challenge: { ...view.challenge!, number: 2, challengeId: 'next' } };
    expect(ramiroScene('es', next, 'reveal', undefined, start+820)?.line).not.toBe(reaction.line);
    expect(ramiroScene('es', { ...view, phase: 'preparing' }, 'reveal', undefined, start+820)).toBeNull();
  });

  it.each([0, 1, 2, 3, 4])('gives proportional private feedback for %i correct placements', count => {
    const env = setup();
    const a = env.phone('Ana'), b = env.phone('Sol');
    env.startGame([a,b], 'bancada');
    const challengeId = env.ackAll([a,b]);
    env.clock.advance(T.leadIn);
    const data = env.stage.view().session!.challenge!.data;
    if (data.game !== 'bancada') throw new Error('expected bancada');
    const entries = Object.entries(data.reference!);
    const placements = count ? Object.fromEntries(entries.slice(0,count)) : { [entries[0]![0]]: entries[1]![1] };
    a.send({ c: 'draft', challengeId, placements });
    env.clock.advance(T.bancadaAssemble);
    const view = a.view();
    expect(view.you?.lastPoints).toBe(count);
    expect(ramiroScene('pt', view.session!, 'reveal', view.you, env.clock.now())).toBeNull();
    const reaction = ramiroScene('pt', view.session!, 'reveal', view.you, env.clock.now()+600)!;
    expect(reaction.id).toContain(count === 4 ? '/bancada-right/' : count ? '/bancada-part/' : '/bancada-miss/');
    expect(ramiroScene('pt', view.session!, 'reveal', b.view().you, env.clock.now()+600)?.id).toContain('/bancada-empty/');
  });
});

describe('localized functional and optional text', () => {
  it('keeps the same functional keys and preserves interpolated names, letters and codes', async () => {
    const { UI } = await import('../../src/i18n/ui.ts');
    function keys(value: object): string[] {
      return Object.entries(value).flatMap(([key, item]) => typeof item === 'object'
        ? keys(item).map(nested => key+'.'+nested) : [key]).sort();
    }
    for (const lang of languages) {
      const t = UI[lang];
      expect(keys(t)).toEqual(keys(UI.pt));
      expect(t.outcome.someoneWon('MaRía da LUZ')).toContain('MaRía da LUZ');
      expect(t.shell.marker('B','square')).toContain('B');
      expect(t.stage.lobby.code('Q Z F E C')).toContain('Q Z F E C');
      expect(t.stage.ready.tie(2)).toContain('2');
      expect(t.bancada.result(3,4)).toMatch(/3.*4/);
      for (const variants of Object.values(VOICE[lang])) for (const line of variants) {
        expect(lineParts(line).every(part => !/[*~|_]/.test(part.text))).toBe(true);
        // English I and proper names retain their normal spelling.
        const words: string[] = line.match(/\p{L}+/gu) ?? [];
        expect(words.filter(word => word !== word.toLowerCase() && !['I','Ramiro','Migas','Spanish','Portuguese'].includes(word))).toEqual([]);
      }
    }
  });
});

describe('Spanish in Ramiro’s lines', () => {
  it('separates Ramiro switching to Spanish from a Spanish name or studied word', () => {
    expect(lineParts('*¡eso es!* o dicionário, com _cordobés_ e tudo.')).toEqual([
      { text: '¡eso es!', es: true, lang: 'es', beat: 0 },
      { text: ' o dicionário, com ', es: false, beat: 0 },
      { text: 'cordobés', es: true, lang: 'es', beat: 0, term: true },
      { text: ' e tudo.', es: false, beat: 0 },
    ]);
    expect(lineParts('I almost straightened that plate. *déjalo, Ramiro.* I’m only watching.').map(part => part.es)).toEqual([false, true, false]);
    // A lone delimiter is just a character: nothing is swallowed or tagged.
    expect(lineParts('5 * 3 = quinze')).toEqual([{ text: '5 * 3 = quinze', es: false, beat: 0 }]);
  });

  it('marks every interpolated sweet as a Spanish name and keeps the Spanish voice unmixed', () => {
    for (const lang of languages) for (const [cue, options] of Object.entries(VOICE[lang])) for (const line of options as readonly string[]) {
      expect((line.match(/\*/g) ?? []).length % 2, `${lang} ${cue}: ${line}`).toBe(0);
      expect((line.match(/_/g) ?? []).length % 2, `${lang} ${cue}: ${line}`).toBe(0);
      if (line.includes('{sweet}')) expect(line, `${lang} ${cue}`).toContain('_{sweet}_');
      if (lang === 'es') expect(line, cue).not.toContain('*');
    }
  });

  it('gives assistive technology one static reading with each language tagged', () => {
    const html = renderToStaticMarkup(createElement(LangProvider, {
      lang: 'en', children: createElement(SpeechText, { line: 'stop the whisk. *¡anda!* it was _cordobés_.' }),
    }));
    const [reading, animated] = html.split('<span aria-hidden="true">');
    expect(reading).toContain('lang="en"');
    expect(reading).toContain('<span lang="es-ES">¡anda!</span>');
    expect(reading).toContain('<span lang="es-ES">cordobés</span>');
    expect(reading!.replace(/<[^>]+>/g, '')).toBe('stop the whisk. ¡anda! it was cordobés.');
    // The animated copy is hidden from assistive technology; the name keeps its own style.
    expect(animated).toMatch(/class="[^"]*term[^"]*"[^>]*lang="es-ES">cordobés</);
    expect(animated).toMatch(/class="[^"]*es[^"]*"[^>]*lang="es-ES">¡anda!</);
    expect(html.replace(/<[^>]+>/g, '')).not.toMatch(/[*_]/);
    // The full stop touching the name breaks with it, never alone at the start of a line.
    expect(animated).toMatch(/<span class="[^"]*glue[^"]*"><span [^>]*>cordobés<\/span><span [^>]*>\.<\/span><\/span>/);
  });

  it('reacts to a final draw with the same cue for the stage, the chosen seat and the other, never as a win', () => {
    const env = setup({ cardsCount: 1, finalDrawIndex: () => 1 });
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame(phones, 'cards');
    for (let round = 0; round < 3; round++) {
      const challengeId = env.ackAll(phones);
      env.clock.advance(T.leadIn);
      for (const phone of phones) expectOk(phone.send({ c: 'commit', challengeId, payload: { pass: true } }));
      env.clock.advance(T.cardsFlip + T.revealHold);
    }
    const session = env.stage.view().session!;
    expect(session.result).toMatchObject({ winnerSeat: 1, resolution: { method: 'final-draw' } });
    const now = session.result!.finalizedAt;
    for (const lang of languages) {
      const seen = [undefined, ...phones.map(phone => phone.view().you)].map(you => ramiroScene(lang, session, 'result', you, now)!);
      for (const performance of seen) {
        expect(performance.id).toContain('/final-draw/');
        expect(performance.act).toBe('doubt');
        expect(VOICE[lang]['final-draw']).toContain(performance.line);
      }
      // Each surface starts elsewhere in the cue, so the stage and the phones never say the same line at once.
    }
  });

  it('stays quiet while a challenge is prepared or played and when a table is interrupted', () => {
    const env = setup();
    const phones = [env.phone('Ana'), env.phone('Bruno')];
    env.startGame(phones, 'eyes');
    const preparing = env.stage.view().session!;
    expect(preparing.phase).toBe('preparing');
    env.ackAll(phones);
    env.clock.advance(T.leadIn);
    const active = env.stage.view().session!;
    for (const lang of languages) for (const scene of ['lobby', 'choice', 'locked', 'reveal', 'result'] as const) {
      expect(ramiroScene(lang, preparing, scene, undefined, env.clock.now())).toBeNull();
      expect(ramiroScene(lang, active, scene, phones[0]!.view().you, env.clock.now())).toBeNull();
      expect(ramiroScene(lang, { ...active, phase: 'cancelled' }, scene)).toBeNull();
    }
  });
});
