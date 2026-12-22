# Déclic Chantier VR · V16 · Son

[Ouvrir le parcours](https://digitalfactory-lab.github.io/Macon/VR/?v=16). L’ambiance est désactivée à la première ouverture. Utiliser le haut-parleur sur la page de l’exercice ou la commande sous « Quitter la VR » dans le casque. Le réglage est conservé dans l’onglet lorsqu’il autorise le stockage de session. Après un changement de page, la première interaction réactive le son.

Les bruits des gestes et des pas sont synthétisés dans le navigateur. Le fond sonore, des oiseaux et parfois un outil au loin, vient d’enregistrements libres de droits listés dans `sons/SOURCES.md`. Les voix du binôme restent hors de l’application. Les activités restent jouables sans le son. La vue 3D reprend les [matières de la V15](https://github.com/DigitalFactory-lab/Macon/tree/v15-materiaux/VR).

## Essai à deux sur Quest 3, puis sur le modèle de VIVE disponible

1. Dans le [vestiaire](https://digitalfactory-lab.github.io/Macon/VR/vestiaire.html?v=16), saisir un gilet, le reposer, puis saisir un casque. Vérifier la différence de matière et la lisibilité de la consigne à voix normale. Le son d’un article ne révèle pas son état.
2. Pour les [mesures](https://digitalfactory-lab.github.io/Macon/VR/mesure.html?v=16&depart=rue), écouter le fond de campagne. Tourner la tête et contrôler la direction des oiseaux et de l’outil au loin. Accrocher le mètre, viser un deuxième point, rembobiner. Une visée refusée ne doit déclencher aucun clic de prise.
3. En [prise en main](https://digitalfactory-lab.github.io/Macon/VR/vr.html?v=16), lâcher le bloc sur la palette puis sur le muret. L’impact se produit au premier contact de la chute.
4. En [visite libre](https://digitalfactory-lab.github.io/Macon/VR/visite-simple.html?v=16), couper le son avec la gâchette. Vérifier que ce geste ne change pas de point de vue. Réactiver le son puis quitter la VR. Contrôler aussi les interruptions de suivi et le passage en arrière-plan.

## Contrôles de développement

Exécuter `node --test VR/tests/*.mjs` depuis la racine du dépôt. Les tests incluent la génération des échantillons, le panoramique stéréo, les collisions physiques, le mètre, le contact avec la commande VR et une simulation du cycle de vie Web Audio. L’écoute dans chaque casque et le confort de déplacement nécessitent un essai sur appareil.
