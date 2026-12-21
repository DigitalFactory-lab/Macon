// Exercice uniquement. Les désignations, lots et affectations sont fictifs.
// Un risque et le matériel prévu pour ce poste se lisent sur la même fiche.
export const postes={
 acces:{
  id:'A-01',tache:'Circuler en zone de livraison',matiere:'Palettes de blocs',
  consigne:'Risque de chute d’objets. Le règlement exige un casque de chantier, un gilet haute visibilité fermé et des bottes de sécurité.',
  besoins:{casque:'chantier',gilet:'hauteVisibilite',bottes:'securite'}
 },
 mortier:{
  id:'M-02',tache:'Gâcher le mortier',matiere:'Ciment sec puis mortier frais',
  consigne:'Prévenir les projections liquides et le contact avec le ciment. Gants étanches résistant aux alcalis et à l’usure, doublés de coton. Pour les poussières résiduelles, le poste prévoit le lot RP-17.',
  besoins:{gants:'alcalis',lunettes:'projections',masque:'rp17'}
 },
 decoupe:{
  id:'D-03',tache:'Découper un bloc',matiere:'Béton contenant du quartz',
  consigne:'Captage requis. S’il manque, suspendre la préparation et prévenir le responsable. Protéger les yeux des impacts et poussières. Le poste prévoit des gants robustes, des coquilles et le lot RP-28.',
  besoins:{lunettes:'impacts',gants:'robustes',oreilles:'coquilles',masque:'rp28'}
 }
}

export const references={
 chantier:['Casque de chantier','Coiffe réglable · protection contre les chutes d’objets','La fiche demande une protection contre les chutes d’objets. Vérifie aussi la coiffe.'],
 casquette:['Casquette anti-heurt','Coque légère · heurts contre des objets fixes',''],
 hauteVisibilite:['Gilet','Haute visibilité · fermeture zippée','Le gilet fermé et les bandes intactes facilitent le repérage.'],
 securite:['Bottes','Sécurité · embout acier et semelle antidérapante','La liaison entre la semelle et la tige est intacte.'],
 projections:['Lunettes-masque','L-12 · projections liquides · monture fermée','Le modèle L-12 couvre le risque de projection du mélange frais. Vérifie son ajustement avec le demi-masque.'],
 impacts:['Lunettes-masque','L-26 · impacts et poussières · monture fermée','Le modèle L-26 est retenu pour les éclats et poussières de la découpe. Vérifie son ajustement avec le demi-masque.'],
 alcalis:['Gants','Étanches · résistance aux alcalis et à l’usure · doublure en coton','Ces gants réunissent les propriétés demandées pour le ciment.'],
 robustes:['Gants','Manutention · robustes · non étanches','Cette paire robuste est celle prévue sur la fiche de découpe.'],
 rp17:['Demi-masque','RP-17 · deux filtres à particules · grilles parallèles','Le poste mortier prévoit le lot RP-17. Faire vérifier les filtres et l’ajustement avant toute intervention.'],
 rp28:['Demi-masque','RP-28 · deux filtres à particules · grilles radiales','Le poste béton prévoit le lot RP-28 en complément du captage. Faire vérifier les filtres et l’ajustement.'],
 coquilles:['Coquilles','Protection auditive · clips pour casque','Ces coquilles se fixent au casque. Les deux coussinets doivent être intacts et ajustés.']
}

const alternatives={
 chantier:'casquette',projections:'impacts',impacts:'projections',
 rp17:'rp28',rp28:'rp17',alcalis:'robustes',robustes:'alcalis'
}
const reason={
 chantier:'La casquette anti-heurt vise les heurts contre un objet fixe. Ici, le risque est la chute d’objets.',
 projections:'La fiche du modèle L-26 ne confirme pas la protection contre les projections liquides du mortier frais.',
 impacts:'La fiche du modèle L-12 ne confirme pas la protection contre les impacts et les poussières de béton.',
 alcalis:'Ces gants de manutention ne sont pas étanches. Compare aussi la résistance aux alcalis.',
 robustes:'La fiche des gants pour ciment ne confirme pas la résistance mécanique demandée pour la découpe.',
 rp17:'Seul le lot RP-17 a été retenu pour ce poste de gâchage. Fais confirmer tout autre lot avant usage.',
 rp28:'Seul le lot RP-28 a été retenu pour ce béton. Le captage reste obligatoire sur cette fiche.'
}
export function optionsFor(fiche,kind){
 const model=fiche.besoins[kind]
 return [model,alternatives[model]].filter(Boolean).map(id=>{
  const [name,desc,why]=references[id]
  const item={kind,model:id,name,desc,why}
  if(id!==model)item.problem=[
    'Fiche '+fiche.id+' · '+fiche.tache+' · '+fiche.matiere+'. Compare l’usage et la référence.',
    reason[model]
  ]
  return item
 })
}

// Dans inspection.webp, chaque ligne fournit quatre vues à 90° d'un modèle.
// Le cas échéant, les deux lignes suivantes illustrent le défaut de chaque côté.
const atlas={chantier:0,hauteVisibilite:3,securite:6,projections:9,alcalis:12,rp17:15,coquilles:18,robustes:21,casquette:22,impacts:23,rp28:26}
export function inspectionRow({model,defect}){
 return atlas[model]+(defect===1?1:defect===-1?2:0)
}
