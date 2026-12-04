import { TILE } from './config';
import type { Vec2 } from './movement';
import type { Room } from './room';

/** Décalage maximal corrigé automatiquement pour passer une porte ou un coin. */
const CORNER_HELP = 12;

/**
 * Déplace une boîte carrée (centre `pos`, demi-côté `half`) de `delta`
 * en la bloquant contre les cases solides. Les axes sont traités
 * séparément pour que le personnage glisse le long des murs.
 */
export function moveAndCollide(room: Room, pos: Vec2, half: number, delta: Vec2): Vec2 {
  const x = sweepAxis(room, pos.x + delta.x, pos.y, half, delta.x, 'x');
  const y = sweepAxis(room, x, pos.y + delta.y, half, delta.y, 'y');

  // Aide aux coins : bloqué en allant tout droit, on glisse vers une ouverture proche.
  if (delta.x === 0 && delta.y !== 0 && y !== pos.y + delta.y) {
    return { x: slideToOpening(room, x, y, half, delta.y, 'x'), y };
  }
  if (delta.y === 0 && delta.x !== 0 && x !== pos.x + delta.x) {
    return { x, y: slideToOpening(room, x, y, half, delta.x, 'y') };
  }
  return { x, y };
}

function sweepAxis(room: Room, x: number, y: number, half: number, move: number, axis: 'x' | 'y'): number {
  const value = axis === 'x' ? x : y;
  if (move === 0) return value;
  for (const { col, row } of overlappedCells(x, y, half)) {
    if (!room.isSolid(col, row)) continue;
    const cell = axis === 'x' ? col : row;
    // Recule juste contre le bord de la case touchée.
    return move > 0 ? cell * TILE - half : (cell + 1) * TILE + half;
  }
  return value;
}

/**
 * Cherche, à moins de CORNER_HELP unités sur l'axe `axis`, une position d'où
 * l'on pourrait avancer de `push` ; s'en rapproche d'au plus |push|.
 */
function slideToOpening(room: Room, x: number, y: number, half: number, push: number, axis: 'x' | 'y'): number {
  const along = axis === 'x' ? x : y;
  const ahead = Math.sign(push);
  for (let offset = 1; offset <= CORNER_HELP; offset++) {
    for (const sign of [-1, 1]) {
      const shifted = along + sign * offset;
      const opening =
        axis === 'x'
          ? isFree(room, shifted, y, half) && isFree(room, shifted, y + ahead, half)
          : isFree(room, x, shifted, half) && isFree(room, x + ahead, shifted, half);
      if (opening) return along + sign * Math.min(offset, Math.abs(push));
    }
  }
  return along;
}

function isFree(room: Room, x: number, y: number, half: number): boolean {
  return overlappedCells(x, y, half).every(({ col, row }) => !room.isSolid(col, row));
}

function overlappedCells(x: number, y: number, half: number): { col: number; row: number }[] {
  const eps = 0.001;
  const cells = [];
  for (let row = Math.floor((y - half + eps) / TILE); row <= Math.floor((y + half - eps) / TILE); row++) {
    for (let col = Math.floor((x - half + eps) / TILE); col <= Math.floor((x + half - eps) / TILE); col++) {
      cells.push({ col, row });
    }
  }
  return cells;
}
