import Phaser from 'phaser';
import { Room } from './room';
import { RoomScene } from './RoomScene';

const room = new Room();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  // Taille de base = la salle. EXPAND l'agrandit au maximum puis étend la zone
  // visible dans l'autre sens : les marges accueillent le joystick et le bouton.
  width: room.width,
  height: room.height,
  backgroundColor: '#1b1424',
  pixelArt: true,
  scale: { mode: Phaser.Scale.EXPAND, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [RoomScene],
});
