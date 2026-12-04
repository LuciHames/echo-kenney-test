import Phaser from 'phaser';
import { directionOf, type Action, type Direction } from './animation';
import { Character } from './Character';
import { moveAndCollide } from './collision';
import {
  CHARACTER_KEY,
  CHARACTER_PATH,
  ECHO_TINT,
  EXIT_RADIUS,
  FRAMES,
  LOOP_SECONDS,
  LOOP_STEPS,
  MIN_ECHO_SECONDS,
  PICKUP_RADIUS,
  PUSH_ALIGN,
  PUSH_DELAY,
  SALUTE_DURATION,
  SHEET_KEY,
  SHEET_PATH,
  SOURCE_TILE,
  STEP,
  STEP_RATE,
  TILE,
  TILE_SCALE,
  WALK_STOP_SPEED,
} from './config';
import { Echo } from './Echo';
import { Joystick } from './Joystick';
import { LEVELS, type Level } from './levels';
import { clampUnit, stepVelocity, type Vec2 } from './movement';
import { ART, ART_KEY, createArt } from './pixelArt';
import { Recorder, type Sample } from './Recorder';
import { Room, type Cell, type Dir, type Stone } from './room';

const PLAYER_HALF_SIZE = 15; // boîte de collision de 30 × 30 unités
const PLATE_HALF_SIZE = 21; // la dalle fait 14 px de large sur 16
const BUTTON_RADIUS = 44;
const SMALL_BUTTON_RADIUS = 26;
const BUTTON_GAP = 14;
const UI_MARGIN = 20;
const PUSH_INPUT = 0.5; // il faut vraiment pousser le joystick pour forcer contre un obstacle
const MAX_STEPS_PER_FRAME = 5; // évite l'emballement si l'onglet a été en pause
const SALUTE_TINT = 0xffc857;
const GROUND_KEY = 'room-ground';
const TEXT = { fontFamily: 'monospace', color: '#f4e8dc', stroke: '#1b1424', strokeThickness: 3 };

const DIRS: Record<Direction, Dir> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/**
 * - 'ready' : la boucle attend le premier geste (le temps ne passe pas) ;
 * - 'running' : la boucle tourne, le joueur est enregistré, les échos rejouent ;
 * - 'won' : salle réussie.
 */
type Phase = 'ready' | 'running' | 'won';

export class GameScene extends Phaser.Scene {
  private levelIndex = 0;
  private level!: Level;
  private room!: Room;
  private phase: Phase = 'ready';
  private tick = 0; // pas écoulés dans la boucle en cours
  private accumulator = 0;

  private player!: Character;
  private velocity: Vec2 = { x: 0, y: 0 };
  private hasKey = false;
  private pushTime = 0;
  private saluteTime = 0;
  private recorder = new Recorder();
  private recordings: Sample[][] = [];
  private echoes: Echo[] = [];

  private joystick!: Joystick;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private plates: { cell: Cell; image: Phaser.GameObjects.Image }[] = [];
  private doors: { cell: Cell; image: Phaser.GameObjects.Image }[] = [];
  private stoneImages = new Map<Stone, Phaser.GameObjects.Image>();
  private hollowImages: { cell: Cell; image: Phaser.GameObjects.Image }[] = [];
  private keyImage: Phaser.GameObjects.Image | null = null;
  private buttons: { circle: Phaser.GameObjects.Arc; label: Phaser.GameObjects.Text }[] = [];
  private loopButton!: (typeof this.buttons)[number];
  private saluteButton!: (typeof this.buttons)[number];
  private restartButton!: (typeof this.buttons)[number];
  private title!: Phaser.GameObjects.Text;
  private status!: Phaser.GameObjects.Text;
  private hint!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private overlay: Phaser.GameObjects.Container | null = null;
  private landscape = true;

  constructor() {
    super('game');
  }

  init(data: { level?: number }): void {
    this.levelIndex = data.level ?? 0;
    this.level = LEVELS[this.levelIndex];
    this.room = new Room(this.level);
    this.recordings = [];
    this.echoes = [];
    this.plates = [];
    this.doors = [];
    this.stoneImages.clear();
    this.hollowImages = [];
    this.buttons = [];
    this.overlay = null;
    this.keyImage = null;
    this.player = undefined!; // l'ancien joueur a été détruit avec la scène précédente
  }

