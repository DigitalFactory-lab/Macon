import {workshop} from './atelier.js'
import * as T from './three.js'
import {buildScene} from './model.js?v=26'
import {positionRig,stops} from './stations.js'
const start=document.querySelector('#start'),status=document.querySelector('#status')
const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(70,1,.045,110)
scene.add(rig);rig.add(camera)
let renderer,active,bench
async function init(){
 if(!navigator.xr||!await navigator.xr.isSessionSupported('immersive-vr')){
  start.hidden=true
  status.textContent='Ce navigateur ne propose pas de VR immersive. Ouvre cette adresse dans VIVE Browser sur le casque et vérifie ses mises à jour.'
  return
 }
 status.textContent='Préparation du chantier en 3D…'
 renderer=new T.WebGLRenderer({antialias:true,alpha:false})
 renderer.xr.enabled=true
 renderer.xr.setFramebufferScaleFactor(.78)
 scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
 const sun=new T.DirectionalLight(0xffebce,3.25)
 sun.position.set(17,16.3,-10);sun.target.position.set(5,0,-5)
 scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:48})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.009;sun.shadow.bias=-.00015
 await buildScene(scene,renderer)
 bench=workshop(scene,rig)
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 start.disabled=false;status.textContent='Chantier prêt. Autorise la réalité virtuelle si le casque le demande.'
}
function retry(message){
 start.disabled=false;status.textContent=message
}
start.onclick=async()=>{
 if(active||start.disabled)return
 start.disabled=true
 let session
 try{
  session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
  active=session
  session.addEventListener('end',()=>{
   renderer.setAnimationLoop(null);active=null;bench.reset()
   retry('Visite terminée. Tu peux recommencer au poste de pose.')
  },{once:true})
  let floor=true
  try{await session.requestReferenceSpace('local-floor')}catch{floor=false}
  renderer.xr.setReferenceSpaceType(floor?'local-floor':'local')
  await renderer.xr.setSession(session)
  if(active!==session)return
  const space=renderer.xr.getReferenceSpace()
  let point=2,move=true,last=performance.now(),exit=false
  const triggers=new Map()
  bench.reset()
  function clear(){
   triggers.clear();bench.reset();move=true
  }
  space.addEventListener('reset',clear)
  session.addEventListener('visibilitychange',()=>{if(session.visibilityState!=='visible')clear()})
  session.addEventListener('inputsourceschange',e=>{
   for(const src of e.removed){triggers.delete(src);bench.drop(src)}
  })
  session.addEventListener('squeezestart',e=>{if(!move)bench.grab(e.inputSource)})
  session.addEventListener('squeezeend',e=>bench.drop(e.inputSource))
  session.addEventListener('selectstart',e=>{
   if(!move&&!bench.held)triggers.set(e.inputSource,performance.now())
  })
  session.addEventListener('selectend',e=>{
   const src=e.inputSource,down=triggers.get(src),now=performance.now()
   triggers.delete(src)
   if(down===undefined||exit||bench.held||move||now-last<450||now-down>800)return
   last=now
   point=(point+stops.length+(src.handedness==='left'?-1:1))%stops.length
   move=true
  })
  renderer.setAnimationLoop((time,frame)=>{
   if(!frame||active!==session||exit)return
   for(const down of triggers.values())if(performance.now()-down>=1800){
    exit=true;triggers.clear();session.end().catch(()=>{exit=false});return
   }
   if(move){
    const pose=frame.getViewerPose(space)
    if(!pose)return
    positionRig(rig,point,pose.transform,floor);move=false
   }
   bench.tick(time,frame,space,point)
   renderer.render(scene,camera)
  })
 }catch(e){
  if(session)await session.end().catch(()=>{})
  active=null
  retry(e.name==='NotAllowedError'?'Accès VR refusé. Autorise la réalité virtuelle dans le navigateur et réessaie.':'Démarrage VR impossible ('+e.name+'). Ferme les autres sessions VR et réessaie.')
 }
}
init().catch(e=>{
 start.textContent='Réessayer';start.onclick=()=>location.reload()
 retry('Préparation impossible ('+e.name+'). Vérifie la connexion et la disponibilité de WebGL.')
})
