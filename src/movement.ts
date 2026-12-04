import { ACCELERATION, MAX_SPEED } from './config';

export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Rapproche la vitesse courante de la vitesse voulue (entrée × MAX_SPEED)
 * d'au plus ACCELERATION × dt : démarrage et arrêt progressifs en ~0,1 s.
 * `input` est un vecteur de longueur ≤ 1 (clavier ou joystick).
 */
export function stepVelocity(current: Vec2, input: Vec2, dt: number): Vec2 {
  const tx = input.x * MAX_SPEED;
  const ty = input.y * MAX_SPEED;
  const dx = tx - current.x;
  const dy = ty - current.y;
  const dist = Math.hypot(dx, dy);
  const maxStep = ACCELERATION * dt + 1e-9; // tolérance flottante
  if (dist <= maxStep) return { x: tx, y: ty };
  const k = maxStep / dist;
  return { x: current.x + dx * k, y: current.y + dy * k };
}

/** Limite un vecteur à une longueur de 1 (ex. diagonale au clavier). */
export function clampUnit(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y);
  return len > 1 ? { x: v.x / len, y: v.y / len } : v;
}