  preload(): void {
    this.load.spritesheet(SHEET_KEY, SHEET_PATH, { frameWidth: SOURCE_TILE, frameHeight: SOURCE_TILE });
    this.load.spritesheet(CHARACTER_KEY, CHARACTER_PATH, { frameWidth: SOURCE_TILE, frameHeight: SOURCE_TILE });
  }

  create(): void {
    createArt(this);
    this.drawRoom();
    this.createHud();
    this.joystick = new Joystick(this);
    this.keys = this.input.keyboard!.addKeys('UP,DOWN,LEFT,RIGHT,Z,Q,S,D,W,A,E,R,SPACE,ENTER') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    this.keys.SPACE.on('down', () => (this.phase === 'won' ? this.nextLevel() : this.newLoop()));
    this.keys.ENTER.on('down', () => this.phase === 'won' && this.nextLevel());
    this.keys.E.on('down', () => this.salute());
    this.keys.R.on('down', () => this.restart());
    this.input.addPointer(1); // joystick + bouton en même temps

    this.loopButton = this.createButton('NOUVELLE\nBOUCLE', BUTTON_RADIUS, ECHO_TINT, 0x0a3a44, '#bff', () => this.newLoop());
    this.saluteButton = this.createButton('SALUT', BUTTON_RADIUS, SALUTE_TINT, 0x4a3410, '#ffe9b8', () => this.salute());
    this.restartButton = this.createButton('↺', SMALL_BUTTON_RADIUS, 0xf4e8dc, 0x2a2233, '#f4e8dc', () => this.restart());
    this.loopButton.label.setFontSize(13);
    this.restartButton.label.setFontSize(24);
    const canEcho = this.level.maxEchoes > 0;
    this.loopButton.circle.setVisible(canEcho);
    this.loopButton.label.setVisible(canEcho);

    this.startLoop();
    this.layout();
    this.scale.on('resize', this.layout, this);
    this.events.once('shutdown', () => this.scale.off('resize', this.layout, this));
  }

  // ─── Boucles ──────────────────────────────────────────────────────────────

  /** Remet la salle et le joueur au départ ; les échos repartent du début de leur enregistrement. */
  private startLoop(): void {
    this.room.reset();
    this.phase = 'ready';
    this.tick = 0;
    this.accumulator = 0;
    this.hasKey = false;
    this.pushTime = 0;
    this.saluteTime = 0;
    this.velocity = { x: 0, y: 0 };
    this.recorder.clear();

    this.player?.destroy();
    this.player = new Character(this, Room.center(this.room.find('S')));
    for (const echo of this.echoes) echo.destroy();
    this.echoes = this.recordings.map((samples) => new Echo(this, samples));

    for (const image of this.stoneImages.values()) image.destroy();
    this.stoneImages.clear();
    for (const stone of this.room.stones) {
      this.stoneImages.set(stone, this.add.image(0, 0, ART_KEY, ART.stone).setScale(TILE_SCALE));
    }
    this.keyImage?.destroy();
    this.keyImage = this.room.has('K')
      ? this.add.image(0, 0, ART_KEY, ART.key).setScale(TILE_SCALE)
      : null;
    this.updatePlatesAndDoors();
    this.render();
  }

  /** « Nouvelle boucle » : la boucle jouée devient un écho, puis tout recommence. */
  private newLoop(): void {
    if (this.phase === 'won') return;
    if (this.level.maxEchoes === 0) return this.restart();
    if (this.recorder.length < MIN_ECHO_SECONDS * STEP_RATE) {
      this.say('Joue un peu avant de lancer une nouvelle boucle.');
      return;
    }
    const samples = this.recorder.take();
    if (this.recordings.length < this.level.maxEchoes) {
      this.recordings.push(samples);
      this.say('Écho enregistré : il refait ce que tu viens de faire.');
    } else {
      this.recordings[this.recordings.length - 1] = samples;
      this.say('Dernier écho remplacé.');
    }
    this.startLoop();
  }

