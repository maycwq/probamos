import type { ReactNode } from 'react';
import { Ramiro } from './Ramiro.tsx';
import styles from './FarewellPoster.module.css';

// The illustrated bakery has its own architecture. Ramiro performs in front of it:
// the light drawing by default, or the stage's rigged Ramiro when one is given.
export function FarewellScene({ ramiro }: { ramiro?: ReactNode }) {
  return (
    <>
      <img className={styles.scene} src="/art/scene/confeitaria.svg" width={1672} height={941} alt="" draggable={false} />
      {ramiro ?? <Ramiro act="approve" className={styles.ramiro} />}
    </>
  );
}
