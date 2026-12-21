import {postes} from './fiches-epi.js?v=14.1'
// Une seule consigne par situation, partagée entre les deux appareils.
export const sites=[
 {name:'Jardin · Séjour',letter:'A',value:80,
  brief:'Retrouvez la baie du séjour côté jardin. Reconstituez la cote A entre l’angle de dalle et le tableau le plus proche. Contrôlez la position et la largeur de la baie.',
  clue:'Sur la façade jardin, additionnez les segments connus, y compris les ouvertures. Quelle longueur manque-t-il pour retrouver la longueur hors tout ?',
  chain:'1 100 − (120 + 120 + 230 + 150 + 100 + 300) = 80 cm.',
  debrief:'Une baie de la bonne largeur peut être décalée. Quel repère fixe vous permet de le démontrer ?'},
 {name:'Rue · Garage',letter:'B',value:250,
  brief:'Échangez les rôles. Retrouvez la baie du garage côté rue. Reconstituez la cote B entre tableaux. Vérifiez la position de la baie et cherchez si sa largeur reste constante.',
  clue:'Lisez la chaîne côté rue, à partir de la gauche du plan. Le premier segment s’arrête au tableau du garage. Quel segment représente le vide de la baie ?',
  chain:'1 100 − (60 + 100 + 100 + 260 + 200 + 130) = 250 cm.',
  debrief:'Une seule largeur suffit-elle pour décrire les deux tableaux ? Quel instrument utiliseriez-vous pour vérifier leur aplomb ?'}
]
export const jobs=[
 {title:'Accès au chantier',fiche:postes.acces,
  recap:'Sur ce chantier, on écarte et on signale un équipement détérioré, même si sa référence correspond. La casquette anti-heurt couvre un autre risque. La couleur ne suffit pas à identifier la protection.',
  brief:'Avant de rejoindre la zone de livraison, équipez le mannequin pour circuler sur le chantier. Des objets peuvent tomber des palettes de blocs. Vérifiez le matériel.',
  ask:'Qu’est-ce qui justifie de mettre un équipement de côté même si sa référence convient ?',
  docs:[
   ['Règlement d’accès · chantier fictif','Des engins circulent entre les palettes et des blocs peuvent tomber. La fiche A-01 impose la haute visibilité et un embout de protection. Le mannequin porte déjà une tenue de travail à manches longues.','Examinez la coque, l’état des bandes réfléchissantes et la liaison entre la semelle et la tige. Dans cet exercice, écartez tout équipement détérioré et signalez-le.'],
   ['Contrôle du casque','Une fissure de la calotte indique que la protection mécanique du casque est dégradée. Une casquette anti-heurt est destinée aux heurts contre des obstacles fixes.','Demande au collègue de faire pivoter le casque et de décrire ce qu’il voit avant de l’équiper.','INRS · Les casques de protection, ED 993, octobre 2023, p. 11 et 15','https://www.inrs.fr/dam/inrs/CataloguePapier/ED/TI-ED-993.pdf#page=11']
  ]},
 {title:'Préparation du mortier',fiche:postes.mortier,
  recap:'Une paire intacte peut être inadaptée. Pour le ciment de l’exercice, il fallait vérifier l’étanchéité, la résistance aux alcalis et à l’usure, et la doublure en coton. Pour les yeux, la fiche prévoit les projections liquides.',
  brief:'Vous préparez du mortier à la bétonnière. Comparez les modèles pour le ciment sec et les projections de mortier frais.',
  ask:'Un gant intact suffit-il ? Quelle propriété de sa fiche avez-vous vérifiée ?',
  docs:[
   ['Bon de travail · cas fictif','Le ciment peut être projeté dans les yeux, irriter les voies respiratoires et provoquer des lésions cutanées. La tenue fermée et les bottes sont déjà prévues.','Dans ce scénario, le responsable prévention a retenu la protection respiratoire du lot RP-17 pour cette exposition résiduelle. Les mesures collectives et l’ajustement restent à vérifier avant toute intervention.'],
   ['Fiche de données de sécurité · ciment','Protéger les yeux du ciment sec ou humide avec des lunettes de sécurité homologuées. Pour le contact avec la peau, retenir des gants étanches résistant à l’usure et aux alcalis, doublés de coton.','Faire remplacer les gants détrempés ou endommagés. Demande à ton collègue de lire la fiche du modèle, même si les deux paires se ressemblent.','Holcim Belgique · FDS Ciment, 1er septembre 2025, rubriques 2 et 8','https://www.holcim.be/sites/belgium/files/2023-01/sds-cement-holcim-belgique-v3.0-fr.pdf#page=13']
  ]},
 {title:'Découpe d’un bloc',fiche:postes.decoupe,
  recap:'Sur ce poste, si le captage prévu manque, on suspend la préparation et on prévient le responsable. Les protections individuelles ne remplacent pas le captage.',
  brief:'Changez de rôle. Préparez une découpe de bloc en béton contenant du quartz. Identifiez les protections à remplacer ou à ajouter avant la mise en route.',
  ask:'Les protections individuelles sont-elles suffisantes si le captage prévu est indisponible ?',
  docs:[
   ['Bon de travail · cas fictif','Découpeuse K 770 II Dry Cut. Le poste prévu est isolé et équipé d’un captage. Si celui-ci est indisponible, interrompez la préparation et prévenez le responsable.','Pour cet exercice, le lot RP-28 et les coquilles à clips compatibles avec le casque ont été présélectionnés. Les bottes de sécurité et la tenue ajustée sont déjà prévues. Vérifiez aussi l’état des autres protections.'],
   ['Notice de la découpeuse · synthèse en français','La notice demande des protections homologuées pour les yeux et l’ouïe, une protection respiratoire adaptée au matériau et des gants robustes. Le vêtement doit être ajusté et compatible avec les risques de la découpe.','Demande à ton collègue de comparer les usages des gants et de vérifier les coussinets des coquilles.','Husqvarna · K 770 II Dry Cut, notice 861-010, 11 mars 2026, p. 6 (anglais)','https://www.husqvarnaconstruction.com/hcp/tdrdownload/pub000105746/doc000264331/659184208?httproute=True#page=6'],
   ['Poussières de quartz','Scier des matériaux de construction peut libérer des poussières de quartz dangereuses pour les poumons. Expliquez pourquoi il faut aussi maîtriser les poussières à la source.','','BeSWIC · Inspection du travail, 26 juin 2023','https://beswic.be/fr/actualites-et-evenements/campagne-dinspection-de-linspection-du-travail-controle-du-bien-etre-au-travail-les-chutes-de-hauteur-restent-le-principal-risque-pour-la-securite-sur-les-chantiers-de-construction']
  ]}
]
