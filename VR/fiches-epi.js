// Exercice uniquement. Les désignations, lots et affectations sont fictifs.
// Un risque et le matériel prévu pour ce poste se lisent sur la même fiche.
export const postes={
 acces:{
  id:'A-01',tache:'Circuler en zone de livraison',matiere:'Palettes de blocs',
  consigne:'Des engins circulent et des blocs peuvent tomber. Le règlement exige un casque de chantier, un gilet haute visibilité fermé et des bottes de sécurité avec embout et semelle anti-perforation.',
  besoins:{casque:'chantier',gilet:'hauteVisibilite',bottes:'securite'}
 },
 mortier:{
  id:'M-02',tache:'Gâcher le mortier',matiere:'Ciment sec puis mortier frais',
  consigne:'Prévenir les projections liquides et le contact avec le ciment. Gants étanches résistant aux alcalis et à l’usure, doublés de coton. Pour les poussières résiduelles, le poste prévoit le lot RP-17.',
  besoins:{gants:'alcalis',lunettes:'projections',masque:'rp17'}
 },
 decoupe:{
  id:'D-03',tache:'Découper un bloc',matiere:'Béton contenant du quartz',
  consigne:'Sans captage, interrompre la préparation et prévenir le responsable. Protéger les yeux des impacts et poussières. Utiliser les gants robustes, les coquilles à clips prévues pour ce casque et le lot RP-28.',
  besoins:{lunettes:'impacts',gants:'robustes',oreilles:'coquilles',masque:'rp28'}
 }
}

export const references={
 chantier:['Casque de chantier','Coiffe réglable · protection contre les chutes d’objets','La fiche demande une protection contre les chutes d’objets. Vérifie aussi la coiffe.'],
 casquette:['Casquette anti-heurt','Coque légère · heurts contre des objets fixes',''],
 hauteVisibilite:['Gilet','Haute visibilité · fermeture zippée','Dans la zone de livraison, le gilet fermé et les bandes intactes facilitent le repérage.'],
 multipoches:['Gilet','Multipoches · rangement des outils · fermeture zippée',''],
 securite:['Bottes','Sécurité · embout acier · semelle anti-perforation','La fiche demande un embout contre la chute de blocs et une semelle anti-perforation contre les clous. La semelle est bien fixée.'],
 travail:['Chaussures de travail','Tige basse · sans embout ni semelle anti-perforation',''],
 pluie:['Bottes','Pluie · tige étanche · embout souple sans renfort',''],
 projections:['Lunettes-masque','L-12 · projections liquides et poussières · monture fermée','Le modèle L-12 couvre la poussière du ciment sec et les projections du mélange frais. Vérifie son ajustement avec le demi-masque.'],
 impacts:['Lunettes-masque','L-26 · impacts et poussières · monture fermée','Le modèle L-26 est retenu pour les éclats et poussières de la découpe. Vérifie son ajustement avec le demi-masque.'],
 alcalis:['Gants','Étanches · résistance aux alcalis et à l’usure · doublure en coton','Ces gants réunissent les propriétés demandées pour le ciment.'],
 robustes:['Gants','Manutention · robustes · non étanches','Cette paire robuste est celle prévue sur la fiche de découpe.'],
 confort:['Masque de confort','Coque jetable · sans marquage FFP2 ou FFP3',''],
 rp17:['Demi-masque','RP-17 · deux filtres à particules · grilles parallèles','Le poste mortier prévoit le lot RP-17. Faire vérifier les filtres et l’ajustement avant toute intervention.'],
 rp28:['Demi-masque','RP-28 · deux filtres à particules · grilles radiales','Le poste béton prévoit le lot RP-28 en complément du captage. Faire vérifier les filtres et l’ajustement.'],
 coquilles:['Coquilles','Protection auditive · clips pour le casque du chantier','La fiche prévoit cette fixation sur le casque. Vérifie les deux coussinets et leur ajustement.'],
 arceau:['Coquilles','Protection auditive · arceau serre-tête','']
}

const alternatives={
 chantier:'casquette',hauteVisibilite:'multipoches',securite:['pluie','travail'],
 coquilles:'arceau',projections:'impacts',impacts:'projections',
 rp17:'confort',rp28:'confort',alcalis:'robustes',robustes:'alcalis'
}
const reason={
 chantier:'La casquette anti-heurt vise les heurts contre un objet fixe. Ici, le risque est la chute d’objets.',
 hauteVisibilite:'Ce gilet multipoches ne présente pas les bandes haute visibilité demandées dans la zone de circulation des engins.',
 securite:'Ces bottes de pluie sont étanches. Leur embout souple ne répond pas au risque de chute de blocs indiqué sur la fiche.',
 coquilles:'La compatibilité de cet arceau avec le casque fourni n’est pas confirmée. La fiche D-03 prévoit les coquilles à clips.',
 projections:'La fiche du modèle L-26 ne confirme pas la protection contre les projections liquides du mortier frais.',
 impacts:'La fiche du modèle L-12 ne confirme pas la protection contre les impacts des éclats de découpe.',
 alcalis:'Ces gants de manutention ne sont pas étanches. Compare aussi la résistance aux alcalis.',
 robustes:'La fiche des gants pour ciment ne confirme pas la résistance mécanique demandée pour la découpe.',
 rp17:'Cette coque de confort ne protège pas de la poussière de ciment. La fiche prévoit RP-17.',
 rp28:'Cette coque ne protège pas de la poussière de quartz. La fiche prévoit RP-28 et le captage.'
}
export function optionsFor(fiche,kind){
 const model=fiche.besoins[kind]
 return [model].concat(alternatives[model]||[]).map(id=>{
  const [name,desc,why]=references[id]
  const item={kind,model:id,name,desc,why}
  if(id==='travail')item.problem=[
    'Vérifie le bout de la chaussure et la semelle.',
    'Sans embout, un bloc peut écraser les orteils. Un clou peut traverser la semelle.'
  ]
  else if(id==='confort')item.problem=[
    'Cherche FFP2 ou FFP3 sur cette coque. Aucun des deux n’est indiqué.',
    reason[model]
  ]
  else if(id!==model)item.problem=[
    'Fiche '+fiche.id+' · '+fiche.tache+' · '+fiche.matiere+'. Compare l’usage et la référence.',
    reason[model]
  ]
  return item
 })
}

// Dans inspection.webp, chaque ligne fournit quatre vues à 90° d'un modèle.
// Sauf pour les chaussures, pour chaque modèle prescrit, les deux lignes suivantes illustrent le défaut de chaque côté.
const atlas={chantier:0,hauteVisibilite:3,securite:6,travail:7,confort:8,projections:9,alcalis:12,rp17:15,coquilles:18,robustes:21,casquette:24,impacts:25,rp28:28,multipoches:31,pluie:32,arceau:33}
export function inspectionRow({model,defect}){
 return atlas[model]+(defect===1?1:defect===-1?2:0)
}
