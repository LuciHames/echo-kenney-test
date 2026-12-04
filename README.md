# echo-kenney-test

Essai ÉCHO : déplacement et animation Phaser avec les assets Kenney.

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
- **Espace** ou bouton **ÉCHO** : un écho cyan rejoue les 20 dernières secondes de déplacement.
- La **plaque** ouvre la **porte** tant que le joueur ou l'écho la touche.

Captures à la taille d'un téléphone (844 × 390 en paysage, 390 × 844 en portrait) :

![Paysage : le joueur sur la plaque, la porte est ouverte](docs/telephone-paysage-plaque.png)
![Paysage : l'écho cyan tient la plaque, le joueur passe la porte](docs/telephone-paysage-porte.png)
![Portrait : joystick tactile](docs/telephone-portrait-joystick.png)

## Assets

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
  d'affichage. L'écho enregistre une position par pas et en rejoue une par pas.
- **Animation** calculée à partir de la vitesse réelle mesurée à chaque pas, en quatre états :
  - *repos* ;
  - *démarrage* (0,12 s) : le personnage se tasse puis part, plus penché ;
  - *marche* : images de pas (pied gauche / pied droit levé, une image toutes les 20 unités), corps relevé
    jusqu'à 3,5 unités au milieu du pas, écrasement au contact (×1,07 / ×0,93) et étirement au milieu du pas
    (×0,95 / ×1,05), inclinaison jusqu'à 6° dans le sens du déplacement horizontal ;
  - *arrêt* (0,18 s) : le corps redescend, se tasse et bascule un peu en arrière avant de se redresser.
- **Lisibilité** : le personnage est le chevalier 96, en armure grise. Le héros 85 avait la peau, les cheveux
  et le pantalon de la couleur du sable (34 % de ses pixels proches du sol, contre 3 % pour le chevalier).
  Une ombre ovale au sol l'ancre au sol (elle rétrécit quand le corps se relève). Les personnages du pack
  n'existent que de face : gauche et droite par miroir, pas de vue de dos.

![Contraste avec le sol : héros 85 et chevalier 96](docs/personnage-contraste.png)
- **Écho** : version en niveaux de gris du personnage, teintée en cyan, alpha 0,55, avec la même ombre.
- **Écran de téléphone** : le jeu remplit l'écran (mode `EXPAND`) ; la salle est centrée et le joystick et
  le bouton ÉCHO se rangent dans les marges (sur les côtés en paysage, dessous en portrait). Le décor est
  dessiné dans une seule texture pour éviter les jointures entre tuiles à une échelle non entière.
- **Aide aux coins** : si l'on pousse contre un mur à moins de 20 unités d'une ouverture (la porte), le
  personnage glisse vers elle.

![Démarrage, marche et arrêt](docs/marche-planche.png)

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/config.ts` | Constantes : grille, vitesse, rampe, hystérésis, écho, tuiles |
| `src/movement.ts` | Accélération / freinage progressifs (0 → 170 u/s en 0,1 s) |
| `src/collision.ts` | Collision boîte / cases solides, axe par axe, aide aux coins |
| `src/animation.ts` | États repos/démarrage/marche/arrêt, direction et pose (relevé, écrasement, inclinaison) d'après la vitesse réelle |
| `src/Character.ts` | Affichage d'un personnage et de son ombre ; mesure sa vitesse réelle à chaque pas |
| `src/walkFrames.ts` | Fabrique les images de marche à partir du sprite du pack |
| `src/plateFrames.ts` | Dessine la plaque de pression (repos, enfoncée), couleurs du pack |
| `src/Recorder.ts` | Tampon circulaire : 60 positions/s pendant 20 s |
| `src/Echo.ts` | Rejoue l'enregistrement, une position par pas, teinte cyan et transparence |
| `src/Joystick.ts` | Joystick tactile à l'écran |
| `src/room.ts` | Plan de la salle (murs, sol, plaque, porte) |
| `src/RoomScene.ts` | Scène : boucle à pas fixe, plaque et porte, mise en page sur téléphone |
