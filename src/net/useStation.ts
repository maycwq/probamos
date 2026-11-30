import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Command, Hello, Reply, Reset, Resume, Role, StationView } from '../shared/protocol.ts';
import { StationClient, type LinkStatus } from './client.ts';

export interface StationHandle {
  view: StationView | null;
  status: LinkStatus;
  send: (cmd: Command) => Promise<Reply>;
  serverNow: () => number;
  rehello: () => void;
}

export function useStation(
  role: Role,
  hello: () => Omit<Hello, 't' | 'role'>,
  events: { onCredentials?: (r: Resume) => void; onReset?: (reason: Reset['reason'], ended?: Reset['ended']) => void; onDevice?: (token: string) => void } = {},
): StationHandle {
  const [view, setView] = useState<StationView | null>(null);
  const [status, setStatus] = useState<LinkStatus>('connecting');
  const helloRef = useRef(hello);
  const eventsRef = useRef(events);
  helloRef.current = hello;
  eventsRef.current = events;

  const client = useMemo(
    () =>
      new StationClient(role, () => helloRef.current(), {
        view: setView,
        status: setStatus,
        credentials: (r) => eventsRef.current.onCredentials?.(r),
        reset: (reason, ended) => eventsRef.current.onReset?.(reason, ended),
        device: (token) => eventsRef.current.onDevice?.(token),
      }),
    [role],
  );

  useEffect(() => {
    client.start();
    return () => client.stop();
  }, [client]);

  const send = useCallback((cmd: Command) => client.send(cmd), [client]);
  const serverNow = useCallback(() => client.serverNow(), [client]);
  const rehello = useCallback(() => client.rehello(), [client]);
  return { view, status, send, serverNow, rehello };
}

/**
 * Re-renders on an interval with the server clock. Visual countdowns read this;
 * nothing here decides a deadline, the server does.
 */
export function useServerClock(serverNow: () => number, intervalMs = 200): number {
  const subscribe = useCallback(
    (notify: () => void) => {
      const id = window.setInterval(notify, intervalMs);
      return () => window.clearInterval(id);
    },
    [intervalMs],
  );
  const snapshot = useRef(0);
  return useSyncExternalStore(subscribe, () => {
    const now = serverNow();
    // Quantize so React sees a stable value between ticks.
    const q = Math.floor(now / intervalMs) * intervalMs;
    if (q !== snapshot.current) snapshot.current = q;
    return snapshot.current;
  });
}

export function useReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  return useSyncExternalStore(
    (notify) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', notify);
      return () => mq.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
  );
}
