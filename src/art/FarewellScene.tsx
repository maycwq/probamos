import { Ramiro } from './Ramiro.tsx';
import styles from './FarewellPoster.module.css';

// The illustrated bakery has its own architecture. Ramiro performs in front of it.
export function FarewellScene() {
  return (
    <>
      <img className={styles.scene} src="/art/scene/confeitaria.svg" width={1672} height={941} alt="" draggable={false} />
      <Ramiro act="approve" className={styles.ramiro} />
    </>
  );
}
