import {soundControl} from './son.js?v=17'
const sound=soundControl(document.querySelector('#sound'),[9.65,-5.95,-.31,-.95])
import {landmark,rendu} from './poste.js?v=24'
import {loadGround} from './sol.js?v=24'
import {workshop} from './atelier7.js?v=16'
import * as T from './three.js'
import {buildScene} from './model.js?v=24'
import {soigne,echelle} from './qualite.js?v=24'
import {daylight} from './lumiere.js?v=24'
import {preparer,pourcent} from './prechauffe.js?v=24'
import {interruption} from './trace.js?v=22'
const start=document.querySelector('#start'),status=document.querySelector('#status')
const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(70,1,.045,110)
// No parent transform on the tracked XR camera.
let renderer,active,ground,bench
async function init(){
 if(!navigator.xr||!await navigator.xr.isSessionSupported('immersive-vr')){
  start.hidden=true
  status.textContent='Ce navigateur ne propose pas de VR immersive. Ouvre cette adresse dans le navigateur du Quest ou du VIVE.'
  return
 }
 status.textContent='Préparation du chantier en 3D…'
 renderer=new T.WebGLRenderer({antialias:soigne,alpha:false})
 renderer.xr.enabled=true
 renderer.xr.setFramebufferScaleFactor(echelle(.68))
 scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
 const sun=new T.DirectionalLight(0xffebce,3.25)
 sun.position.set(17,16.3,-10);sun.target.position.set(5,0,-5)
 scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
 const [map]=await Promise.all([
  loadGround('visite'),
  buildScene(scene,renderer,{bake:daylight('eclairage-visite')}),rendu
 ])
 ground=map
  landmark(scene,ground)
 scene.traverse(o=>{
  const m=o.material
  if(m?.isMeshStandardMaterial){
   o.material=new T.MeshLambertMaterial({color:m.color,map:m.map,vertexColors:m.vertexColors,side:m.side})
   if(m.map)m.map.anisotropy=1
  }
 })
 bench=workshop(scene,rig,sound?.cue)
 await preparer({renderer,scene,camera,ground,sound,avance:pourcent(t=>{status.textContent='Préparation du chantier en 3D… '+t})})
 start.disabled=false;status.textContent=interruption||'Chantier prêt. Autorise la réalité virtuelle si le casque le demande.'
}
function retry(message){
 start.disabled=false;status.textContent=message
}
import {enter} from './session7.js?v=24'
start.onclick=async()=>{
 if(active||start.disabled)return
 sound?.arm()
 start.disabled=true
 status.textContent='Connexion au casque…'
 try{
  const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
  active=session
  await enter({sound,renderer,scene,camera,ground,bench:bench,session,done(message){active=null;retry(message);status.scrollIntoView({block:"nearest"})}})
 }catch(e){
  active=null
  retry('Démarrage VR impossible ('+e.name+'). '+e.message)
 }
}
init().catch(e=>{
 start.textContent='Réessayer';start.onclick=()=>location.reload()
 retry('Préparation impossible ('+e.name+'). Vérifie la connexion et la disponibilité de WebGL.')
})

