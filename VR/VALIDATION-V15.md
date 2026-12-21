# Déclic Chantier VR · V15

La V15 reprend la géométrie, les cotes, les collisions et les fiches de poste de la [V14.2](https://github.com/DigitalFactory-lab/Macon/commit/fda9831827c9ef6d5109a56a99cabd99c1d561ec). Le numéro de version apparaît au-dessus du titre de l’[accueil](https://digitalfactory-lab.github.io/Macon/VR/?v=15). Les nouvelles matières concernent le rendu 3D. Le panorama à 360° et les illustrations de secours restent des vues fixes.

## Essai dans le casque

La fluidité et le confort restent à contrôler sur chaque casque. Utiliser le même lien sur la tablette et dans le casque. Les résultats des mesures ci-dessous sont destinés à la personne qui anime.

| Vue | Manipulation | Résultat attendu |
| --- | --- | --- |
| [Prise en main](https://digitalfactory-lab.github.io/Macon/VR/vr.html?v=15) | Saisir le bloc, l’approcher, le tourner et le poser. | La texture suit la rotation de la pièce. Les deux alvéoles et le sens des lames du support restent lisibles. |
| [Vestiaire](https://digitalfactory-lab.github.io/Macon/VR/vestiaire.html?v=15) | Inspecter la coque, les bandes et les brides. Changer de fiche en binôme. | Les reflets laissent les défauts visibles. La tâche, le matériau et les exigences du poste déterminent les choix. |
| [Du plan au chantier](https://digitalfactory-lab.github.io/Macon/VR/mesure.html?v=15&depart=rue) | Viser le portail, relâcher le joystick gauche, tourner de 30° et rejoindre la façade. Mesurer puis quitter la VR. | Pas de saut de hauteur. L’historique est conservé. Le garage mesure 250 cm en bas et 247 cm en haut. |
| [Jardin](https://digitalfactory-lab.github.io/Macon/VR/mesure.html?v=15) | Partir du repère zéro de la dalle et viser le tableau proche, puis mesurer l’ouverture. | Le recul mesuré est de 84 cm pour 80 cm au plan. La largeur reste de 300 cm. |
| [Visite libre](https://digitalfactory-lab.github.io/Macon/VR/visite-simple.html?v=15) | Longer un mur, regarder le sol en biais puis entrer par la baie. | Surveiller tout scintillement des joints, perte de suivi ou saccade. Quitter en cas d’inconfort. |

## Contrôles de développement

Depuis la racine du dépôt, exécuter `node --test VR/tests/*.mjs`. Les tests simulent les entrées des manettes. Ils ne mesurent pas la fréquence d’affichage dans le casque.

En rendu local hors casque avec Three.js, la vue initiale de prise en main sur écran utilise 19 appels de dessin contre 73 en V14.2. Les deux vues utilisent 224 685 triangles et 12 textures. Les cinq groupes de pièces du banc partagent les textures du décor. Les atlas d’éclairage conservent leurs UV et leur taille de 2 048 × 2 048 pixels.

## Régénération des matières

Les fichiers WebP sont prêts à servir. Les deux scripts hors ligne utilisent Node.js et `sharp` (0.35.6 pour ce tirage). Les lancer depuis la racine du dépôt.

- `node VR/sources/textures-v15.cjs` recalcule les six matières. Pour un élément seul, ajouter son nom à la commande, par exemple `bloc`.
- `node VR/sources/ombres-v15.cjs /chemin/vers/V14.2/VR` recalcule les deux éclairages à partir des cartes initiales et des maillages correspondants. Utiliser le dossier VR de la révision indiquée plus haut pour éviter de superposer les ombres. Après une modification de la géométrie, il faut d’abord recalculer les cartes initiales et leurs coordonnées UV.

La visite libre et la prise en main utilisent le maillage `visite`. La mission de mesure utilise `releve`. Les deux ont leur propre carte de lumière.
