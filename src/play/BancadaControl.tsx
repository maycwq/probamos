import { verdictVisible } from '../shared/reveal.ts';
import { Sheet } from '../ui/Sheet.tsx';
import { useDraft } from '../net/useDraft.ts';
import { DraftStatus } from './DraftStatus.tsx';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { Dish } from '../art/Dish.tsx';
import { StationFront, StationWall } from '../art/scene/StationStrips.tsx';
import { Sweet } from '../art/Sweet.tsx';
import { slotLabel, useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Marker } from '../art/Marker.tsx';
import { PhoneLine } from '../ui/Speech.tsx';
import type { SeatIndex } from '../shared/seats.ts';
import { PhoneRail } from './PhoneRail.tsx';
import { phoneStorage } from '../net/storage.ts';
import type { BancadaAnswer, BancadaPublic, Command, Reply, SessionView, YouView } from '../shared/protocol.ts';
import { SWEETS } from '../shared/sweets.ts';
import { Plate, slotStyle } from '../ui/Plate.tsx';
import { TimeLeft } from '../ui/TimeLeft.tsx';
import { useFit } from '../ui/useFit.ts';
import bancada from './BancadaControl.module.css';
import { Committed, OutOfTiebreak, RevealLine, Waiting } from './common.tsx';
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

