import Phaser from 'phaser';
import { Character } from './Character';
import { moveAndCollide } from './collision';
import { ECHO_DURATION, FRAMES, SHEET_KEY, SHEET_PATH, SOURCE_TILE, STEP, TILE, TILE_SCALE } from './config';
import { Echo } from './Echo';
import { Joystick } from './Joystick';
import { clampUnit, stepVelocity, type Vec2 } from './movement';
import { Recorder } from './Recorder';
import { Room, type Cell } from './room';

const PLAYER_HALF_SIZE = 15; // boîte de collision de 30 × 30 unités
const PLATE_HALF_SIZE = 18; // partie visible de la plaque (12 px sur 16)
const MAX_STEPS_PER_FRAME = 5; // évite l'emballement si l'onglet a été en pause

export class RoomScene extends Phaser.Scene {
  private room = new Room();
  private player!: Character;
  private velocity: Vec2 = { x: 0, y: 0 };
  private recorder = new Recorder();
  private echo: Echo | null = null;
  private joystick!: Joystick;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private plate!: Phaser.GameObjects.Image;
  private door!: Phaser.GameObjects.Image;
  private accumulator = 0;
  private plateCell!: Cell;
  private doorCell!: Cell;

  constructor() {
    super('room');
  }

  preload(): void {
    this.load.spritesheet(SHEET_KEY, SHEET_PATH, { frameWidth: SOURCE_TILE, frameHeight: SOURCE_TILE });
  }

  create(): void {
    this.drawRoom();
    this.player = new Character(this, Room.center(this.room.find('S')));
    this.joystick = new Joystick(this);
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.input.keyboard!.on('keydown-SPACE', () => this.startEcho());
    this.input.addPointer(1); // joystick + bouton en même temps
    this.createEchoButton();
  }

  /**
   * Pas de temps fixe : la simulation avance toujours de STEP (1/60 s),
   * autant de fois que nécessaire, quelle que soit la fréquence d'affichage :
   * mouvement, enregistrement et écho ne dépendent pas de la vitesse de l'appareil.
   */
  update(_time: number, deltaMs: number): void {
    this.accumulator = Math.min(this.accumulator + deltaMs / 1000, MAX_STEPS_PER_FRAME * STEP);
    while (this.accumulator >= STEP) {
      this.accumulator -= STEP;
      this.simulate(STEP);
    }
  }

  private simulate(dt: number): void {
    this.movePlayer(dt);
    this.recorder.record(this.player.position);

    if (this.echo) {
      this.echo.step(dt);
      if (this.echo.finished) {
        this.echo.destroy();
        this.echo = null;
      }
    }
    this.updatePlateAndDoor();
  }

  private movePlayer(dt: number): void {
    this.velocity = stepVelocity(this.velocity, this.readInput(), dt);
    this.player.position = moveAndCollide(this.room, this.player.position, PLAYER_HALF_SIZE, {
      x: this.velocity.x * dt,
      y: this.velocity.y * dt,
    });
    this.player.step(dt);
  }

  private readInput(): Vec2 {
    const k = this.cursors;
    const keys = {
      x: (k.right.isDown ? 1 : 0) - (k.left.isDown ? 1 : 0),
      y: (k.down.isDown ? 1 : 0) - (k.up.isDown ? 1 : 0),
    };
    const stick = this.joystick.value;
    return clampUnit({ x: keys.x + stick.x, y: keys.y + stick.y });
  }

  private startEcho(): void {
    const samples = this.recorder.snapshot();
    if (samples.length < 2) return;
    this.echo?.destroy();
    this.echo = new Echo(this, samples);
  }

  /** La porte s'ouvre tant que quelqu'un (joueur ou écho) touche la plaque. */
  private updatePlateAndDoor(): void {
    const characters = [this.player, this.echo?.character].filter((c): c is Character => !!c);
    const touching = (cell: Cell, halfSize: number) =>
      characters.some((c) => overlaps(c.position, PLAYER_HALF_SIZE, Room.center(cell), halfSize));
    const pressed = touching(this.plateCell, PLATE_HALF_SIZE);
    // On ne referme pas la porte sur quelqu'un qui est dans l'encadrement.
    this.room.doorOpen = pressed || (this.room.doorOpen && touching(this.doorCell, TILE / 2));
    this.plate.setFrame(pressed ? FRAMES.plateDown : FRAMES.plateUp);
    this.door.setFrame(this.room.doorOpen ? FRAMES.doorOpen : FRAMES.doorClosed);
  }

  private drawRoom(): void {
    const tile = (cell: Cell, frame: number) => {
      const { x, y } = Room.center(cell);
      return this.add.image(x, y, SHEET_KEY, frame).setScale(TILE_SCALE).setDepth(-1);
    };
    this.room.forEachCell((_char, col, row) => tile({ col, row }, this.room.groundFrame(col, row)));
    this.plateCell = this.room.find('o');
    this.doorCell = this.room.find('D');
    this.plate = tile(this.plateCell, FRAMES.plateUp);
    this.door = tile(this.doorCell, FRAMES.doorClosed);
  }

  private createEchoButton(): void {
    const { width, height } = this.scale;
    const button = this.add
      .text(width - 16, height - 16, `ÉCHO (${ECHO_DURATION} s)`, {
        fontFamily: 'monospace',
        fontSize: '20px',
        color: '#bff',
        backgroundColor: '#0a3a44cc',
        padding: { x: 14, y: 10 },
      })
      .setOrigin(1, 1)
      .setScrollFactor(0)
      .setDepth(10_000)
      .setInteractive({ useHandCursor: true });
    button.on('pointerdown', () => this.startEcho());

    this.add
      .text(16, 12, 'Flèches / joystick : bouger — Espace / ÉCHO : rejouer les 20 dernières secondes', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#ddd',
      })
      .setScrollFactor(0)
      .setDepth(10_000);
  }
}

/** Deux carrés (centre + demi-côté) se chevauchent-ils ? */
function overlaps(a: Vec2, aHalf: number, b: Vec2, bHalf: number): boolean {
  return Math.abs(a.x - b.x) < aHalf + bHalf && Math.abs(a.y - b.y) < aHalf + bHalf;
}