  /** Recommence la salle sans aucun écho. */
  private restart(): void {
    if (this.phase === 'won') return;
    this.recordings = [];
    this.startLoop();
    this.say('Salle recommencée.');
  }

  private nextLevel(): void {
    this.scene.restart({ level: (this.levelIndex + 1) % LEVELS.length });
  }

  // ─── Simulation à pas fixe ────────────────────────────────────────────────

  /**
   * Pas de temps fixe : la simulation avance toujours de STEP (1/60 s),
   * autant de fois que nécessaire, quelle que soit la fréquence d'affichage.
   * Mouvement, enregistrement et échos ne dépendent pas de la vitesse de l'appareil.
   */
  update(_time: number, deltaMs: number): void {
    if (this.phase === 'ready' && (Math.hypot(this.readInput().x, this.readInput().y) > 0.2 || this.saluteTime > 0)) {
      this.phase = 'running';
    }
    if (this.phase !== 'running') {
      this.render();
      return;
    }
    this.accumulator = Math.min(this.accumulator + deltaMs / 1000, MAX_STEPS_PER_FRAME * STEP);
    while (this.accumulator >= STEP && this.phase === 'running') {
      this.accumulator -= STEP;
      this.simulate(STEP);
    }
    this.render();
  }

  private simulate(dt: number): void {
    const { action, facing } = this.movePlayer(dt);
    this.recorder.record({ ...this.player.position, action, facing });
    for (const echo of this.echoes) echo.step(dt, this.tick);
    this.room.update(dt);
    this.updatePlatesAndDoors();
    this.updateKeyAndExit();
    this.tick++;
    if (this.phase === 'running' && this.tick >= LOOP_STEPS) this.timeUp();
  }

  private timeUp(): void {
    if (this.level.maxEchoes > 0) {
      this.newLoop();
      this.say('Temps écoulé : ta boucle devient un écho.');
    } else {
      this.startLoop();
      this.say('Temps écoulé : on recommence.');
    }
  }

  /** Avance le joueur d'un pas et renvoie le geste fait pendant ce pas (pour l'enregistrement). */
  private movePlayer(dt: number): { action: Action; facing: Direction } {
    this.saluteTime = Math.max(0, this.saluteTime - dt);
    const saluting = this.saluteTime > 0;
    const input = saluting ? { x: 0, y: 0 } : this.readInput(); // on ne bouge pas pendant un salut
    const before = this.player.position;
    this.velocity = stepVelocity(this.velocity, input, dt);
    this.player.position = moveAndCollide(this.room, before, PLAYER_HALF_SIZE, {
      x: this.velocity.x * dt,
      y: this.velocity.y * dt,
    });

    const facing = directionOf(input, this.player.animator.direction);
    const speed = Math.hypot(this.player.position.x - before.x, this.player.position.y - before.y) / dt;
    const pushing =
      Math.hypot(input.x, input.y) > PUSH_INPUT && speed < WALK_STOP_SPEED && this.blocked(this.player.position, facing);
    this.pushStone(pushing ? facing : null, dt);
    const action: Action = saluting ? 'salute' : pushing ? 'push' : 'none';
    this.player.step(dt, action, facing);
    return { action, facing: this.player.animator.direction };
  }

  /** Un obstacle empêche-t-il d'avancer d'une unité vers `facing` ? */
  private blocked(position: Vec2, facing: Direction): boolean {
    const d = DIRS[facing];
    const probe = moveAndCollide(this.room, position, PLAYER_HALF_SIZE, d);
    return (probe.x - position.x) * d.x + (probe.y - position.y) * d.y < 0.5;
  }

  /**
   * Pousser une pierre : il faut forcer PUSH_DELAY s contre elle, bien en face
   * (à moins de PUSH_ALIGN unités de son axe). Elle glisse alors d'une case,
   * si la case d'après est libre ou est un creux à combler. Seul le joueur pousse :
   * l'écho refait le geste, mais ne déplace pas les pierres.
   */
  private pushStone(facing: Direction | null, dt: number): void {
    const stone = facing ? this.stoneAhead(facing) : undefined;
    if (!facing || !stone || !this.room.canPush(stone, DIRS[facing])) {
      this.pushTime = 0;
      return;
    }
    this.pushTime += dt;
    if (this.pushTime >= PUSH_DELAY) {
      this.room.push(stone, DIRS[facing]);
      this.pushTime = 0;
    }
  }

