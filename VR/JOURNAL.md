# Déclic Chantier VR — état du projet

## 19 décembre 2026 · V7 · Accès

La visite utilise la maquette de la maison de 11 × 9 m. Le portail à deux battants de 5,60 m donne sur la rue. Une piste empierrée dessert la zone de livraison sur la droite. L’entrée piétonne reste accessible en passant devant les battants. Les arbres ont été contrôlés après le déplacement des maisons voisines.

- Base stable avant les changements de la V7 sur Quest 3, commit [ec2affa](https://github.com/DigitalFactory-lab/Macon/tree/ec2affa70ad81199da60237dd147797cdb14d4fb/VR).
- Le modèle Blender avec textures intégrées est conservé séparément sous le nom `Declic-Chantier-V7.blend`. La caméra 80 regarde le portail depuis le trottoir. Les scripts de reconstruction sont dans `VR/sources`.
- Exécuter `node VR/tests/acces.mjs` depuis la racine pour vérifier les collisions et la géométrie exportée.
- La visite sur écran permet de marcher. Le casque utilise des changements de point de vue pour éviter les déplacements imposés.

Les rendus Cycles et le modèle WebXR sont issus de la même scène Blender.

## 19 décembre 2026 · V7 · Pose libre et commandes

- [Accès au chantier](https://github.com/DigitalFactory-lab/Macon/commit/79c8cf1f33795ed6e58f71b31645be6599a6e508) et [poste de pose](https://github.com/DigitalFactory-lab/Macon/commit/3d981c3d744d3183d8366e3738d617cc0eb63a6d).
- [Poste WebXR](https://digitalfactory-lab.github.io/Macon/VR/vr.html?v=7) · Saisir avec la gâchette ou la poignée, orienter avec le poignet, relâcher pour poser. Sur les manettes Quest, A ou X remet le bloc sur la palette. B ou Y fait défiler le poste, le portail et la rue après la stabilisation du bloc. La scène reste ancrée entre deux changements de station.
- [Visite VR](https://digitalfactory-lab.github.io/Macon/VR/visite-simple.html?v=7) · Six points fixes. La gâchette gauche mène du jardin à la rue en une pression.
- [Visite sur écran](https://digitalfactory-lab.github.io/Macon/VR/?v=7#rue) · Depuis la rue, choisir « Visite libre » pour marcher. Le point de départ se trouve sur le trottoir en face du chantier.
- [Poste sur écran](https://digitalfactory-lab.github.io/Macon/VR/pc.html?v=7) · Glisser ou utiliser les commandes. Les flèches déplacent de 10 mm, Maj + flèche de 2 mm. R tourne de 5°, Maj + R de 1°. L’angle, le décalage en profondeur et le débord en bout sont indicatifs.
- Le bloc de 39 × 19 × 19 cm se pose par gravité. La saisie préserve le point de prise. La simulation utilise des enveloppes de collision simplifiées et un seul bloc mobile. Elle ne modélise ni le mortier frais ni la résistance d’un ouvrage. La validation métier reste à faire.
- Le projet livré ici est la version WebXR. La migration vers Unreal et la production d’un APK restent distinctes.

### Reprise et contrôles

Le modèle de référence est la version V7 sauvegardée dans Blender. Pour modifier l’accès depuis le modèle de départ, utiliser « Declic-VR-V6-1-Jardin.blend » avec le script de construction. Pour modifier directement la V7, ouvrir « Declic-Chantier-V7.blend » et reprendre à l’export. Les deux fichiers Blender sont conservés séparément du site.

Depuis la racine du dépôt, avec Blender 4.3.2, Python, NumPy, OpenEXR, pyoidn et ImageMagick disponibles, les commandes de génération sont les suivantes.

```sh
blender -b Declic-VR-V6-1-Jardin.blend --python-exit-code 1 -P VR/sources/acces.py
blender -b Declic-Chantier-V7.blend --python-exit-code 1 -P VR/sources/export.py
bash VR/sources/rendus.sh rue jardin seuil baie interieur cuve joints portail
```

Le moteur de pose commun est dans `atelier7.js` et `physique7.js`. Les contrôleurs et le suivi utilisent `tracking7.js` et `session7.js`. Le moteur [cannon-es 0.20.0](https://www.npmjs.com/package/cannon-es/v/0.20.0) a été intégré localement au format ES module, avec les exports Body, Box, Vec3 et World. La licence MIT est incluse dans `LICENSE-cannon.txt`.

Les contrôles suivants ont été exécutés sous Node.js 24.

```sh
node VR/tests/acces.mjs
node VR/tests/pose.mjs
node VR/tests/stabilite.mjs
node VR/tests/session.mjs
```

La visite, la souris, la mise en page mobile et le chargement des deux pages VR ont également été vérifiés dans Chromium. Les tests de suivi et des manettes sont simulés.

**Prochaine vérification sur casque** — sur Quest 3, contrôler le confort du suivi, poser à plusieurs endroits du muret dont un bloc décalé, faire tomber le bloc, le rappeler puis aller au portail et revenir. Répéter sur VIVE Focus Vision et vérifier les boutons reconnus par son navigateur.

## 20 décembre 2026 · V8 · Contrôle des baies en binôme

[Essayer le mètre](https://digitalfactory-lab.github.io/Macon/VR/mesure.html?v=8) · [Plan de référence A3](https://digitalfactory-lab.github.io/Macon/VR/Declic-Chantier-VR-RDC.pdf) · [Comparer les rendus](https://digitalfactory-lab.github.io/Macon/VR/rendu.html?v=8)

La mission reprend le plan pédagogique du rez-de-chaussée de 11 × 9 m. Imprimer le plan à 100 % sur A3 pour conserver l’échelle 1/50. Le stagiaire avec le plan identifie la façade et l’angle, puis guide son collègue sans annoncer les cotes. Celui qui porte le casque mesure l’ouverture en bas et en haut puis le retrait depuis la mire rouge et blanche. À chaque fois, il annonce ses deux points et la distance en centimètres. Les deux stagiaires comparent les relevés au plan et expliquent ce qu’ils signaleraient au chef d’équipe. Ils échangent les rôles pour le garage.

- Dans le navigateur du casque, sélectionner « Entrer en VR ». Une pression sur la gâchette fixe le crochet. Une deuxième pression arrête le ruban. Viser les deux cercles de même hauteur pour inscrire le relevé. A ou X et la poignée rembobinent le mètre. B ou Y change de façade. Les deux boutons du cadran fonctionnent aussi à la gâchette.
- À la souris ou au toucher, sélectionner les deux points. Les onglets « Jardin » et « Rue » conservent les relevés de chaque façade tant que la page reste ouverte. Le bouton « ? » permet de remettre les deux fiches à zéro pour le groupe suivant.
- La mesure libre est limitée au plan de chaque baie. Les repères se trouvent à 30 et 110 cm au-dessus de la dalle. Le mètre s’accroche aux arêtes de la géométrie exportée. La mire prolonge l’angle de dalle dans le plan de mesure. Le cadran est fixé à la façade.
- Les écarts sont propres à la mission. La visite et la pose du bloc gardent la géométrie V7. Les améliorations d’éclairage et de matières de cette étape concernent les deux postes du mètre.

<details>
<summary>Corrigé pour le formateur</summary>

| Ouverture et repère sur le plan, côté rue en bas | Plan | Mesures du chantier V8 | Constat |
| --- | --- | --- | --- |
| Séjour, angle supérieur droit | Baie de 300 cm à 80 cm de l’angle | Bas 300 cm, haut 300 cm, retrait 84 cm | Les deux tableaux sont déplacés de 4 cm vers la cuisine. La largeur seule ne révèle pas l’écart. |
| Garage, angle inférieur gauche | Baie de 250 cm à 60 cm de l’angle | Bas 250 cm, haut 247 cm, retrait 60 cm | Les trois rangs supérieurs du tableau droit réduisent l’ouverture de 3 cm. |

Les deux décalages ont été créés pour l’exercice. Les mesurer ne permet pas de conclure à une tolérance d’exécution. Faire préciser ce qui doit être contrôlé sur place et à qui transmettre l’écart. Ce support pédagogique reste à valider avec Construform.

</details>

### Reprise du projet et essais

- [Dernière version V7](https://github.com/DigitalFactory-lab/Macon/tree/668135aef6dcd5c2dcf233971a3eb099b99aaea4/VR) · [Variante de la maquette et plan](https://github.com/DigitalFactory-lab/Macon/commit/a055fc792ae0b87301bf3ca3de78c8cd3d37ee96) · [Mètre et commandes](https://github.com/DigitalFactory-lab/Macon/commit/966fb81054deef0572b666190366f55c94f6c7a4).
- `releves.js` lit les triangles de la dalle et des blocs. `ruban.js` dessine l’outil et le cadran. `vr-mesure.js` traite les rayons et les boutons. `session7.js` reste commun aux trois activités VR.
- `lumiere.py` produit une texture commune d’éclairage et les coordonnées correspondantes. Il calcule la visibilité du soleil et l’occlusion sur la géométrie fixe, avec Blender en arrière-plan. `lumiere.js` et `matieres.js` appliquent ces données à la scène. La comparaison montre trois paires de captures issues du même modèle WebXR, avec la même position de caméra et sans le mètre.
- Après tout changement de géométrie, régénérer ensemble les fichiers de la mission et de l’éclairage. Les commandes suivantes partent de la racine du dépôt avec le fichier Blender V7, Blender 4.3.2, Python, NumPy, SciPy, Pillow et Node.js 24.

```sh
blender -b Declic-Chantier-V7.blend -t 4 --python-exit-code 1 -P VR/sources/releve.py
python VR/sources/lumiere.py
for test in VR/tests/*.mjs; do node "$test" || exit 1; done
```

Les essais sur écran couvrent les six relevés, les mesures en biais, les deux sens de lecture, la remise à zéro, les commandes tactiles simulées et la comparaison avant/après. Le suivi et les manettes ont été simulés. Il reste à vérifier la fluidité, la taille du texte, la stabilité de la visée, le changement de façade et le retour au menu sur Quest 3 et VIVE Focus Vision. L’application autonome sous Unreal reste à développer.

## 20 décembre 2026 · V9 · Huit missions en binôme

L’[accueil](https://digitalfactory-lab.github.io/Macon/VR/?v=9) regroupe les missions, la visite et la prise en main. La mission 03 donne accès au mètre sur écran et en WebXR. Les autres missions se travaillent sur écran et en discussion à deux. Les commandes de manipulation restent accessibles dans la prise en main.

- Chaque situation propose une piste, une relance liée au choix ou au calcul, un nouvel essai et une démarche expliquée. Une question invite le binôme à reformuler ce qu’il a compris. La mission 07 propose un premier rang à déplacer sur un schéma coté. La mission 08 invite à préparer un message avant d’examiner les exemples.
- L’[espace binôme](https://digitalfactory-lab.github.io/Macon/VR/?v=9#binome) affiche le plan A3 à l’indice B. Les mesures sont annoncées oralement et saisies sur tablette. Elles restent dans l’onglet du navigateur. Les deux appareils fonctionnent indépendamment. Effacer les relevés avant de changer de binôme.
- Les consignes sur le ciment s’appuient sur la [fiche Holcim Belgique du 1er septembre 2025](https://www.holcim.be/sites/belgium/files/2023-01/sds-cement-holcim-belgique-v3.0-fr.pdf). Les dimensions, livraisons et calculs des exercices sont des cas pédagogiques.
- La visite et la manipulation emploient désormais leur propre éclairage précalculé sur la géométrie de visite. Pour le reconstruire, exécuter `DF_SCENE=visite python VR/sources/lumiere.py`. Le mètre conserve la géométrie et les écarts de l’exercice.
- La version est prévue pour un navigateur. Les essais sur ordinateur et les simulations des commandes doivent encore être complétés sur Quest 3 et VIVE Focus Vision.
## V10 · Choisir les contrôles

- Mission 01. Le stagiaire formule une hypothèse avant d’examiner les fiches et les caractéristiques proposées. Le retour porte sur le critère à vérifier. Les exemples de produits sont fictifs, les exigences de l’exercice reprennent la FDS Holcim du 1er septembre 2025, notamment les rubriques 6.3 et 8.
- Mission 02. La branche « Rue en VR » place l’observateur face au chantier depuis la rue. Son partenaire le guide avec le plan.
- Mission 03. Le mode par défaut affiche les trois dernières prises dans l’ordre et ne préjuge pas de leur pertinence. Les cibles ainsi que les légendes de position sont retirées. La mire physique matérialise la référence du plan. Une aide de visée latérale facilite l’accroche, et le ruban se met de niveau à 8 cm ou moins sur le même rang entre deux arêtes différentes. Ce réglage de confort ne définit aucune tolérance de chantier. Le mode guidé reste disponible avec le paramètre mode=guide. Un changement de mode recharge la scène et vide son historique.
- Le contrôle se fait en binôme sur la tablette. Les appareils ne communiquent pas directement. Les essais simulés couvrent le départ depuis la rue, les deux manettes, des mesures libres, le relevé en diagonale et le changement de façade. À valider physiquement dans les casques.

## 20 décembre 2026 · V11 · Se déplacer au pointeur

La [visite libre](https://digitalfactory-lab.github.io/Macon/VR/visite-simple.html?v=11), le départ rue de la mission 02, le [mètre de la mission 03](https://digitalfactory-lab.github.io/Macon/VR/mesure.html?v=11) et la [manipulation du bloc](https://digitalfactory-lab.github.io/Macon/VR/vr.html?v=11) partagent les mêmes commandes WebXR.

- Pousser le joystick gauche vers l’avant et viser avec la manette gauche. Relâcher sur le cercle vert pour rejoindre le point choisi. Tirer vers soi pour annuler. Une croix rouge indique un trajet ou un point d’arrivée inaccessible. La portée maximale d’un déplacement est de 6 m.
- Incliner le joystick droit à gauche ou à droite pour pivoter de 30° autour de la tête. Le ramener au centre avant de recommencer. Une brève coupure de l’image sépare les deux vues.
- Le passage doit être dégagé sur tout le trajet. Les raccourcis vers des vues fixes restent accessibles séparément. La visite utilise les gâchettes. Les deux autres activités utilisent B ou Y.
- Le mètre se présente à l’extérieur du séjour et du garage. Sur une même façade, le crochet reste accroché pendant un déplacement. Un changement de façade rembobine le ruban et conserve les relevés de chacune. Les commandes de déplacement sont suspendues lorsqu’on tient le bloc et tant qu’il bouge.
- Après une modification de la géométrie, relancer `python VR/sources/navigation.py` pour reconstruire les deux cartes de passage, puis `for t in VR/tests/*.mjs; do node "$t" || exit 1; done` depuis la racine du dépôt. Les captures des écrans d’entrée proviennent de la scène WebGL avec manettes simulées.
- Les essais sur ordinateur vérifient les trajets, la rotation, l’annulation, le suivi interrompu, les interactions et le retour à l’écran. Les essais physiques sur Quest 3 et VIVE Focus Vision restent à faire pour évaluer la sensibilité des joysticks, la fluidité et le confort.

## 20 décembre 2026 · V12 · Deux missions en binôme

L’[accueil](https://digitalfactory-lab.github.io/Macon/VR/?v=12) sépare les deux missions VR des quatre ateliers complémentaires sur écran. Les QR codes ouvrent les mêmes consignes sur la tablette. Les deux personnes se parlent et échangent les rôles. Les appareils fonctionnent indépendamment.

- [Vestiaire](https://digitalfactory-lab.github.io/Macon/VR/vestiaire.html?v=12) et [fiches de prévention](https://digitalfactory-lab.github.io/Macon/VR/?v=12#documents). Le binôme contrôle le matériel pour l’accès au chantier, le mortier et la découpe. La gâchette et la poignée permettent de saisir les objets. Tourner le poignet ou utiliser A/X, puis relâcher sur le mannequin. B/Y repose un objet ou ramène au poste. Les situations sont fictives. Les documents consultés sont identifiés dans les fiches. Le formateur et le conseiller en prévention doivent vérifier les situations avant une formation sur un poste réel.
- [Du plan au chantier](https://digitalfactory-lab.github.io/Macon/VR/?v=12#mission-02) et [plan de travail](https://digitalfactory-lab.github.io/Macon/VR/?v=12#plan). Le binôme reconstitue deux cotes puis compare la position et la largeur des baies. Les relevés du binôme restent dans l’onglet de la tablette. Les effacer à la fin de l’exercice. La version VR démarre dans la rue et le mètre apparaît devant les façades. Sur écran, les vues de travail sont directement accessibles.
- Les contrôles automatisés de la V11 sont complétés par `node VR/tests/equipement.mjs`. La simulation porte sur les deux manettes, l’utilisation du panneau, les trois étapes et les collisions du local. Le vestiaire a été ajouté dans la scène 3D dynamique. Les panoramas fixes et le fichier Blender d’origine sont inchangés.
- Essais physiques restant à faire sur Quest 3 et VIVE Focus Vision. Vérifier la lisibilité du panneau, la précision du geste, le confort de déplacement et le passage de casque entre partenaires.

La simulation des conséquences d’une erreur et l’interface du formateur restent prévues pour une étape ultérieure.

## 22 décembre 2026 · Fond sonore de campagne

`ambiance.js` et `sons/` remplacent la route et le vent de synthèse. Un fond d’oiseaux lointains, des oiseaux posés dans les arbres, les haies et sur les toits, et toutes les 35 à 70 secondes un marteau ou une scie au loin. Les bruits des objets et des pas sont inchangés, dans `bruitages.js`.

- `partition()` décide qui chante, quand et d’où. Les niveaux et les silences se règlent dans `habitudes`, le fond dans `fond()`, l’outil dans la même fonction `partition()`.
- Les fichiers sont chargés seulement quand le son est activé. Dans le vestiaire, la campagne est étouffée.
- Les enregistrements sont libres de droits, voir `sons/SOURCES.md`. Ils se refont avec `sources/son/fabriquer.py`.

## 22 décembre 2026 · Rendu soigné

Le rendu soigné est celui de toutes les pages, sans réglage. `?qualite=normale` revient à l’ancien rendu sur l’appareil, s’il saccade. `?qualite=haute` rétablit le rendu soigné et `?qualite=max` ajoute une image plus nette dans le casque. Les photos des pages et les trois panoramas ont été refaits avec ce rendu.

Chaque fichier modifié reçoit un nouveau numéro `?v=` partout où il est appelé. Sans cela, les casques gardent l’ancienne version en mémoire.

- `voisinage.js` et `voisins/` · Maisons en brique, vitrages avec une pièce et des reflets, pelouses, haies et lisière.
- `chantier.js` et `chantier/` · Lumière calculée dans Cycles avec soleil, ciel et rebonds. Grandes faces dans une carte de 4096 × 2048, petits objets éclairés par sommet. Terre, concassé, enrobé et blocs tirés de vrais reliefs. L’alpha de la carte contient la part du soleil, celui des matières leur clarté à l’ombre.
- La maquette `visite` et celle du mètre `releve` ont chacune leur lumière. Toute modification de `visite.dat` ou `releve.dat` demande de relancer `cuire.py` puis `exporter_chantier.py`. Si le nombre de triangles ne correspond plus, les pages s’ouvrent avec l’ancienne lumière et un avertissement dans la console. `tests/chantier.test.mjs` signale aussi les formes simplement déplacées.
- Les scripts sont dans `sources/paysage`, avec leurs paramètres en tête de fichier. Ordre pour le voisinage : `haie`, `rameaux`, `cime`, `gazon`, `brique`, `interieurs`, `lisiere`, `cuisson`, `exporter_voisins`. Pour le chantier : `sols`, `matieres`, `detail`, `cuire`, `exporter_chantier`. Il faut Python avec bpy 5.3, NumPy, SciPy, OpenCV, Pillow et pyoidn.

## 22 décembre 2026 · Vestiaire en rendu soigné

`local.js` et `local/` donnent au vestiaire, au mannequin et aux équipements la même qualité que le chantier. Aucune forme n’a bougé. Sans ces fichiers, ou avec `?qualite=normale`, le vestiaire garde son ancien aspect.

- **Lumière** · Néons, jour de la porte, tache de soleil et rebonds calculés dans Cycles. Les murs, le sol et le mobilier ont leur carte de 2048 × 1024. Le mannequin porte sa lumière aux sommets. Les objets que l’on déplace prennent la lumière de l’endroit où ils se trouvent, mesurée en 576 points du local.
- **Matières** · Seize tuiles de 512 px dans `matieres.webp` : tôle peinte, sol pastillé, hêtre, serge, maille, cuir, caoutchouc, plastique, etc. La correspondance entre les teintes et les matières se trouve dans `parTinte`, les réglages dans `murs` et `etoffes`. Une teinte ajoutée à un équipement devient du plastique tant qu’elle n’est pas inscrite dans `parTinte`.
- **Défauts à repérer** · Classe `marque`, sans reflet ni ombre. L’écart de couleur entre le défaut et ce qui l’entoure a été mesuré sur seize vues, il est supérieur à celui de l’ancien rendu, ou égal à 1 % près. Ne pas ajouter de griffes, de plis marqués ni d’usure sur les équipements : ils passeraient pour des défauts.
- **Formes et lumière vont ensemble** · Après un changement dans `cabine.js`, `tenue.js` ou `protections.js`, `tests/local.test.mjs` signale les pièces à recalculer. En attendant, ces pièces restent utilisables. Le local reprend son ancien aspect et un équipement perd seulement ses ombres de creux.
- Pour recalculer, depuis `sources/vestiaire` : `node extraire.mjs`, `python3 tuiles.py`, `python3 ao.py -- 64`, `python3 cuire_local.py -- 144 cartes sommets sondes`, `python3 cuire_local.py -- 48 cartes sommets sondes appoint`, `python3 cuire_local.py -- 220 reflet`, puis `python3 exporter_local.py`. Compter environ une demi-heure sur deux cœurs.
- `finitions.js` est partagé par quatre modules, qui doivent tous l’appeler avec le même numéro.

## 22 décembre 2026 · Des mains et une montre dans le casque

Deux mains translucides remplacent les manettes sur les quatre pages du casque. Le panneau « Quitter la VR » et « Son » ne flotte plus dans la vue : il est rangé dans la montre du poignet gauche.

- `mains.js` et `mains/` · Les doigts suivent le rayon de la manette et se ferment avec la gâchette et la poignée, à moitié quand un objet est tenu. La transparence se règle dans `fragment` (`mix(.78,.98,r)` : au centre, au bord). Les manettes stylisées de l’atelier du bloc servent toujours aux calculs, seul leur dessin est masqué.
- `sortie.js` · Le menu s’ouvre quand le cadran fait face aux yeux, que les yeux le regardent et que l’avant-bras passe devant soi ou se lève. Il reste fermé quand un objet est tenu ou qu’un déplacement est en cours. On choisit avec le rayon et la gâchette de la main droite, ou en gardant l’index droit une demi-seconde sur le bouton. Les seuils sont dans `regarder()`.
- Si la manette gauche est éteinte ou si `mains.dat` manque, le panneau attend à gauche, hors du champ de vision, sans suivre le regard.
- Dans la visite libre, la poignée latérale ne quitte plus la VR : elle ferme la main.
- Les rayons et l’arc de déplacement partent du bout de l’index et finissent au point réellement visé (`boutDoigt` dans `mains.js`).
- Ce sont des mains d’homme, tirées du corps libre de MakeHuman (CC0, voir `mains/LICENCE.md`). Elles se refont avec `sources/mains` : carrure dans `FORME`, `FORCE`, `EPAISSEUR` et `POUCE_FORT`, pose des doigts dans `REPOS` et `PRISE`, écart entre les deux mains dans `OUVERTURE`. Veines, tendons, plis et ongles sont dessinés par `relief.py`.
- `tests/mains.test.mjs` contrôle le modèle, le geste d’ouverture, les gestes de travail qui ne doivent rien ouvrir, le rayon, le toucher et le panneau de secours.
- À essayer dans un vrai casque : le confort du geste et l’angle des mains, surtout sur VIVE Focus 3, dont la poignée est inclinée autrement que celle du Quest.

## 22 décembre 2026 · Entrer en VR sur le casque HTC

Sur un casque HTC et son navigateur, l’entrée en VR restait noire, sans autre issue que de fermer le navigateur. Tout le chantier, environ 250 Mo d’images et une trentaine de programmes graphiques, partait d’un coup dans la première image du casque. Le Quest 3 encaisse cette attente, pas le HTC.

- `prechauffe.js` · Chaque page VR prépare maintenant tout avant d’activer « Entrer en VR », objet par objet, avec un pourcentage à l’écran. Un objet ajouté à la scène avant l’appel de `preparer()` est pris en compte sans rien faire de plus. Un objet créé pendant la séance ne l’est pas : le garder léger.
- `attente.js` · Dans le casque, un fond clair et « Un instant, le décor arrive » remplacent le noir si l’attente dépasse une seconde. En cas de suivi perdu, la vue s’assombrit comme avant, avec une phrase.
- `session7.js` · Sans aucune image au bout de 25 secondes, la VR se referme toute seule. Un casque qui annonce toujours une position « estimée », qui ne se déclare jamais « visible » ou qui se recentre sans arrêt affiche quand même le chantier.
- `trace.js` · Si le navigateur a dû être fermé, la page dit à la visite suivante à quelle étape la VR s’est arrêtée.
- `essai.html` · Page d’essai à garder pour tout nouveau casque, sans lien depuis l’accueil. Essai 1 : quatre couleurs numérotées, sans contours lissés puis avec, puis 260 Mo d’images. Essai 2 : le chantier préparé avant l’entrée. Essai 3 : le même chantier avec sept réglages d’image, pour choisir le plus fluide. Les images par seconde s’affichent en dessous et restent en mémoire.
- Essayé sur un vrai casque HTC : dans la page d’essai, les quatre couleurs, le chantier, les mains et la sortie par la montre fonctionnent, à 57 images par seconde. Fluidité à améliorer.
- Pas d’accent dans le nom d’un `ShaderMaterial` : les anciens Firefox refusent alors tout le programme, et l’objet disparaît.

## 22 décembre 2026 · Moins de scintillement, moins de travail pour le casque

Essai 3 sur un vrai HTC, avant ces changements : A 70, B 71, C 84, D 85, E 84, sans arbres 87, écran vide 90. Les contours scintillaient partout, presque pas sur Quest.

- **Cause du scintillement** · Le navigateur des HTC est de la famille Firefox. Son code refuse le lissage demandé pour l’image du casque (`XRWebGLLayer`, « antialiasing is not supported »). `lissage.js` dessine alors le chantier dans une image à quatre échantillons par pixel, puis la copie dans celle du casque. Il ne s’active que si le navigateur a répondu non : rien ne change sur Quest.
- **Bord des feuilles** · Three.js r160 remet l’opacité à 1 après la découpe, le bord n’était donc réparti sur aucun casque. `bordReparti`, dans `model.js`, corrige les arbres, les haies et la lisière.
- **Brume** · La même version oublie de convertir la teinte de la brume et du fond dans le casque. Les lointains y étaient plus sombres et plus bleus qu’à l’écran. Corrigé au début de la séance dans `session7.js`, à retirer si Three.js est mis à jour.
- **Arbres** · Les deux tiers d’un plan d’arbre sont vides. `silhouettes.js` découpe chaque vue au plus près des feuilles, et les trois plans ne font plus qu’une forme. Après un changement des images `feuillage*.webp`, relancer `sources/paysage/silhouettes.py`.
- **`allege.js`** · Ce qui cache est dessiné avant ce qui est caché, les faces arrière des formes fermées sont laissées de côté, et l’intérieur du vestiaire n’est dessiné que si on le voit par la porte. Dans le vestiaire, le dehors disparaît quand la porte n’est pas dans le champ de vision. Un nouvel élément du décor posé directement dans la scène gagne à être ajouté à `RANG`. Au départ de la visite : 35 dessins par œil au lieu de 79, et 40 % de pixels calculés en moins. Images contrôlées sur 26 points de vue, dans les deux maquettes.
- **Réglage par casque** · À la fin de l’essai 3, `essai.html` garde dans le navigateur du casque le réglage lissé le plus net qui reste fluide. L’appli s’en sert ensuite. Relancer l’essai 3 pour le refaire. Sans effet sur un navigateur qui lisse lui-même.
- Pour de très petits mouvements de tête, la part de pixels qui sautent passe de 0,54 % à 0,10 % sur HTC. Elle était de 0,22 % sur Quest.
- `tests/allege.test.mjs` contrôle la porte du vestiaire et la remise en état en sortant.

## 22 décembre 2026 · Bois en matières réalistes, banc du vestiaire refait

Deux remarques sur le vestiaire et le chantier : une latte du banc paraissait pleine et les autres creuses, et le bois manquait de matière.

- **Banc** · Les côtés des lattes avaient été retirés avec les faces jugées cachées, parce que l’espace entre deux lattes faisait moins de 12 mm. La règle de `geo_local.py` passe à 5 mm pour le bois. Le banc a maintenant quatre lattes égales de 28 mm, boulonnées sur deux traverses d’acier. La lumière du local a été recalculée.
- **`sources/bois/`** · `planche.c` calcule un tronc en volume (cernes, fibres, nœuds, fentes) et y débite les planches. Dessus, chants et bouts se répondent. S’y ajoutent le trait de scie, les clous, le grisaillement, la terre et le ciment. `fabriquer.py` écrit `chantier/bois.webp`, `local/bois.webp`, leurs hauteurs `-h.webp` et les découpes dans `planches.js`.
- **`planches.js`** · Donne à chaque pièce de bois sa découpe selon sa forme : planche, palette, patin, montant, rondin, bout, porte, manche. Le relief est lu dans l’image des hauteurs et réagit au soleil calculé. L’établi de la mission maçonnerie s’en sert aussi.
- **Lumière du chantier** · La planche posée par terre partageait sa place dans la carte avec le sol, d’où des taches sombres. `degage` les corrige à l’export, sans refaire le calcul.
- **Sol** · Les deux nappes de terre se rejoignent en z = -9 sans se toucher partout : on voyait des traits noirs. Un rebord de 5 cm les ferme (`ourlet`, dans `chantier.js`).
- **Visite** · Le panneau au-dessus de la table d’examen était noir. Il reçoit un tableau clair (`poste.js`), celui que la lumière du local prévoyait.
- Images en mémoire graphique : 288 Mo au lieu de 250. Pas de scintillement en plus.
- `tests/planches.test.mjs` contrôle que chaque face de bois tient dans sa découpe.

## 22 décembre 2026 · Réglage de départ des casques HTC

Essai 3 sur un vrai HTC, avec le bois et la scène allégée : A sans lissage 85, B ×4 en taille normale 77, C ×2 89, D ×4 à 82 % 89, E ×4 à 68 % 88, F ×4 sans les arbres 84, G écran vide 90.

- Le réglage C tient 89 images par seconde, mais deux échantillons laissent encore plus de la moitié du scintillement. À quatre échantillons et 85 % de la taille, quatre à cinq fois moins de pixels sautent. L’image est un peu plus douce.
- `qualite.js` part donc de quatre échantillons et 85 % sur les navigateurs de la famille Firefox. Rien ne change sur Quest. Un choix à deux échantillons gardé dans un casque est oublié.
- L’essai 3 ne propose plus que des lissages à quatre échantillons, de 100 à 78 % de la taille, et garde le plus grand qui tient 95 % du rythme de l’écran vide. Il devient facultatif.
- `tests/qualite.test.mjs` contrôle le réglage selon le casque.


## 23 décembre 2026 · Mission 03 · Combien de blocs ?

Un binôme monte un mur dans le séjour. Dans le casque, on mesure et on annonce. Sur la tablette, l’autre calcule avec la règle de trois. Le mur se monte avec le nombre exact qu’on a entré : il reste ouvert, il est complet, ou des blocs restent sur la palette. La tablette ne dit jamais si le calcul est juste.

- **Pages** · `blocs.html` pour le casque et l’écran, `./#blocs` pour la tablette, `./#mission-03` pour la consigne et le code QR (`blocs.png`). `blocs.html#mur-2` ouvre directement un mur. Les missions à venir commencent à 04.
- **`murs.js`** · Les trois murs, en mètres, joints compris. Mur 1 : 4 × 2, porte de 0,80, 80 blocs. Mur 2 : 3,60 × 2 à côté d’un bout déjà monté, porte de 1 m, 65 blocs. Mur 3 : 4 × 2, fenêtre de 1,20 × 1, 85 blocs. Pour changer un mur, modifier cette liste : le croquis de la tablette, les repères, la pose et les tests suivent. Garder des dimensions multiples de 40 et 20 cm, sinon la règle de trois et le mur dessiné ne donnent plus le même nombre.
- **Aide dégressive** · `AIDE`, dans `calcul-blocs.js` : étapes posées au mur 1, surface à trouver seul au mur 2, sans l’étape « pour 1 m² » au mur 3. Les indices restent disponibles.
- **`comptage.js`** · Le déroulé, partagé par l’écran et le casque. **`panneau-blocs.js`** · Le panneau du casque. **`mur-neuf.js`** · La pose bloc par bloc, la porte, les palettes.
- **Lumière** · Le mur neuf a sa carte, calculée par `sources/paysage/mur_neuf.py`. Il fait de l’ombre sur le chantier déjà éclairé grâce à `ombres`, dans `chantier.js` (option `construit` de `daylight`). Les autres pages ne le calculent pas.
- **Déplacements** · `ground.obstacles()` interdit de se téléporter dans le mur, sur une palette ou sur le panneau. On passe par la porte.
- À valider avec les formateurs maçons : 50 blocs pour 4 m², joints compris, sans réserve pour la casse.
- `tests/murs.test.mjs` et `tests/comptage.test.mjs`. Déroulé complet essayé dans un Quest 3 simulé. Entrée en VR et affichage vérifiés dans Firefox 91, 102 et 128 avec un casque simulé.

## 23 décembre 2026 · Image plus nette sur les casques HTC

Retour sur un vrai HTC : beaucoup moins de scintillement, mais une image un peu trop douce. À 85 % de la taille, il ne restait que 70 % du détail d’une image de référence.

- `lissage.js` · Après le lissage, une dernière passe renforce chaque point par rapport à ses quatre voisins, sans dépasser leurs valeurs extrêmes. Si le navigateur la refuse, l’image lissée est copiée comme avant.
- `qualite.js` · `finesse` choisit des textures plus fines d’un demi-niveau, `pique` règle la force de la passe (0,4). Seulement pour les navigateurs de la famille Firefox. Rien ne change sur Quest.
- Simulé sur ordinateur : 92 % du détail. Les pixels qui sautent passent de 0,06 % à 0,12 %, contre 0,53 % sans lissage. Le coût pour le casque reste à mesurer.
- `essai.html` · L’essai 3 compare l’ancien réglage et quatre réglages avec netteté, et garde le plus net qui reste fluide.
- Les arbres sont dessinés du plus proche au plus lointain : image identique, jusqu’à 18 % de points d’arbre en moins à calculer.

## 23 décembre 2026 · Retouches du chantier

- **Brouette** · Le bout du tube orange et celui de la poignée noire étaient exactement au même endroit et clignotaient. `sources/paysage/retouches.py` recule le tube de 12 mm.
- **Terre** · Le même script raccorde les deux nappes en z = -9, derrière la maison : une marche allait jusqu’à 16 mm.
- **Haie** · Le bas de la bande de feuilles du sommet était coupé droit : une ligne traversait toute la haie du jardin. `cime.py` lui donne un bord irrégulier.
- **Angles des murs** · Les joints montants manquaient aux quatre angles et au retour de la cloison. `angles()`, dans `chantier.js`, les ajoute.
- Ces retouches ne changent pas la lumière calculée. Les empreintes de `tests/chantier.test.mjs` sont à jour.

## 23 décembre 2026 · Mission 03 plus difficile

Retour d’essai : l’exercice donnait trop de réponses. Cette version remplace les règles décrites plus haut pour les murs et l’aide.

- **Murs** · Mur 1 au séjour, 4 × 2 avec une porte de 0,80 : 6,40 m², **80 blocs**. Mur 2 au séjour, 3,20 × 2 à côté d’un bout déjà monté, porte de 1 m : 4,40 m², **55 blocs**. Mur 3 au jardin, 3,60 × 2 avec une porte de 0,80 et une fenêtre de 1,20 × 0,80 : 4,64 m², **58 blocs**, soit **1 palette et 2 blocs en trop**.
- **Dans le casque** · Au mur 1, les quatre mesures sont indiquées. Aux murs 2 et 3, tous les coins sont proposés et le mètre s’accroche de l’un à l’autre : c’est au binôme de choisir quoi mesurer. Le panneau dit si le mur est fini, pas fini, ou s’il y a trop de blocs. Il ne donne plus le nombre qui manque ou qui reste.
- **Sur la tablette** · Le croquis est vide au départ. On y pose la porte et la fenêtre décrites par le collègue. Les blocs dessinés ne sont pas à l’échelle, et la page le dit. L’ouverture à retirer n’est plus donnée dans le calcul.
- **Commande** · Le mur 3 se commande par palettes entières de 60 blocs, sans casse. Le binôme annonce aussi combien de blocs resteront, puis va les compter.
- À valider avec les formateurs maçons : 50 blocs pour 4 m² et des palettes de 60.

## 23 décembre 2026 · Seaux, truelle et panneau

- `sources/paysage/seaux.py` refait les deux seaux du jardin et pose la truelle sur le mortier : elle traversait le seau.
- Le panneau de la mission 03 flotte comme les autres, sans pied.
- Essai 3 sur un vrai HTC, avec netteté : ancien réglage 87, réglage actuel 90, 93 % de la taille 90, taille normale 78, 78 % de la taille 90, sans les arbres 90, écran vide 89. La netteté ne coûte rien de mesurable. Le réglage de départ ne change pas.

## 23 décembre 2026 · Mannequin, chaussures et défauts des EPI

Retour d’essai : le mannequin ressemblait à un pantin, les chaussures et les défauts dessinés à la main faisaient faux.

- **`local/modeles.dat`**, lu par **`modeles.js`** · Un seul fichier pour le mannequin, les bottes, les gilets, les gants et le casque, façonnés dans Blender. Les scripts et le mode d’emploi sont dans `sources/vestiaire/formes/`. Le corps vient de MakeHuman (CC0).
- **Mannequin** · Un corps d’homme de 1,79 m, blanc et brillant comme en vitrine, un peu tourné sur une jambe d’appui. Il porte d’office un blouson et un pantalon de chantier : poches flottantes, poche de cuisse, poche à mètre, passants pour marteau, genouillères. Pas de bandes réfléchissantes sur le blouson, pour que le gilet reste nécessaire. Des baskets aux pieds, à remplacer par les bottes.
- **Parties cachées** · Les mains, les baskets et les poches de poitrine s’effacent quand un équipement les couvre (`gants`, `bottes`, `gilet` ; `sous-gilet` fait l’inverse).
- **Défauts** · Coque fendue depuis la visière, bords blanchis et éclat manquant. Bande du gilet arrachée, lambeau et fils. Paume usée jusqu’à la doublure. Soixante-quatre rayures fines sur l’écran. Sangle rompue et effilochée. Coussinet fendu avec sa mousse. Aucun trait noir, aucun symbole.
- **Placement** · `porter()`, dans `tenue.js`, pose chaque équipement sur le mannequin. `fitting` ne contient plus que ce qui se porte sur la tête.
- Après tout changement de forme, refaire la lumière du local, sinon `local.test.mjs` échoue. Dans les tests, importer `tests/formes.mjs` en premier.
- `inspection.webp`, les vues de secours sans WebGL, est refait par `sources/vestiaire/secours.py`. `sources/vestiaire/vues.py` photographie le vestiaire et chaque équipement sans casque.
- Vérifié dans un Quest 3 simulé et dans Firefox 102 avec un casque simulé. À regarder sur le HTC.

## 23 décembre 2026 · Travailler sans Internet

- **Pour le formateur** · `./#sans-internet`, en bas de l’accueil. Un bouton copie toute l’activité dans l’appareil (32 Mo). Ensuite, la même adresse s’ouvre sans connexion. À faire une fois par appareil et par navigateur.
- **`sw.js`** · N’est installé que sur un appareil préparé. Avec Internet, tout passe par le réseau, comme avant. Sans Internet, ou si la page met plus de six secondes à répondre, la copie prend le relais.
- **`hors-ligne.js`** · Télécharge, vérifie chaque fichier par son empreinte, reprend après une coupure. Un appareil préparé se met à jour quand on ouvre l’accueil avec Internet : seuls les fichiers changés sont repris.
- **À chaque publication** · Lancer `python3 -I VR/sources/hors-ligne.py` en tout dernier. Il dresse `hors-ligne.json`, et `tests/hors-ligne.test.mjs` contrôle qu’elle est à jour. En cas d’oubli, la copie prend ce que le site sert et retrouve les fichiers cités dans les pages et les modules, mais pas ceux dont le nom est composé dans le code.
- Essayé serveur coupé dans Chrome et dans Firefox 102, jusqu’à l’entrée en VR avec un casque simulé. À confirmer sur le HTC et le Quest.

## 23 décembre 2026 · Accueil sans missions en construction

- Les missions 04 à 08, annoncées « en construction », ne seront pas réalisées : leurs cartes sont retirées de l’accueil.
- La même rangée mène maintenant aux pages qui existent : prise en main, visite libre, espace binôme, plan à imprimer et travail sans Internet (`.raccourcis`, dans `missions.css`). Deux pictogrammes ajoutés, `10.svg` et `11.svg`.
- Une nouvelle mission s’ajoute à la liste de `home()` seulement quand elle est prête.
- Les anciens exercices sur tablette restent dans `missions.js` (`#mission-05` à `#mission-08`), sans lien depuis l’accueil.

## 30 décembre 2026 · Fiches plus courtes sur la tablette, défauts à chercher

- **Fiches de la mission 01** · Consigne numérotée, un dessin par danger et par protection, une question à discuter et sa réponse. Les textes complets s’ouvrent par les boutons « Les documents ». Les sources restent visibles. Textes dans `tablette`, pour chaque poste d’`ordre.js`, dessins dans `pictogrammes.js`.
- **Fiche « Découpe »** · Elle ne donne que les risques. Le binôme cherche les protections, puis vérifie avec la fiche du poste D-03.
- **Consignes des missions 01 et 03, page de calcul** · Phrases plus courtes. La consigne et le plan de la mission 02 n’ont pas changé.
- **Casque fêlé** · La fêlure mesure cinq centimètres et part du bord arrière, entre les deux bandes. Rien ne se voit au rayon ni de face : il faut tourner le casque. Un test vérifie sa place et sa taille.
- **Coquilles antibruit** · Au rayon, les coques sont devant. Le coussinet déchiré se voit quand on retourne la paire.
- **Exercice sur écran** · Dans l’aperçu, l’objet remplit le cadre sous tous les angles. Les deux flèches sont dans les coins du bas.
- `ao.py -- 64 casque/chantier/` ne recalcule que les pièces nommées et garde les autres.

## 31 décembre 2026 · Mission 03, les blocs en trop retournent sur la palette

- **Murs 1 et 2** · Quand le mur est complet et qu’il reste des blocs, une palette déjà entamée arrive devant lui. Les blocs en trop se présentent sur le dernier rang, n’y trouvent pas de place et sautent un à un sur la palette. Le panneau affiche « Trop de blocs » dès le premier.
- **Pas de réponse à compter** · Il en revient toujours 18, pour un bloc de trop comme pour cent (`RETOUR`, dans `murs.js`). La palette en porte déjà 18 à son arrivée. Le panneau dit qu’il est inutile de les compter.
- **Mur 3** · Rien ne change : ce qui reste sur les palettes est le vrai compte, à comparer avec le reste annoncé.
- **Place** · Entre la porte et le bout de mur déjà monté. Si quelqu’un s’y tient, la palette se pose à gauche (`retour`, dans `mur-neuf.js`). On passe toujours par la porte, et on ne se téléporte pas sur la palette : deux tests le vérifient.
- **Sur écran** · Pendant la pose et au résultat, la vue s’élargit pour montrer la palette entière et les blocs qui passent au-dessus du mur (`pose`, dans `blocs.js`).
- Essayé dans un Quest 3 simulé, sur ordinateur, tablette et téléphone. À regarder sur le HTC.
