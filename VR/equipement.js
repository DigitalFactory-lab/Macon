import {jobs} from './ordre.js?v=14'

import {optionsFor} from './fiches-epi.js?v=14'

export const kinds={casque:'Casque',gilet:'Gilet',bottes:'Bottes',lunettes:'Lunettes',gants:'Gants',masque:'Demi-masque',oreilles:'Coquilles'}
const damage={
 casque:['Examine la surface de la coque sous plusieurs angles.','Une fissure dégrade la résistance aux chocs. Écartez le casque et signalez-le.'],
 gilet:['Suis chaque bande réfléchissante sur toute sa longueur.','Une bande est déchirée. Le règlement du chantier demande des bandes intactes.'],
 bottes:['Tourne les bottes et contrôle la jonction des semelles.','Une semelle se décolle. Écartez la paire et demandez son remplacement.'],
 lunettes:['Observe la zone de vision sur les deux côtés.','La zone de vision est fortement rayée. Le poste exige une vision dégagée. Remplacez les lunettes.'],
 gants:['Contrôle la paume et le dos de chaque gant.','Un gant est percé. La peau peut être exposée au ciment humide. Remplacez la paire.'],
 masque:['Suis les deux brides qui maintiennent le masque.','Une bride est rompue. Le maintien du masque ne peut pas être assuré.'],
 oreilles:['Retourne les coquilles et examine leurs coussinets.','Un coussinet est fendu. La protection risque de mal s’appliquer autour de l’oreille.']
}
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
  else for(const key of Object.keys(fitted))if(!jobs[0].fiche.besoins[key])delete fitted[key]
  helped=new Set();complete=false
  const list=[]
  const fiche=jobs[stage].fiche
  for(const kind of Object.keys(fiche.besoins)){
   const choices=optionsFor(fiche,kind)
   list.push(...choices)
   // Un équipement prescrit abîmé reste à écarter. Les deux références
   // intactes obligent à consulter l'usage ou le lot sur la fiche du poste.
   if(choices[0].model!=='robustes')list.push({...choices[0],defect:rng()<.5?-1:1,problem:damage[kind]})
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
  const needs=jobs[stage].fiche.besoins
  const missing=Object.keys(needs).filter(kind=>fitted[kind]?.model!==needs[kind]||fitted[kind].defect)
  putBack()
  if(missing.length){
   const what={casque:'la tête',gilet:'la visibilité',bottes:'les pieds',lunettes:'les yeux',gants:'les mains',masque:'les voies respiratoires',oreilles:'l’ouïe'}
   notice='Reprenez la fiche. Quelle protection avez-vous prévue pour '+what[missing[0]]+' ?'
   helped.add(missing[0]);return
  }
  complete=true
  records.push({name:jobs[stage].title,recap:jobs[stage].recap,help:[...helped].map(k=>kinds[k]),items:Object.keys(needs).map(k=>fitted[k].name+' ('+fitted[k].desc.split(' · ')[0]+')')})
  notice=jobs[stage].ask
 }
 function next(){if(complete&&stage<2)start(stage+1)}
 start(0)
 return {select,putBack,equip,hint,check,next,reset:()=>start(0),
  get state(){return {stage,job:jobs[stage],stock,fitted,selected,notice,level,complete,records,issue}}}
}
