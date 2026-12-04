import Phaser from 'phaser';
import type { Vec2 } from './movement';

const DEAD_ZONE = 0.15;

/**
 * Joystick tactile : on pose le doigt dans la moitié gauche de l'écran,
 * la base se place sous le doigt, le bouton suit le glissement.
 * `value` est un vecteur de longueur ≤ 1. Coordonnées écran (hors caméra).
 */
export class Joystick {
  static readonly RADIUS = 56;
  value: Vec2 = { x: 0, y: 0 };
  private readonly base: Phaser.GameObjects.Arc;
  private readonly thumb: Phaser.GameObjects.Arc;
  private rest: Vec2 = { x: 0, y: 0 };
  private pointerId: number | null = null;

  constructor(private readonly scene: Phaser.Scene) {
    const r = Joystick.RADIUS;
    this.base = scene.add.circle(0, 0, r, 0xffffff, 0.12).setStrokeStyle(2, 0xffffff, 0.35);
    this.thumb = scene.add.circle(0, 0, r * 0.45, 0xffffff, 0.35);
    for (const o of [this.base, this.thumb]) o.setScrollFactor(0).setDepth(10_000);

    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
  }

  /** Position de repos (centre du joystick quand on ne le touche pas). */
  setRest(rest: Vec2): void {
    this.rest = rest;
    if (this.pointerId === null) this.recenter();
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
    const r = Joystick.RADIUS;
    let dx = (pointer.x - this.base.x) / r;
    let dy = (pointer.y - this.base.y) / r;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    this.thumb.setPosition(this.base.x + dx * r, this.base.y + dy * r);
    this.value = len < DEAD_ZONE ? { x: 0, y: 0 } : { x: dx, y: dy };
  }

  private onUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.pointerId) return;
    this.pointerId = null;
    this.value = { x: 0, y: 0 };
    this.recenter();
  }

  private recenter(): void {
    this.base.setPosition(this.rest.x, this.rest.y);
    this.thumb.setPosition(this.rest.x, this.rest.y);
  }
}
