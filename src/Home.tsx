import { Wordmark } from './art/Wordmark.tsx';
import styles from './Home.module.css';

export function Home() {
  return (
    <main className={styles.home}>
      <div className={styles.hero}>
        <Wordmark className={styles.mark} />
        <h1>jogos, sabores e descobertas em espanhol.</h1>
        <p>de 2 a 3 pessoas, cada uma no seu celular. crie uma sala, chame quem você quiser e joguem juntos, perto ou longe.</p>
      </div>
      <nav className={styles.links} aria-label="acessos ao jogo">
        <a href="/play?nova">
          <img className={styles.device} src="/art/access/criar-sala.svg" alt="" width="240" height="200" />
          <span><strong>criar uma sala</strong>comece no seu celular e convide até duas pessoas.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
        <a href="/play">
          <img className={styles.device} src="/art/access/codigo.svg" alt="" width="240" height="200" />
          <span><strong>entrar com um código</strong>recebeu um link ou um código? é por aqui.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
        <a href="/stage">
          <img className={styles.device} src="/art/access/tela-grande.svg" alt="" width="240" height="200" />
          <span><strong>tela grande</strong>opcional: a mesma partida numa TV ou notebook, com toda a cena.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
      </nav>
    </main>
  );
}
