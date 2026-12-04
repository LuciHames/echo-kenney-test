import { ECHO_DURATION, ECHO_SAMPLE_RATE } from './config';
import type { Vec2 } from './movement';

/**
 * Garde les ECHO_DURATION dernières secondes de positions,
 * échantillonnées à ECHO_SAMPLE_RATE par seconde (tampon circulaire).
 */
export class Recorder {
  private readonly capacity = ECHO_DURATION * ECHO_SAMPLE_RATE;
  private readonly samples: Vec2[] = [];
  private next = 0;
  private accumulator = 0;

  /** Avance le temps de `dt` et enregistre autant d'échantillons que nécessaire. */
  update(dt: number, position: Vec2): void {
    this.accumulator += dt;
    const period = 1 / ECHO_SAMPLE_RATE;
    while (this.accumulator >= period) {
      this.accumulator -= period;
      this.push({ ...position });
    }
  }

  /** Copie des positions enregistrées, de la plus ancienne à la plus récente. */
  snapshot(): Vec2[] {
    if (this.samples.length < this.capacity) return this.samples.slice();
    return [...this.samples.slice(this.next), ...this.samples.slice(0, this.next)];
  }

  private push(sample: Vec2): void {
    if (this.samples.length < this.capacity) this.samples.push(sample);
    else this.samples[this.next] = sample;
    this.next = (this.next + 1) % this.capacity;
  }
}
