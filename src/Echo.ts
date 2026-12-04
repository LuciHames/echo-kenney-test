import Phaser from 'phaser';
import { Character } from './Character';
import { ECHO_ALPHA, ECHO_TINT } from './config';
import type { Sample } from './Recorder';

/**
 * Rejoue un enregistrement, un échantillon par pas de simulation
 * (position + geste), en cyan semi-transparent.
 */
export class Echo {
  readonly character: Character;
  private index = 0;

  constructor(scene: Phaser.Scene, private readonly samples: Sample[]) {
    this.character = new Character(scene, samples[0], true);
    this.character.setAlpha(ECHO_ALPHA).sprite.setTint(ECHO_TINT);
  }

  get finished(): boolean {
    return this.index >= this.samples.length - 1;
  }

  step(dt: number): void {
    this.index = Math.min(this.index + 1, this.samples.length - 1);
    const { x, y, action, facing } = this.samples[this.index];
    this.character.position = { x, y };
    this.character.step(dt, action, facing);
  }

  destroy(): void {
    this.character.destroy();
  }
}
