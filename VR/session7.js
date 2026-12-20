import {anchor,controls} from './tracking7.js?v=8'
import {stops} from './stations.js?v=8'
export async function enter({renderer,scene,camera,bench,activity,session,done,initialStop=0}){
 let ended=false,closing=false,reason='',space=null,point=bench?2:initialStop
 let good=0,badSince=null,shown=false,readyAt=Infinity,started=performance.now()
 let resets=0,misses=0
 function end(message){
  if(ended||closing)return
  closing=true;reason=message
  session.end().catch(()=>{closing=false})
 }
 function clear(){
  renderer.setClearColor(0x10151d,1)
  renderer.clear(true,true,true)
 }
 session.addEventListener('end',()=>{
  ended=true
  renderer.setAnimationLoop(null)
  renderer.xr.setReferenceSpace(null)
  bench?.reset()
  activity?.finish()
  const seconds=((performance.now()-started)/1000).toFixed(1)
  done((reason||('Session terminée par le casque ou le navigateur '+(shown?'après affichage':'avant affichage')+'.'))+' Durée '+seconds+' s · Recentrages '+resets+' · Images sans suivi '+misses+'.')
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
   activity?.suspend()
   good=0;badSince=null;readyAt=Infinity
  }
  function reanchor(){
   if(ended)return
   pause();space=null
   renderer.xr.setReferenceSpace(base)
  }
  base.addEventListener('reset',()=>{resets++;reanchor()})
  session.addEventListener('visibilitychange',pause)
  if(!bench&&!activity){
   session.addEventListener('select',e=>{
    if(performance.now()<readyAt||!space)return
    point=(point+stops.length+(e.inputSource.handedness==='left'?-1:1))%stops.length
    reanchor()
   })
   session.addEventListener('squeeze',()=>{if(performance.now()>=readyAt)end('Visite quittée avec la poignée.')})
  }
  renderer.setAnimationLoop((time,frame)=>{
   if(!frame||ended||closing)return
   try{
    if(session.visibilityState==='hidden'){pause();return}
    if(session.visibilityState==='visible-blurred'){pause();clear();return}
    const pose=frame.getViewerPose(space||base)
    if(!pose||pose.emulatedPosition){
     activity?.suspend()
     good=0;readyAt=Infinity;misses++
     if(badSince===null)badSince=time
     clear()
     if(time-badSince>=8000)end('Suivi de position indisponible pendant 8 secondes. Vérifie le suivi du casque.')
     return
    }
    if(++good<5){clear();return}
    badSince=null
    if(!space){
     space=anchor(base,activity?.station ?? point,pose,floor)
     renderer.xr.setReferenceSpace(space)
     clear();return
    }
    if(bench){bench.tick(time,frame,space,point);poll();if(!space){clear();return}}
    if(activity?.tick(frame,space,performance.now()>=readyAt)){
     reanchor();clear();return
    }
    renderer.render(scene,camera)
    shown=true
    if(readyAt===Infinity)readyAt=performance.now()+1200
   }catch(e){console.error(e);end('Erreur de rendu VR ('+e.name+'). '+e.message)}
  })
 }catch(e){console.error(e);end('Initialisation VR impossible ('+e.name+'). '+e.message)}
}
