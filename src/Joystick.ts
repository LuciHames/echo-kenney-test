import Phaser from 'phaser';
import type { Vec2 } from './movement';

const RADIUS = 56;
const DEAD_ZONE = 0.15;

/**
 * Joystick tactile : on pose le doigt dans la moitié gauche de l'écran,
 * la base se place sous le doigt, le bouton suit le glissement.
 * `value` est un vecteur de longueur ≤ 1.
 */
export class Joystick {
  value: Vec2 = { x: 0, y: 0 };
  private readonly base: Phaser.GameObjects.Arc;
  private readonly thumb: Phaser.GameObjects.Arc;
  private readonly rest: Vec2;
  private pointerId: number | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    const { height } = scene.scale;
    this.rest = { x: RADIUS + 24, y: height - RADIUS - 24 };
    this.base = scene.add.circle(this.rest.x, this.rest.y, RADIUS, 0xffffff, 0.12).setStrokeStyle(2, 0xffffff, 0.35);
    this.thumb = scene.add.circle(this.rest.x, this.rest.y, RADIUS * 0.45, 0xffffff, 0.35);
    for (const o of [this.base, this.thumb]) o.setScrollFactor(0).setDepth(10_000);

    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
  }

  private onDown(pointer: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]): void {
    if (this.pointerId !== null || over.length > 0) return; // ignore les boutons
    if (pointer.x > this.scene.scale.width / 2) return;
    this.pointerId = pointer.id;
    this.base.setPosition(pointer.x, pointer.y);
    this.onMove(pointer);
  }

  private onMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.pointerId) return;
    let dx = (pointer.x - this.base.x) / RADIUS;
    let dy = (pointer.y - this.base.y) / RADIUS;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    this.thumb.setPosition(this.base.x + dx * RADIUS, this.base.y + dy * RADIUS);
    this.value = len < DEAD_ZONE ? { x: 0, y: 0 } : { x: dx, y: dy };
  }

  private onUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.pointerId) return;
    this.pointerId = null;
    this.value = { x: 0, y: 0 };
    this.base.setPosition(this.rest.x, this.rest.y);
    this.thumb.setPosition(this.rest.x, this.rest.y);
  }
}
