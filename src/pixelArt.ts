import Phaser from 'phaser';
import { SOURCE_TILE } from './config';

/**
 * Petits dessins pixel par pixel (16 × 16), avec les couleurs des packs,
 * pour ce que les packs n'ont pas : plaque de pression, pierre à pousser,
 * creux, creux comblé, clé. Une lettre = une couleur, « . » = transparent.
 */
const PALETTE: Record<string, string> = {
  N: '#262b44', // contour (bleu nuit du pack)
  L: '#c0cbdc', // pierre claire
  M: '#8b9bb4', // pierre
  D: '#52607c', // pierre sombre
  G: '#43e1b3', // vert lumineux
  g: '#25956a', // vert sombre
  s: '#cf8254', // ombre sur le sable
  E: '#9e5b3d', // terre (paroi du creux)
  e: '#6b3a32', // terre sombre
  K: '#1b1424', // fond du creux
  Y: '#fee761', // or clair
  O: '#feae34', // or
  o: '#d77643', // or sombre
};

/** Plaque : au repos en relief ; enfoncée au ras du sol, le carré gravé s'allume. */
const PLATE_RAISED = [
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
const PLATE_PRESSED = [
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

/** Pierre à pousser : un gros bloc arrondi, éclairé en haut à gauche. */
const STONE = [
  '................',
  '....NNNNNNNN....',
  '..NNLLLLLLMMNN..',
  '.NLLLLLLLMMMMDN.',
  '.NLLLMMMMMMMMDN.',
  'NLLLMMMMMMMMMDDN',
  'NLLMMMMMMDMMDDDN',
  'NLMMMMMMDMMMDDDN',
  'NLMMMMMMMMMDDDDN',
  'NMMMMMMMMMDDDDDN',
  'NMMMMMMMMDDDDDDN',
  '.NDMMMMMDDDDDDN.',
  '.NDDDDDDDDDDDDN.',
  '..NNDDDDDDDDNN..',
  '.ssNNNNNNNNNNss.',
  '..ssssssssssss..',
];

/** Creux fixe : on voit la paroi du fond, puis le noir. Infranchissable, pas mortel. */
const HOLLOW = [
  'ssssssssssssssss',
  'EEEEEEEEEEEEEEEE',
  'EEeEEEEEEEeEEEEE',
  'eeeeeeeeeeeeeeee',
  'eeKeeeeeKeeeeeKe',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
  'KKKKKKKKKKKKKKKK',
];

/** Creux comblé : le dessus de la pierre, au ras du sol. */
const FILLED = [
  'ssssssssssssssss',
  'NNNNNNNNNNNNNNNN',
  'NLLLLLLLLLLLLLMN',
  'NLMMMMMMMMMMMMDN',
  'NLMMMMDMMMMMMMDN',
  'NLMMMMMDMMMMMMDN',
  'NLMMMMMMMMMMMMDN',
  'NLMMMMMMMMMDMMDN',
  'NLMMMMMMMMDMMMDN',
  'NLMMMMMMMMMMMMDN',
  'NLMMMDMMMMMMMMDN',
  'NLMMMMMMMMMMMMDN',
  'NLMMMMMMMMMMMMDN',
  'NDDDDDDDDDDDDDDN',
  'NNNNNNNNNNNNNNNN',
  'ssssssssssssssss',
];

/** Clé dorée. */
const KEY = [
  '................',
  '................',
  '.....NNNN.......',
  '....NYYYYN......',
  '...NYONNOYN.....',
  '...NYN..NYN.....',
  '...NYONNOYN.....',
  '....NYYYYN......',
  '.....NYON.......',
  '.....NYON.......',
  '.....NYONNN.....',
  '.....NYOYYN.....',
  '.....NYONNN.....',
  '.....NYOYN......',
  '......NNN.......',
  '.....ssss.......',
];

export const ART_KEY = 'echo-art';
export const ART = { plateUp: 0, plateDown: 1, stone: 2, hollow: 3, filled: 4, key: 5 } as const;
const DRAWINGS = [PLATE_RAISED, PLATE_PRESSED, STONE, HOLLOW, FILLED, KEY];

/** Crée une seule texture avec tous les dessins (image n = DRAWINGS[n]). */
export function createArt(scene: Phaser.Scene): void {
  if (scene.textures.exists(ART_KEY)) return;
  const texture = scene.textures.createCanvas(ART_KEY, SOURCE_TILE * DRAWINGS.length, SOURCE_TILE)!;
  DRAWINGS.forEach((rows, i) => {
    paint(texture.context, rows, i * SOURCE_TILE);
    texture.add(i, 0, i * SOURCE_TILE, 0, SOURCE_TILE, SOURCE_TILE);
  });
  texture.refresh();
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
