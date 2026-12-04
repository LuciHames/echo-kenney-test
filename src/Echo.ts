import Phaser from 'phaser';
import { Character } from './Character';
import { ECHO_ALPHA, ECHO_TINT } from './config';
import type { Sample } from './Recorder';

/**
 * Rejoue une boucle enregistrée depuis son premier instant, un échantillon par pas
 * (position + geste), en cyan semi-transparent. Après le dernier échantillon,
 * l'écho reste immobile là où il s'est arrêté (et continue de peser sur une plaque).
 * Il n'a pas de collision : il repasse où il est passé, même si le monde a changé.
 */
export class Echo {
  readonly character: Character;
  private tick = 0;

  constructor(scene: Phaser.Scene, private readonly samples: Sample[]) {
    this.character = new Character(scene, samples[0], true);
    this.character.setAlpha(ECHO_ALPHA).sprite.setTint(ECHO_TINT);
  }

  /** Avance d'un pas ; `tick` est le numéro du pas dans la boucle en cours. */
  step(dt: number, tick: number): void {
    this.tick = Math.min(tick, this.samples.length - 1);
    const sample = this.samples[this.tick];
    const ended = tick >= this.samples.length - 1;
    this.character.position = { x: sample.x, y: sample.y };
    this.character.step(dt, ended ? 'none' : sample.action, sample.facing);
  }

  destroy(): void {
    this.character.destroy();
  }
}
