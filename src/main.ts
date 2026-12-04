import Phaser from 'phaser';
import { GameScene } from './GameScene';
import { LEVELS } from './levels';
import { Room } from './room';

const room = new Room(LEVELS[0]); // toutes les salles font 13 × 11 cases

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // Taille de base = la salle. EXPAND l'agrandit au maximum puis étend la zone
  // visible dans l'autre sens : les marges accueillent le joystick et les boutons.
  width: room.width,
  height: room.height,
  backgroundColor: '#1b1424',
  pixelArt: true,
  scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [GameScene],
});

// « ?debug » dans l'adresse : accès au jeu depuis la console (tests automatiques).
if (new URLSearchParams(location.search).has('debug')) Object.assign(window, { game });
