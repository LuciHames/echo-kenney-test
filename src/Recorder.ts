import type { Action, Direction } from './animation';
import { ECHO_DURATION, ECHO_SAMPLE_RATE } from './config';
import type { Vec2 } from './movement';

/** Ce qui est enregistré à chaque pas : la position et le geste éventuel. */
export interface Sample extends Vec2 {
  action: Action;
  facing: Direction;
}

/**
 * Garde les ECHO_DURATION dernières secondes d'échantillons
 * (un par pas de simulation, soit ECHO_SAMPLE_RATE par seconde) dans un tampon circulaire.
 */
export class Recorder {
  private readonly capacity = ECHO_DURATION * ECHO_SAMPLE_RATE;
  private readonly samples: Sample[] = [];
  private next = 0;

  record(sample: Sample): void {
    const copy = { ...sample };
    if (this.samples.length < this.capacity) this.samples.push(copy);
    else this.samples[this.next] = copy;
    this.next = (this.next + 1) % this.capacity;
  }

  /** Copie des échantillons, du plus ancien au plus récent. */
  snapshot(): Sample[] {
    if (this.samples.length < this.capacity) return this.samples.slice();
    return [...this.samples.slice(this.next), ...this.samples.slice(0, this.next)];
  }
}
