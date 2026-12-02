import { randomInt } from 'node:crypto';
import { CARDS_DEFAULT_COUNT } from '../../src/shared/rules.ts';

/** A station remembers only the last standard hand actually dealt. Each
 * session owns its private permutation and cursor until that match ends. */
export class CardDealer {
  private recent: string[] = [];
  private index: (limit: number) => number;

  constructor(index: (limit: number) => number = randomInt) {
    this.index = index;
  }

  deal(eligible: string[]): () => string | undefined {
    const shuffled = [...eligible];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = this.index(i + 1);
      [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    const recent = new Set(this.recent);
    // A stable partition preserves the uniform order within each group.
    const order = [...shuffled.filter(id => !recent.has(id)), ...shuffled.filter(id => recent.has(id))];
    let next = 0;
    return () => {
      const id = order[next++];
      if (id !== undefined) {
        this.recent.push(id);
        if (this.recent.length > CARDS_DEFAULT_COUNT) this.recent.shift();
      }
      return id;
    };
  }
}
