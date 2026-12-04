import Phaser from 'phaser';
import { Character } from './Character';
import { ECHO_ALPHA, ECHO_TINT } from './config';
import type { Vec2 } from './movement';

/**
 * Rejoue une trajectoire enregistrée, une position par pas de simulation,
 * en cyan semi-transparent.
 */
export class Echo {
  readonly character: Character;
  private index = 0;

  constructor(scene: Phaser.Scene, private readonly samples: Vec2[]) {
    this.character = new Character(scene, samples[0], true);
    this.character.sprite.setTint(ECHO_TINT).setAlpha(ECHO_ALPHA);
  }

  get finished(): boolean {
    return this.index >= this.samples.length - 1;
  }

  step(dt: number): void {
    this.index = Math.min(this.index + 1, this.samples.length - 1);
    this.character.position = this.samples[this.index];
    this.character.step(dt);
  }

  destroy(): void {
    this.character.sprite.destroy();
  }
}
