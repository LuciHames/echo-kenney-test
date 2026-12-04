import type { Action, Direction } from './animation';
import { LOOP_STEPS } from './config';
import type { Vec2 } from './movement';

/** Ce qui est enregistré à chaque pas : la position et le geste éventuel. */
export interface Sample extends Vec2 {
  action: Action;
  facing: Direction;
}

/**
 * Enregistre la boucle en cours, un échantillon par pas de simulation
 * (60 par seconde), depuis son premier instant et pendant LOOP_STEPS pas au plus.
 */
export class Recorder {
  private samples: Sample[] = [];

  record(sample: Sample): void {
    if (this.samples.length < LOOP_STEPS) this.samples.push({ ...sample });
  }

  get length(): number {
    return this.samples.length;
  }

  /** Copie de la boucle enregistrée, puis remise à zéro pour la suivante. */
  take(): Sample[] {
    const samples = this.samples;
    this.samples = [];
    return samples;
  }

  clear(): void {
    this.samples = [];
  }
}
