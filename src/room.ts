import { FRAMES, STONE_MOVE_TIME, TILE } from './config';
import type { Level } from './levels';

export interface Cell {
  col: number;
  row: number;
}

export type Dir = { x: -1 | 0 | 1; y: -1 | 0 | 1 };

/** Pierre poussable : une case, glisse d'une case à la fois. */
export interface Stone {
  cell: Cell;
  from: Cell | null; // case de départ pendant un glissement
  progress: number; // 0 → 1 pendant le glissement
  sunk: boolean; // tombée dans un creux, qu'elle comble
}

/**
 * La salle : plan fixe + état qui change pendant une boucle
 * (pierres, creux comblés, porte). `reset` remet tout comme au départ :
 * à chaque nouvelle boucle, seul l'écho garde la trace de la boucle précédente.
 */
export class Room {
  readonly cols: number;
  readonly rows: number;
  readonly width: number;
  readonly height: number;
  doorOpen = false;
  stones: Stone[] = [];
  private filled = new Set<string>();

  constructor(private readonly level: Level) {
    this.cols = level.plan[0].length;
    this.rows = level.plan.length;
    this.width = this.cols * TILE;
    this.height = this.rows * TILE;
    this.reset();
  }

  reset(): void {
    this.doorOpen = false;
    this.filled.clear();
    this.stones = this.findAll('B').map((cell) => ({ cell, from: null, progress: 0, sunk: false }));
  }

  charAt(col: number, row: number): string {
    return this.level.plan[row]?.[col] ?? '#';
  }

  find(char: string): Cell {
    const cell = this.findAll(char)[0];
    if (!cell) throw new Error(`Case « ${char} » absente du plan`);
    return cell;
  }

  has(char: string): boolean {
    return this.findAll(char).length > 0;
  }

  findAll(char: string): Cell[] {
    const cells: Cell[] = [];
    this.forEachCell((c, col, row) => c === char && cells.push({ col, row }));
    return cells;
  }

  forEachCell(fn: (char: string, col: number, row: number) => void): void {
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) fn(this.charAt(col, row), col, row);
    }
  }

  isFilled(cell: Cell): boolean {
    return this.filled.has(key(cell));
  }

  /** Une pierre occupe-t-elle cette case (ou y glisse-t-elle) ? */
  stoneAt(cell: Cell): Stone | undefined {
    return this.stones.find(
      (s) => !s.sunk && (same(s.cell, cell) || (s.from !== null && same(s.from, cell))),
    );
  }

  /** Case infranchissable pour le joueur : mur, porte fermée, creux non comblé, pierre. */
  isSolid(col: number, row: number): boolean {
    const c = this.charAt(col, row);
    if (c === '#' || (c === 'D' && !this.doorOpen)) return true;
    if (c === '~' && !this.isFilled({ col, row })) return true;
    return this.stoneAt({ col, row }) !== undefined;
  }

  /**
   * Peut-on pousser cette pierre d'une case ? La case d'arrivée doit être du sol
   * libre ou un creux à combler ; jamais une porte, la plaque, la clé ou la sortie.
   */
  canPush(stone: Stone, dir: Dir): boolean {
    if (stone.from || stone.sunk) return false;
    const to = { col: stone.cell.col + dir.x, row: stone.cell.row + dir.y };
    const c = this.charAt(to.col, to.row);
    const ground = c === '.' || c === 'S' || c === 'B' || (c === '~' && this.isFilled(to));
    return (ground || c === '~') && !this.stoneAt(to);
  }

  push(stone: Stone, dir: Dir): void {
    stone.from = stone.cell;
    stone.cell = { col: stone.cell.col + dir.x, row: stone.cell.row + dir.y };
    stone.progress = 0;
  }

  /** Fait avancer les pierres qui glissent ; une pierre arrivée dans un creux le comble. */
  update(dt: number): void {
    for (const stone of this.stones) {
      if (!stone.from) continue;
      stone.progress = Math.min(1, stone.progress + dt / STONE_MOVE_TIME);
      if (stone.progress < 1) continue;
      stone.from = null;
      if (this.charAt(stone.cell.col, stone.cell.row) === '~' && !this.isFilled(stone.cell)) {
        stone.sunk = true;
        this.filled.add(key(stone.cell));
      }
    }
  }

  /** Position affichée d'une pierre (au milieu de son glissement). */
  stonePosition(stone: Stone): { x: number; y: number } {
    const to = Room.center(stone.cell);
    if (!stone.from) return to;
    const from = Room.center(stone.from);
    const t = stone.progress;
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  }

  /** Tuile de fond d'une case (mur ou sol) selon sa place dans la salle. */
  groundFrame(col: number, row: number): number {
    const last = { col: this.cols - 1, row: this.rows - 1 };
    const c = this.charAt(col, row);
    // Sous une porte : la façade, pour qu'aucun bout de sol ne dépasse autour.
    if (c === 'D') return FRAMES.wallFace;
    if (c !== '#') {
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

const key = (c: Cell) => `${c.col},${c.row}`;
const same = (a: Cell, b: Cell) => a.col === b.col && a.row === b.row;
