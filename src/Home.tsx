import { Wordmark } from './art/Wordmark.tsx';
import { Bubble } from './ui/Speech.tsx';
import { Ramiro } from './art/Ramiro.tsx';
import { useRamiroPresence } from './ui/useRamiroPresence.ts';
import styles from './Home.module.css';

export function Home() {
  // The home is written in Portuguese. Unlike a room, it has no language selector.
  const { performance, onExplore } = useRamiroPresence({ place: 'home', lang: 'pt' });
  return (
    <main className={styles.home}>
      <div className={styles.hero}>
        <Wordmark className={styles.mark} />
        <h1>jogos, sabores e descobertas em espanhol.</h1>
        <p>de 2 a 3 pessoas, cada uma no seu celular. crie uma sala, chame quem você quiser e joguem juntos, perto ou longe.</p>
      </div>
      <aside className={styles.host} aria-label="ramiro, anfitrião da confeitaria">
        <Ramiro act={performance?.act ?? 'welcome'} className={styles.hostRamiro} />
        <Bubble eventId={performance?.id} line={performance?.line ?? ''} intensity={1} className={styles.hostBubble} tail="down-left" delay={500} />
      </aside>
      <nav className={styles.links} aria-label="acessos ao jogo">
        <a href="/play?nova" onMouseEnter={() => onExplore('create')} onFocus={() => onExplore('create')}>
          <img className={styles.device} src="/art/access/criar-sala.svg" alt="" width="240" height="200" />
          <span><strong>criar uma sala</strong>comece no seu celular e convide até duas pessoas.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
        <a href="/play" onMouseEnter={() => onExplore('code')} onFocus={() => onExplore('code')}>
          <img className={styles.device} src="/art/access/codigo.svg" alt="" width="240" height="200" />
          <span><strong>entrar com um código</strong>recebeu um link ou um código? é por aqui.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
        <a href="/stage" onMouseEnter={() => onExplore('stage')} onFocus={() => onExplore('stage')}>
          <img className={styles.device} src="/art/access/tela-grande.svg" alt="" width="240" height="200" />
          <span><strong>tela grande</strong>opcional: a mesma partida numa TV ou notebook, com toda a cena.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
      </nav>
    </main>
  );
}
