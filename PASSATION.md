# Passation — base du nouveau projet ÉCHO

Ce document résume ce qui a été fait dans la session cloud (décembre 2026) pour la conversation
principale du projet. Il ne contient que de la technique : le scénario et la campagne restent dans les
documents de conception.

## 1. Ce qui marche aujourd'hui

Jeu en ligne : https://lucihames.github.io/echo-kenney-test/ (téléphone : paysage ou portrait).

- **Personnage animé dans 4 directions** (vue de dos comprise), pack Ninja Adventure (CC0) :
  repos, démarrage, marche, arrêt, **pousser**, **saluer**. L'image est choisie d'après la **vitesse
  réelle** mesurée à chaque pas (collisions comprises), avec hystérésis : pas de clignotement.
- **Vraies boucles ÉCHO** : 20 s, le temps démarre au premier geste ; « Nouvelle boucle » transforme la
  boucle jouée en écho et remet toute la salle au départ. L'écho rejoue **position + geste + orientation**,
  60 fois par seconde, sans interpolation, puis reste immobile à son dernier point.
- **Pierres à pousser** (une case à la fois, seul le joueur), **creux** comblés par une pierre,
  **plaque / porte** (avec sécurité dans l'encadrement), **clé** et **sortie**.
- Trois salles de démonstration qui enchaînent ces règles (`src/levels.ts`).
- Testé dans Chromium à 844 × 390 et 390 × 844 : les trois salles sont résolues par un script qui
  pilote le clavier, le joystick tactile et les boutons, sans erreur.

## 2. Décisions techniques (à garder ou à discuter)

| Sujet | Choix | Pourquoi |
| --- | --- | --- |
| Temps | Pas fixe de 1/60 s, au plus 5 pas par image | Simulation identique sur tous les appareils |
| Mouvement | 170 u/s, 0 → pleine vitesse en 0,1 s | Démarrage et arrêt lisibles, sans glisse |
| Enregistrement | 1 échantillon par pas : `{x, y, action, facing}` | L'écho refait exactement les gestes, pas une trajectoire lissée |
| Animation | Calculée sur la vitesse **mesurée**, pas sur l'entrée | L'écho et le joueur s'animent par le même code |
| Pousser | Entrée > 50 %, vitesse réelle < 12 u/s, obstacle devant, 0,2 s d'effort, ±18 u d'alignement | Pas de poussée par accident en frôlant une pierre |
| Pierre | Glisse en 0,25 s ; occupe les deux cases pendant le glissement | Le joueur la suit case par case |
| Écho et pierre | L'écho refait le geste de pousser, mais ne déplace rien | Règle de conception : la pierre ne remplace pas l'écho, et l'écho ne pousse pas |
| Écran | `Phaser.Scale.EXPAND` : salle centrée, commandes et textes dans les marges | Ni bandes noires, ni pouce sur la salle |
| Décor | Sol et murs cuits dans une seule texture | Aucune jointure entre tuiles à une échelle non entière |

## 3. Reprendre ce travail dans le moteur existant

Le moteur historique a déjà ses plaques, sas, trous noirs, créatures, etc. Le plus simple est d'y
**importer les pièces indépendantes** de cette base plutôt que l'inverse :

1. `src/animation.ts` + `src/Character.ts` + `src/characterSheet.ts` : remplacent l'affichage des
   acteurs. Il suffit d'appeler `character.step(dt, action, facing)` après avoir posé sa position.
   Format de planche attendu : 4 colonnes (bas, haut, gauche, droite) × 7 lignes de 16 px ;
   lignes 0-3 marche, 4 bras tendus, 6 gestes. Pieds en bas de l'image (`origin 0.5, 1`).
2. `src/Recorder.ts` + `src/Echo.ts` : passer de 20 positions/s interpolées à 60 échantillons/s avec le
   geste. Si les sauts par trou noir sont reconstruits à partir des écarts de position, c'est inutile ici :
   on peut enregistrer une `action: 'teleport'`.
3. `src/room.ts` (pierres, creux) et la partie « poussée » de `src/GameScene.ts` : la poussée cardinale
   d'une case, sans traction ni chaîne, comme prévu par les maquettes.

## 4. Prochaines étapes proposées

1. **Personnage « Animation V2 »** du pack (mise à jour 8, mars 2026) : marche, poussée, ramassage,
   présentation d'objet, escalade, saut, roulade, nage, impact, mort. Il n'est pas sur GitHub : il faut
   le dossier `Actor/CharacterAnimated` de l'archive itch.io (décompresser sur le téléphone, puis envoyer
   seulement ce dossier par « Upload files » dans `public/assets/ninja-adventure/`).
