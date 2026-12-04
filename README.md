# echo-kenney-test

Base de départ du nouveau projet **ÉCHO** : boucles temporelles, échos qui rejouent tes gestes,
pierres à pousser. **Phaser 3 + TypeScript (Vite)**, vue de dessus, cases de 48 unités, salles de 13 × 11 cases.

Jeu en ligne : https://lucihames.github.io/echo-kenney-test/ · Passation pour la suite du projet :
[PASSATION.md](PASSATION.md).

## Lancer

```bash
npm install
npm run dev      # serveur de développement
npm run build    # build web dans dist/ (chemins relatifs, déployable n'importe où)
npm run preview  # sert le build
```

Ajouter `?debug` à l'adresse expose l'objet `game` dans la console (tests automatiques).

## Commandes

- **Flèches**, **ZQSD**, **WASD** ou **joystick tactile** (moitié gauche de l'écran) : se déplacer.
- **Marcher contre une pierre** : la pousser d'une case (bien en face, 0,2 s d'effort).
- **E** ou bouton **SALUT** : petit salut de la main (0,9 s).
- **Espace** ou bouton **NOUVELLE BOUCLE** : la boucle jouée devient un écho, puis tout recommence.
- **R** ou bouton **↺** : recommencer la salle sans écho.

## Règles

