// What a phone keeps between reloads. Everything lives under one prefix so a
// borrowed phone can be wiped in one go when its seat ends.

import type { Resume } from '../shared/protocol.ts';

const PREFIX = 'probamos.';

function read<T>(store: Storage, key: string): T | undefined {
  try {
    const raw = store.getItem(PREFIX + key);
    return raw ? (JSON.parse(raw) as T) : undefined;
  } catch {
    return undefined;
  }
}

function write(store: Storage, key: string, value: unknown): void {
  try {
    if (value === undefined) store.removeItem(PREFIX + key);
    else store.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Private mode or full storage: the seat still works until the page reloads.
  }
}

export const phoneStorage = {
  resume: () => read<Resume>(localStorage, 'resume'),
  /** The language this person chose; wiped with everything else when the seat ends. */
  lang: () => read<string>(localStorage, 'lang'),
  setLang: (lang: string | undefined) => write(localStorage, 'lang', lang),
  setResume: (resume: Resume | undefined) => write(localStorage, 'resume', resume),
  /** Unconfirmed text or arrangement for one challenge, so a reload doesn't lose it. */
  draft: <T>(challengeId: string) => read<T>(sessionStorage, `draft.${challengeId}`),
  setDraft: (challengeId: string, value: unknown) => write(sessionStorage, `draft.${challengeId}`, value),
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

export const staffStorage = {
  key: () => read<string>(localStorage, 'stationKey'),
  setKey: (key: string | undefined) => write(localStorage, 'stationKey', key),
  /** A staff phone paired by QR keeps its own credential instead of the key. */
  deviceToken: () => read<string>(localStorage, 'deviceToken'),
  setDeviceToken: (token: string | undefined) => write(localStorage, 'deviceToken', token),
};
