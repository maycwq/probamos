import { useEffect, useRef } from 'react';
import { matchMoment, remember, type Story } from '../i18n/moment.ts';
import type { Dict } from '../i18n/ui.ts';
import type { SessionView } from '../shared/protocol.ts';

/** Follow a whole match and return, at its result, the moment worth talking about. */
export function useMoment(session: SessionView | null | undefined, t: Dict): string {
  const story = useRef<Story | null>(null);
  useEffect(() => {
    if (session) story.current = remember(story.current, session);
  }, [session]);
  return session ? matchMoment(story.current, session, t) : '';
}
