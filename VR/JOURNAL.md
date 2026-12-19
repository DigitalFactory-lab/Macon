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
