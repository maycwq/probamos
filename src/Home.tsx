import { useRef } from 'react';
import { RamiroRig } from './art/ramiro/RamiroRig.tsx';
import { Wordmark } from './art/Wordmark.tsx';
import type { Topic } from './i18n/ramiro-mind.ts';
import { Bubble } from './ui/Speech.tsx';
import { useRamiroTalk } from './ui/useRamiroTalk.ts';
import styles from './Home.module.css';

export function Home() {
  // The Ramiro of the drawing talks: he is the welcome pose, set where the poster had him and alive,
  // his bubble anchored to the scene; there is no second figure.
  const talk = useRamiroTalk({ pace: 'home', pool: 'home', surface: 'home', lang: 'pt', scene: 'home' });
  const dwell = useRef(0);
  // A card someone lingers on (not one they pass over) can make him think of something.
  const linger = (topic: Topic) => ({
    onPointerEnter: (e: React.PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      window.clearTimeout(dwell.current);
      dwell.current = window.setTimeout(() => talk.say(topic), 400);
    },
    onPointerLeave: () => window.clearTimeout(dwell.current),
    onFocus: () => talk.say(topic),
  });
  const line = talk.performance;
  return (
    <main className={styles.home}>
      <div className={styles.hero}>
        <Wordmark className={styles.mark} />
        <h1>jogos, sabores e descobertas em espanhol.</h1>
        <p>de 2 a 3 pessoas, cada uma no seu celular. crie uma sala, chame quem você quiser e joguem juntos, perto ou longe.</p>
      </div>
      <div className={styles.art} aria-hidden="true">
        <RamiroRig act="welcome" temper="calm" look={1} talk={line?.line ? { line: line.line, delay: 120 } : null} className={styles.ramiro} />
        <div className={styles.counter} />
        <Bubble intensity={1} eventId={line?.id} line={line?.line ?? ''} leaving={talk.leaving} tail="down-right" className={styles.bubble} delay={80} />
      </div>
      <nav className={styles.links} aria-label="acessos ao jogo">
        <a href="/play?nova" {...linger('create')}>
          <img className={styles.device} src="/art/access/criar-sala.svg" alt="" width="240" height="200" />
          <span><strong>criar uma sala</strong>comece no seu celular e convide até duas pessoas.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
        <a href="/play" {...linger('join')}>
          <img className={styles.device} src="/art/access/codigo.svg" alt="" width="240" height="200" />
          <span><strong>entrar com um código</strong>recebeu um link ou um código? é por aqui.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
        <a href="/stage" {...linger('stage')}>
          <img className={styles.device} src="/art/access/tela-grande.svg" alt="" width="240" height="200" />
          <span><strong>tela grande</strong>opcional: a mesma partida numa TV ou notebook, com toda a cena.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
      </nav>
    </main>
  );
}
