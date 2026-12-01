import { useEffect, useRef, useState } from 'react';
import type { AnswerPayload, Command, Reply } from '../shared/protocol.ts';

function answerKey(payload: AnswerPayload | undefined): string {
  if (!payload) return '';
  if ('placements' in payload) return JSON.stringify(Object.entries(payload.placements).sort(([a], [b]) => a.localeCompare(b)));
  if ('guess' in payload) return JSON.stringify({ guess: payload.guess.trim() });
  return JSON.stringify(payload);
}

/** Immediate changes, private receipts, and a distinct last received value. No client deadline extension. */
export function useDraft(challengeId: string, value: AnswerPayload | undefined, received: AnswerPayload | undefined, active: boolean, send: (cmd: Command) => Promise<Reply>) {
  const [ack, setAck] = useState(received);
  const [rejected, setRejected] = useState(false);
  const sequence = useRef(0);
  const [awaiting, setAwaiting] = useState(false);
  const blank = value && ('guess' in value ? !value.guess : 'placements' in value && !Object.keys(value.placements).length);
  const lastSent = useRef(received ? answerKey(received) : blank ? answerKey(value) : '');
  const acknowledged = useRef(0);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const key = answerKey(value);
  useEffect(() => {
    if (!active || !value || key === lastSent.current) return;
    lastSent.current = key;
    setAwaiting(true);
    const seq = ++sequence.current;
    setRejected(false);
    const command: Command = 'placements' in value ? { c: 'draft', challengeId, placements: value.placements } : { c: 'draft', challengeId, payload: value };
    void send(command).then(reply => {
      if (!mounted.current) return;
      if (reply.ok && reply.draft?.challengeId === challengeId && seq > acknowledged.current) {
        acknowledged.current = seq;
        setAck(reply.draft.payload);
      }
      if (seq === sequence.current) {
        setAwaiting(false);
        setRejected(!reply.ok || !reply.draft);
      }
    });
    // The serialized value is the dependency, not each snapshot's new object identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challengeId, key, active, send]);
  return { received: ack, pending: awaiting || key !== lastSent.current || rejected, rejected };
}
