import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Dish } from '../art/Dish.tsx';
import { StationFront, StationWall } from '../art/scene/StationStrips.tsx';
import { Sweet } from '../art/Sweet.tsx';
import { slotLabel } from '../copy.ts';
import { phoneStorage } from '../net/storage.ts';
import type { BancadaAnswer, BancadaPublic, Command, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { SWEETS } from '../shared/sweets.ts';
import { slotStyle } from '../ui/Plate.tsx';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import bancada from './BancadaControl.module.css';
import { Committed, RevealLine, Waiting } from './common.tsx';
import styles from './phone.module.css';

type Placements = Record<string, string>;

interface Drag {
  pieceId: string;
  pointerId: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moving: boolean;
  overSlot: string | null;
}

/** Puts a piece in a slot. A piece is in one place at most; an occupied slot sends its piece back to the tray. */
function place(placements: Placements, pieceId: string, slotId: string): Placements {
  const next: Placements = {};
  for (const [slot, piece] of Object.entries(placements)) if (piece !== pieceId && slot !== slotId) next[slot] = piece;
  next[slotId] = pieceId;
  return next;
}

function toTray(placements: Placements, pieceId: string): Placements {
  return Object.fromEntries(Object.entries(placements).filter(([, piece]) => piece !== pieceId));
}

export function BancadaControl({ session, you, now, send }: { session: SessionView; you: YouView; now: number; send: (c: Command) => Promise<Reply> }) {
  const challenge = session.challenge!;
  const data = challenge.data as BancadaPublic;
  const challengeId = challenge.challengeId;

  const [placements, setPlacements] = useState<Placements>(() => you.draft ?? phoneStorage.draft<Placements>(challengeId) ?? {});
  const [history, setHistory] = useState<Placements[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [justPlaced, setJustPlaced] = useState<string | null>(null);
  const slotRefs = useRef(new Map<string, HTMLElement>());
  const suppressClick = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);

  // A new challenge starts from the canonical tray, or from the server's copy after a reload.
  const lastChallenge = useRef(challengeId);
  useEffect(() => {
    if (lastChallenge.current === challengeId) return;
    lastChallenge.current = challengeId;
    setPlacements(you.draft ?? {});
    setHistory([]);
    setSelected(null);
  }, [challengeId, you.draft]);

  const committed = you.committed as BancadaAnswer | undefined;
  const started = !!challenge.startAt && now >= challenge.startAt;
  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);
  const editable = session.phase === 'active' && started && !closed && !committed && !busy;

  // Every change becomes the server's draft: if time runs out, the last arrangement it received counts.
  const firstSync = useRef(true);
  useEffect(() => {
    phoneStorage.setDraft(challengeId, placements);
    if (firstSync.current) {
      firstSync.current = false;
      return;
    }
    if (!editable) return;
    const id = window.setTimeout(() => send({ c: 'draft', challengeId, placements }), 250);
    return () => window.clearTimeout(id);
  }, [placements, challengeId, editable, send]);

  const pieceById = useMemo(() => new Map(data.pieces.map((p) => [p.pieceId, p])), [data.pieces]);
  const slotOf = useMemo(() => new Map(Object.entries(placements).map(([slot, piece]) => [piece, slot])), [placements]);
  const nameOf = (pieceId: string) => SWEETS[pieceById.get(pieceId)!.sweet].name;
  const emptySlots = data.board.slots.filter((s) => !placements[s.slotId]).length;

  const commitChange = (next: Placements, message: string, placedSlot?: string) => {
    setHistory((h) => [...h, placements]);
    setPlacements(next);
    setAnnouncement(message);
    setJustPlaced(placedSlot ?? null);
  };

  const putInSlot = (pieceId: string, slotId: string) => {
    const displaced = placements[slotId];
    const msg = `${nameOf(pieceId)} ${slotLabel(slotId)}.${displaced && displaced !== pieceId ? ` ${nameOf(displaced)} voltou para a bandeja.` : ''}`;
    commitChange(place(placements, pieceId, slotId), msg, slotId);
  };

  const backToTray = (pieceId: string) => {
    if (!slotOf.has(pieceId)) return;
    commitChange(toTray(placements, pieceId), `${nameOf(pieceId)} voltou para a bandeja.`);
  };

  const tapPiece = (pieceId: string) => {
    if (!editable) return;
    setSelected((s) => (s === pieceId ? null : pieceId));
    setAnnouncement(`${nameOf(pieceId)} selecionado. Toque em um lugar.`);
  };

  const tapSlot = (slotId: string) => {
    if (!editable) return;
    if (selected) {
      putInSlot(selected, slotId);
      setSelected(null);
    } else if (placements[slotId]) {
      tapPiece(placements[slotId]!);
    }
  };

  // ---- drag ----
  const slotAt = (x: number, y: number): string | null => {
    for (const [slotId, el] of slotRefs.current) {
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return slotId;
    }
    return null;
  };

  const onPointerDown = (pieceId: string) => (e: ReactPointerEvent) => {
    if (!editable || (e.pointerType === 'mouse' && e.button !== 0)) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDrag({ pieceId, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, moving: false, overSlot: null });
  };

  const onPointerMove = (e: ReactPointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const moving = drag.moving || Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 8;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moving, overSlot: moving ? slotAt(e.clientX, e.clientY) : null });
  };

  const onPointerUp = (e: ReactPointerEvent) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const { pieceId, moving } = drag;
    setDrag(null);
    if (!moving) return;
    // A tap is handled by onClick; a drag ends here, and the click that follows it is swallowed.
    // No unambiguous slot under the finger: the piece goes back to the tray.
    e.preventDefault();
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 80);
    const slotId = slotAt(e.clientX, e.clientY);
    setSelected(null);
    if (slotId) putInSlot(pieceId, slotId);
    else backToTray(pieceId);
  };

  const dragHandlers = { onPointerMove, onPointerUp, onPointerCancel: () => setDrag(null) };
  const click = (fn: () => void) => () => {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    fn();
  };

  const header = (
    <p className={styles.kicker}>
      la bancada · {challenge.tiebreak ? `desempate ${challenge.number}` : `montagem ${challenge.number} de ${challenge.of}`}
    </p>
  );

  if (session.phase === 'preparing') return <Waiting header={header} title="Arrumando a próxima bandeja…" />;
  if (!started && session.phase === 'active') return <Waiting header={header} title="Olhe para o palco." detail="A bandeja aparece lá quando a contagem acabar." />;

  const reveal = session.phase === 'reveal' ? data.reveal : undefined;
  const shown: Placements = reveal ? (reveal.placements[you.seat] ?? {}) : (committed?.placements ?? placements);
  const right = new Set(reveal?.correctSlots[you.seat] ?? []);

  return (
    <main className={styles.screen} {...dragHandlers}>
      {header}
      {!reveal && !committed && (
        <div className={bancada.top}>
          <h1 className={styles.titleSmall}>Monte igual ao palco.</h1>
          <TimeLeft now={now} endsAt={challenge.deadlineAt!} total={session.timings.bancadaAssemble} label="montagem" />
        </div>
      )}

      <div className={bancada.bench} data-locked={!editable ? '' : undefined}>
      <div className={bancada.wall}><StationWall /></div>
      <div className={bancada.worktop}>
      <div ref={boardRef} className={bancada.board} style={{ aspectRatio: String(data.board.aspect) }} data-dragging={drag?.moving ? '' : undefined}>
        {data.board.slots.map((slot) => {
          const pieceId = shown[slot.slotId];
          const state = reveal ? (pieceId ? (right.has(slot.slotId) ? 'right' : 'wrong') : 'empty') : undefined;
          return (
            <button
              key={slot.slotId}
              ref={(el) => {
                if (el) slotRefs.current.set(slot.slotId, el);
                else slotRefs.current.delete(slot.slotId);
              }}
              type="button"
              className={bancada.slot}
              style={slotStyle(slot)}
              data-over={drag?.overSlot === slot.slotId ? '' : undefined}
              data-target={selected && editable ? '' : undefined}
              data-state={state}
              disabled={!editable && !reveal}
              aria-label={`lugar ${slotLabel(slot.slotId)}: ${pieceId ? nameOf(pieceId) : 'vazio'}${state === 'right' ? ', certo' : state === 'wrong' ? ', errado' : ''}`}
              onClick={click(() => tapSlot(slot.slotId))}
              onPointerDown={pieceId && editable ? onPointerDown(pieceId) : undefined}
            >
              <Dish className={bancada.dish} />
              {pieceId && (
                <Sweet
                  id={pieceById.get(pieceId)!.sweet}
                  decorative
                  className={bancada.piece}
                  style={{ opacity: drag?.moving && drag.pieceId === pieceId ? 0.3 : undefined }}
                />
              )}
              {pieceId && selected === pieceId && <span className={bancada.selectedRing} aria-hidden="true" />}
              {justPlaced === slot.slotId && <span key={JSON.stringify(placements)} className={bancada.snap} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {!reveal && !committed && (
        <div className={bancada.tray} aria-label="bandeja de peças">
          {data.pieces.map((piece) => {
            const onBoard = slotOf.has(piece.pieceId);
            if (onBoard) return <span key={piece.pieceId} className={bancada.trayGap} aria-hidden="true" />;
            return (
              <button
                key={piece.pieceId}
                type="button"
                className={bancada.trayPiece}
                aria-pressed={selected === piece.pieceId}
                aria-label={`${SWEETS[piece.sweet].name}, na bandeja`}
                disabled={!editable}
                onClick={click(() => tapPiece(piece.pieceId))}
                onPointerDown={onPointerDown(piece.pieceId)}
                style={{ opacity: drag?.moving && drag.pieceId === piece.pieceId ? 0.3 : undefined }}
              >
                <Sweet id={piece.sweet} decorative className={bancada.trayImg} />
              </button>
            );
          })}
        </div>
      )}
      </div>
      <div className={bancada.front}><StationFront /></div>
      </div>

      {reveal ? (
        <RevealLine
          right={right.size === data.board.slots.length}
          title={`${right.size} de ${data.board.slots.length} no lugar certo.`}
          detail={right.size === data.board.slots.length ? 'Composição impecável.' : 'Os lugares tracejados estavam com o doce errado.'}
          points={you.lastPoints}
        />
      ) : committed ? (
        <Committed title="Montagem confirmada." receipt={you.receipt} detail="Ela não muda mais. O palco mostra o resultado quando todos confirmarem ou o tempo acabar." />
      ) : (
        <>
          <div className={bancada.tools}>
            <button type="button" className={styles.secondary} disabled={!history.length || !editable} onClick={() => {
              setPlacements(history.at(-1)!);
              setHistory((h) => h.slice(0, -1));
              setSelected(null);
              setAnnouncement('Última ação desfeita.');
            }}>
              desfazer
            </button>
            {selected && slotOf.has(selected) && (
              <button type="button" className={styles.secondary} onClick={() => {
                backToTray(selected);
                setSelected(null);
              }}>
                devolver à bandeja
              </button>
            )}
          </div>
          <p className={styles.quiet}>Arraste cada doce até o lugar dele, ou toque no doce e depois no lugar. Dá para corrigir até confirmar.</p>
          <div className={styles.actions}>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="button" className={styles.primary} disabled={!editable} onClick={() => (emptySlots ? setConfirming(true) : confirm())}>
              {busy ? 'enviando…' : 'confirmar montagem'}
            </button>
          </div>
        </>
      )}

      <p className="visually-hidden" aria-live="polite">{announcement}</p>

      {drag?.moving && (
        <div className={bancada.ghost} style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Sweet id={pieceById.get(drag.pieceId)!.sweet} decorative />
        </div>
      )}

      {confirming && (
        <div className={styles.sheet} role="dialog" aria-modal="true" aria-labelledby="confirm-title">
          <div className={styles.sheetBody}>
            <h2 id="confirm-title" className={styles.titleSmall}>
              {emptySlots === 1 ? 'Ainda tem 1 lugar vazio.' : `Ainda tem ${emptySlots} lugares vazios.`}
            </h2>
            <p className={styles.text}>Lugar vazio não pontua. Depois de confirmar, a montagem não muda mais.</p>
            <button type="button" className={styles.primary} autoFocus onClick={() => setConfirming(false)}>
              continuar montando
            </button>
            <button type="button" className={styles.secondary} onClick={() => {
              setConfirming(false);
              confirm();
            }}>
              confirmar assim mesmo
            </button>
          </div>
        </div>
      )}
    </main>
  );

  async function confirm() {
    setBusy(true);
    setError('');
    const reply = await send({ c: 'commit', challengeId, payload: { placements } });
    setBusy(false);
    if (!reply.ok) setError(reply.message ?? 'A montagem não foi aceita.');
  }
}
