import { useState } from 'react';
import { staffStorage } from '../net/storage.ts';

/** ?key=… on first visit (handy for the notebook bookmark), then local storage. */
export function useStationKey(): [string | undefined, (key: string) => void] {
  const [key, setKeyState] = useState<string | undefined>(() => {
    const fromUrl = new URLSearchParams(location.search).get('key');
    if (fromUrl) {
      staffStorage.setKey(fromUrl);
      const url = new URL(location.href);
      url.searchParams.delete('key');
      history.replaceState(null, '', url);
      return fromUrl;
    }
    return staffStorage.key();
  });
  const setKey = (value: string) => {
    staffStorage.setKey(value);
    setKeyState(value);
  };
  return [key, setKey];
}
