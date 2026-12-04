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
- La **plaque** ouvre la **porte** tant que le joueur ou l'écho se tient dessus.

![Le joueur sur la plaque, la porte est ouverte](docs/capture-plaque.png)
![L'écho cyan tient la plaque pendant que le joueur attend devant la porte](docs/capture-echo.png)

## Assets

Pack [Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon) de Kenney (licence CC0), décompressé dans
`public/assets/kenney_tiny-dungeon/` avec son `License.txt`. Le jeu charge `Tilemap/tilemap_packed.png`
(tuiles de 16 px, affichées ×3 = 48 unités). Les numéros de tuiles utilisés sont regroupés dans `FRAMES`
(`src/config.ts`).

## Choix techniques

- **Pas de temps fixe** : la simulation avance toujours par pas de 1/60 s, quelle que soit la fréquence
  d'affichage. L'écho enregistre une position par pas et en rejoue une par pas : il refait exactement le
  même trajet, même sur un appareil lent.
- **Animation de marche** : les personnages du pack n'ont qu'une image, de face. `src/walkFrames.ts` en
  dérive deux images de pas (corps relevé d'un pixel, pied gauche ou droit levé). Le cycle est
  neutre → pas gauche → neutre → pas droit, avec une image toutes les 20 unités parcourues. Gauche et droite
  sont obtenues par miroir ; il n'y a pas de vue de dos.
- **Écho** : version en niveaux de gris du personnage, teintée en cyan, alpha 0,55.
- **Aide aux coins** : si l'on pousse contre un mur à moins de 12 unités d'une ouverture (la porte, par
  exemple), le personnage glisse vers elle.

![Cycle de marche](docs/capture-marche.png)

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/config.ts` | Constantes : grille, vitesse, rampe, hystérésis, écho, tuiles |
| `src/movement.ts` | Accélération / freinage progressifs (0 → 170 u/s en 0,1 s) |
| `src/collision.ts` | Collision boîte / cases solides, axe par axe, aide aux coins |
| `src/animation.ts` | Choix repos/marche et direction d'après la vitesse réelle, avec hystérésis |
| `src/Character.ts` | Affichage d'un personnage ; mesure sa vitesse réelle à chaque pas |
| `src/walkFrames.ts` | Fabrique les images de marche à partir du sprite du pack |
| `src/Recorder.ts` | Tampon circulaire : 60 positions/s pendant 20 s |
| `src/Echo.ts` | Rejoue l'enregistrement, une position par pas, teinte cyan et transparence |
| `src/Joystick.ts` | Joystick tactile à l'écran |
| `src/room.ts` | Plan de la salle (murs, sol, plaque, porte) |
| `src/RoomScene.ts` | Scène : boucle à pas fixe, plaque et porte |