2. Remplacer `samurai_blue` par un personnage plus neutre (villageois, explorateur) du pack complet.
3. Charger directement les plans JSON des maquettes validées dans `levels.ts` (même lettre par case).
4. Ajouter les gestes utiles aux énigmes : **ramasser** (clé, carte, page), **actionner un levier**
   (geste ponctuel, différent d'une plaque tenue), **montrer un objet** pour les scènes.
5. Décor : tester les tilesets du pack (sol, murs, village) pour un style cohérent avec les personnages.

## 5. Ce que le joueur pourrait faire en plus

**Avec les personnages actuels** (planche classique : saut, bras levés, signe) : sauter un petit vide ou
descendre d'un rebord, soulever ou montrer un objet, faire signe à un gardien.

**Avec le personnage « Animation V2 »** (pack complet, d'après l'annonce du pack) :

| Geste | Usage possible dans un casse-tête |
| --- | --- |
| Ramasser / poser | Porter une clé, une gemme, un poids ; le déposer ailleurs (socle, autre côté d'une grille) |
| Présenter un objet | Montrer la carte à une porte gravée, la page à un personnage (scènes) |
| Escalader | Murets, étages, chemins hauts et bas |
| Rouler | Passer sous un obstacle bas, franchir une case vite au passage d'une sentinelle |
| Nager | Traverser un bassin quand l'eau est assez basse (pompe, vanne) |
| Outil (animation d'attaque) | Actionner un levier, casser des ronces, frapper un gong, allumer une torche |
| Impact / chute | Retour clair quand un danger attrape le joueur |

**Nouvelles interactions** : levier (geste ponctuel qui bascule un état, ≠ plaque tenue), tirer une
pierre (animation à dessiner), objet lourd qui ralentit, caillou lancé qui attire une créature, lampe,
coffre / passage secret, dialogue.

**Nouveaux pouvoirs de l'écho**, rendus possibles par l'enregistrement des gestes :
- l'écho actionne un levier au moment exact où le joueur l'a fait (séquences programmées) ;
- l'écho salue un gardien à la place du joueur ;
- **signal par salut** : l'écho attend que le joueur salue pour repartir ;
- l'écho pousse « dans le vide » quand la pierre n'est plus là (indice visuel, déjà le cas).

Sélection proposée, dans l'ordre : **ramasser / poser**, **levier rejoué par l'écho**, **escalader**,
**signal par salut**, **nager quand le bassin baisse**.

## 6. Casting

Le dépôt GitHub du pack ne contient que 4 personnages : samouraï bleu (utilisé), samouraï vert et ninja
bleu (copiés), cochon (2 images). Planche : `docs/casting-disponible.png`. Les trois humains ont tous
les mêmes poses (4 directions, marche, pousser, saut, salut, bras levés), mais leur style ninja /
samouraï ne correspond pas au casting du jeu.

Le pack complet (itch.io) annonce plus de 50 personnages, plus de 30 monstres, des animaux et le
personnage Animation V2. À faire : envoyer le dossier `Actor` du pack (compressé, < 25 Mo) dans le
dépôt, faire une planche de tout le casting, puis attribuer les rôles (héros, alliés, animaux, créatures).

## 7. Ce qui n'a pas été fait

- Pas de lecture du code source du jeu principal : seule une version compilée est sur GitHub.
  Rien n'y a été modifié.
- Pas de nouveau dépôt : la création d'un dépôt est refusée depuis la session cloud. Si un dépôt privé
  vide est créé à la main, ce travail peut y être copié tel quel.
- Pas de son, pas de sauvegarde, pas de créatures.
