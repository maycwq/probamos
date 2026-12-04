import { verdictVisible } from '../shared/reveal.ts';
import { Sheet } from '../ui/Sheet.tsx';
import { useDraft } from '../net/useDraft.ts';
import { DraftStatus } from './DraftStatus.tsx';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Dish } from '../art/Dish.tsx';
import { StationFront, StationWall } from '../art/scene/StationStrips.tsx';
import { Sweet } from '../art/Sweet.tsx';
import { slotLabel, useT } from '../i18n/lang.tsx';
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

  const [placements, setPlacements] = useState<Placements>(() => phoneStorage.draft<Placements>(challengeId) ?? you.draft ?? {});
  const [history, setHistory] = useState<Placements[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const t = useT();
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

  useEffect(() => phoneStorage.setDraft(challengeId, placements), [challengeId, placements]);
  const delivery = useDraft(challengeId, { placements }, you.draft ? { placements: you.draft } : undefined, editable, send);

  const pieceById = useMemo(() => new Map(data.pieces.map((p) => [p.pieceId, p])), [data.pieces]);
  const slotOf = useMemo(() => new Map(Object.entries(placements).map(([slot, piece]) => [piece, slot])), [placements]);
  const nameOf = (pieceId: string) => SWEETS[pieceById.get(pieceId)!.sweet].name;
  const receivedPlate = delivery.received && 'placements' in delivery.received ? delivery.received.placements : undefined;
  const arrangement = receivedPlate && (delivery.pending || closed) ? data.board.slots.flatMap(({ slotId }) => {
    const piece = receivedPlate[slotId];
    return piece ? [`${slotLabel(slotId, t)} · ${nameOf(piece)}`] : [];
  }).join(', ') : undefined;
  const emptySlots = data.board.slots.filter((s) => !placements[s.slotId]).length;

  const commitChange = (next: Placements, message: string, placedSlot?: string) => {
    setHistory((h) => [...h, placements]);
    setPlacements(next);
    setAnnouncement(message);
    setJustPlaced(placedSlot ?? null);
  };

  const putInSlot = (pieceId: string, slotId: string) => {
    const displaced = placements[slotId];
    const msg = `${t.bancada.placed(nameOf(pieceId), slotLabel(slotId, t))}${displaced && displaced !== pieceId ? ` ${t.bancada.returned(nameOf(displaced))}` : ''}`;
    commitChange(place(placements, pieceId, slotId), msg, slotId);
  };

  const backToTray = (pieceId: string) => {
    if (!slotOf.has(pieceId)) return;
    commitChange(toTray(placements, pieceId), t.bancada.returned(nameOf(pieceId)));
  };

  const tapPiece = (pieceId: string) => {
    if (!editable) return;
    setSelected((s) => (s === pieceId ? null : pieceId));
    setAnnouncement(t.bancada.selected(nameOf(pieceId)));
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
    <p className={styles.folio}>
      <span>{t.games.bancada.name}</span>
      <span>{challenge.tiebreak ? t.round.tiebreakOf(challenge.number, challenge.of) : t.round.of(t.games.bancada.unit, challenge.number, challenge.of)}</span>
    </p>
  );

  if (session.phase === 'preparing') return <Waiting header={header} title={t.bancada.preparing} />;
  if (!started && session.phase === 'active') return <Waiting header={header} title={t.bancada.lookStage} detail={t.bancada.appears} />;

  const reveal = session.phase === 'reveal' ? data.reveal : undefined;
  if (session.phase === 'reveal' && !verdictVisible(session, now)) return <Waiting header={header} title={t.bancada.lookStage} />;
  const shown: Placements = reveal ? (reveal.placements[you.seat] ?? {}) : (committed?.placements ?? placements);
  const right = new Set(reveal?.correctSlots[you.seat] ?? []);

  return (
    <main className={styles.screen} {...dragHandlers}>
      {header}
      {!reveal && !committed && (
        <div className={bancada.top}>
          <h1 className={styles.titleSmall}>{t.bancada.title}</h1>
          <div className={styles.clock}>
            <TimeLeft now={now} endsAt={challenge.deadlineAt!} total={session.timings.bancadaAssemble} label={t.bancada.time} />
          </div>
          {/* The tap alternative to dragging, where it can't be covered; it follows the step the person is on. */}
          <p className={bancada.hint}>{selected ? t.bancada.hintSelected : t.bancada.hint}</p>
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
              aria-label={t.bancada.slot(slotLabel(slot.slotId, t), pieceId ? nameOf(pieceId) : t.bancada.empty1, state === 'right' || state === 'wrong' ? state : undefined)}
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
        <div className={bancada.tray} aria-label={t.bancada.tray}>
          {data.pieces.map((piece) => {
            const onBoard = slotOf.has(piece.pieceId);
            if (onBoard) return <span key={piece.pieceId} className={bancada.trayGap} aria-hidden="true" />;
            return (
              <button
                key={piece.pieceId}
                type="button"
                className={bancada.trayPiece}
                aria-pressed={selected === piece.pieceId}
                aria-label={t.bancada.inTray(SWEETS[piece.sweet].name)}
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
          partial={right.size > 0 && right.size < data.board.slots.length}
          title={committed || you.draft || Object.keys(shown).length ? t.bancada.result(right.size, data.board.slots.length) : t.bancada.noPlate}
          detail={right.size === data.board.slots.length ? t.bancada.perfect : right.size ? t.bancada.partial : Object.keys(shown).length ? t.bancada.wrongSlots : undefined}
          points={you.lastPoints}
          session={session} you={you} now={now}
        />
      ) : committed ? (
        <Committed session={session} you={you} title={t.bancada.committed} detail={t.bancada.committedText} />
      ) : (
        <>
          <DraftStatus {...delivery} closed={closed} arrangement={arrangement} />
          <div className={bancada.tools}>
            <button type="button" className={styles.secondary} disabled={!history.length || !editable} onClick={() => {
              setPlacements(history.at(-1)!);
              setHistory((h) => h.slice(0, -1));
              setSelected(null);
              setAnnouncement(t.bancada.undone);
            }}>
              {t.bancada.undo}
            </button>
            {selected && slotOf.has(selected) && (
              <button type="button" className={styles.secondary} onClick={() => {
                backToTray(selected);
                setSelected(null);
              }}>
                {t.bancada.backToTray}
              </button>
            )}
          </div>
          {/* In the flow, not floating: a floating bar would cover the tray on short phones.
              The last arrangement counts when time runs out, so reaching the button is never required. */}
          <div className={styles.actions}>
            {error && <p className={styles.error} role="alert">{error}</p>}
            <button type="button" className={styles.primary} disabled={!editable} onClick={() => (emptySlots ? setConfirming(true) : confirm())}>
              {busy ? t.common.sending : t.bancada.confirm}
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

      {confirming && editable && (
        <Sheet titleId="confirm-title" onCancel={() => setConfirming(false)}>
            <h2 id="confirm-title" className={styles.titleSmall}>
              {t.bancada.empty(emptySlots)}
            </h2>
            <p className={styles.text}>{t.bancada.emptyText}</p>
            <button type="button" className={styles.primary} onClick={() => setConfirming(false)}>
              {t.bancada.keepGoing}
            </button>
            <button type="button" className={styles.secondary} onClick={() => {
              setConfirming(false);
              confirm();
            }}>
              {t.bancada.confirmAnyway}
            </button>
        </Sheet>
      )}
    </main>
  );

  async function confirm() {
    setBusy(true);
    setError('');
    const reply = await send({ c: 'commit', challengeId, payload: { placements } });
    setBusy(false);
    if (!reply.ok) setError((reply.code && t.reject[reply.code]) || t.bancada.notAccepted);
  }
}
