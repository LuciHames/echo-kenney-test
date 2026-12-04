import Phaser from 'phaser';
import { Animator } from './animation';
import { FRAMES, SHEET_KEY, TILE_SCALE } from './config';
import type { Vec2 } from './movement';

const STEP_RATE = 2.5; // pas par seconde pendant la marche
const BOB_HEIGHT = 3; // unités

/**
 * Affichage d'un personnage (joueur ou écho).
 * La position logique est fixée de l'extérieur ; `refresh` mesure la vitesse
 * réelle à partir du déplacement depuis l'image précédente et met à jour
 * l'animation. Joueur et écho utilisent donc exactement le même calcul.
 */
export class Character {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly animator = new Animator();
  position: Vec2;
  private previous: Vec2;
  private walkTime = 0;

  constructor(scene: Phaser.Scene, start: Vec2) {
    this.position = { ...start };
    this.previous = { ...start };
    this.sprite = scene.add.sprite(start.x, start.y, SHEET_KEY, FRAMES.hero).setScale(TILE_SCALE);
  }

  refresh(dt: number): void {
    if (dt <= 0) return;
    const velocity = {
      x: (this.position.x - this.previous.x) / dt,
      y: (this.position.y - this.previous.y) / dt,
    };
    this.previous = { ...this.position };
    this.animator.update(velocity);
    this.draw(dt);
  }

  private draw(dt: number): void {
    const { state, direction } = this.animator;
    // Le pack n'a qu'une image par personnage, tournée vers la droite :
    // la marche est un petit sautillement, la direction gauche/droite un miroir
    // (haut/bas gardent le dernier côté regardé).
    this.walkTime = state === 'walk' ? this.walkTime + dt : 0;
    const bob = -Math.abs(Math.sin(this.walkTime * Math.PI * STEP_RATE)) * BOB_HEIGHT;
    if (direction === 'left') this.sprite.setFlipX(true);
    if (direction === 'right') this.sprite.setFlipX(false);
    this.sprite.setPosition(this.position.x, this.position.y + bob);
    this.sprite.setDepth(this.position.y);
  }
}
