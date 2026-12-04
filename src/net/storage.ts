// What a device keeps between reloads. A phone's seat lives under one prefix so it
// can be wiped in one go when the seat ends; a big screen keeps its own few keys
// under another, so playing and watching from one browser never erase each other.

import type { Resume } from '../shared/protocol.ts';
import { randomId } from './client.ts';

const PREFIX = 'probamos.';
const SCREEN = 'probamos-tela.';

function read<T>(store: Storage, key: string): T | undefined {
  try {
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

function write(store: Storage, key: string, value: unknown): void {
  try {
    if (value === undefined) store.removeItem(key);
    else store.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: everything still works until the page reloads.
  }
}

export const phoneStorage = {
  resume: () => read<Resume>(localStorage, PREFIX + 'resume'),
  /** The language this person chose; wiped with everything else when the seat ends. */
  lang: () => read<string>(localStorage, PREFIX + 'lang'),
  setLang: (lang: string | undefined) => write(localStorage, PREFIX + 'lang', lang),
  setResume: (resume: Resume | undefined) => write(localStorage, PREFIX + 'resume', resume),
  /** Local text, including an intentional empty string, or arrangement for one challenge, so a reload doesn't lose it. */
  draft: <T>(challengeId: string) => read<T>(sessionStorage, `${PREFIX}draft.${challengeId}`),
  setDraft: (challengeId: string, value: unknown) => write(sessionStorage, `${PREFIX}draft.${challengeId}`, value),
  wipe(): void {
    for (const store of [localStorage, sessionStorage]) {
      try {
        for (const key of Object.keys(store)) if (key.startsWith(PREFIX)) store.removeItem(key);
      } catch {
        // nothing kept, nothing to clear
      }
    }
  },
};

const TOKEN = /^[A-Za-z0-9_-]{16,64}$/;

/**
 * A big screen: its pairing token (what its QR carries), the room it watches and
 * its own language. Nothing here is a credential: a screen can only watch.
 */
export const screenStorage = {
  token(): string {
    const saved = read<string>(localStorage, SCREEN + 'token');
    return saved && TOKEN.test(saved) ? saved : screenStorage.renew();
  },
  /** A new token: the old QR, and any photo of it, no longer leads to this screen. */
  renew(): string {
    const token = randomId();
    write(localStorage, SCREEN + 'token', token);
    return token;
  },
  code: () => read<string>(localStorage, SCREEN + 'code'),
  setCode: (code: string | undefined) => write(localStorage, SCREEN + 'code', code),
  lang: () => read<string>(localStorage, SCREEN + 'lang'),
  setLang: (lang: string) => write(localStorage, SCREEN + 'lang', lang),
};
