import Phaser from 'phaser';
import { Animator } from './animation';
import { FRAMES, STRIDE, TILE_SCALE } from './config';
import type { Vec2 } from './movement';
import { createWalkFrames, WALK_CYCLE } from './walkFrames';

/**
 * Affichage d'un personnage (joueur ou écho).
 * La position logique est fixée de l'extérieur à chaque pas de simulation ;
 * `step` mesure la vitesse réelle à partir du déplacement depuis le pas
 * précédent et met à jour l'animation. Joueur et écho utilisent donc
 * exactement le même calcul.
 */
export class Character {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly animator = new Animator();
  position: Vec2;
  private previous: Vec2;
  private distance = 0; // parcourue depuis le début de la marche

  constructor(scene: Phaser.Scene, start: Vec2, monochrome = false) {
    this.position = { ...start };
    this.previous = { ...start };
    const texture = createWalkFrames(scene, FRAMES.hero, monochrome);
    this.sprite = scene.add.sprite(start.x, start.y, texture, 0).setScale(TILE_SCALE);
  }

  step(dt: number): void {
    const velocity = {
      x: (this.position.x - this.previous.x) / dt,
      y: (this.position.y - this.previous.y) / dt,
    };
    this.previous = { ...this.position };
    this.animator.update(velocity);

    // La cadence des pas suit la distance parcourue : pas de glissade à vitesse réduite.
    const walking = this.animator.state === 'walk';
    this.distance = walking ? this.distance + Math.hypot(velocity.x, velocity.y) * dt : 0;
    this.draw();
  }

  private draw(): void {
    const { state, direction } = this.animator;
    const index = state === 'walk' ? Math.floor(this.distance / STRIDE) % WALK_CYCLE.length : 0;
    this.sprite.setFrame(WALK_CYCLE[index]);
    // Le pack ne dessine les personnages que de face : gauche/droite par miroir,
    // haut/bas gardent le dernier côté regardé.
    if (direction === 'left') this.sprite.setFlipX(true);
    if (direction === 'right') this.sprite.setFlipX(false);
    this.sprite.setPosition(this.position.x, this.position.y).setDepth(this.position.y);
  }
}
