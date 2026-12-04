import { TILE } from './config';

/**
 * Plan de la salle, une lettre par case de 48 unités :
 *  # mur   . sol   S départ du joueur   o plaque   D porte   (espace) vide
 */
const PLAN = [
  '#############    ',
  '#...........#    ',
  '#...........#####',
  '#...........#...#',
  '#.S.........D...#',
  '#...........#...#',
  '#.........o.#####',
  '#...........#    ',
  '#############    ',
];

export interface Cell {
  col: number;
  row: number;
}

export class Room {
  readonly cols = PLAN[0].length;
  readonly rows = PLAN.length;
  readonly width = this.cols * TILE;
  readonly height = this.rows * TILE;
  doorOpen = false;

  charAt(col: number, row: number): string {
    return PLAN[row]?.[col] ?? ' ';
  }

  find(char: string): Cell {
    for (let row = 0; row < this.rows; row++) {
      const col = PLAN[row].indexOf(char);
      if (col >= 0) return { col, row };
    }
    throw new Error(`Case « ${char} » absente du plan`);
  }

  forEachCell(fn: (char: string, col: number, row: number) => void): void {
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) fn(this.charAt(col, row), col, row);
    }
  }

  isSolid(col: number, row: number): boolean {
    const c = this.charAt(col, row);
    return c === '#' || c === ' ' || (c === 'D' && !this.doorOpen);
  }

  /** Centre d'une case, en unités du monde. */
  static center(cell: Cell): { x: number; y: number } {
    return { x: (cell.col + 0.5) * TILE, y: (cell.row + 0.5) * TILE };
  }

  static cellAt(x: number, y: number): Cell {
    return { col: Math.floor(x / TILE), row: Math.floor(y / TILE) };
  }
}
