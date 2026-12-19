# Déclic Chantier VR — état du projet

## 19 décembre 2026 · V7 · Accès

La visite utilise la maquette de la maison de 11 × 9 m. Le portail à deux battants de 5,60 m donne sur la rue. Une piste empierrée dessert la zone de livraison sur la droite. L’entrée piétonne reste accessible en passant devant les battants. Les arbres ont été contrôlés après le déplacement des maisons voisines.

- Base stable avant les changements de la V7 sur Quest 3, commit [ec2affa](https://github.com/DigitalFactory-lab/Macon/tree/ec2affa70ad81199da60237dd147797cdb14d4fb/VR).
- Le modèle Blender avec textures intégrées est conservé séparément sous le nom `Declic-Chantier-V7.blend`. La caméra 80 regarde le portail depuis le trottoir. Les scripts de reconstruction sont dans `VR/sources`.
- Exécuter `node VR/tests/acces.mjs` depuis la racine pour vérifier les collisions et la géométrie exportée.
- La visite sur écran permet de marcher. Le casque utilise des changements de point de vue pour éviter les déplacements imposés.

Les rendus Cycles et le modèle WebXR sont issus de la même scène Blender.
