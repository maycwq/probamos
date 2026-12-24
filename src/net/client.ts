import type {
  Command, Hello, Reply, Reset, Resume, Role, ServerMessage, StationView,
} from '../shared/protocol.ts';
import { gameSocketUrl } from '../shared/publicUrl.ts';

export type LinkStatus = 'connecting' | 'open' | 'offline';

interface Pending {
  eventId: string;
  message: string;
  cmd: Command;
  sessionId?: string;
  resolve: (reply: Reply) => void;
}

/** crypto.randomUUID only exists in secure contexts; phones on a LAN dev server aren't one. */
export function randomId(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export interface ClientEvents {
  view: (view: StationView | null) => void;
  status: (status: LinkStatus) => void;
  credentials: (resume: Resume) => void;
  reset: (reason: Reset['reason'], ended?: Reset['ended']) => void;
}

/**
 * One WebSocket to the referee. Commands that were sent but not answered are
 * resent with the same eventId after a reconnect: the server answers a repeated
 * eventId with its first reply, so nothing is applied twice.
 */
export class StationClient {
  private socket?: WebSocket;
  private readonly pending = new Map<string, Pending>();
  private readonly role: Role;
  private readonly hello: () => Omit<Hello, 't' | 'role'>;
  private readonly on: Partial<ClientEvents>;
  private retry = 0;
  private stopped = false;
  private awaitingHello = true;
  private pingTimer?: number;
  private pingId = 0;
  private pingsSent = new Map<number, number>();
  private bestRtt = Infinity;
  /** serverTime ≈ Date.now() + offset */
  offset = 0;
  view: StationView | null = null;
  status: LinkStatus = 'connecting';

  constructor(role: Role, hello: () => Omit<Hello, 't' | 'role'>, on: Partial<ClientEvents>) {
    this.role = role;
    this.hello = hello;
    this.on = on;
  }

  start(): void {
    this.stopped = false;
    this.open();
    window.addEventListener('online', this.reconnectNow);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  stop(): void {
    this.stopped = true;
    window.removeEventListener('online', this.reconnectNow);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.clearInterval(this.pingTimer);
    this.socket?.close();
    this.finishPending('no-session');
  }

  serverNow(): number {
    return Date.now() + this.offset;
  }

  /** Re-sends hello (after storing new credentials, for instance). */
  rehello(): void {
    this.view = null;
    this.awaitingHello = true;
    this.on.view?.(null);
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify({ t: 'hello', role: this.role, ...this.hello() }));
  }

  send(cmd: Command): Promise<Reply> {
    const eventId = randomId();
    const session = this.view?.session;
    const message = JSON.stringify({ t: 'cmd', eventId, sessionId: session?.sessionId, rev: session?.rev, cmd });
    return new Promise((resolve) => {
      this.pending.set(eventId, { eventId, message, resolve, cmd, sessionId: session?.sessionId });
      if (!this.awaitingHello && this.socket?.readyState === WebSocket.OPEN && this.view) this.socket.send(message);
    });
  }

  private open(): void {
    this.setStatus('connecting');
    // Keep the last session identity for edits made while reconnecting. A fresh view gates replay.
    this.awaitingHello = true;
    const socket = new WebSocket(gameSocketUrl(location.origin, import.meta.env.VITE_GAME_SERVER));
    this.socket = socket;

    socket.onopen = () => {
      if (this.stopped || this.socket !== socket) return;
      this.retry = 0;
      socket.send(JSON.stringify({ t: 'hello', role: this.role, ...this.hello() }));
      this.bestRtt = Infinity;
      this.startPings();
    };

    socket.onmessage = (event) => {
      if (this.stopped || this.socket !== socket) return;
      let message: ServerMessage;
      try {
        message = JSON.parse(event.data as string) as ServerMessage;
      } catch {
        return;
      }
      this.handle(message);
    };

    socket.onclose = () => {
      if (this.socket !== socket) return;
      window.clearInterval(this.pingTimer);
      this.setStatus('offline');
      if (this.stopped) return;
      const delay = Math.min(4000, 300 * 2 ** this.retry++);
      window.setTimeout(() => !this.stopped && this.socket === socket && this.open(), delay);
    };
  }

  private handle(message: ServerMessage): void {
    switch (message.t) {
      case 'state':
        this.setStatus('open');
        this.view = message.view;
        this.on.view?.(message.view);
        if (this.awaitingHello) { this.awaitingHello = false; this.resendPending(message.view); }
        break;
      case 'reply': {
        const p = this.pending.get(message.eventId);
        if (p) {
          this.pending.delete(message.eventId);
          p.resolve(message);
        }
        break;
      }
      case 'pong': {
        const sentAt = this.pingsSent.get(message.id);
        if (sentAt === undefined) return;
        this.pingsSent.delete(message.id);
        const now = Date.now();
        const rtt = now - sentAt;
        // Keep the estimate from the fastest round trip: it has the least asymmetry error.
        if (rtt <= this.bestRtt) {
          this.bestRtt = rtt;
          this.offset = message.serverTime - (sentAt + rtt / 2);
        }
        break;
      }
      case 'credentials':
        this.on.credentials?.(message.resume);
        break;
      case 'reset':
        this.finishPending('session-ended');
        this.on.reset?.(message.reason, message.ended);
        break;
    }
  }

  private finishPending(code: Reply['code']): void {
    for (const p of this.pending.values()) p.resolve({ t: 'reply', eventId: p.eventId, ok: false, code });
    this.pending.clear();
  }

  private resendPending(view: StationView): void {
    if (this.socket?.readyState !== WebSocket.OPEN) return;
    for (const p of this.pending.values()) {
      const differentSession = p.sessionId && p.sessionId !== view.session?.sessionId;
      const differentChallenge = 'challengeId' in p.cmd && p.cmd.challengeId !== view.session?.challenge?.challengeId;
      if (differentSession || differentChallenge) {
        this.pending.delete(p.eventId);
        p.resolve({ t: 'reply', eventId: p.eventId, ok: false, code: differentSession ? 'session-ended' : 'stale-challenge' });
      } else this.socket.send(p.message);
    }
  }

  private startPings(): void {
    window.clearInterval(this.pingTimer);
    let count = 0;
    const ping = () => {
      if (this.socket?.readyState !== WebSocket.OPEN) return;
      const id = ++this.pingId;
      this.pingsSent.set(id, Date.now());
      this.socket.send(JSON.stringify({ t: 'ping', id }));
      // Burst at connect to settle the offset fast, then slow down.
      if (++count === 6) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = window.setInterval(ping, 5000);
      }
    };
    ping();
    this.pingTimer = window.setInterval(ping, 250);
  }

  private setStatus(status: LinkStatus): void {
    if (this.status === status) return;
    this.status = status;
    this.on.status?.(status);
  }

  private reconnectNow = () => {
    if (this.socket?.readyState === WebSocket.OPEN || this.stopped) return;
    this.socket?.close();
    this.open();
  };

  /** Phones resume from a locked screen: reconnect at once instead of waiting for backoff. */
  private onVisibility = () => {
    if (document.visibilityState === 'visible') this.reconnectNow();
  };
}
