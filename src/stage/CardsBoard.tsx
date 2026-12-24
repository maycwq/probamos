import { CardIllustration } from '../art/CardIllustration.tsx';
import { useLang, useT } from '../i18n/lang.tsx';
import { ramiroScene } from '../i18n/ramiro.ts';
import { Bubble } from '../ui/Speech.tsx';
import type { CSSProperties } from 'react';
import { Marker } from '../art/Marker.tsx';
import { framing, RAMIRO, type RamiroAct } from '../art/Ramiro.tsx';
import type { Beat } from '../art/ramiro/actor.ts';
import { RamiroRig } from '../art/ramiro/RamiroRig.tsx';
import { CabinetFront, Jar, Plant, WallShelf } from '../art/scene/parts.tsx';
import { ArchedWindow, Bowl, CardPile, Contact, TilePattern, UtensilPot } from '../art/scene/room.tsx';
import type { CardsPublic, SessionView } from '../shared/protocol.ts';
import type { SeatIndex } from '../shared/seats.ts';
import styles from './CardsBoard.module.css';

// The room is one drawing (1600 × 630, anchored bottom-centre like every stage
// scene, so one unit is var(--u) / 16): a butter wall with tiles, a window, a
// counter. The card itself stays HTML so it can turn; it stands on a wooden
// easel whose front lip is drawn in a second layer in front of it.

const W = 1600;
const H = 630;
const BACK = 496;
const FRONT = 548;
const SLAB = 22;

/** Behind the counter the bust may lean in (the counter hides its cut); whoever stands is cut by it too. */
const placeHost = (act: RamiroAct) => {
  const height = framing(act) === 'bust' ? 452 : 640;
  const width = (RAMIRO[act].w / RAMIRO[act].h) * height;
  return { x: 330 - width / 2, y: framing(act) === 'bust' ? 96 : 128, width, height };
};

/** Each outcome of the table has its own body: the room reads it before the words. */
const REACTION: Record<'all' | 'some' | 'none', { acts: RamiroAct[]; beat: Beat }> = {
  all: { acts: ['reveal', 'victory'], beat: 'celebrate' },
  some: { acts: ['approve', 'idea', 'surprise'], beat: 'hop' },
  none: { acts: ['encourage', 'explain'], beat: 'nod' },
};

function Room({ outcome, round, line }: { outcome?: keyof typeof REACTION; round: number; line?: string }) {
  const reaction = outcome ? REACTION[outcome] : undefined;
  const host = reaction && { act: reaction.acts[(round - 1) % reaction.acts.length]!, beat: reaction.beat };
  return (
    <svg className={styles.room} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <defs>
        <TilePattern id="cards-tiles" tile="var(--scene-butter-light)" grout="var(--scene-butter-shade)" light="var(--cream)" />
      </defs>
      <g data-layer="room / wall">
        <rect x="-100%" y={-400} width="300%" height={H + 400} fill="var(--butter)" />
        <rect data-layer="room / tiles" x="-100%" y={300} width="300%" height={BACK - 300} fill="url(#cards-tiles)" />
        <rect x="-100%" y={292} width="300%" height={12} rx={4} fill="var(--scene-butter-deep)" />
      </g>
      <g data-layer="room / window and shelf">
        <ArchedWindow x={190} y={34} width={230} height={330} wallShade="var(--scene-butter-shade)" />
        <WallShelf x={1190} y={420} width={300} />
        <rect x={1190} y={440} width={300} height={10} fill="var(--scene-butter-shade)" />
        <Contact cx={1246} cy={420} rx={30} ry={4} fill="var(--scene-wood-3)" />
        <Jar x={1240} bottom={420} width={48} height={60} />
        <Contact cx={1312} cy={420} rx={22} ry={4} fill="var(--scene-wood-3)" />
        <Jar x={1308} bottom={420} width={34} height={42} />
        <Plant x={1420} bottom={420} scale={0.7} />
      </g>
      {/* While they guess he leans on his counter and watches the room with them: he knows, and he will
          not tell. When the card turns he reacts to the table. */}
      <g data-layer="ramiro">
        <RamiroRig act={host?.act ?? 'suspense'} temper={host ? 'lively' : 'watch'} look={host ? 1 : 0.4} talk={line ? { line, delay: 620 } : null} cue={host ? { beat: host.beat, key: host.act, delay: 420 } : null} place={placeHost} />
      </g>
      <g data-layer="counter">
        <defs>
          <pattern id="cards-cupboards" x={-400} y={FRONT + SLAB} width={W + 800} height={H - FRONT - SLAB + 40} patternUnits="userSpaceOnUse" viewBox={`0 0 ${W + 800} ${H - FRONT - SLAB + 40}`}>
            <CabinetFront x={0} y={0} width={W + 800} height={H - FRONT - SLAB + 40} doors={10} tone="plum" />
          </pattern>
        </defs>
        <rect x="-100%" y={FRONT + SLAB} width="300%" height={H - FRONT - SLAB + 40} fill="url(#cards-cupboards)" />
        <rect x="-100%" y={FRONT + SLAB} width="300%" height={12} fill="var(--scene-plum-3)" />
        <rect data-layer="counter / top" x="-100%" y={BACK} width="300%" height={FRONT - BACK} fill="var(--scene-cream-2)" />
        <rect data-layer="counter / back edge" x="-100%" y={BACK} width="300%" height={8} fill="var(--scene-cream-3)" />
        <rect data-layer="counter / slab" x="-100%" y={FRONT} width="300%" height={SLAB} fill="var(--scene-cream-3)" />
        <rect x="-100%" y={FRONT} width="300%" height={5} fill="var(--scene-cream-1)" />
      </g>
      <g data-layer="counter / props">
        <Contact cx={150} cy={534} rx={44} ry={7} />
        <UtensilPot x={140} bottom={534} scale={0.78} />
        <Contact cx={530} cy={538} rx={70} ry={8} />
        <Bowl cx={522} bottom={538} width={150} />
        <Contact cx={1180} cy={536} rx={90} ry={7} />
        <CardPile cx={1172} bottom={536} width={150} />
      </g>
      <g data-layer="easel / back">
        <Contact cx={812} cy={532} rx={236} ry={9} />
        <rect x={600} y={500} width={420} height={14} rx={6} fill="var(--scene-wood-3)" />
      </g>
    </svg>
  );
}

