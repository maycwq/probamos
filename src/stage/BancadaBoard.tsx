import { Marker } from '../art/Marker.tsx';
import { Ramiro } from '../art/Ramiro.tsx';
import type { BancadaPublic, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import { Plate } from '../ui/Plate.tsx';
import styles from './BancadaBoard.module.css';

export function BancadaBoard({ session }: { session: SessionView }) {
  const data = session.challenge!.data as BancadaPublic;
  const reference = data.reveal?.answerMap ?? data.reference ?? {};
  const slots = data.board.slots.length;
  const spare = data.pieces.length - slots;

  if (session.phase === 'reveal' && data.reveal) {
    const reveal = data.reveal;
    return (
      <div className={styles.reveal}>
        <div className={styles.referenceSmall}>
          <p className={styles.caption}>composição certa</p>
          <Plate aspect={data.board.aspect} slots={data.board.slots} pieces={data.pieces} placements={reference} />
        </div>
        <ol className={styles.results}>
          {session.seats.filter((s) => s.inPlay).map((seat) => {
            const placed = reveal.placements[seat.seat as SeatIndex] ?? {};
            const right = new Set(reveal.correctSlots[seat.seat as SeatIndex] ?? []);
            return (
              <li key={seat.seat} className={styles.result}>
                <Plate
                  aspect={data.board.aspect}
                  slots={data.board.slots}
                  pieces={data.pieces}
                  placements={placed}
                  slotState={(slotId) => (placed[slotId] ? (right.has(slotId) ? 'right' : 'wrong') : undefined)}
                  className={styles.mini}
                />
                <div className={styles.who}>
                  <Marker seat={seat.seat} size="100%" />
                  <span className={styles.name}>{seat.nickname}</span>
                  <span className={styles.count}>
                    {right.size} de {slots}
                    <small> no lugar certo</small>
                  </span>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  return (
    <div className={styles.assembly}>
      <Plate aspect={data.board.aspect} slots={data.board.slots} pieces={data.pieces} placements={reference} className={styles.reference} />
      <div className={styles.side}>
        <p className={styles.sideTitle}>
          {slots} lugares, {data.pieces.length} doces.
        </p>
        <p className={styles.sideText}>
          {spare === 1 ? 'Um doce sobra.' : spare > 1 ? `${spare} doces sobram.` : ''} Cada doce no lugar certo vale um ponto.
        </p>
      </div>
      {/* Ramiro presents the composition from beside it; he never stands over a slot. */}
      <Ramiro act="explain" className={styles.host} />
    </div>
  );
}
