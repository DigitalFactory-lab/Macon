import * as T from './three.js'
import {buildScene} from './model.js?v=26'
import {positionRig,stops} from './stations.js'
const start=document.querySelector('#start'),status=document.querySelector('#status')
const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(70,1,.045,110)
import {anchor} from './tracking61.js'
let renderer,active
async function init(){
 if(!navigator.xr||!await navigator.xr.isSessionSupported('immersive-vr')){
  start.hidden=true
  status.textContent='Ce navigateur ne propose pas de VR immersive. Ouvre cette adresse dans VIVE Browser sur le casque et vérifie ses mises à jour.'
  return
 }
 status.textContent='Préparation du chantier en 3D…'
 renderer=new T.WebGLRenderer({antialias:false,alpha:false})
 renderer.xr.enabled=true
 renderer.xr.setFramebufferScaleFactor(.68)
 scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
 const sun=new T.DirectionalLight(0xffebce,3.25)
 sun.position.set(17,16.3,-10);sun.target.position.set(5,0,-5)
 scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
 renderer.shadowMap.enabled=false;renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:48})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.009;sun.shadow.bias=-.00015
 await buildScene(scene,renderer)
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
   renderer.setAnimationLoop(null);renderer.xr.setReferenceSpace(null);active=null
   retry('Visite terminée. Tu peux repartir du jardin.')
  },{once:true})
  let floor=true
  try{await session.requestReferenceSpace('local-floor')}catch{floor=false}
  renderer.xr.setReferenceSpaceType(floor?'local-floor':'local')
  await renderer.xr.setSession(session)
  if(active!==session)return
  const space=renderer.xr.getReferenceSpace()
  let point=0,move=true,last=performance.now()
  space.addEventListener('reset',()=>{if(active===session)session.end().catch(()=>{})})
  session.addEventListener('select',e=>{
   const now=performance.now()
   if(now-last<450||move)return
   last=now
   point=(point+stops.length+(e.inputSource.handedness==='left'?-1:1))%stops.length
   move=true
  })
  session.addEventListener('squeeze',()=>session.end().catch(()=>{}))
  renderer.setAnimationLoop((time,frame)=>{
   if(!frame||active!==session)return
   if(session.visibilityState==='hidden')return
   const pose=frame.getViewerPose(space)
   if(!pose||pose.emulatedPosition){session.end().catch(()=>{});return}
   if(move){
    renderer.xr.setReferenceSpace(anchor(space,point,pose,floor));move=false
    return
   }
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
