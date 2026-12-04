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

## Assets

Pack [Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon) de Kenney (licence CC0), à décompresser tel quel
dans `public/assets/kenney_tiny-dungeon/` (avec son fichier `License.txt`). Le jeu charge
`Tilemap/tilemap_packed.png` (tuiles de 16 px, affichées ×3 = 48 unités). Les numéros de tuiles utilisés
sont regroupés dans `FRAMES` (`src/config.ts`).

## Organisation du code

| Fichier | Rôle |
| --- | --- |
| `src/config.ts` | Constantes : grille, vitesse, rampe, hystérésis, écho, tuiles |
| `src/movement.ts` | Accélération / freinage progressifs (0 → 170 u/s en 0,1 s) |
| `src/collision.ts` | Collision boîte / cases solides, axe par axe |
| `src/animation.ts` | Choix repos/marche et direction d'après la vitesse réelle, avec hystérésis |
| `src/Character.ts` | Affichage d'un personnage ; mesure sa vitesse réelle image par image |
| `src/Recorder.ts` | Tampon circulaire : 60 positions/s pendant 20 s |
| `src/Echo.ts` | Rejoue l'enregistrement (interpolé), teinte cyan et transparence |
| `src/Joystick.ts` | Joystick tactile à l'écran |
| `src/room.ts` | Plan de la salle (murs, sol, plaque, porte) |
| `src/RoomScene.ts` | Scène : assemble le tout |
