import { useEffect, useState } from 'react';
import { staffStorage } from '../net/storage.ts';

/**
 * The station key for /stage and /ops. It may arrive once in the address fragment
 * (#key=…, which browsers never send to a server or a log) and is then taken out of
 * the address bar.
 */
export function useStationKey(): [string | undefined, (key: string) => void] {
  return useState<string | undefined>(() => {
    const fromHash = new URLSearchParams(location.hash.slice(1)).get('key');
    if (fromHash) {
      history.replaceState(null, '', location.pathname + location.search);
      return fromHash;
    }
    return staffStorage.key();
  });
}

/**
 * The key is kept on the device only once the server accepts it, so a mistyped key
 * is never remembered and reopening the page starts clean.
 */
export function useKeepAcceptedKey(key: string | undefined, denied: boolean | undefined): void {
  useEffect(() => {
    if (!key || denied === undefined) return;
    staffStorage.setKey(denied ? undefined : key);
  }, [key, denied]);
}
