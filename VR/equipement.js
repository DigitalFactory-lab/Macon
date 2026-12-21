import {jobs} from './ordre.js?v=14'

// Les modèles et les exigences locales appartiennent au chantier fictif.
export const kinds={
 casque:['Casque','Casque de chantier · coiffe réglable','La coque protège la tête. Vérifiez aussi l’état de la coiffe.'],
 gilet:['Gilet','Haute visibilité · fermeture zippée','Le gilet fermé et ses bandes intactes facilitent le repérage dans la zone de livraison.'],
 bottes:['Bottes','Sécurité · embout acier et semelle antidérapante','La semelle et sa liaison avec la botte sont intactes. Le modèle correspond au règlement.'],
 lunettes:['Lunettes','Lunettes de sécurité homologuées · protection enveloppante','Les lunettes protègent les yeux des projections. Vérifiez leur ajustement avec le masque.'],
 gants:['Gants','',''],
 masque:['Demi-masque','Lot RP-17 · référence interne du chantier fictif','Le lot prévu est identifié. Le choix du filtre et l’ajustement réel doivent être vérifiés au poste.'],
 oreilles:['Coquilles','Protection auditive homologuée · clips pour casque','Ces coquilles se fixent au casque. Les deux coussinets doivent être intacts et bien ajustés.']
}
const damage={
 casque:['Examine la surface de la coque sous plusieurs angles.','Une fissure dégrade la résistance aux chocs. Écartez le casque et signalez-le.'],
 gilet:['Suis chaque bande réfléchissante sur toute sa longueur.','Une bande est déchirée. Le règlement du chantier demande des bandes intactes.'],
 bottes:['Tourne les bottes et contrôle la jonction des semelles.','Une semelle se décolle. Écartez la paire et demandez son remplacement.'],
 lunettes:['Observe la zone de vision sur les deux côtés.','La zone de vision est fortement rayée. Le poste exige une vision dégagée. Remplacez les lunettes.'],
 gants:['Contrôle la paume et le dos de chaque gant.','Un gant est percé. La peau peut être exposée au ciment humide. Remplacez la paire.'],
 masque:['Suis les deux brides qui maintiennent le masque.','Une bride est rompue. Le maintien du masque ne peut pas être assuré.'],
 oreilles:['Retourne les coquilles et examine leurs coussinets.','Un coussinet est fendu. La protection risque de mal s’appliquer autour de l’oreille.']
}
const gloves=['Mortier · étanches, résistants aux alcalis et à l’usure, doublés de coton','Manutention · gants robustes pour la découpe, non étanches']
const stages=[['casque','gilet','bottes'],['gants','lunettes','masque'],['lunettes','gants','oreilles','masque']]
function shuffle(a,rng){
 for(let i=a.length-1;i>0;i--){
  const j=Math.floor(rng()*(i+1))
  ;[a[i],a[j]]=[a[j],a[i]]
 }
 return a
}
export function equipment(rng=Math.random){
 let stage,stock,fitted,selected,notice,level,complete,helped,records,issue
 const previous=[]
 function select(item){
  if(complete||!stock.includes(item))return
  if(fitted[item.kind]===item)delete fitted[item.kind]
  selected=item;issue=null;level=0
  notice='Tourne l’équipement et lis sa fiche à ton collègue. Propose-le au mannequin ou repose-le.'
 }
 function putBack(){
  selected=null;issue=null;level=0
  notice='Choisis un équipement sur le rayonnage.'
 }
 function start(next){
  stage=next
  if(!stage){fitted={};records=[]}
  else for(const key of Object.keys(fitted))if(!stages[0].includes(key))delete fitted[key]
  helped=new Set();complete=false
  const list=[]
  for(const kind of stages[next]){
   const [name,desc,why]=kinds[kind],glove=kind==='gants'
   const fit={kind,name,desc:glove?gloves[stage-1]:desc,why:glove?(stage===1?'Les gants associent étanchéité et résistance aux alcalis et à l’usure.':'Les gants robustes correspondent à la notice du poste de découpe.'):why}
   list.push(fit)
   if(!glove||stage===1)list.push({...fit,defect:rng()<.5?-1:1,problem:damage[kind]})
   if(glove)list.push({...fit,desc:gloves[2-stage],other:true,problem:['Compare l’usage annoncé aux propriétés demandées sur la fiche.',stage===1?'Ces gants ne sont pas étanches. Vérifiez aussi la résistance aux alcalis.':'La fiche de cette paire ne confirme pas l’usage en découpe. Cherchez les gants robustes prescrits.']})
  }
  stock=shuffle(list,rng)
  if(previous[stage]&&stock.every((p,i)=>previous[stage][i].kind===p.kind&&!!previous[stage][i].problem===!!p.problem))stock.push(stock.shift())
  previous[stage]=stock
  stock.forEach((item,i)=>{item.ref=String.fromCharCode(65+stage)+(i+1)})
  putBack();notice=jobs[stage].brief
 }
 function equip(){
  if(!selected||complete)return
  if(selected.problem){
   if(issue===selected)return hint()
   issue=selected
   notice='Un point reste à vérifier. Réexamine l’équipement avec ton collègue avant de le retenir.'
   return
  }
  fitted[selected.kind]=selected;notice=selected.why
  selected=null;level=0;issue=null
 }
 function hint(){
  if(!issue)return
  helped.add(issue.kind)
  notice=issue.problem[Math.min(level,1)]
  level=Math.min(level+1,2)
 }
 function check(){
  if(complete)return
  const missing=stages[stage].filter(kind=>!fitted[kind])
  putBack()
  if(missing.length){
   const what={casque:'la tête',gilet:'la visibilité',bottes:'les pieds',lunettes:'les yeux',gants:'les mains',masque:'les voies respiratoires',oreilles:'l’ouïe'}
   notice='Reprenez la fiche. Quelle protection avez-vous prévue pour '+what[missing[0]]+' ?'
   helped.add(missing[0]);return
  }
  complete=true
  records.push({name:jobs[stage].title,recap:jobs[stage].recap,help:[...helped].map(k=>kinds[k][0]),items:stages[stage].map(k=>kinds[k][0])})
  notice=jobs[stage].ask
 }
 function next(){if(complete&&stage<2)start(stage+1)}
 start(0)
 return {select,putBack,equip,hint,check,next,reset:()=>start(0),
  get state(){return {stage,job:jobs[stage],stock,fitted,selected,notice,level,complete,records,issue}}}
}
