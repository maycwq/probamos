import { Wordmark } from './art/Wordmark.tsx';
import styles from './Home.module.css';

// Visitors arrive through the QR on /play. This page is for whoever sets up the stand.
export function Home() {
  return (
    <main className={styles.home}>
      <Wordmark className={styles.mark} />
      <p className={styles.lead}>Experiência de jogos da barraca. Visitantes entram pelo QR do palco.</p>
      <nav className={styles.links} aria-label="superfícies">
        <a href="/stage">palco · notebook</a>
        <a href="/ops">equipe</a>
        <a href="/play">entrar com um código</a>
      </nav>
    </main>
  );
}
