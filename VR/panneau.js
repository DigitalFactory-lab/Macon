import {panel} from './formes.js?v=12'

export function actions(state){
 if(state.complete)return [state.stage<2?['next',state.stage===0?'Préparer le mortier':'Passer à la découpe']:['end','Voir le bilan']]
 if(state.selected){
  const first=!state.issue?['equip','Sur le mannequin']:state.level===0?['hint','Demander un indice']:state.level===1?['hint','Voir l’explication']:null
  return [first,['back','Reposer']].filter(Boolean)
 }
 return [['check','Vérifier la tenue']]
}
export function board(root){
 const c=document.createElement('canvas')
 c.width=800;c.height=1040
 const ctx=c.getContext('2d')
 const face=panel(root,c,.932,1.235,1.47,1.58,.279)
 const buttons=[]
 let last,reading=false,context
 function toggleSheet(){reading=!reading}
 function draw(state,focus){
  const {stage,job,notice,selected,issue,complete,level}=state
  const next=[stage,notice,selected?.ref,complete,level].join('|')
  if(next!==context){reading=false;context=next}
  const key=[next,focus,reading].join('|')
  if(key===last)return
  last=key
  function fill(color,x,y,w,h){
   ctx.fillStyle=color;ctx.fillRect(x,y,w,h)
  }
  function lines(text,y,size,color='#293849',weight=500){
   ctx.font=weight+' '+size+'px Poppins,sans-serif'
   ctx.fillStyle=color;ctx.textAlign='left';ctx.textBaseline='top'
   let line=''
   for(const token of text.split(' ')){
    if(ctx.measureText(line+' '+token).width>728){
     ctx.fillText(line,36,y);line='';y+=Math.ceil(size*1.27)
    }
    line+=(line?' ':'')+token
   }
   ctx.fillText(line,36,y)
   return y+Math.ceil(size*1.27)
  }
  fill('#fafaff',0,0,c.width,c.height)
  const fiche=job.fiche
  buttons.length=0
  buttons.push({top:0,action:'sheet'})
  fill(focus==='sheet'?'#216457':'#515c98',0,0,c.width,102)
  lines('Fiche du poste  '+fiche.id+'     /     '+(reading?'Fermer':'Ouvrir'),28,39,'#ffffff',600)
  if(reading){
   let top=lines(fiche.tache,144,43,'#823b89',700)+20
   top=lines(fiche.matiere,top,37,'#515c98',600)+32
   lines(fiche.consigne,top,38)
   lines('Exercice fictif   ·   Vérifie aussi l’état du matériel.',901,29,'#474e62')
   face.material.map.needsUpdate=true
   return
  }
  let y=lines(job.title,132,46,'#823b89',700)+20
  if(selected){
   y=lines(selected.ref+' · '+selected.name,y,40,'#303a48',700)+10
   y=lines(selected.desc,y,34)+18
  }
  if(complete)y=lines('À justifier en binôme',y,34,'#5b60a8',600)+16
  if(issue)y=lines(['À revoir','Indice','Explication'][level],y,34,'#82410f',600)+8
  lines(notice,y,selected?32:38)
  if(!complete)lines(selected?'A / X   Tourner       B / Y   Reposer':'Gâchette   Saisir    ·    Relâcher pour poser',715,29,'#474e62')
  actions(state).forEach(([action,title],i)=>{
   const top=783+i*121
   buttons.push({top,action})
   fill(focus===action?'#216457':i?'#515c98':'#853e8c',32,top,736,102)
   lines(title,top+29,39,'#ffffff',600)
  })
  face.material.map.needsUpdate=true
 }
 function at(uv){
  const y=(1-uv.y)*c.height
  return uv.x>.04&&uv.x<.96?buttons.find(b=>b.top<=y&&y<=b.top+102)?.action??null:null
 }
 return {face,draw,at,toggleSheet}
}
