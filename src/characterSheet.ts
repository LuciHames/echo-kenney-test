import Phaser from 'phaser';
import { CHARACTER_KEY, SOURCE_TILE } from './config';

/**
 * Texture du personnage, découpée en images de 16 px.
 * `monochrome` en fait une copie en niveaux de gris, pour qu'une teinte (cyan) reste fidèle (écho).
 */
export function characterTexture(scene: Phaser.Scene, monochrome = false): string {
  if (!monochrome) return CHARACTER_KEY;
  const key = `${CHARACTER_KEY}-mono`;
  if (scene.textures.exists(key)) return key;

  const source = scene.textures.get(CHARACTER_KEY).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(key, source.width, source.height)!;
  const ctx = texture.context;
  ctx.drawImage(source, 0, 0);
  const image = ctx.getImageData(0, 0, source.width, source.height);
  const px = image.data;
  for (let i = 0; i < px.length; i += 4) {
    const luma = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    px[i] = px[i + 1] = px[i + 2] = Math.min(255, 40 + luma * 1.2);
  }
  ctx.putImageData(image, 0, 0);
  texture.refresh();

  const columns = source.width / SOURCE_TILE;
  const rows = source.height / SOURCE_TILE;
  for (let i = 0; i < columns * rows; i++) {
    texture.add(i, 0, (i % columns) * SOURCE_TILE, Math.floor(i / columns) * SOURCE_TILE, SOURCE_TILE, SOURCE_TILE);
  }
  return key;
}
