import {LinearSRGBColorSpace,Matrix4,Quaternion,SRGBColorSpace,Vector3} from './three.js'
import {attente} from './attente.js?v=24'
import {allege} from './allege.js?v=29'
import {lissage,aLisser} from './lissage.js?v=27'
import {noter} from './trace.js?v=22'
import {anchor,controls,offsetSpace} from './tracking7.js?v=11'
import {navigation,relocate} from './navigation.js?v=28'
import {exitSign} from './sortie.js?v=21'
import {stops} from './stations.js?v=8'
import {mains} from './mains.js?v=28'
export async function enter({renderer,scene,camera,bench,activity,session,done,initialStop=0,ground,sound=null,atelier=false}){
 let ended=false,closing=false,reason='',space=null,point=bench?2:initialStop
 let landing=null
 let good=0,badSince=null,shown=false,readyAt=Infinity,started=performance.now()
 // Certains navigateurs de casque annoncent toujours une position « estimée », ou une séance jamais
 // « visible ». On leur laisse quelques secondes, puis on affiche quand même.
 let premiere=null,reelle=false,visible=false,rafale=[]
 let resets=0,misses=0,blackUntil=0,jumps=0,turns=0
 const matrix=new Matrix4(),head=new Vector3(),devant=new Vector3(),regard=new Quaternion(),tour=new Quaternion()
 const leger=allege(scene,{atelier})
 // Dans le casque, cette version de Three.js oublie de convertir la teinte de la brume et du fond :
 // les lointains y étaient plus sombres et plus bleus qu'à l'écran.
 const teintes=[scene.fog?.color,scene.background?.isColor?scene.background:null].filter(Boolean).map(c=>[c,c.clone()])
 for(const [c] of teintes){const v=c.getRGB({},SRGBColorSpace);c.setRGB(v.r,v.g,v.b,LinearSRGBColorSpace)}
 const nav=ground?navigation(scene,ground):null
 const hands=mains(scene),patience=attente(renderer,camera)
 const exit=exitSign(scene,session,()=>end('VR quittée.'),sound,hands)
 // Les manettes stylisées de l'atelier cèdent la place aux mains, dès qu'elles sont chargées.
 const manettes=on=>bench?.hands?.forEach(h=>h.children.forEach(m=>{m.visible=on}))
 if(bench)ground?.workshop(bench)
 function end(message){
  if(ended||closing)return
  closing=true;reason=message
  session.end().catch(()=>{closing=false;reason=''})
 }
 // Avant la première image du chantier, un fond clair et une phrase : jamais de noir muet dans le casque.
 function clear(suivi=false,texte=''){
  if(!shown)patience.montrer(suivi,texte||'Un instant, le décor arrive.',0xabdaef)
  else if(texte)patience.montrer(suivi,texte,0x10151d)
  else{renderer.setClearColor(0x10151d,1);renderer.clear(true,true,true)}
 }
 // Le navigateur du HTC ne lisse pas les contours en VR : dans ce cas, l'appli s'en charge.
 let lisse=null,refus=false
 function dessiner(){
  const couche=renderer.xr.getBaseLayer?.()
  if(!refus&&aLisser(couche)){
   try{(lisse??=lissage(renderer)).dessiner(scene,camera,couche);return}
   catch(e){refus=true;lisse.liberer();console.warn('Contours non lissés',e)}
  }
  renderer.render(scene,camera)
 }
 // Si rien ne s'affiche, on sort tout seul : dans le noir, certains casques n'offrent que « quitter le navigateur ».
 noter('séance ouverte')
 const garde=setInterval(()=>{
  if(!shown&&performance.now()-started>25000)end('Aucune image affichée en 25 secondes.')
 },1000)
 session.addEventListener('end',()=>{
  ended=true
  clearInterval(garde);noter('')
  sound?.pause(false)
  renderer.setAnimationLoop(null)
  renderer.xr.setReferenceSpace(null)
  nav?.dispose()
  exit.dispose()
  hands.dispose();patience.dispose();manettes(true);leger.fin();lisse?.liberer()
  for(const [c,avant] of teintes)c.copy(avant)
  bench?.reset()
  const seconds=((performance.now()-started)/1000).toFixed(1)
  // Laisser Three.js restaurer la taille du canevas et le rendu sur écran.
  setTimeout(()=>{
   activity?.finish()
   done((reason||('Session terminée par le casque ou le navigateur '+(shown?'après affichage':'avant affichage')+'.'))+' Durée '+seconds+' s · Recentrages '+resets+' · Images sans suivi '+misses+'.',
    {jumps,turns,shown,reason})
  },0)
 },{once:true})
 try{
  let floor=true
  try{await session.requestReferenceSpace('local-floor')}catch{floor=false}
  if(ended)return
  renderer.xr.setReferenceSpaceType(floor?'local-floor':'local')
  await renderer.xr.setSession(session)
  if(ended)return
  const base=renderer.xr.getReferenceSpace()
  activity?.connect(session)
  // En poste de travail, B/Y fait le tour des points fixes, sans travelling.
  const poll=bench?controls(session,bench,()=>{
   if(!space||performance.now()<readyAt)return
   point=point===2?4:point===4?5:2
   reanchor()
  }):null
  function pause(){
   sound?.pause(true)
   exit.hide()
   hands.hide()
   nav?.cancel()
   activity?.suspend()
   good=0;badSince=null;readyAt=Infinity
  }
  function reanchor(){
   if(ended)return
   pause();space=null
   renderer.xr.setReferenceSpace(base)
  }
  base.addEventListener('reset',()=>{
   resets++
   // Un casque qui se recentre sans arrêt empêcherait toute image : au-delà de trois fois en dix secondes, on n'en tient plus compte.
   const t=performance.now();rafale=rafale.filter(x=>t-x<10000);rafale.push(t)
   if(rafale.length<4)reanchor()
  })
  session.addEventListener('visibilitychange',pause)
  if(!bench&&!activity){
   session.addEventListener('select',e=>{
    if(closing||performance.now()<readyAt||!space||nav?.active)return
    point=(point+stops.length+(e.inputSource.handedness==='left'?-1:1))%stops.length
    reanchor()
   })
  }
  renderer.setAnimationLoop((time,frame)=>{
   if(!frame||ended||closing)return
   try{
    if(premiere===null){premiere=time;noter('première image demandée')}
    const patient=time-premiere<3000
    if(session.visibilityState==='visible')visible=true
    if(session.visibilityState==='hidden'&&(visible||patient)){pause();return}
    if(session.visibilityState==='visible-blurred'&&(visible||patient)){pause();clear();return}
    const pose=frame.getViewerPose(base)
    if(pose&&!pose.emulatedPosition)reelle=true
    if(!pose||(pose.emulatedPosition&&(reelle||patient))){
     sound?.pause(true)
     exit.hide()
     hands.hide()
     nav?.cancel()
     activity?.suspend()
     good=0;readyAt=Infinity;misses++
     if(badSince===null)badSince=time
     clear(!!pose,time-badSince>900&&(shown||!patient)?'Suivi du casque interrompu. Regarde autour de toi.':'')
     if(time-badSince>=8000)end('Suivi de position indisponible pendant 8 secondes. Vérifie le suivi du casque.')
     return
    }
    if(++good<5){clear(true);return}
    badSince=null
    if(!space){
     space=anchor(base,activity?.station ?? point,pose,floor,matrix)
     renderer.xr.setReferenceSpace(space)
     clear();return
    }
    if(time<blackUntil){clear();return}
    head.copy(pose.transform.position).applyMatrix4(matrix)
    devant.set(0,0,-1).applyQuaternion(regard.setFromRotationMatrix(matrix).multiply(tour.copy(pose.transform.orientation)))
    leger.tick(head,devant)
    const ready=performance.now()>=readyAt
    sound?.pause(false)
    if(landing){sound?.cue(landing,.38);landing=null}
    const tenu=!!(bench?.held||activity?.held)
    hands.tick(time,frame,space,tenu)
    if(hands.pretes)manettes(false)
    const audioClick=exit.tick(time,frame,space,head,pose.transform.orientation,matrix,ready&&!nav?.active,!tenu&&!bench?.busy)
    if(closing||ended)return
    if(audioClick){dessiner();return}
    const wasAiming=nav?.active
    const action=nav?.tick(time,frame,space,head,ready&&!bench?.held&&!bench?.busy&&!activity?.held)
    if(action){
     if(action.to){jumps++;landing=action.to.y<-.085?'gravel':'boot'}
     else turns++
     exit.hide()
     hands.hide()
     relocate(matrix,head,action,floor)
     space=offsetSpace(base,matrix)
     renderer.xr.setReferenceSpace(space)
     nav.cancel()
     activity?.suspend()
     // Ne jamais afficher une image avec les yeux dans l'ancien repère.
     blackUntil=time+(action.to?100:70)
     readyAt=performance.now()+165
     clear();return
    }
    const moving=!!(wasAiming||nav?.active)
    if(bench){
     // La distance main/bloc détermine la prise, quel que soit le trajet.
     bench.tick(time,frame,space,nav?2:point)
     poll(!moving&&ready)
     if(!space){clear();return}
    }
    if(activity?.tick(frame,space,ready&&!moving,head,moving)){
     reanchor();clear();return
    }
    dessiner()
    if(!shown){shown=true;noter('chantier affiché')}
    if(readyAt===Infinity)readyAt=performance.now()+1200
   }catch(e){console.error(e);end('Erreur de rendu VR ('+e.name+'). '+e.message)}
  })
 }catch(e){console.error(e);end('Initialisation VR impossible ('+e.name+'). '+e.message)}
}
