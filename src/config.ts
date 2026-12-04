/** Taille d'une case de la grille, en unités du monde. */
export const TILE = 48;

/** Les tuiles Kenney Tiny Dungeon font 16 px : on les affiche ×3 pour obtenir 48. */
export const SOURCE_TILE = 16;
export const TILE_SCALE = TILE / SOURCE_TILE;

/** Simulation à pas fixe : 60 mises à jour par seconde, quel que soit l'affichage. */
export const STEP_RATE = 60;
export const STEP = 1 / STEP_RATE;

/** Déplacement du joueur. */
export const MAX_SPEED = 170; // unités/s
export const RAMP_TIME = 0.1; // s pour passer de 0 à MAX_SPEED (et inversement)
export const ACCELERATION = MAX_SPEED / RAMP_TIME; // unités/s²

/** Seuils d'animation (avec hystérésis pour éviter le clignotement). */
export const WALK_START_SPEED = 25; // passe en « marche » au-dessus
export const WALK_STOP_SPEED = 12; // repasse au « repos » en dessous
export const DIRECTION_MARGIN = 1.25; // l'autre axe doit dominer de 25 % pour changer de direction

/** Écho. */
export const ECHO_SAMPLE_RATE = STEP_RATE; // une position par pas, soit 60 par seconde
export const ECHO_DURATION = 20; // secondes
export const ECHO_TINT = 0x00ffff;
export const ECHO_ALPHA = 0.55;

/** Cycle de marche : une image toutes les STRIDE unités parcourues. */
export const STRIDE = 20;
/** Images du cycle (voir walkFrames.ts) : neutre, pied gauche levé, neutre, pied droit levé. */
export const WALK_CYCLE = [0, 1, 0, 2];

/**
 * Spritesheet Tiny Dungeon (Tilemap/tilemap_packed.png : 12 × 11 tuiles de 16 px).
 * Les numéros correspondent aux fichiers Tiles/tile_XXXX.png du pack.
 */
export const SHEET_KEY = 'tiny-dungeon';
export const SHEET_PATH = 'assets/kenney_tiny-dungeon/Tilemap/tilemap_packed.png';

export const FRAMES = {
  floor: 48,
  floorShadow: 50, // sol juste sous la façade du mur
  wallTopLeft: 1,
  wallTop: 2,
  wallTopRight: 3,
  wallLeft: 13,
  wallRight: 15,
  wallFace: 40, // briques vues de face
  wallBottomLeft: 25,
  wallBottom: 26,
  wallBottomRight: 27,
  plate: 41, // dalle au sol, entière dans sa tuile (31/32 sont des bassins de fontaine murale)
  doorClosed: 45,
  doorOpen: 9,
  hero: 85,
} as const;