export function BancadaControl({ session, you, now, send, playing = true }: { session: SessionView; you: YouView; now: number; send: (c: Command) => Promise<Reply>; playing?: boolean }) {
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
  const [zoom, setZoom] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [justPlaced, setJustPlaced] = useState<string | null>(null);
  const slotRefs = useRef(new Map<string, HTMLElement>());
  const suppressClick = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const benchRef = useRef<HTMLDivElement>(null);
  // The board takes the height the page leaves; the bench mounts when the challenge goes active.
  useFit(benchRef, boardRef, playing && session.phase === 'active');

  // A new challenge starts from the canonical tray, or from the server's copy after a reload.
  const lastChallenge = useRef(challengeId);
  useEffect(() => {
    if (lastChallenge.current === challengeId) return;
    lastChallenge.current = challengeId;
    setPlacements(you.draft ?? {});
    setHistory([]);
    setSelected(null);
  }, [challengeId, you.draft]);

  const committed = playing ? (you.committed as BancadaAnswer | undefined) : undefined;
  // The order arrives at the start on the shared clock; its arrival is the start, whatever this clock says.
  const started = (!!challenge.startAt && now >= challenge.startAt) || !!data.reference;
  const closed = challenge.closed || (challenge.deadlineAt !== undefined && now > challenge.deadlineAt);
  const editable = playing && session.phase === 'active' && started && !closed && !committed && !busy;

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
  if (session.phase === 'reveal' && data.reveal) return <BancadaReveal session={session} you={you} now={now} header={header} playing={playing} />;

  const reference = started ? data.reference : undefined;
  const leadIn = !started && challenge.startAt ? Math.max(1, Math.ceil((challenge.startAt - now) / 1000)) : 0;
  const shown: Placements = committed?.placements ?? placements;
  const title = !started ? (leadIn ? t.bancada.orderIn(leadIn) : t.bancada.preparing) : t.bancada.title;

  return (
    <main className={styles.screen} {...dragHandlers}>
      {header}
      {/* The command across the page, then the clock beside the order: the reference stays in sight while assembling. */}
      <div className={bancada.top}>
        <h1 className={`${styles.titleSmall} ${bancada.title}`} aria-live="polite">{title}</h1>
        <div className={bancada.order}>
          {started && challenge.deadlineAt !== undefined && (
            <div className={styles.clock}>
              <TimeLeft now={now} endsAt={challenge.deadlineAt} total={session.timings.bancadaAssemble} label={t.bancada.time} />
            </div>
          )}
          {/* The tap alternative to dragging, where it can't be covered; it follows the step the person is on. */}
          {editable && <p className={bancada.hint}>{selected ? t.bancada.hintSelected : t.bancada.hint}</p>}
        </div>
        <Comanda data={data} reference={reference} onZoom={() => setZoom(true)} />
      </div>

      {playing ? (
        <div ref={benchRef} className={bancada.bench} data-locked={!editable ? '' : undefined}>
          <div className={bancada.wall}><StationWall /></div>
          <div className={bancada.worktop}>
            <div ref={boardRef} className={bancada.board} style={{ aspectRatio: String(data.board.aspect), '--aspect': data.board.aspect } as CSSProperties} data-dragging={drag?.moving ? '' : undefined}>
              {data.board.slots.map((slot) => {
                const pieceId = shown[slot.slotId];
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
                    disabled={!editable}
                    aria-label={t.bancada.slot(slotLabel(slot.slotId, t), pieceId ? nameOf(pieceId) : t.bancada.empty1)}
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
            {!committed && (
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
      ) : (
        <OutOfTiebreak session={session} />
      )}

      {committed ? (
        <Committed session={session} you={you} now={now} title={t.bancada.committed} detail={t.bancada.committedText} />
      ) : playing && started ? (
        <>
          <DraftStatus {...delivery} closed={closed} arrangement={arrangement} />
          {/* In the flow, not floating: a floating bar would cover the tray on short phones.
              The last arrangement counts when time runs out, so reaching the button is never required. */}
          {error && <p className={styles.error} role="alert">{error}</p>}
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
            <button type="button" className={`${styles.primary} ${bancada.finish}`} disabled={!editable} onClick={() => (emptySlots ? setConfirming(true) : confirm())}>
              {busy ? t.common.sending : t.bancada.confirm}
            </button>
          </div>
        </>
      ) : null}
      {(committed || !playing || !started) && <PhoneRail session={session} now={now} you={you.seat} />}

      <p className="visually-hidden" aria-live="polite">{announcement}</p>

      {drag?.moving && (
        <div className={bancada.ghost} style={{ left: drag.x, top: drag.y }} aria-hidden="true">
          <Sweet id={pieceById.get(drag.pieceId)!.sweet} decorative />
        </div>
      )}

      {zoom && reference && (
        <Sheet titleId="order-title" onCancel={() => setZoom(false)}>
          <h2 id="order-title" className={styles.titleSmall}>{t.stage.bancada.ticketTitle}</h2>
          <Plate aspect={data.board.aspect} slots={data.board.slots} pieces={data.pieces} placements={reference} className={bancada.zoomPlate} />
          <button type="button" className={styles.primary} onClick={() => setZoom(false)}>{t.bancada.close}</button>
        </Sheet>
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

/** The order ticket: cream paper on a gold clip, the reference composition on it. A tap enlarges it. */
function Comanda({ data, reference, onZoom }: { data: BancadaPublic; reference?: Record<string, string>; onZoom: () => void }) {
  const t = useT();
  return (
    <>
      <button type="button" className={bancada.ticket} onClick={onZoom} disabled={!reference} aria-label={reference ? t.bancada.zoom : t.stage.bancada.ticketTitle} data-arrived={reference ? '' : undefined}>
        <span className={bancada.clip} aria-hidden="true" />
        <span className={bancada.ticketTitle} aria-hidden="true">{t.stage.bancada.ticketTitle}</span>
        {reference ? (
          <Plate aspect={data.board.aspect} slots={data.board.slots} pieces={data.pieces} placements={reference} className={bancada.ticketPlate} />
        ) : (
          <span className={bancada.ticketWait} style={{ aspectRatio: String(data.board.aspect) }} aria-hidden="true" />
        )}
        {reference && <span className={bancada.zoomMark} aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5M10.5 8v5M8 10.5h5" /></svg></span>}
      </button>
      {reference && (
        <ol className="visually-hidden" aria-label={t.stage.bancada.reference}>
          {data.board.slots.map((slot, i) => {
            const piece = data.pieces.find((p) => p.pieceId === reference[slot.slotId]);
            return <li key={slot.slotId}>{slotLabel(slot.slotId, t)}: {piece ? SWEETS[piece.sweet].name : t.stage.bancada.emptySlot(i + 1)}</li>;
          })}
        </ol>
      )}
    </>
  );
}

/**
 * The reveal on a phone: the order and every attempt at the table hang side by
 * side as tickets, as on the stage's rail, each slot marked right or wrong; the
 * private verdict and the scoreboard follow on the shared beat.
 */
function BancadaReveal({ session, you, now, header, playing }: { session: SessionView; you: YouView; now: number; header: ReactNode; playing: boolean }) {
  const data = session.challenge!.data as BancadaPublic;
  const reveal = data.reveal!;
  const t = useT();
  const lang = useLang();
  const total = data.board.slots.length;
  const players = session.seats.filter((s) => s.inPlay).sort((a, b) => (a.seat === you.seat ? -1 : b.seat === you.seat ? 1 : a.seat - b.seat));
  const verdict = verdictVisible(session, now);
  const shown = playing ? reveal.placements[you.seat] ?? {} : {};
  const right = new Set(playing ? reveal.correctSlots[you.seat] ?? [] : []);
  const performance = playing ? null : ramiroScene(lang, session, 'reveal', undefined, now);
  return (
    <main className={styles.screen}>
      {header}
      <h1 className="visually-hidden">{t.stage.bancada.results}</h1>
      <ol className={bancada.tickets} aria-label={t.stage.bancada.results}>
        <li className={bancada.card} data-order="" style={{ '--k': 0 } as CSSProperties}>
          <span className={bancada.clip} aria-hidden="true" />
          <p className={bancada.cardHead}><span className={bancada.cardName}>{t.stage.bancada.ticketTitle}</span></p>
          <Plate aspect={data.board.aspect} slots={data.board.slots} pieces={data.pieces} placements={reveal.answerMap} className={bancada.cardPlate} />
        </li>
        {players.map((seat, i) => {
          const placed = reveal.placements[seat.seat as SeatIndex] ?? {};
          const ok = new Set(reveal.correctSlots[seat.seat as SeatIndex] ?? []);
          return (
            <li key={seat.seat} className={bancada.card} data-you={seat.seat === you.seat ? '' : undefined} style={{ '--k': i + 1 } as CSSProperties}>
              <span className={bancada.clip} aria-hidden="true" />
              <p className={bancada.cardHead}>
                <Marker seat={seat.seat} size={22} />
                <span className={bancada.cardName}>{seat.nickname}</span>
                <span className={bancada.cardCount}>{t.stage.bancada.count(ok.size, total)}</span>
              </p>
              <Plate
                aspect={data.board.aspect}
                slots={data.board.slots}
                pieces={data.pieces}
                placements={placed}
                slotState={(slotId) => (placed[slotId] ? (ok.has(slotId) ? 'right' : 'wrong') : undefined)}
                className={bancada.cardPlate}
              />
            </li>
          );
        })}
      </ol>
      {verdict && playing && (
        <RevealLine
          right={right.size === total}
          partial={right.size > 0 && right.size < total}
          title={you.committed || you.draft || Object.keys(shown).length ? t.bancada.result(right.size, total) : t.bancada.noPlate}
          detail={right.size === total ? t.bancada.perfect : right.size ? t.bancada.partial : Object.keys(shown).length ? t.bancada.wrongSlots : undefined}
          points={you.lastPoints}
          session={session} you={you} now={now}
        />
      )}
      {verdict && performance && <PhoneLine {...performance} />}
      <PhoneRail session={session} now={now} you={you.seat} />
    </main>
  );
}
