import Phaser from 'phaser';
import { SHEET_KEY, SOURCE_TILE } from './config';

/**
 * Les personnages Tiny Dungeon n'ont qu'une image (de face).
 * On en dérive un cycle de marche (la licence CC0 le permet) :
 *   image 0 = image d'origine,
 *   image 1 = corps relevé d'un pixel + pied gauche levé,
 *   image 2 = corps relevé d'un pixel + pied droit levé.
 * Les pieds occupent les deux dernières lignes de pixels.
 */
const FEET_ROW = SOURCE_TILE - 2; // 14
const LEFT_FOOT = { from: 3, to: 7 };
const RIGHT_FOOT = { from: 8, to: 12 };

/** Ordre des images dans un cycle : neutre, pas gauche, neutre, pas droit. */
export const WALK_CYCLE = [0, 1, 0, 2];

/**
 * Crée (une seule fois) une texture de 3 images pour le personnage `frame`.
 * `monochrome` la passe en niveaux de gris, pour qu'une teinte (cyan) reste fidèle.
 */
export function createWalkFrames(scene: Phaser.Scene, frame: number, monochrome = false): string {
  const key = `walk-${frame}${monochrome ? '-mono' : ''}`;
  if (scene.textures.exists(key)) return key;

  const size = SOURCE_TILE;
  const source = scene.textures.getFrame(SHEET_KEY, frame);
  const texture = scene.textures.createCanvas(key, size * 3, size)!;
  const ctx = texture.context;
  for (let i = 0; i < 3; i++) {
    ctx.drawImage(source.source.image as CanvasImageSource, source.cutX, source.cutY, size, size, i * size, 0, size, size);
  }
  for (const [i, foot] of [[1, LEFT_FOOT], [2, RIGHT_FOOT]] as const) {
    raiseBody(ctx, i * size);
    liftFoot(ctx, i * size, foot);
  }
  if (monochrome) toGrayscale(ctx, size * 3, size);
  texture.refresh();
  for (let i = 0; i < 3; i++) texture.add(i, 0, i * size, 0, size, size);
  return key;
}

/** Remonte le haut du corps d'un pixel ; la dernière ligne au-dessus des pieds est doublée. */
function raiseBody(ctx: CanvasRenderingContext2D, x: number): void {
  const body = ctx.getImageData(x, 1, SOURCE_TILE, FEET_ROW - 1);
  ctx.putImageData(body, x, 0);
}

/** Remonte la semelle d'un pixel et vide la ligne du bas : le pied quitte le sol. */
function liftFoot(ctx: CanvasRenderingContext2D, offsetX: number, foot: { from: number; to: number }): void {
  const x = offsetX + foot.from;
  const width = foot.to - foot.from + 1;
  const sole = ctx.getImageData(x, FEET_ROW + 1, width, 1);
  ctx.clearRect(x, FEET_ROW, width, 2);
  ctx.putImageData(sole, x, FEET_ROW);
}

function toGrayscale(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const image = ctx.getImageData(0, 0, width, height);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    const luma = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    px[i] = px[i + 1] = px[i + 2] = Math.min(255, 40 + luma * 1.2);
  }
  ctx.putImageData(image, 0, 0);
}
