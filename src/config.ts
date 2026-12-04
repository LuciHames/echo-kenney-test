/** Taille d'une case de la grille, en unités du monde. */
export const TILE = 48;

/** Les tuiles Kenney Tiny Dungeon font 16 px : on les affiche ×3 pour obtenir 48. */
export const SOURCE_TILE = 16;
export const TILE_SCALE = TILE / SOURCE_TILE;

/** Déplacement du joueur. */
export const MAX_SPEED = 170; // unités/s
export const RAMP_TIME = 0.1; // s pour passer de 0 à MAX_SPEED (et inversement)
export const ACCELERATION = MAX_SPEED / RAMP_TIME; // unités/s²

/** Seuils d'animation (avec hystérésis pour éviter le clignotement). */
export const WALK_START_SPEED = 25; // passe en « marche » au-dessus
export const WALK_STOP_SPEED = 12; // repasse au « repos » en dessous
export const DIRECTION_MARGIN = 1.25; // l'autre axe doit dominer de 25 % pour changer de direction

/** Écho. */
export const ECHO_SAMPLE_RATE = 60; // positions par seconde
export const ECHO_DURATION = 20; // secondes
export const ECHO_TINT = 0x00ffff;
export const ECHO_ALPHA = 0.55;

/**
 * Spritesheet Tiny Dungeon (Tilemap/tilemap_packed.png : 12 × 11 tuiles de 16 px).
 * Les numéros correspondent aux fichiers Tiles/tile_XXXX.png du pack.
 */
export const SHEET_KEY = 'tiny-dungeon';
export const SHEET_PATH = 'assets/kenney_tiny-dungeon/Tilemap/tilemap_packed.png';

export const FRAMES = {
  floor: 48,
  wall: 40,
  plateUp: 41,
  plateDown: 42,
  doorClosed: 45,
  doorOpen: 46,
  hero: 85,
} as const;
