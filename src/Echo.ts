import Phaser from 'phaser';
import { Character } from './Character';
import { ECHO_ALPHA, ECHO_SAMPLE_RATE, ECHO_TINT } from './config';
import type { Vec2 } from './movement';

/** Rejoue une trajectoire enregistrée, en cyan semi-transparent. */
export class Echo {
  readonly character: Character;
  private time = 0;

  constructor(scene: Phaser.Scene, private readonly samples: Vec2[]) {
    this.character = new Character(scene, samples[0]);
    this.character.sprite.setTint(ECHO_TINT).setAlpha(ECHO_ALPHA);
  }

  get finished(): boolean {
    return this.time * ECHO_SAMPLE_RATE >= this.samples.length - 1;
  }

  update(dt: number): void {
    this.time += dt;
    this.character.position = this.sample(this.time * ECHO_SAMPLE_RATE);
    this.character.refresh(dt);
  }

  destroy(): void {
    this.character.sprite.destroy();
  }

  /** Position interpolée entre deux échantillons (index fractionnaire). */
  private sample(index: number): Vec2 {
    const last = this.samples.length - 1;
    const i = Math.min(Math.floor(index), last);
    const a = this.samples[i];
    const b = this.samples[Math.min(i + 1, last)];
    const t = Math.min(index - i, 1);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
  }
}