  private stoneAhead(facing: Direction): Stone | undefined {
    const d = DIRS[facing];
    const p = this.player.position;
    const cell = Room.cellAt(p.x + d.x * (PLAYER_HALF_SIZE + 2), p.y + d.y * (PLAYER_HALF_SIZE + 2));
    const stone = this.room.stoneAt(cell);
    if (!stone || stone.from) return undefined;
    const center = Room.center(stone.cell);
    const offset = d.x !== 0 ? Math.abs(p.y - center.y) : Math.abs(p.x - center.x);
    return offset <= PUSH_ALIGN ? stone : undefined;
  }

  private salute(): void {
    if (this.phase === 'won') return;
    if (this.saluteTime === 0) this.saluteTime = SALUTE_DURATION;
  }

  private readInput(): Vec2 {
    const k = this.keys;
    const down = (...names: string[]) => names.some((n) => k[n].isDown);
    const keys = {
      x: (down('RIGHT', 'D') ? 1 : 0) - (down('LEFT', 'Q', 'A') ? 1 : 0),
      y: (down('DOWN', 'S') ? 1 : 0) - (down('UP', 'Z', 'W') ? 1 : 0),
    };
    const stick = this.joystick.value;
    return clampUnit({ x: keys.x + stick.x, y: keys.y + stick.y });
  }

  /** Les portes sont ouvertes tant que quelqu'un (joueur ou écho) est sur une plaque. */
  private updatePlatesAndDoors(): void {
    const bodies = [this.player, ...this.echoes.map((e) => e.character)].map((c) => c.position);
    const touching = (cell: Cell, half: number) =>
      bodies.some((b) => overlaps(b, PLAYER_HALF_SIZE, Room.center(cell), half));
    let pressed = false;
    for (const plate of this.plates) {
      const down = touching(plate.cell, PLATE_HALF_SIZE);
      plate.image.setFrame(down ? ART.plateDown : ART.plateUp);
      pressed ||= down;
    }
    // On ne referme pas une porte sur quelqu'un qui est dans l'encadrement.
    const inDoorway = this.doors.some((d) => touching(d.cell, TILE / 2));
    this.room.doorOpen = pressed || (this.room.doorOpen && inDoorway);
  }

  /** Seul le joueur ramasse la clé ; la sortie ne compte qu'avec la clé. */
  private updateKeyAndExit(): void {
    const p = this.player.position;
    if (!this.hasKey && this.room.has('K') && distance(p, Room.center(this.room.find('K'))) < PICKUP_RADIUS) {
      this.hasKey = true;
      this.say('Clé prise ! Va à l’escalier.');
    }
    const needsKey = this.room.has('K');
    if (distance(p, Room.center(this.room.find('X'))) < EXIT_RADIUS) {
      if (this.hasKey || !needsKey) this.win();
      else this.say('Il faut d’abord la clé.');
    }
  }

  private win(): void {
    this.phase = 'won';
    const last = this.levelIndex === LEVELS.length - 1;
    const { width, height } = this.scale;
    const panel = this.add.rectangle(0, 0, 360, 150, 0x1b1424, 0.92).setStrokeStyle(3, ECHO_TINT, 0.9);
    const title = this.add.text(0, -40, 'Salle réussie !', { ...TEXT, fontSize: '24px' }).setOrigin(0.5);
    const time = ((this.tick / STEP_RATE) as number).toFixed(1).replace('.', ',');
    const echoes = this.recordings.length;
    const detail = this.add
      .text(0, 0, `${time} s · ${echoes} écho${echoes > 1 ? 's' : ''}`, { ...TEXT, fontSize: '15px' })
      .setOrigin(0.5);
    const next = this.add
      .text(0, 40, last ? 'Toucher : revenir à la salle 1' : 'Toucher : salle suivante', {
        ...TEXT,
        fontSize: '15px',
        color: '#bff',
      })
      .setOrigin(0.5);
    this.overlay = this.add
      .container(width / 2, height / 2, [panel, title, detail, next])
      .setScrollFactor(0)
      .setDepth(20_000);
    panel.setInteractive().on('pointerdown', () => this.nextLevel());
  }

