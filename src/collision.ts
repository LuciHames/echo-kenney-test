import { TILE } from './config';
import type { Vec2 } from './movement';
import type { Room } from './room';

/**
 * Déplace une boîte carrée (centre `pos`, demi-côté `half`) de `delta`
 * en la bloquant contre les cases solides. Les axes sont traités
 * séparément pour que le personnage glisse le long des murs.
 */
export function moveAndCollide(room: Room, pos: Vec2, half: number, delta: Vec2): Vec2 {
  const x = sweepAxis(room, pos.x + delta.x, pos.y, half, delta.x, 'x');
  const y = sweepAxis(room, x, pos.y + delta.y, half, delta.y, 'y');
  return { x, y };
}

function sweepAxis(room: Room, x: number, y: number, half: number, move: number, axis: 'x' | 'y'): number {
  const value = axis === 'x' ? x : y;
  if (move === 0) return value;
  const eps = 0.001;
  const minCol = Math.floor((x - half + eps) / TILE);
  const maxCol = Math.floor((x + half - eps) / TILE);
  const minRow = Math.floor((y - half + eps) / TILE);
  const maxRow = Math.floor((y + half - eps) / TILE);
  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      if (!room.isSolid(col, row)) continue;
      const cell = axis === 'x' ? col : row;
      // Recule juste contre le bord de la case touchée.
      return move > 0 ? cell * TILE - half : (cell + 1) * TILE + half;
    }
  }
  return value;
}
