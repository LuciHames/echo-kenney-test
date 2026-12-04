import Phaser from 'phaser';
import { Character } from './Character';
import { moveAndCollide } from './collision';
import { ECHO_DURATION, FRAMES, SHEET_KEY, SHEET_PATH, SOURCE_TILE, TILE_SCALE } from './config';
import { Echo } from './Echo';
import { Joystick } from './Joystick';
import { clampUnit, stepVelocity, type Vec2 } from './movement';
import { Recorder } from './Recorder';
import { Room, type Cell } from './room';

const PLAYER_HALF_SIZE = 15; // boîte de collision de 30 × 30 unités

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

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.movePlayer(dt);
    this.recorder.update(dt, this.player.position);

    if (this.echo) {
      this.echo.update(dt);
      if (this.echo.finished) {
        this.echo.destroy();
        this.echo = null;
      }
    }
    this.updatePlateAndDoor();
  }

  private movePlayer(dt: number): void {
    this.velocity = stepVelocity(this.velocity, this.readInput(), dt);
    const from = this.player.position;
    const wanted = { x: from.x + this.velocity.x * dt, y: from.y + this.velocity.y * dt };
    const to = moveAndCollide(this.room, from, PLAYER_HALF_SIZE, { x: wanted.x - from.x, y: wanted.y - from.y });
    // Contre un mur, la vitesse sur l'axe bloqué tombe à zéro.
    if (to.x !== wanted.x) this.velocity.x = 0;
    if (to.y !== wanted.y) this.velocity.y = 0;
    this.player.position = to;
    this.player.refresh(dt);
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

  /** La porte s'ouvre tant que quelqu'un (joueur ou écho) est sur la plaque. */
  private updatePlateAndDoor(): void {
    const characters = [this.player, this.echo?.character].filter((c): c is Character => !!c);
    const on = (cell: Cell) =>
      characters.some((c) => {
        const at = Room.cellAt(c.position.x, c.position.y);
        return at.col === cell.col && at.row === cell.row;
      });
    const pressed = on(this.plateCell);
    // On ne referme pas la porte sur quelqu'un qui est dans l'encadrement.
    this.room.doorOpen = pressed || (this.room.doorOpen && on(this.doorCell));
    this.plate.setFrame(pressed ? FRAMES.plateDown : FRAMES.plateUp);
    this.door.setFrame(this.room.doorOpen ? FRAMES.doorOpen : FRAMES.doorClosed);
  }

  private drawRoom(): void {
    const tile = (cell: Cell, frame: number) =>
      this.add.image(Room.center(cell).x, Room.center(cell).y, SHEET_KEY, frame).setScale(TILE_SCALE).setDepth(-1);

    this.room.forEachCell((char, col, row) => {
      if (char === ' ') return;
      tile({ col, row }, char === '#' ? FRAMES.wall : FRAMES.floor);
    });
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
