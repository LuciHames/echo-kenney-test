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

/** Boucles et échos : une boucle dure LOOP_SECONDS ; l'écho rejoue un échantillon par pas. */
export const LOOP_SECONDS = 20;
export const LOOP_STEPS = LOOP_SECONDS * STEP_RATE;
export const MIN_ECHO_SECONDS = 0.5; // une boucle plus courte ne devient pas un écho
export const ECHO_TINT = 0x00ffff;
export const ECHO_ALPHA = 0.55;

/** Interactions. */
export const PUSH_DELAY = 0.2; // s à forcer contre une pierre avant qu'elle bouge
export const PUSH_ALIGN = 18; // unités : écart maximal entre le joueur et l'axe de la pierre
export const STONE_MOVE_TIME = 0.25; // s pour glisser d'une case
export const PICKUP_RADIUS = 22; // unités : distance pour ramasser la clé
export const EXIT_RADIUS = 18; // unités : distance au centre de la sortie

/** Cycle de marche : une image toutes les STRIDE unités parcourues. */
export const STRIDE = 20;

/**
 * Personnages Ninja Adventure (CC0) : planche de 4 colonnes × 7 lignes d'images de 16 px.
 * Colonnes : face, dos, gauche, droite. Lignes 0-3 : marche ; 4 : bras tendus ;
 * 5 : saut ; 6 : poses spéciales (de face).
 */
export const CHARACTER_KEY = 'character';
export const CHARACTER_PATH = 'assets/ninja-adventure/characters/samurai_blue.png';
export const SHEET_COLUMNS = 4;
export const DIRECTION_COLUMN = { down: 0, up: 1, left: 2, right: 3 } as const;
export const WALK_ROWS = [0, 1, 2, 3]; // la ligne 0 sert aussi d'image de repos
export const PUSH_ROW = 4; // bras tendus vers l'avant
/** Salut : main levée (ligne 6, colonne 3) en alternance avec la pose de repos de face. */
export const SALUTE_FRAMES = [6 * SHEET_COLUMNS + 3, 0];
export const SALUTE_DURATION = 0.9; // s
export const SALUTE_FRAME_TIME = 0.15; // s par image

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
  doorClosed: 45,
  doorOpen: 9,
  exit: 39, // escalier qui descend
} as const;
