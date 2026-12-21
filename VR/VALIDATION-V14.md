# Déclic Chantier VR · Essai V14

La V14 se teste depuis la branche `v14-mesures-vestiaire`. La version publiée sur `main` reste distincte. Ouvrir la même révision sur le casque et la tablette. Si le QR renvoie vers la V13, utiliser le lien « Fiches de prévention » sur la copie V14.

## Essai à faire sur Quest 3

Dans le navigateur du casque, ouvrir la copie HTTPS de la V14, puis « Du plan au chantier » et « Entrer en VR ».

1. Depuis le trottoir, viser « Quitter la VR » en haut à gauche avec une manette. À la surbrillance, presser la gâchette. Vérifier le retour sur écran et relancer.
2. Pousser le joystick gauche vers l’avant et viser le sol. Relâcher sur le cercle vert pour rejoindre le portail. Une croix rouge doit bloquer le saut. Tirer vers soi pour annuler une visée.
3. Pousser le joystick droit vers la droite puis revenir au neutre. Vérifier une seule rotation de 30°, sans translation. Refaire vers la gauche. Se pencher légèrement et vérifier que le décor reste fixe. Interrompre en cas de gêne.
4. Prendre quatre mesures sur une façade. Vérifier que seules les prises 2, 3 et 4 restent visibles. A ou X rembobine. B ou Y change de façade. Chaque façade garde ses propres valeurs.
5. Quitter avec l’autre manette. Vérifier les compteurs de sauts et rotations, puis « Revoir les mesures ». Le retour sur écran conserve les valeurs tant que la page reste ouverte.
6. Dans le vestiaire, ouvrir la fiche en haut du panneau sans perdre l’objet sélectionné. Tourner l’objet avec A ou X. Vérifier que B ou Y le repose. Sur le rayon de découpe, saisir deux objets voisins à tour de rôle.

## Contrôle du vestiaire en binôme

Chaque famille propose deux modèles intacts et un exemplaire détérioré du modèle demandé. Un partenaire lit la tâche, le matériau et les exigences du poste. L’autre inspecte les objets et justifie son choix. Inverser les rôles pour la découpe.

| Fiche fictive | Comparaison à faire | Point de contrôle |
| --- | --- | --- |
| A-01 · Livraison de blocs | Casque ou casquette, visibilité ou rangement, embout de protection ou simple étanchéité | Tourner la coque, suivre les bandes du gilet et vérifier la jonction des semelles. |
| M-02 · Mortier | Gants étanches résistant aux alcalis, lunettes pour projections et lot RP-17 figurant sur cette fiche | Examiner les paumes, le verre et les brides. Vérifier le recouvrement des manches du mannequin. |
| D-03 · Découpe du béton | Gants robustes, lunettes pour impacts et poussières, lot RP-28 et fixation sur le casque fourni | Examiner les coussinets et les clips. Vérifier que le changement de poste conserve les trois équipements d’accès. |

L’arceau proposé n’a pas été retenu pour le casque du scénario D-03. Ce choix ne vaut pas pour tous les arceaux. En l’absence du captage prévu sur cette fiche, interrompre la préparation et prévenir le responsable.

## Vérification logicielle

À la racine du dépôt, avec Node.js 24, exécuter `node --test VR/tests/*.mjs`. Les tests emploient les maillages et les cartes de collision du projet. Les événements WebXR et les manettes sont simulés. Le confort, les performances et la lisibilité dans le casque restent à évaluer sur l’appareil.

## Sources et périmètre pédagogique

Les fiches A-01, M-02 et D-03 et les références L-12, L-26, RP-17 et RP-28 sont fictives. Elles servent à comparer les protections pour une tâche et un matériau donnés. Elles ne constituent ni une prescription de filtre ni une autorisation de mise en route. Pour une situation réelle, se référer à l’analyse des risques du poste et aux notices, avec le conseiller en prévention.

- SPF Emploi, Travail et Concertation sociale, [Code du bien-être au travail](https://emploi.belgique.be/sites/default/files/content/documents/Bien-%C3%AAtre%20au%20travail/R%C3%A9glementation/Code_du_bien-%C3%AAtre_au_travail.pdf), version du 1er janvier 2026, livre IX, titre 2, articles IX.2-9 et IX.2-10. Adaptation au risque, au poste, au porteur et compatibilité.
- INRS, [Les casques de protection, ED 993](https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-993.pdf#page=11), octobre 2023, p. 11 et 15. Casquette anti-heurt et contrôle du casque.
- Holcim Belgique, [Fiche de données de sécurité du ciment](https://www.holcim.be/sites/belgium/files/2023-01/sds-cement-holcim-belgique-v3.0-fr.pdf#page=13), 1er septembre 2025, rubrique 8.
- INRS, [Bruit au travail, deux outils d’aide au choix des EPI contre le bruit](https://www.inrs.fr/dam/inrs/PDF/Actes-et-comptes-rendus/webinaire_picb-2-6-fevrier-2024.pdf#page=6), 6 février 2024, p. 6. Coquilles à arceau et coquilles montées sur casque.
- Husqvarna, [K 770 II Dry Cut, notice 861-010](https://www.husqvarnaconstruction.com/hcp/tdrdownload/pub000105746/doc000264331/659184208?httproute=True#page=6), 11 mars 2026, p. 6.
- W3C, [WebXR Gamepads Module, Level 1](https://www.w3.org/TR/2025/WD-webxr-gamepads-module-1-20250707/#xr-standard-gamepad-mapping), projet du 7 juillet 2025, § 3.3. Les axes 2 et 3 de la manette standard correspondent au joystick.
