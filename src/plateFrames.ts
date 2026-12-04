import Phaser from 'phaser';
import { SOURCE_TILE } from './config';

/**
 * Tiny Dungeon n'a pas de plaque de pression (31/32 sont des bassins de fontaine,
 * 41 est une grille à pointes). On en dessine une, pixel par pixel, avec les
 * couleurs exactes du pack : une dalle de pierre lisse avec un carré gravé.
 *   image 0 = au repos, en relief (on voit son épaisseur et son ombre) ;
 *   image 1 = enfoncée, au ras du sol, le carré gravé s'allume en vert.
 */
const PALETTE: Record<string, string> = {
  N: '#262b44', // contour (bleu nuit du pack)
  L: '#c0cbdc', // pierre claire
  M: '#8b9bb4', // pierre
  D: '#52607c', // pierre sombre
  G: '#43e1b3', // vert lumineux (eau des fontaines)
  g: '#25956a', // vert sombre
  s: '#cf8254', // ombre sur le sable
};

const RAISED = [
  '................',
  '................',
  '..NNNNNNNNNNNN..',
  '.NLLLLLLLLLLLLN.',
  '.NLMMMMMMMMMMDN.',
  '.NLMDDDDDDDLMDN.',
  '.NLMDMMMMMMLMDN.',
  '.NLMDMMMMMMLMDN.',
  '.NLMDMMMMMMLMDN.',
  '.NLMDLLLLLLLMDN.',
  '.NLMMMMMMMMMMDN.',
  '.NDDDDDDDDDDDDN.',
  '.NDDDDDDDDDDDDN.',
  '..NNNNNNNNNNNN..',
  '..ssssssssssss..',
  '................',
];

const PRESSED = [
  '................',
  '................',
  '................',
  '................',
  '..NNNNNNNNNNNN..',
  '.NDDDDDDDDDDDDN.',
  '.NDMMMMMMMMMMMN.',
  '.NDMggggggggMMN.',
  '.NDMgGGGGGGgMMN.',
  '.NDMgGGGGGGgMMN.',
  '.NDMgGGGGGGgMMN.',
  '.NDMggggggggMMN.',
  '.NDMMMMMMMMMMMN.',
  '.NDDDDDDDDDDDDN.',
  '..NNNNNNNNNNNN..',
  '................',
];

/** Lueur au sol (24 × 8 px) affichée sous la plaque enfoncée ; dépasse autour des pieds. */
const GLOW = [
  '......GGGGGGGGGGGG......',
  '...GGGGGGGGGGGGGGGGGG...',
  '.GGGGGGGGGGGGGGGGGGGGGG.',
  'GGGGGGGGGGGGGGGGGGGGGGGG',
  'GGGGGGGGGGGGGGGGGGGGGGGG',
  '.GGGGGGGGGGGGGGGGGGGGGG.',
  '...GGGGGGGGGGGGGGGGGG...',
  '......GGGGGGGGGGGG......',
];

export const PLATE_KEY = 'pressure-plate';
export const PLATE_GLOW_KEY = 'pressure-plate-glow';
export const PLATE_UP = 0;
export const PLATE_DOWN = 1;

export function createPlateFrames(scene: Phaser.Scene): void {
  if (scene.textures.exists(PLATE_KEY)) return;
  const frames = [RAISED, PRESSED];
  const plate = scene.textures.createCanvas(PLATE_KEY, SOURCE_TILE * frames.length, SOURCE_TILE)!;
  frames.forEach((rows, i) => {
    paint(plate.context, rows, i * SOURCE_TILE);
    plate.add(i, 0, i * SOURCE_TILE, 0, SOURCE_TILE, SOURCE_TILE);
  });
  plate.refresh();

  const glow = scene.textures.createCanvas(PLATE_GLOW_KEY, GLOW[0].length, GLOW.length)!;
  paint(glow.context, GLOW, 0);
  glow.refresh();
}

function paint(ctx: CanvasRenderingContext2D, rows: string[], offsetX: number): void {
  rows.forEach((row, y) =>
    [...row].forEach((char, x) => {
      if (char === '.') return;
      ctx.fillStyle = PALETTE[char];
      ctx.fillRect(offsetX + x, y, 1, 1);
    }),
  );
}
