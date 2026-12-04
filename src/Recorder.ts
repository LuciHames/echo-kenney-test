import { ECHO_DURATION, ECHO_SAMPLE_RATE } from './config';
import type { Vec2 } from './movement';

/**
 * Garde les ECHO_DURATION dernières secondes de positions
 * (une par pas de simulation, soit ECHO_SAMPLE_RATE par seconde) dans un tampon circulaire.
 */
export class Recorder {
  private readonly capacity = ECHO_DURATION * ECHO_SAMPLE_RATE;
  private readonly samples: Vec2[] = [];
  private next = 0;

  record(position: Vec2): void {
    const sample = { ...position };
    if (this.samples.length < this.capacity) this.samples.push(sample);
    else this.samples[this.next] = sample;
    this.next = (this.next + 1) % this.capacity;
  }

  /** Copie des positions enregistrées, de la plus ancienne à la plus récente. */
  snapshot(): Vec2[] {
    if (this.samples.length < this.capacity) return this.samples.slice();
    return [...this.samples.slice(this.next), ...this.samples.slice(0, this.next)];
  }
}
