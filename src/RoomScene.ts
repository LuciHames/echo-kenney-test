import Phaser from 'phaser';
import { Character } from './Character';
import { moveAndCollide } from './collision';
import { ECHO_DURATION, ECHO_TINT, FRAMES, SHEET_KEY, SHEET_PATH, SOURCE_TILE, STEP, TILE, TILE_SCALE } from './config';
import { Echo } from './Echo';
import { Joystick } from './Joystick';
import { createPlateFrames, PLATE_DOWN, PLATE_GLOW_KEY, PLATE_KEY, PLATE_UP } from './plateFrames';
import { clampUnit, stepVelocity, type Vec2 } from './movement';
import { Recorder } from './Recorder';
import { Room, type Cell } from './room';

const PLAYER_HALF_SIZE = 15; // boîte de collision de 30 × 30 unités
const PLATE_HALF_SIZE = 21; // la dalle fait 14 px de large sur 16
const PLATE_GLOW_ALPHA = 0.6; // assez opaque pour rester vert sur le sable orange
const BUTTON_RADIUS = 44;
const UI_MARGIN = 20;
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
  private plateGlow!: Phaser.GameObjects.Image;
  private door!: Phaser.GameObjects.Image;
  private echoButton!: Phaser.GameObjects.Arc;
  private echoLabel!: Phaser.GameObjects.Text;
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
    this.createHelp();
    this.layout();
    this.scale.on('resize', this.layout, this);
  }

  /**
   * L'écran peut être plus large (paysage) ou plus haut (portrait) que la salle :
   * on centre la salle et on range joystick et bouton dans les coins bas de l'écran,
   * c'est-à-dire dans les marges.
   */
  private layout(): void {
    const { width, height } = this.scale;
    this.cameras.resize(width, height);
    this.cameras.main.centerOn(this.room.width / 2, this.room.height / 2);
    const r = Joystick.RADIUS;
    this.joystick.setRest({ x: UI_MARGIN + r, y: height - UI_MARGIN - r });
    const button = { x: width - UI_MARGIN - BUTTON_RADIUS, y: height - UI_MARGIN - BUTTON_RADIUS };
    this.echoButton.setPosition(button.x, button.y);
    this.echoLabel.setPosition(button.x, button.y);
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
    this.plate.setFrame(pressed ? PLATE_DOWN : PLATE_UP);
    this.plateGlow.setVisible(pressed);
    this.door.setFrame(this.room.doorOpen ? FRAMES.doorOpen : FRAMES.doorClosed);
  }

  /**
   * Le sol et les murs sont dessinés dans UNE seule texture (16 px par case) :
   * pas de jointures visibles entre tuiles quand l'écran met le jeu à une
   * échelle non entière. Plaque et porte restent des images à part, car elles changent.
   */
  private drawRoom(): void {
    const sheet = this.textures.get(SHEET_KEY);
    const ground = this.textures.createCanvas('room-ground', this.room.cols * SOURCE_TILE, this.room.rows * SOURCE_TILE)!;
    this.room.forEachCell((_char, col, row) => {
      const frame = sheet.get(this.room.groundFrame(col, row));
      ground.context.drawImage(
        frame.source.image as CanvasImageSource,
        frame.cutX, frame.cutY, SOURCE_TILE, SOURCE_TILE,
        col * SOURCE_TILE, row * SOURCE_TILE, SOURCE_TILE, SOURCE_TILE,
      );
    });
    ground.refresh();
    this.add.image(0, 0, 'room-ground').setOrigin(0).setScale(TILE_SCALE).setDepth(-2);

    const tile = (cell: Cell, texture: string, frame: number) => {
      const { x, y } = Room.center(cell);
      return this.add.image(x, y, texture, frame).setScale(TILE_SCALE).setDepth(-1);
    };
    createPlateFrames(this);
    this.plateCell = this.room.find('o');
    this.doorCell = this.room.find('D');
    this.plate = tile(this.plateCell, PLATE_KEY, PLATE_UP);
    // Lueur au sol quand la plaque est enfoncée : visible même si quelqu'un la cache.
    const plateCenter = Room.center(this.plateCell);
    this.plateGlow = this.add
      .image(plateCenter.x, plateCenter.y + 15, PLATE_GLOW_KEY)
      .setScale(TILE_SCALE)
      .setAlpha(PLATE_GLOW_ALPHA)
      .setDepth(-1.5) // sous la dalle, au-dessus du sol
      .setVisible(false);
    this.door = tile(this.doorCell, SHEET_KEY, FRAMES.doorClosed);
  }

  private createEchoButton(): void {
    this.echoButton = this.add
      .circle(0, 0, BUTTON_RADIUS, 0x0a3a44, 0.85)
      .setStrokeStyle(3, ECHO_TINT, 0.8)
      .setScrollFactor(0)
      .setDepth(10_000)
      .setInteractive({ useHandCursor: true });
    this.echoButton.on('pointerdown', () => this.startEcho());
    this.echoLabel = this.add
      .text(0, 0, `ÉCHO\n${ECHO_DURATION} s`, { fontFamily: 'monospace', fontSize: '17px', color: '#bff', align: 'center' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10_001);
  }

  /** Aide, écrite sur le haut du mur. */
  private createHelp(): void {
    this.add
      .text(this.room.width / 2, 12, 'Flèches / joystick : bouger · Espace / ÉCHO : rejouer 20 s', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#e8dcd0',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10_000);
  }
}

/** Deux carrés (centre + demi-côté) se chevauchent-ils ? */
function overlaps(a: Vec2, aHalf: number, b: Vec2, bHalf: number): boolean {
  return Math.abs(a.x - b.x) < aHalf + bHalf && Math.abs(a.y - b.y) < aHalf + bHalf;
}