- Une **boucle** dure 20 s ; le temps démarre au premier geste. À la fin, la boucle devient un écho
  (ou la salle recommence s'il n'y a pas encore d'écho).
- À chaque nouvelle boucle, **tout revient au départ** (joueur, pierres, creux, clé, porte) ; seuls les
  échos restent. Un écho rejoue sa boucle depuis le début, puis **reste immobile** là où elle s'est
  arrêtée (il continue de peser sur une plaque). Il n'a pas de collision.
- **Plaque** : la porte est ouverte tant que quelqu'un (joueur ou écho) est dessus. Elle ne se referme
  pas sur quelqu'un qui est dans l'encadrement.
- **Pierre** : seul le joueur la pousse ; l'écho refait le geste mais ne la déplace pas. Elle glisse vers
  du sol libre ou dans un **creux**, qu'elle comble ; jamais sur une porte, la plaque, la clé ou la sortie.
- **Creux** : infranchissable mais pas mortel ; comblé, on peut marcher dessus.
- **Clé** : seul le joueur la prend. **Sortie** (escalier) : il faut avoir la clé.

| Salle | Ce qu'elle apprend |
| --- | --- |
| 1 · La pierre | Pousser une pierre dans un creux pour passer. Pas d'écho. |
| 2 · La porte tenue | Boucle 1 sur la plaque, boucle 2 : l'écho tient la porte. |
| 3 · La pierre et le souvenir | L'écho tient la porte, le joueur pousse la pierre, prend la clé, revient. |

Les plans sont dans `src/levels.ts` (une lettre par case, voir l'en-tête du fichier).

![Salle 1 : pousser la pierre vers le creux](docs/salle1-pierre.png)
![Salle 2 : l'écho tient la porte pendant que le joueur prend la clé](docs/salle2-echo.png)
![Salle 3 : depuis la porte ouverte par l'écho, le joueur a comblé le creux](docs/salle3-pierre-souvenir.png)
![Portrait : textes au-dessus de la salle, boutons en dessous](docs/telephone-portrait.png)

## Assets

### Personnage : Ninja Adventure

Pack [Ninja Adventure](https://pixel-boy.itch.io/ninja-adventure-asset-pack) de Pixel-boy et AAA (licence CC0),
copié depuis le dépôt [pixel-boy/NinjaAdventure](https://github.com/pixel-boy/NinjaAdventure) : seulement trois
personnages, pas de musique. Ils sont dans `public/assets/ninja-adventure/characters/` avec `LICENSE.txt`
(origine, commit, format). Le jeu utilise `samurai_blue.png` (`CHARACTER_PATH` dans `src/config.ts`) ;
`samurai_green.png` et `ninja_blue.png` sont là pour comparer.

Chaque planche fait 4 colonnes × 7 lignes d'images de 16 px : colonnes = bas, haut (de dos), gauche, droite ;
lignes 0 à 3 = marche, 4 = bras tendus (sert à **pousser**), 5 = saut, 6 = gestes (colonne 3 : main levée,
sert au **salut**). Plus de miroir : chaque direction a ses vraies images.

![Les trois personnages, toutes les images (ligne, colonne)](docs/personnages-ninja-adventure.png)

Le dépôt GitHub du pack ne contient que ces personnages-là (thème ninja / samouraï). Le pack complet sur itch.io
(82 Mo) en a des dizaines d'autres au même format (villageois, etc.), plus neutres pour un casse-tête.

### Décor : Tiny Dungeon

Pack [Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon) de Kenney (licence CC0), décompressé dans
`public/assets/kenney_tiny-dungeon/` avec son `License.txt`. Le jeu charge `Tilemap/tilemap_packed.png`
(tuiles de 16 px, affichées ×3 = 48 unités). Les numéros de tuiles utilisés sont regroupés dans `FRAMES`
(`src/config.ts`).

Tuile 39 : escalier de sortie. Tuiles vérifiées sur la [planche numérotée](docs/planche-tuiles.png) et la carte d'exemple du pack :
31/32 et 43/44 sont des **bassins de fontaine murale** (le haut est dans la tuile du dessus, 19/20) et 41
une **grille à pointes** ; le pack n'a pas de plaque de pression. La plaque est donc dessinée pixel par pixel
dans `src/pixelArt.ts`, comme la pierre, le creux (vide et comblé) et la clé,, avec les couleurs exactes du pack : une dalle de pierre lisse avec un carré gravé,
en relief au repos ; enfoncée, elle descend au ras du sol et le carré s'allume en vert. Les portes 45 (fermée) et 9 (ouverte)
sont entières et se placent dans la façade, sous le haut du mur, comme dans l'exemple de Kenney.

![Plaque : au repos, enfoncée par le joueur, enfoncée par l'écho](docs/plaque-etats.png)

## Choix techniques

- **Pas de temps fixe** : la simulation avance toujours par pas de 1/60 s, quelle que soit la fréquence
  d'affichage. La boucle enregistre à chaque pas la position, le geste (aucun, pousser, saluer) et
  l'orientation ; l'écho en rejoue un par pas, sans interpolation : il refait exactement la même chose.
- **Ordre d'un pas** : joueur (déplacement, poussée) → enregistrement → échos → pierres → plaques et
  portes → clé et sortie → fin de boucle.
- **Animation** calculée à partir de la vitesse réelle mesurée à chaque pas, en six états :
  - *repos* : image 0 de la direction regardée ;
  - *démarrage* (0,12 s) : le personnage se tasse puis part, plus penché ;
  - *marche* : les 4 images de marche du pack, une toutes les 20 unités parcourues, plus un léger relevé
    (2 unités), écrasement / étirement et inclinaison jusqu'à 6° dans le sens du déplacement horizontal ;
  - *arrêt* (0,18 s) : le corps redescend, se tasse et bascule un peu en arrière avant de se redresser ;
  - *pousser* : joystick poussé à plus de moitié, vitesse réelle presque nulle et obstacle juste devant
    (mur, porte fermée, pierre) ; bras tendus, penché vers l'obstacle, petit tremblement d'effort ;
  - *saluer* : main levée / baissée toutes les 0,15 s, de face.
- **Lisibilité** : cheveux sombres et habits bleus du samouraï se détachent du sol sable ; une ombre ovale
  l'ancre au sol (elle rétrécit quand le corps se relève).

![Poses dans le jeu : repos, marche, pousser, saluer, écho](docs/personnage-poses.png)
- **Écho** : version en niveaux de gris du personnage, teintée en cyan, alpha 0,55, avec la même ombre.
- **Écran de téléphone** : le jeu remplit l'écran (mode `EXPAND`) ; la salle est centrée ; joystick,
  boutons et textes se rangent dans les marges (textes à gauche en paysage, au-dessus en portrait). Le décor est
  dessiné dans une seule texture pour éviter les jointures entre tuiles à une échelle non entière.
- **Aide aux coins** : si l'on pousse contre un mur à moins de 20 unités d'une ouverture (la porte), le
  personnage glisse vers elle.

![Démarrage, marche et arrêt dans les quatre directions](docs/marche-planche.png)

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/config.ts` | Constantes : grille, vitesse, rampe, hystérésis, boucle, interactions, tuiles, planche du personnage |
| `src/levels.ts` | Plans des salles, nombre d'échos permis, consigne |
| `src/room.ts` | État d'une salle : murs, porte, pierres, creux comblés ; `reset` à chaque boucle |
| `src/GameScene.ts` | Scène : boucles, pas fixe, poussée, plaques et portes, clé et sortie, textes et boutons |
| `src/movement.ts` | Accélération / freinage progressifs (0 → 170 u/s en 0,1 s) |
| `src/collision.ts` | Collision boîte / cases solides, axe par axe, aide aux coins |
| `src/animation.ts` | États repos/démarrage/marche/arrêt/pousser/saluer, direction et pose d'après la vitesse réelle |
| `src/Character.ts` | Affichage d'un personnage et de son ombre ; mesure sa vitesse réelle à chaque pas |
| `src/characterSheet.ts` | Planche du personnage, et sa version en niveaux de gris pour l'écho |
| `src/pixelArt.ts` | Dessins 16 px : plaque, pierre, creux, creux comblé, clé |
| `src/Recorder.ts` | Enregistre la boucle en cours : 60 échantillons/s (position, geste, orientation) |
| `src/Echo.ts` | Rejoue une boucle depuis son début, puis reste immobile ; cyan, transparent |
| `src/Joystick.ts` | Joystick tactile à l'écran |
