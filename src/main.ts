import Phaser from 'phaser';
import { TILE } from './config';
import { Room } from './room';
import { RoomScene } from './RoomScene';

const room = new Room();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: room.width,
  height: room.height + TILE, // une rangée libre en bas pour le joystick et le bouton
  backgroundColor: '#1b1424',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [RoomScene],
});