  // ─── Affichage ────────────────────────────────────────────────────────────

  /** Met les images à jour d'après l'état de la simulation. */
  private render(): void {
    for (const [stone, image] of this.stoneImages) {
      const { x, y } = this.room.stonePosition(stone);
      if (stone.sunk) image.setVisible(false);
      else image.setPosition(x, y).setDepth(y + TILE / 2 - 1);
    }
    for (const { cell, image } of this.hollowImages) image.setFrame(this.room.isFilled(cell) ? ART.filled : ART.hollow);
    for (const door of this.doors) door.image.setFrame(this.room.doorOpen ? FRAMES.doorOpen : FRAMES.doorClosed);
    if (this.keyImage) {
      if (this.hasKey) {
        // La clé suit le joueur, au-dessus de sa tête.
        const p = this.player.sprite;
        this.keyImage.setPosition(p.x, p.y - 56).setScale(TILE_SCALE * 0.6).setDepth(p.depth + 1);
      } else {
        const { x, y } = Room.center(this.room.find('K'));
        this.keyImage.setPosition(x, y).setScale(TILE_SCALE).setDepth(-1);
      }
    }

    const left = Math.max(0, LOOP_SECONDS - this.tick / STEP_RATE).toFixed(1).replace('.', ',');
    const parts = [`${left} s`];
    if (this.level.maxEchoes > 0) parts.push(`Échos ${this.recordings.length}/${this.level.maxEchoes}`);
    if (this.room.has('K')) parts.push(this.hasKey ? 'Clé ✓' : 'Clé –');
    if (this.phase === 'ready') parts.push('bouge pour commencer');
    this.status.setText(parts.join(this.landscape ? '\n' : '  ·  '));
  }

  /**
   * Le sol et les murs sont dessinés dans UNE seule texture (16 px par case) :
   * pas de jointures visibles entre tuiles quand l'écran met le jeu à une
   * échelle non entière. Ce qui change (plaques, portes, creux, pierres, clé) reste à part.
   */
  private drawRoom(): void {
    const sheet = this.textures.get(SHEET_KEY);
    if (this.textures.exists(GROUND_KEY)) this.textures.remove(GROUND_KEY);
    const ground = this.textures.createCanvas(GROUND_KEY, this.room.cols * SOURCE_TILE, this.room.rows * SOURCE_TILE)!;
    this.room.forEachCell((_char, col, row) => {
      const frame = sheet.get(this.room.groundFrame(col, row));
      ground.context.drawImage(
        frame.source.image as CanvasImageSource,
        frame.cutX, frame.cutY, SOURCE_TILE, SOURCE_TILE,
        col * SOURCE_TILE, row * SOURCE_TILE, SOURCE_TILE, SOURCE_TILE,
      );
    });
    ground.refresh();
    this.add.image(0, 0, GROUND_KEY).setOrigin(0).setScale(TILE_SCALE).setDepth(-2);

    const tile = (cell: Cell, texture: string, frame: number) => {
      const { x, y } = Room.center(cell);
      return this.add.image(x, y, texture, frame).setScale(TILE_SCALE).setDepth(-1);
    };
    this.plates = this.room.findAll('o').map((cell) => ({ cell, image: tile(cell, ART_KEY, ART.plateUp) }));
    this.doors = this.room.findAll('D').map((cell) => ({ cell, image: tile(cell, SHEET_KEY, FRAMES.doorClosed) }));
    this.hollowImages = this.room.findAll('~').map((cell) => ({ cell, image: tile(cell, ART_KEY, ART.hollow) }));
    for (const cell of this.room.findAll('X')) tile(cell, SHEET_KEY, FRAMES.exit);
  }

