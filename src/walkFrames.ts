import Phaser from 'phaser';
import { SHEET_KEY, SOURCE_TILE } from './config';

/**
 * Les personnages Tiny Dungeon n'ont qu'une image (de face).
 * On en dérive les images de marche (la licence CC0 le permet) :
 *   0 = image d'origine, 1 = pied gauche levé, 2 = pied droit levé.
 * Chaque image reçoit une marge d'un pixel et un contour sombre d'un pixel
 * pour bien détacher le personnage du sol.
 */
const SIZE = SOURCE_TILE; // 16
const PADDED = SIZE + 2; // 18
const FEET_ROW = SIZE - 2; // les pieds occupent les lignes 14 et 15
const LEFT_FOOT = { from: 3, to: 7 };
const RIGHT_FOOT = { from: 8, to: 12 };
const OUTLINE = [18, 10, 20]; // contour : presque noir, teinte violacée
const FRAME_COUNT = 3;

/** Bas des pieds, en fraction de la hauteur d'une image (pour poser le sprite au sol). */
export const FEET_ORIGIN_Y = (SIZE + 1) / PADDED;

/**
 * Crée (une seule fois) une texture de 3 images pour le personnage `frame`.
 * `monochrome` la passe en niveaux de gris, pour qu'une teinte (cyan) reste fidèle.
 */
export function createWalkFrames(scene: Phaser.Scene, frame: number, monochrome = false): string {
  const key = `walk-${frame}${monochrome ? '-mono' : ''}`;
  if (scene.textures.exists(key)) return key;

  const source = scene.textures.getFrame(SHEET_KEY, frame);
  const texture = scene.textures.createCanvas(key, PADDED * FRAME_COUNT, PADDED)!;
  const ctx = texture.context;
  for (let i = 0; i < FRAME_COUNT; i++) {
    const x = i * PADDED + 1;
    ctx.drawImage(source.source.image as CanvasImageSource, source.cutX, source.cutY, SIZE, SIZE, x, 1, SIZE, SIZE);
    if (i === 1) liftFoot(ctx, x, LEFT_FOOT);
    if (i === 2) liftFoot(ctx, x, RIGHT_FOOT);
  }
  const image = ctx.getImageData(0, 0, PADDED * FRAME_COUNT, PADDED);
  addOutline(image);
  if (monochrome) toGrayscale(image);
  ctx.putImageData(image, 0, 0);
  texture.refresh();
  for (let i = 0; i < FRAME_COUNT; i++) texture.add(i, 0, i * PADDED, 0, PADDED, PADDED);
  return key;
}

/** Remonte la semelle d'un pixel et vide la ligne du bas : le pied quitte le sol. */
function liftFoot(ctx: CanvasRenderingContext2D, x0: number, foot: { from: number; to: number }): void {
  const x = x0 + foot.from;
  const width = foot.to - foot.from + 1;
  const sole = ctx.getImageData(x, 1 + FEET_ROW + 1, width, 1);
  ctx.clearRect(x, 1 + FEET_ROW, width, 2);
  ctx.putImageData(sole, x, 1 + FEET_ROW);
}

/** Colore en sombre chaque pixel transparent qui touche (haut, bas, gauche, droite) un pixel opaque. */
function addOutline(image: ImageData): void {
  const { width, height, data } = image;
  const opaque = (x: number, y: number) =>
    x >= 0 && y >= 0 && x < width && y < height && data[(y * width + x) * 4 + 3] > 0;
  const edge: number[] = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (opaque(x, y)) continue;
      // Ne pas déborder sur l'image voisine dans la bande.
      const left = x % PADDED > 0 && opaque(x - 1, y);
      const right = x % PADDED < PADDED - 1 && opaque(x + 1, y);
      if (left || right || opaque(x, y - 1) || opaque(x, y + 1)) edge.push((y * width + x) * 4);
    }
  }
  for (const i of edge) data.set([...OUTLINE, 255], i);
}

function toGrayscale(image: ImageData): void {
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    const luma = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    px[i] = px[i + 1] = px[i + 2] = Math.min(255, 40 + luma * 1.2);
  }
}
