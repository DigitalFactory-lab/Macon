import {soundControl} from './son.js?v=17'
const sound=soundControl(document.querySelector('#sound'),[10.75,-13.14,-.65,.76])
import {landmark,rendu} from './poste.js?v=29'
import {loadGround} from './sol.js?v=28'
import * as T from './three.js'
import {buildScene} from './model.js?v=28'
import {soigne,echelle} from './qualite.js?v=27'
import {daylight} from './lumiere.js?v=28'
import {preparer,pourcent} from './prechauffe.js?v=29'
import {interruption} from './trace.js?v=22'
const start=document.querySelector('#start'),status=document.querySelector('#status')
const params=new URLSearchParams(location.search)
const orientation=params.get('depuis')==='02'
if(orientation){
 const step=params.get('etape')==='1'?'1':'0'
 const back=document.querySelector('.back')
 back.href='./?v=16&etape='+step+'#mission-02'
 back.textContent='‹ Retour à la mission 02'
 document.querySelector('h1').innerHTML='Se repérer <span>depuis la rue</span>'
 const preview=document.querySelector('.panel img')
 preview.src='pointeur-rue.webp?v=17'
 preview.alt='Le pointeur indique une destination depuis le trottoir face au portail.'
 document.querySelector('.box p').textContent='Tu démarres face au chantier, côté rue. Repère le portail avec ton collègue, puis rejoins la maison en suivant ses indications.'
 document.querySelector('.actions a').href='visite.html?v=16&depuis=02&etape='+step+'#rue'
}
const scene=new T.Scene(),rig=new T.Group(),camera=new T.PerspectiveCamera(70,1,.045,110)
let renderer,active,ground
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
 await preparer({renderer,scene,camera,ground,sound,avance:pourcent(t=>{status.textContent='Préparation du chantier en 3D… '+t})})
 start.disabled=false;status.textContent=interruption||'Chantier prêt. Autorise la réalité virtuelle si le casque le demande.'
}
function retry(message){
 start.disabled=false;status.textContent=message
}
import {enter} from './session7.js?v=29'
start.onclick=async()=>{
 if(active||start.disabled)return
 sound?.arm()
 start.disabled=true
 status.textContent='Connexion au casque…'
 try{
  const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
  active=session
  await enter({sound,initialStop:orientation?5:0,renderer,scene,camera,ground,bench:null,session,done(message){active=null;retry(message);status.scrollIntoView({block:"nearest"})}})
 }catch(e){
  active=null
  retry('Démarrage VR impossible ('+e.name+'). '+e.message)
 }
}
init().catch(e=>{
 start.textContent='Réessayer';start.onclick=()=>location.reload()
 retry('Préparation impossible ('+e.name+'). Vérifie la connexion et la disponibilité de WebGL.')
})

