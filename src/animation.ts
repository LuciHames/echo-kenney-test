import { DIRECTION_MARGIN, WALK_START_SPEED, WALK_STOP_SPEED } from './config';
import type { Vec2 } from './movement';

export type AnimState = 'idle' | 'walk';
export type Direction = 'up' | 'down' | 'left' | 'right';

/**
 * Choisit l'animation et la direction à partir de la vitesse RÉELLE
 * (déplacement mesuré entre deux images, collisions comprises).
 * Deux hystérésis évitent le clignotement :
 *  - repos ↔ marche : seuils différents pour démarrer et s'arrêter ;
 *  - direction : l'autre axe doit dominer d'une marge pour basculer.
 */
export class Animator {
  state: AnimState = 'idle';
  direction: Direction = 'down';

  update(velocity: Vec2): void {
    const speed = Math.hypot(velocity.x, velocity.y);
    const threshold = this.state === 'walk' ? WALK_STOP_SPEED : WALK_START_SPEED;
    this.state = speed > threshold ? 'walk' : 'idle';
    if (this.state === 'walk') this.direction = this.pickDirection(velocity);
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
