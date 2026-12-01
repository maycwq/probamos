import { useEffect, useState } from 'react';
import { staffStorage } from '../net/storage.ts';
import type { StationView } from '../shared/protocol.ts';
import { useKeepAcceptedKey, useStationKey } from './useStationKey.ts';

/** Reads the team link's code from the address fragment once and clears the address bar. */
function teamCodeFromHash(): string | undefined {
  const code = new URLSearchParams(location.hash.slice(1)).get('equipe') ?? undefined;
  if (code) history.replaceState(null, '', location.pathname + location.search);
  return code;
}

/**
 * How /stage and /ops get in: the station key, or the device's own credential,
 * earned once by opening the team link. A device already in the team that opens
 * the link again stays itself.
 */
export function useStaffAccess() {
  const [key, setKey] = useStationKey();
  const [deviceToken, setDeviceToken] = useState(() => staffStorage.deviceToken());
  const [teamCode, setTeamCode] = useState(teamCodeFromHash);
  return {
    key,
    hasWayIn: !!(key || deviceToken || teamCode),
    // The server tries the device's own credential before the link.
    hello: () => ({ stationKey: key, deviceToken, teamCode }),
    onDevice: (token: string) => {
      staffStorage.setDeviceToken(token);
      setDeviceToken(token);
      setTeamCode(undefined);
    },
    enterKey: (k: string) => {
      setTeamCode(undefined);
      setKey(k);
    },
    deviceToken,
    forgetDevice: () => {
      staffStorage.setDeviceToken(undefined);
      setDeviceToken(undefined);
    },
  };
}

/** Keeps an accepted key; forgets a device credential the staff removed. */
export function useSettleStaffAccess(access: ReturnType<typeof useStaffAccess>, view: StationView | null): void {
  useKeepAcceptedKey(access.key, view ? !!view.denied : undefined);
  const removed = !!view?.denied && !!access.deviceToken;
  useEffect(() => {
    if (removed) access.forgetDevice();
  }, [removed]);
}

/**
 * The team link is `/equipe#<code>`. It sends a notebook to the stage and a phone
 * to the staff screen, so nobody has to choose; both screens accept the credential
 * either way.
 */
export function teamLinkTarget(): string {
  const computer = window.matchMedia('(hover: hover) and (pointer: fine)').matches && window.innerWidth >= 900;
  const code = location.hash.slice(1);
  return `${computer ? '/stage' : '/ops'}${code ? `#equipe=${encodeURIComponent(code)}` : ''}`;
}

export function teamLink(origin: string, code: string): string {
  return `${origin}/equipe#${code}`;
}