/** The easel's front lip: the only part of the room drawn in front of the card. */
function EaselLip() {
  return (
    <svg className={styles.lip} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true" focusable="false">
      <rect x={584} y={510} width={432} height={24} rx={8} fill="var(--scene-wood-2)" />
      <rect x={584} y={510} width={432} height={8} rx={4} fill="var(--scene-wood-1)" />
      <rect x={596} y={528} width={408} height={6} rx={3} fill="var(--scene-wood-3)" />
    </svg>
  );
}

/**
 * A two-sided card: the word first, the discovery after. The back exists only
 * once the server closes the guesses, so the flip can never show it early.
 */
export function CardsBoard({ session, now }: { session: SessionView; now: number }) {
  const data = session.challenge!.data as CardsPublic;
  const t = useT();
  const lang = useLang();
  const reveal = data.reveal;
  const flipped = !!reveal;
  const settled = !!reveal && now >= reveal.flipEndsAt;
  const right = reveal ? (Object.entries(reveal.accepted).filter(([, ok]) => ok).map(([seat]) => Number(seat) as SeatIndex)) : [];
  const anyRight = right.length > 0;
  const performance = ramiroScene(lang, session, 'reveal', undefined, now);

  return (
    <div className={styles.table} data-settled={settled ? '' : undefined}>
      {/* Ramiro reacts from behind the counter: the counter is drawn after him and hides his legs. */}
      <Room round={session.challenge!.number} outcome={!settled ? undefined : !anyRight ? 'none' : right.length === session.seats.filter((s) => s.inPlay).length ? 'all' : 'some'} line={performance?.line} />
      <div className={styles.cardShadow} aria-hidden="true" />

      <div
        className={styles.card}
        style={{ '--letters': data.card.lemmaEs.length, '--flip': `${session.timings.cardsFlip}ms` } as CSSProperties}
        data-flipped={flipped ? '' : undefined}
        data-settled={settled ? '' : undefined}
      >
        <div className={`${styles.face} ${styles.front}`} aria-hidden={flipped}>
          {/* The question is the brand's own: the verb stands between its two marks. */}
          <span className={styles.open} aria-hidden="true">¿</span>
          <span className={styles.verb} lang="es">{data.card.lemmaEs}</span>
          <span className={styles.shut} aria-hidden="true">?</span>
          <span className={styles.hint}>{t.stage.cards.hint}</span>
        </div>
        <div className={`${styles.face} ${styles.back}`} aria-hidden={!settled}>
          {reveal && (
            <>
              <CardIllustration illustration={reveal.illustration} className={styles.illustration} />
              <span className={styles.lemma} lang="es">{data.card.lemmaEs}</span>
              <span className={styles.meaning} lang="pt-BR">{reveal.canonicalPt}</span>
            </>
          )}
        </div>
      </div>
      <EaselLip />
      {performance && <Bubble intensity={performance?.intensity} eventId={performance?.id} line={performance.line} tail="down-left" className={styles.bubble} delay={500} />}

      <div className={styles.who} aria-live="polite">
        {settled &&
          (anyRight ? (
            <>
              <span className={styles.whoLabel}>{t.stage.cards.found}</span>
              <span className={styles.markers}>
                {right.map((seat) => (
                  <Marker key={seat} seat={seat} size="100%" />
                ))}
              </span>
            </>
          ) : (
            <span className={styles.whoLabel}>{t.stage.cards.nobody}</span>
          ))}
      </div>
    </div>
  );
}
