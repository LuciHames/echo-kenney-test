import {
  DIRECTION_MARGIN,
  MAX_SPEED,
  STRIDE,
  WALK_CYCLE,
  WALK_START_SPEED,
  WALK_STOP_SPEED,
} from './config';
import type { Vec2 } from './movement';

export type AnimState = 'idle' | 'start' | 'walk' | 'stop';
export type Direction = 'up' | 'down' | 'left' | 'right';

/** Ce qu'il faut afficher : image du cycle et déformations du sprite. */
export interface Pose {
  frame: number;
  lift: number; // relevé du corps, en unités
  scaleX: number;
  scaleY: number;
  angle: number; // degrés, positif = penché vers la droite
}

const START_TIME = 0.12; // s : impulsion au démarrage
const STOP_TIME = 0.18; // s : amorti à l'arrêt
const LIFT = 3.5; // unités : relevé du corps au milieu d'un pas
const LEAN = 6; // degrés à pleine vitesse horizontale
const SQUASH = 0.07; // écrasement au contact du pied
const STRETCH = 0.05; // étirement au milieu du pas

/**
 * Choisit l'animation à partir de la vitesse RÉELLE (déplacement mesuré à chaque
 * pas de simulation, collisions comprises). Deux hystérésis évitent le clignotement :
 *  - repos ↔ marche : seuils différents pour démarrer et s'arrêter ;
 *  - direction : l'autre axe doit dominer d'une marge pour basculer.
 * Démarrage et arrêt ont leur propre rythme (états « start » et « stop »).
 */
export class Animator {
  state: AnimState = 'idle';
  direction: Direction = 'down';
  private moving = false;
  private stateTime = 0;
  private distance = 0; // parcourue depuis le début de la marche
  private lean = 0; // -1…1, suit la vitesse horizontale
  private stopLean = 0; // penchée au moment de l'arrêt
  private stopLift = 0; // relevé au moment de l'arrêt

  update(velocity: Vec2, dt: number): void {
    const speed = Math.hypot(velocity.x, velocity.y);
    this.moving = speed > (this.moving ? WALK_STOP_SPEED : WALK_START_SPEED);
    this.stateTime += dt;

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
    // Penchée lissée sur ~0,07 s pour éviter les à-coups.
    const target = Math.max(-1, Math.min(1, velocity.x / MAX_SPEED));
    this.lean += (target - this.lean) * Math.min(1, dt * 15);
  }

  pose(): Pose {
    const u = (time: number) => Math.min(this.stateTime / time, 1);
    switch (this.state) {
      case 'idle':
        return { frame: 0, lift: 0, scaleX: 1, scaleY: 1, angle: 0 };
      case 'start': {
        // Impulsion : on se tasse puis on part, un peu plus penché.
        const k = Math.sin(Math.PI * u(START_TIME));
        return { frame: WALK_CYCLE[1], lift: 0, scaleX: 1 + 0.08 * k, scaleY: 1 - 0.1 * k, angle: this.lean * (LEAN + 1) };
      }
      case 'stop': {
        // Amorti : le corps redescend, se tasse et bascule un peu en arrière avant de se redresser.
        const t = u(STOP_TIME);
        const k = Math.sin(Math.PI * t);
        return {
          frame: 0,
          lift: this.stopLift * (1 - t) ** 2,
          scaleX: 1 + 0.06 * k,
          scaleY: 1 - 0.08 * k,
          angle: this.lean * LEAN - this.stopLean * 5 * k,
        };
      }
      case 'walk': {
        const step = this.distance / STRIDE; // une image du cycle par STRIDE unités
        // 0 au contact (images neutres), 1 au milieu des images « pied levé ».
        const s = Math.abs(Math.sin((Math.PI * (step - 0.5)) / 2));
        return {
          frame: WALK_CYCLE[Math.floor(step) % WALK_CYCLE.length],
          lift: LIFT * s,
          scaleX: 1 + SQUASH - (SQUASH + STRETCH) * s,
          scaleY: 1 - SQUASH + (SQUASH + STRETCH) * s,
          angle: this.lean * LEAN,
        };
      }
    }
  }

  private enter(state: AnimState): void {
    this.state = state;
    this.stateTime = 0;
  }

  private pickDirection(v: Vec2): Direction {
    const ax = Math.abs(v.x);
    const ay = Math.abs(v.y);
    const horizontalNow = this.direction === 'left' || this.direction === 'right';
    // On garde l'axe actuel tant que l'autre ne le dépasse pas nettement.
    const useHorizontal = horizontalNow ? ax * DIRECTION_MARGIN >= ay : ax > ay * DIRECTION_MARGIN;
    if (useHorizontal) return v.x < 0 ? 'left' : 'right';
    return v.y < 0 ? 'up' : 'down';
  }
}
