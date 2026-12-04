import Phaser from 'phaser';
import { SHEET_KEY, SOURCE_TILE } from './config';

/**
 * Les personnages Tiny Dungeon n'ont qu'une image (de face).
 * On en dérive les images de marche (la licence CC0 le permet) :
 *   0 = image d'origine, 1 = pied gauche levé, 2 = pied droit levé.
 * Les pieds occupent les deux dernières lignes de pixels.
 */
const SIZE = SOURCE_TILE; // 16
const FEET_ROW = SIZE - 2; // 14
const LEFT_FOOT = { from: 3, to: 7 };
const RIGHT_FOOT = { from: 8, to: 12 };
const FRAME_COUNT = 3;

/**
 * Crée (une seule fois) une texture de 3 images pour le personnage `frame`.
 * `monochrome` la passe en niveaux de gris, pour qu'une teinte (cyan) reste fidèle.
 */
export function createWalkFrames(scene: Phaser.Scene, frame: number, monochrome = false): string {
  const key = `walk-${frame}${monochrome ? '-mono' : ''}`;
  if (scene.textures.exists(key)) return key;

  const source = scene.textures.getFrame(SHEET_KEY, frame);
  const texture = scene.textures.createCanvas(key, SIZE * FRAME_COUNT, SIZE)!;
  const ctx = texture.context;
  for (let i = 0; i < FRAME_COUNT; i++) {
    ctx.drawImage(source.source.image as CanvasImageSource, source.cutX, source.cutY, SIZE, SIZE, i * SIZE, 0, SIZE, SIZE);
  }
  liftFoot(ctx, SIZE, LEFT_FOOT);
  liftFoot(ctx, SIZE * 2, RIGHT_FOOT);
  if (monochrome) toGrayscale(ctx);
  texture.refresh();
  for (let i = 0; i < FRAME_COUNT; i++) texture.add(i, 0, i * SIZE, 0, SIZE, SIZE);
  return key;
}

/** Remonte la semelle d'un pixel et vide la ligne du bas : le pied quitte le sol. */
function liftFoot(ctx: CanvasRenderingContext2D, x0: number, foot: { from: number; to: number }): void {
  const x = x0 + foot.from;
  const width = foot.to - foot.from + 1;
  const sole = ctx.getImageData(x, FEET_ROW + 1, width, 1);
  ctx.clearRect(x, FEET_ROW, width, 2);
  ctx.putImageData(sole, x, FEET_ROW);
}

function toGrayscale(ctx: CanvasRenderingContext2D): void {
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    const luma = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    px[i] = px[i + 1] = px[i + 2] = Math.min(255, 40 + luma * 1.2);
  }
  ctx.putImageData(image, 0, 0);
}
