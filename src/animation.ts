import {
  DIRECTION_COLUMN,
  DIRECTION_MARGIN,
  MAX_SPEED,
  PUSH_ROW,
  SALUTE_FRAMES,
  SALUTE_FRAME_TIME,
  SHEET_COLUMNS,
  STRIDE,
  WALK_ROWS,
  WALK_START_SPEED,
  WALK_STOP_SPEED,
} from './config';
import type { Vec2 } from './movement';

export type AnimState = 'idle' | 'start' | 'walk' | 'stop' | 'push' | 'salute';
export type Direction = 'up' | 'down' | 'left' | 'right';
/** Geste demandé à ce pas de simulation (enregistré avec la position pour l'écho). */
export type Action = 'none' | 'push' | 'salute';

/** Ce qu'il faut afficher : image de la planche et déformations du sprite. */
export interface Pose {
  frame: number;
  lift: number; // relevé du corps, en unités
  scaleX: number;
  scaleY: number;
  angle: number; // degrés, positif = penché vers la droite
}

const START_TIME = 0.12; // s : impulsion au démarrage
const STOP_TIME = 0.18; // s : amorti à l'arrêt
const LIFT = 2; // unités : relevé du corps au milieu d'un pas (les images ont déjà leur balancement)
const LEAN = 6; // degrés à pleine vitesse horizontale
const SQUASH = 0.05; // écrasement au contact du pied
const STRETCH = 0.04; // étirement au milieu du pas
const PUSH_LEAN = 5; // degrés, penché vers ce qu'on pousse
const PUSH_EFFORT = 1.5; // unités : petit tremblement d'effort

/**
 * Choisit l'animation à partir de la vitesse RÉELLE (déplacement mesuré à chaque
 * pas de simulation, collisions comprises) et du geste demandé. Deux hystérésis
 * évitent le clignotement :
 *  - repos ↔ marche : seuils différents pour démarrer et s'arrêter ;
 *  - direction : l'autre axe doit dominer d'une marge pour basculer.
 */
export class Animator {
  state: AnimState = 'idle';
  direction: Direction = 'down';
  private moving = false;
  private stateTime = 0;
  private distance = 0; // parcourue depuis le début de la marche
  private lean = 0; // -1…1, suit la vitesse horizontale
  private stopLean = 0;
  private stopLift = 0;

  update(velocity: Vec2, dt: number, action: Action = 'none', facing: Direction = this.direction): void {
    const speed = Math.hypot(velocity.x, velocity.y);
    this.moving = speed > (this.moving ? WALK_STOP_SPEED : WALK_START_SPEED);
    this.stateTime += dt;
    const target = Math.max(-1, Math.min(1, velocity.x / MAX_SPEED));
    this.lean += (target - this.lean) * Math.min(1, dt * 15);

    // Les gestes passent avant la marche.
    if (action !== 'none') {
      if (this.state !== action) this.enter(action);
      this.direction = action === 'salute' ? 'down' : facing;
      this.distance = 0;
      return;
    }
    if (this.state === 'push' || this.state === 'salute') this.enter('idle');

    if (this.moving && (this.state === 'idle' || this.state === 'stop')) this.enter('start');
    else if (!this.moving && (this.state === 'start' || this.state === 'walk')) {
      this.stopLean = this.lean;
      this.stopLift = this.pose().lift;
      this.enter('stop');
    } else if (this.state === 'start' && this.stateTime >= START_TIME) this.state = 'walk';
    else if (this.state === 'stop' && this.stateTime >= STOP_TIME) this.enter('idle');

    if (this.moving) {
      this.direction = this.pickDirection(velocity);
      this.distance += speed * dt;
    } else if (this.state === 'idle') {
      this.distance = 0;
    }
  }

  pose(): Pose {
    const frame = (row: number) => row * SHEET_COLUMNS + DIRECTION_COLUMN[this.direction];
    const u = (time: number) => Math.min(this.stateTime / time, 1);
    const still = { lift: 0, scaleX: 1, scaleY: 1, angle: 0 };
    switch (this.state) {
      case 'idle':
        return { frame: frame(WALK_ROWS[0]), ...still };
      case 'start': {
        // Impulsion : on se tasse puis on part, un peu plus penché.
        const k = Math.sin(Math.PI * u(START_TIME));
        return { frame: frame(WALK_ROWS[1]), lift: 0, scaleX: 1 + 0.08 * k, scaleY: 1 - 0.1 * k, angle: this.lean * (LEAN + 1) };
      }
      case 'stop': {
        // Amorti : le corps redescend, se tasse et bascule un peu en arrière avant de se redresser.
        const t = u(STOP_TIME);
        const k = Math.sin(Math.PI * t);
        return {
          frame: frame(WALK_ROWS[0]),
          lift: this.stopLift * (1 - t) ** 2,
          scaleX: 1 + 0.06 * k,
          scaleY: 1 - 0.08 * k,
          angle: this.lean * LEAN - this.stopLean * 5 * k,
        };
      }
      case 'walk': {
        const step = this.distance / STRIDE; // une image de marche par STRIDE unités
        // 0 au contact, 1 au milieu d'un pas.
        const s = Math.abs(Math.sin((Math.PI * (step - 0.5)) / 2));
        return {
          frame: frame(WALK_ROWS[Math.floor(step) % WALK_ROWS.length]),
          lift: LIFT * s,
          scaleX: 1 + SQUASH - (SQUASH + STRETCH) * s,
          scaleY: 1 - SQUASH + (SQUASH + STRETCH) * s,
          angle: this.lean * LEAN,
        };
      }
      case 'push': {
        const lean = this.direction === 'left' ? -PUSH_LEAN : this.direction === 'right' ? PUSH_LEAN : 0;
        return {
          frame: frame(PUSH_ROW),
          lift: PUSH_EFFORT * Math.abs(Math.sin(this.stateTime * Math.PI * 4)),
          scaleX: 1,
          scaleY: 1,
          angle: lean,
        };
      }
      case 'salute':
        return {
          frame: SALUTE_FRAMES[Math.floor(this.stateTime / SALUTE_FRAME_TIME) % SALUTE_FRAMES.length],
          ...still,
        };
    }
  }

  private enter(state: AnimState): void {
    this.state = state;
    this.stateTime = 0;
  }

  private pickDirection(v: Vec2): Direction {
    return directionOf(v, this.direction);
  }
}

/**
 * Direction dominante d'un vecteur, avec hystérésis : on garde l'axe de `current`
 * tant que l'autre ne le dépasse pas nettement.
 */
export function directionOf(v: Vec2, current: Direction): Direction {
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  const horizontalNow = current === 'left' || current === 'right';
  const useHorizontal = horizontalNow ? ax * DIRECTION_MARGIN >= ay : ax > ay * DIRECTION_MARGIN;
  if (useHorizontal) return v.x < 0 ? 'left' : 'right';
  return v.y < 0 ? 'up' : 'down';
}
