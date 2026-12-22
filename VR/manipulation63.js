import {workshop} from './atelier-v61.js'
import * as T from './three.js'
import {buildScene} from './model.js?v=17'
const start=document.querySelector('#start'),status=document.querySelector('#status')
const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(70,1,.045,110)
// No parent transform on the tracked XR camera.
let renderer,active,bench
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
 sun.castShadow=false;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:48})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.009;sun.shadow.bias=-.00015
 await buildScene(scene,renderer)
 scene.traverse(o=>{
  const m=o.material
  if(m?.isMeshStandardMaterial){
   o.material=new T.MeshLambertMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,side:m.side})
   if(m.map)m.map.anisotropy=1
  }
 })
 bench=workshop(scene,rig)
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 start.disabled=false;status.textContent='Chantier prêt. Autorise la réalité virtuelle si le casque le demande.'
}
function retry(message){
 start.disabled=false;status.textContent=message
}
import {enter} from './session63.js'
start.onclick=async()=>{
 if(active||start.disabled)return
 start.disabled=true
 status.textContent='Connexion au casque…'
 try{
  const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
  active=session
  await enter({renderer,scene,camera,bench:bench,session,done(message){active=null;retry(message);status.scrollIntoView({block:"nearest"})}})
 }catch(e){
  active=null
  retry('Démarrage VR impossible ('+e.name+'). '+e.message)
 }
}
init().catch(e=>{
 start.textContent='Réessayer';start.onclick=()=>location.reload()
 retry('Préparation impossible ('+e.name+'). Vérifie la connexion et la disponibilité de WebGL.')
})
