// Une aide à la demande, une relance liée au choix et une question de transfert.
// La discussion appartient au binôme, elle ne reçoit ni score ni étiquette.
export const methodes = {
  1: [
  {
    "but": "Identifier le document applicable à la livraison.",
    "piste": "Une fiche peut être récente et concerner une autre référence. Quelles informations doivent coïncider ?",
    "relances": [
      "La classe de résistance décrit une caractéristique du ciment. Où est indiqué le champ d’application de la fiche ?",
      null,
      "Des pictogrammes identiques garantissent-ils que les consignes sont identiques pour les deux produits ?"
    ],
    "oral": "Montre au collègue où tu chercherais les dangers et les protections dans la FDS."
  },
  {
    "but": "Croiser les exigences du poste et les notices des gants.",
    "piste": "Distingue l’entrée de liquide, l’usure mécanique et le contact avec un produit alcalin.",
    "relances": [
      null,
      "La tenue aux huiles est précisée. Quelle famille de produits reste à vérifier pour ce mortier ?",
      "La paume est protégée. Que se passe-t-il si le dos de la main entre en contact avec le mortier ?"
    ],
    "oral": "Si tu découvres une déchirure en cours de travail, que faut-il faire avant de reprendre ?"
  },
  {
    "but": "Vérifier la protection sur l’ensemble de la tâche.",
    "piste": "Décompose le travail en deux moments. Qu’est-ce qui pourrait atteindre les yeux à chaque étape ?",
    "relances": [
      "Cette notice couvre l’ouverture du sac. Quelle information manque pour le mélange humide ?",
      "Cette notice décrit le mélange humide. Que peut-il se passer à l’ouverture du sac ?",
      null
    ],
    "oral": "Si le modèle se soulève au contact des branches de lunettes, quelle vérification refaire ?"
  },
  {
    "but": "Choisir une méthode qui limite la dispersion des poussières.",
    "piste": "Que faut-il savoir sur l’air rejeté par l’appareil après aspiration ?",
    "relances": [
      "Le débit renseigne sur l’air aspiré. Quelle mention indique les particules retenues ?",
      null,
      "Le décolmatage aide à entretenir le filtre. Quel renseignement manque sur son efficacité ?"
    ],
    "oral": "Explique la différence entre retenir les poussières à la source et protéger la personne exposée."
  }
],
  2: [
    { but:'Travailler à deux avec la même version du dessin.',
      piste:'La référence identifie le plan. L’indice distingue ses révisions. Ouvre le plan A3 et regarde son cartouche en haut à droite.',
      relances:['Le numéro du plan est le bon. Quelle version a remplacé celle-ci dans le dossier ?',null,'Le format A3 indique la taille du papier. Cherche plutôt ce qui a changé entre les deux éditions.'],
      oral:'Dicte la référence complète. Ton collègue la retrouve-t-il dans le cartouche ?' },
    { but:'Donner une direction qui reste compréhensible depuis le point de vue du collègue.',
      piste:'Sur le plan, suis la ligne « Rue » en bas. Place-toi mentalement sur cette ligne et regarde vers l’entrée.',
      relances:[null,'Essaie de lire les noms des pièces à droite et à gauche de l’entrée depuis la rue. De quel côté se situe le séjour ?','Le jardin se trouve du côté opposé à la rue. Ton collègue doit-il contourner la maison ?'],
      oral:'Inversez vos positions. Depuis le garage, face à la rue, de quel côté se trouve la porte d’entrée ?' }
  ],
  4: [
    { but:'Associer une cote à ses deux extrémités et changer d’unité.',
      piste:'Suis les deux traits qui partent des bords de la baie. Pour convertir des centimètres en mètres, divise par 100. Par exemple, 240 cm donnent 2,40 m.',
      relances:([m])=>m===300?'Tu as lu la cote en centimètres. Le champ demande des mètres.':m===.8||m===80?'Cette cote part de l’angle de la dalle. Recherche celle qui va d’un bord de la baie à l’autre.':'Quelle unité as-tu lue ? Vérifie ensuite que les deux traits encadrent la même ouverture.',
      oral:'Montre la différence entre la largeur de la baie et son retrait depuis l’angle.' },
    { but:'Vérifier qu’un plan imprimé peut être utilisé à l’échelle indiquée.',
      piste:'Au 1/50, 1 cm sur la feuille représente 50 cm en réalité. Convertis d’abord les 5 m en centimètres.',
      relances:([cm])=>cm===500?'Tu as la longueur réelle en cm. Quelle opération permet de réduire cette longueur au 1/50 ?':`Avec ${fr(cm)} cm sur le papier, tu obtiendrais ${fr(cm*50)} cm sur le terrain. Compare avec les 5 m demandés.`,
      oral:'Si le tirage est réduit, que deviennent les cotes écrites et les distances mesurées à la règle ?' },
    { but:'Choisir le dessin adapté à la dimension recherchée.',
      piste:'Un plan vu du dessus permet de situer une ouverture. Imagine maintenant une tranche verticale passant par le seuil.',
      relances:['Le plan de situation permet de localiser le bâtiment. Pour voir la hauteur du seuil, dans quel sens faut-il le couper ?','Un agrandissement change la taille du dessin. Où les hauteurs sont-elles indiquées sur cette vue ?',null],
      oral:'Explique à un collègue pourquoi tu demanderais une coupe avant de déduire une hauteur.' }
  ],
  5: [
    { but:'Contrôler chaque mention de la commande et justifier chaque écart.',
      piste:'Un collègue lit la commande colonne par colonne. L’autre garde le doigt sur le lot et répète chaque mention, y compris les unités.',
      relances:['La masse et le type correspondent. Compare les deux nombres dans la colonne « Classe ».',null,'Le type et la classe correspondent. Ton collègue a-t-il commandé cette masse par sac ?'],
      oral:'Explique au livreur, dans tes propres mots, pourquoi les deux autres lots appellent une vérification.' }
  ],
  6: [
    { but:'Passer d’un volume total à un nombre de récipients.',
      piste:'Avec un autre volume, 40 L en seaux de 10 L donnent 40 ÷ 10 = 4 seaux. Refais le calcul avec la quantité demandée.',
      relances:([n])=>`Avec ${fr(n)} seaux de 10 L, tu aurais ${fr(n*10)} L. Est-ce plus ou moins que le volume demandé ?`,
      oral:'Sans refaire la division, comment ton collègue peut-il vérifier ton résultat ?' },
    { but:'Tenir compte d’un dernier seau partiellement rempli.',
      piste:'Calcule d’abord le volume de sept seaux pleins. La différence avec le volume demandé est le reste.',
      relances:([n])=>n===84?'Tu as trouvé le volume déjà versé. Combien manque-t-il encore ?':`Sept seaux pleins et ton complément représenteraient ${fr(7*12+n)} L. Compare ce total à 90 L.`,
      oral:'Quelle marque sur le seau permettrait de contrôler le dernier volume ?' }
  ],
  7: [
    { but:'Distinguer le nombre de blocs et le nombre d’intervalles.',
      piste:'Dessine trois blocs côte à côte. Il y a deux joints entre eux. Pour contrôler un essai, additionne les longueurs des blocs et celles des joints.',
      relances:([n,j])=>n<1||!Number.isInteger(n)||!Number.isInteger(j)?'Travaille avec des blocs entiers. Représente chaque joint par un trait entre deux blocs.':j!==n-1?`Trace ${n} blocs et marque uniquement les séparations intérieures. As-tu compté un joint à une extrémité ?`:`Le nombre de joints convient pour ces blocs. Tu obtiens ${n} × 39 + ${j} × 1 = ${n*39+j} cm. Compare avec l’espace disponible.`,
      oral:'Ton collègue ajoute un joint à chaque extrémité. Qu’est-ce que cela changerait à la longueur totale ?' },
    { but:'Distinguer la longueur du rang de sa position sur le plan.',
      piste:'Observe les deux traits violets. En déplaçant tous les blocs ensemble, la longueur change-t-elle ?',
      relances:([x])=>`Le bord gauche est encore ${Math.abs(x)} cm trop à ${x>0?'droite':'gauche'}. Déplace le rang dans l’autre sens puis vérifie aussi le bord droit.`,
      oral:'Comment contrôlerais-tu maintenant l’alignement entre les deux extrémités dans l’atelier ?' }
  ],
  8: [
    { but:'Distinguer ce que la mesure prouve de ce qu’il reste à vérifier.',
      piste:'Nomme la baie. Compare chaque largeur au plan et précise la hauteur de mesure. Termine par une demande de contrôle.',
      relances:['La mesure du bas est utile. Que signales-tu pour celle du haut ?','Les deux largeurs établissent un écart. Quel élément prouve que le côté gauche est seul en cause ?',null],
      oral:'Échangez vos messages. Le collègue sait-il où retourner, quelle cote reprendre et pourquoi ?' }
  ]
}
function fr(n){return n.toLocaleString('fr-BE',{maximumFractionDigits:6})}

