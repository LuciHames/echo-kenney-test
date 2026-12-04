/**
 * Salles de démonstration. Une lettre par case de 48 unités :
 *   #  mur            .  sol             S  départ du joueur
 *   o  plaque         D  porte (ouverte tant que quelqu'un est sur une plaque)
 *   B  pierre         ~  creux (infranchissable ; une pierre poussée dedans le comble)
 *   K  clé            X  sortie (il faut avoir la clé)
 * Les deux premières lignes sont le haut du mur et sa façade.
 */
export interface Level {
  name: string;
  plan: string[];
  /** Nombre d'échos que l'on peut garder (0 = pas encore de pouvoir). */
  maxEchoes: number;
  /** Consigne affichée en haut de la salle. */
  hint: string;
}

export const LEVELS: Level[] = [
  {
    name: 'La pierre',
    maxEchoes: 0,
    hint: 'Pousse la pierre dans le creux, prends la clé, va à l’escalier.',
    plan: [
      '#############',
      '#############',
      '#.....X.....#',
      '#...........#',
      '#.S.........#',
      '#...B.......#',
      '#~~~~~~~~~~~#',
      '#...........#',
      '#.....K.....#',
      '#...........#',
      '#############',
    ],
  },
  {
    name: 'La porte tenue',
    maxEchoes: 1,
    hint: 'Reste sur la plaque, puis « Nouvelle boucle » : ton écho la tiendra.',
    plan: [
      '#############',
      '#############',
      '#.....X.....#',
      '#...........#',
      '######D######',
      '#...........#',
      '#.S.......o.#',
      '#...........#',
      '#....K......#',
      '#...........#',
      '#############',
    ],
  },
  {
    name: 'La pierre et le souvenir',
    maxEchoes: 1,
    hint: 'Ton écho tient la porte ; à toi la pierre, la clé et le retour.',
    plan: [
      '#############',
      '#############',
      '#..K........#',
      '#~~~~~~~~~~~#',
      '#.....B.....#',
      '######D######',
      '#...........#',
      '#.S.......o.#',
      '#...........#',
      '#.....X.....#',
      '#############',
    ],
  },
];
