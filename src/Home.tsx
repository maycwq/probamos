import { Wordmark } from './art/Wordmark.tsx';
import styles from './Home.module.css';

export function Home() {
  return (
    <main className={styles.home}>
      <div className={styles.hero}>
        <Wordmark className={styles.mark} />
        <h1>jogos, sabores e descobertas em espanhol.</h1>
        <p>uma experiência interativa de feira cultural para jogar em grupo, aprender e se divertir.</p>
      </div>
      <nav className={styles.links} aria-label="acessos ao jogo">
        <a href="/stage">
          <img className={styles.device} src="/art/access/notebook.svg" alt="" width="218" height="182" />
          <span><strong>palco · notebook</strong>abrir a tela do evento para receber os participantes.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
        <a href="/play">
          <img className={styles.device} src="/art/access/celular.svg" alt="" width="119" height="198" />
          <span><strong>entrar com um código</strong>participar do jogo com o seu celular.</span>
          <img className={styles.arrow} src="/art/access/arrow.svg" alt="" width="36" height="36" />
        </a>
      </nav>
    </main>
  );
}