  /** Titre, état de la boucle, consigne et messages : rangés dans les marges par `layout`. */
  private createHud(): void {
    const text = (size: number, color = TEXT.color) =>
      this.add.text(0, 0, '', { ...TEXT, fontSize: `${size}px`, color, align: 'center' }).setScrollFactor(0).setDepth(10_000);
    this.title = text(20).setText(`Salle ${this.levelIndex + 1}/${LEVELS.length} · ${this.level.name}`);
    this.status = text(18, '#bff');
    this.hint = text(16).setText(this.level.hint);
    this.message = text(17, '#ffe9b8').setAlpha(0);
  }

  /** Message court, en bas de la salle, qui s'efface tout seul. */
  private say(text: string): void {
    this.tweens.killTweensOf(this.message);
    this.message.setText(text).setAlpha(1);
    this.tweens.add({ targets: this.message, alpha: 0, delay: 2200, duration: 600 });
  }

  private createButton(
    label: string,
    radius: number,
    stroke: number,
    fill: number,
    color: string,
    onPress: () => void,
  ): (typeof this.buttons)[number] {
    const circle = this.add
      .circle(0, 0, radius, fill, 0.85)
      .setStrokeStyle(3, stroke, 0.8)
      .setScrollFactor(0)
      .setDepth(10_000)
      .setInteractive({ useHandCursor: true });
    circle.on('pointerdown', onPress);
    const text = this.add
      .text(0, 0, label, { fontFamily: 'monospace', fontSize: '17px', color, align: 'center' })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(10_001);
    const button = { circle, label: text };
    this.buttons.push(button);
    return button;
  }

  /**
   * L'écran peut être plus large (paysage) ou plus haut (portrait) que la salle :
   * on centre la salle ; joystick en bas à gauche, boutons en bas à droite,
   * « recommencer » en haut à droite, dans les marges.
   */
  private layout(): void {
    const { width, height } = this.scale;
    this.cameras.resize(width, height);
    this.cameras.main.centerOn(this.room.width / 2, this.room.height / 2);
    const r = Joystick.RADIUS;
    this.joystick.setRest({ x: UI_MARGIN + r, y: height - UI_MARGIN - r });
    const place = (b: (typeof this.buttons)[number], x: number, y: number) => {
      b.circle.setPosition(x, y);
      b.label.setPosition(x, y);
    };
    const x = width - UI_MARGIN - BUTTON_RADIUS;
    const bottom = height - UI_MARGIN - BUTTON_RADIUS;
    const hasLoop = this.level.maxEchoes > 0;
    place(this.loopButton, x, bottom);
    place(this.saluteButton, x, hasLoop ? bottom - 2 * BUTTON_RADIUS - BUTTON_GAP : bottom);
    place(this.restartButton, width - UI_MARGIN - SMALL_BUTTON_RADIUS, UI_MARGIN + SMALL_BUTTON_RADIUS);
    this.overlay?.setPosition(width / 2, height / 2);
    this.layoutHud(width, height);
  }

  /**
   * Paysage : textes dans la marge de gauche, au-dessus du joystick.
   * Portrait : au-dessus de la salle, messages en dessous.
   */
  private layoutHud(width: number, height: number): void {
    const room = { left: (width - this.room.width) / 2, top: (height - this.room.height) / 2 };
    const landscape = room.left > room.top;
    this.landscape = landscape;
    this.render();
    const column = landscape
      ? { x: room.left / 2, top: UI_MARGIN, wrap: room.left - 2 * UI_MARGIN }
      : { x: width / 2, top: Math.max(UI_MARGIN, room.top - 150), wrap: this.room.width - 2 * UI_MARGIN };
    let y = column.top;
    for (const t of [this.title, this.status, this.hint]) {
      t.setWordWrapWidth(column.wrap).setOrigin(0.5, 0).setPosition(column.x, y);
      y += t.height + 8;
    }
    this.message.setWordWrapWidth(column.wrap).setOrigin(0.5, 0);
    if (landscape) this.message.setPosition(column.x, y + 16);
    else this.message.setPosition(width / 2, room.top + this.room.height + 16);
  }
}

/** Deux carrés (centre + demi-côté) se chevauchent-ils ? */
function overlaps(a: Vec2, aHalf: number, b: Vec2, bHalf: number): boolean {
  return Math.abs(a.x - b.x) < aHalf + bHalf && Math.abs(a.y - b.y) < aHalf + bHalf;
}

function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
