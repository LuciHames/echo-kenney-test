import Phaser from 'phaser';
import { Animator } from './animation';
import { FRAMES, TILE, TILE_SCALE } from './config';
import type { Vec2 } from './movement';
import { createWalkFrames, FEET_ORIGIN_Y } from './walkFrames';

const FEET_Y = TILE / 2; // les pieds sont au bas de la case du personnage
const SHADOW = { width: 42, height: 14, alpha: 0.45 };

/**
 * Affichage d'un personnage (joueur ou écho) : sprite + ombre au sol.
 * La position logique est fixée de l'extérieur à chaque pas de simulation ;
 * `step` mesure la vitesse réelle à partir du déplacement depuis le pas
 * précédent et met à jour l'animation. Joueur et écho utilisent donc
 * exactement le même calcul.
 */
export class Character {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Ellipse;
  readonly animator = new Animator();
  position: Vec2;
  private previous: Vec2;

  constructor(scene: Phaser.Scene, start: Vec2, monochrome = false) {
    this.position = { ...start };
    this.previous = { ...start };
    this.shadow = scene.add.ellipse(0, 0, SHADOW.width, SHADOW.height, 0x000000, SHADOW.alpha).setDepth(0);
    const texture = createWalkFrames(scene, FRAMES.hero, monochrome);
    this.sprite = scene.add.sprite(0, 0, texture, 0).setOrigin(0.5, FEET_ORIGIN_Y);
    this.draw();
  }

  step(dt: number): void {
    const velocity = {
      x: (this.position.x - this.previous.x) / dt,
      y: (this.position.y - this.previous.y) / dt,
    };
    this.previous = { ...this.position };
    this.animator.update(velocity, dt);
    this.draw();
  }

  /** Change la transparence du personnage et de son ombre ensemble. */
  setAlpha(alpha: number): this {
    this.sprite.setAlpha(alpha);
    this.shadow.setAlpha(alpha);
    return this;
  }

  destroy(): void {
    this.sprite.destroy();
    this.shadow.destroy();
  }

  private draw(): void {
    const { direction } = this.animator;
    const pose = this.animator.pose();
    const feet = { x: this.position.x, y: this.position.y + FEET_Y };

    // Le pack ne dessine les personnages que de face : gauche/droite par miroir,
    // haut/bas gardent le dernier côté regardé.
    if (direction === 'left') this.sprite.setFlipX(true);
    if (direction === 'right') this.sprite.setFlipX(false);
    this.sprite
      .setFrame(pose.frame)
      .setPosition(feet.x, feet.y - pose.lift)
      .setScale(TILE_SCALE * pose.scaleX, TILE_SCALE * pose.scaleY)
      .setAngle(pose.angle)
      .setDepth(this.position.y);

    // L'ombre reste au sol et rétrécit un peu quand le corps se relève.
    const shrink = 1 - pose.lift / 25;
    this.shadow.setPosition(feet.x, feet.y + 1).setScale(shrink);
  }
}
