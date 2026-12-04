# echo-kenney-test

Essai ÉCHO : déplacement et animation Phaser avec les assets Kenney (décor) et Ninja Adventure (personnage).

Mini-prototype **Phaser 3 + TypeScript (Vite)**, vue de dessus, grille de cases de 48 unités.

## Lancer

```bash
npm install
npm run dev      # serveur de développement
npm run build    # build web dans dist/ (chemins relatifs, déployable n'importe où)
npm run preview  # sert le build
```

## Commandes

- **Flèches** ou **joystick tactile** (poser le doigt dans la moitié gauche de l'écran) : se déplacer.
- **Marcher contre un mur** (ou la porte fermée) : le personnage pousse, bras tendus.
- **S** ou bouton **SALUT** : petit salut de la main (0,9 s, on ne bouge pas pendant ce temps).
- **Espace** ou bouton **ÉCHO** : un écho cyan rejoue les 20 dernières secondes de déplacement, gestes compris.
- La **plaque** ouvre la **porte** tant que le joueur ou l'écho la touche.

Captures à la taille d'un téléphone (844 × 390 en paysage, 390 × 844 en portrait) :

![Paysage : le joueur salue sur la plaque, la porte est ouverte](docs/telephone-paysage-plaque.png)
![Paysage : l'écho cyan rejoue le salut sur la plaque, le joueur attend devant la porte](docs/telephone-paysage-echo.png)
![Portrait : salut avec le bouton tactile](docs/telephone-portrait-salut.png)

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

Tuiles vérifiées sur la [planche numérotée](docs/planche-tuiles.png) et la carte d'exemple du pack :
31/32 et 43/44 sont des **bassins de fontaine murale** (le haut est dans la tuile du dessus, 19/20) et 41
une **grille à pointes** ; le pack n'a pas de plaque de pression. La plaque est donc dessinée pixel par pixel
dans `src/plateFrames.ts`, avec les couleurs exactes du pack : une dalle de pierre lisse avec un carré gravé,
en relief au repos ; enfoncée, elle descend au ras du sol et le carré s'allume en vert. Les portes 45 (fermée) et 9 (ouverte)
sont entières et se placent dans la façade, sous le haut du mur, comme dans l'exemple de Kenney.

![Plaque : au repos, enfoncée par le joueur, enfoncée par l'écho](docs/plaque-etats.png)

## Choix techniques

- **Pas de temps fixe** : la simulation avance toujours par pas de 1/60 s, quelle que soit la fréquence
  d'affichage. L'écho enregistre à chaque pas la position, le geste (aucun, pousser, saluer) et
  l'orientation, et en rejoue un par pas.
- **Animation** calculée à partir de la vitesse réelle mesurée à chaque pas, en six états :
  - *repos* : image 0 de la direction regardée ;
  - *démarrage* (0,12 s) : le personnage se tasse puis part, plus penché ;
  - *marche* : les 4 images de marche du pack, une toutes les 20 unités parcourues, plus un léger relevé
    (2 unités), écrasement / étirement et inclinaison jusqu'à 6° dans le sens du déplacement horizontal ;
  - *arrêt* (0,18 s) : le corps redescend, se tasse et bascule un peu en arrière avant de se redresser ;
  - *pousser* : joystick poussé à plus de moitié, vitesse réelle presque nulle et mur juste devant ;
    bras tendus, penché vers le mur, petit tremblement d'effort ;
  - *saluer* : main levée / baissée toutes les 0,15 s, de face.
- **Lisibilité** : cheveux sombres et habits bleus du samouraï se détachent du sol sable ; une ombre ovale
  l'ancre au sol (elle rétrécit quand le corps se relève).

![Poses dans le jeu : repos, marche, pousser, saluer, écho](docs/personnage-poses.png)
- **Écho** : version en niveaux de gris du personnage, teintée en cyan, alpha 0,55, avec la même ombre.
- **Écran de téléphone** : le jeu remplit l'écran (mode `EXPAND`) ; la salle est centrée et le joystick et
  les boutons SALUT et ÉCHO se rangent dans les marges (sur les côtés en paysage, dessous en portrait). Le décor est
  dessiné dans une seule texture pour éviter les jointures entre tuiles à une échelle non entière.
- **Aide aux coins** : si l'on pousse contre un mur à moins de 20 unités d'une ouverture (la porte), le
  personnage glisse vers elle.

![Démarrage, marche et arrêt dans les quatre directions](docs/marche-planche.png)

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/config.ts` | Constantes : grille, vitesse, rampe, hystérésis, écho, tuiles, planche du personnage |
| `src/movement.ts` | Accélération / freinage progressifs (0 → 170 u/s en 0,1 s) |
| `src/collision.ts` | Collision boîte / cases solides, axe par axe, aide aux coins |
| `src/animation.ts` | États repos/démarrage/marche/arrêt/pousser/saluer, direction et pose (image, relevé, écrasement, inclinaison) d'après la vitesse réelle |
| `src/Character.ts` | Affichage d'un personnage et de son ombre ; mesure sa vitesse réelle à chaque pas |
| `src/characterSheet.ts` | Planche du personnage, et sa version en niveaux de gris pour l'écho |
| `src/plateFrames.ts` | Dessine la plaque de pression (repos, enfoncée), couleurs du pack |
| `src/Recorder.ts` | Tampon circulaire : 60 échantillons/s (position, geste, orientation) pendant 20 s |
| `src/Echo.ts` | Rejoue l'enregistrement, un échantillon par pas, teinte cyan et transparence |
| `src/Joystick.ts` | Joystick tactile à l'écran |
| `src/room.ts` | Plan de la salle (murs, sol, plaque, porte) |
| `src/RoomScene.ts` | Scène : boucle à pas fixe, pousser / saluer, plaque et porte, boutons, mise en page sur téléphone |
