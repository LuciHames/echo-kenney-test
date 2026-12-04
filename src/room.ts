import { FRAMES, TILE } from './config';

/**
 * Plan de la salle, une lettre par case de 48 unités :
 *  # mur   . sol   S départ du joueur   o plaque   D porte
 * La première ligne est le haut du mur, la deuxième sa façade en briques.
 */
const PLAN = [
  '#############',
  '######D######',
  '#...........#',
  '#...........#',
  '#.S.........#',
  '#...........#',
  '#........o..#',
  '#...........#',
  '#############',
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
    return PLAN[row]?.[col] ?? '#';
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
    return c === '#' || (c === 'D' && !this.doorOpen);
  }

  /** Tuile de fond d'une case (mur ou sol) selon sa place dans la salle. */
  groundFrame(col: number, row: number): number {
    const last = { col: this.cols - 1, row: this.rows - 1 };
    // Sous la porte : la façade, pour qu'aucun bout de sol ne dépasse autour.
    if (this.charAt(col, row) === 'D') return FRAMES.wallFace;
    if (this.charAt(col, row) !== '#') {
      const above = this.charAt(col, row - 1);
      return above === '#' || above === 'D' ? FRAMES.floorShadow : FRAMES.floor;
    }
    if (row === 0) return col === 0 ? FRAMES.wallTopLeft : col === last.col ? FRAMES.wallTopRight : FRAMES.wallTop;
    if (row === last.row) return col === 0 ? FRAMES.wallBottomLeft : col === last.col ? FRAMES.wallBottomRight : FRAMES.wallBottom;
    if (col === 0) return FRAMES.wallLeft;
    if (col === last.col) return FRAMES.wallRight;
    return FRAMES.wallFace;
  }

  /** Centre d'une case, en unités du monde. */
  static center(cell: Cell): { x: number; y: number } {
    return { x: (cell.col + 0.5) * TILE, y: (cell.row + 0.5) * TILE };
  }

  static cellAt(x: number, y: number): Cell {
    return { col: Math.floor(x / TILE), row: Math.floor(y / TILE) };
  }
}
