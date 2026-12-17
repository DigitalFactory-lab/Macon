import * as T from './three.js'
import {buildScene} from './model.js'
import {station} from './pc-mode.js'
const $=q=>document.querySelector(q),canvas=$('canvas'),msg=$('#msg'),hint=$('#hint'),action=$('#action')
async function start(){
 const renderer=new T.WebGLRenderer({canvas,antialias:true}),scene=new T.Scene()
 scene.background=new T.Color(0xabdaef);scene.fog=new T.FogExp2(0xcde1ed,.0135)
 const sun=new T.DirectionalLight(0xffebce,3.25)
 sun.position.set(17,16.3,-10);sun.target.position.set(5,0,-5)
 scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:48})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.009;sun.shadow.bias=-.00015
 await buildScene(scene,renderer)
 const s=station(scene)
 let down=null,dirty=true,last=0,mode=''
 function resize(){
  renderer.setPixelRatio(Math.min(1.6,devicePixelRatio));renderer.setSize(innerWidth,innerHeight)
  s.size(innerWidth,innerHeight);dirty=true
 }
 resize();window.addEventListener('resize',resize)
 const point=e=>[e.clientX/innerWidth*2-1,1-e.clientY/innerHeight*2]
 function reset(){down=null;s.reset();dirty=true}
 function toggle(){if(s.held)s.drop();else s.pick();dirty=true}
 canvas.onpointerdown=e=>{
  if(e.button!==0||down||s.busy)return
  const p=point(e),was=s.held
  if(!was&&!s.hit(...p))return
  canvas.setPointerCapture(e.pointerId)
  down={id:e.pointerId,x:e.clientX,y:e.clientY,was,drag:false}
  if(!was)s.pick(...p);else s.move(...p)
  dirty=true
 }
 canvas.onpointermove=e=>{
  if(down&&down.id!==e.pointerId)return
  if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5)down.drag=true
  if(s.held){s.move(...point(e));dirty=true}
  else canvas.style.cursor=s.hit(...point(e))?'grab':'default'
 }
 canvas.onpointerup=e=>{
  if(!down||e.pointerId!==down.id)return
  if(down.was||down.drag){s.move(...point(e));s.drop()}
  down=null;dirty=true
 }
 canvas.onpointercancel=reset
 window.addEventListener('blur',()=>{if(down)reset()})
 canvas.onwheel=e=>{if(s.held){e.preventDefault();s.rotate(Math.sign(e.deltaY)*Math.PI/12);dirty=true}}
 action.onclick=toggle;$('#turn').onclick=()=>{s.rotate(Math.PI/4);dirty=true};$('#reset').onclick=reset
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  const d={ArrowLeft:[-.04,0],ArrowRight:[.04,0],ArrowUp:[0,-.04],ArrowDown:[0,.04]}[e.key]
  if(d)s.shift(...d)
  else if(e.key==='Escape')reset()
  else if(e.key.toLowerCase()==='r')s.rotate(Math.PI/12)
  else if(e.code==='Space'&&!e.repeat&&e.target===document.body)toggle()
  else return
  dirty=true;e.preventDefault()
 })
 const labels={palette:'Déplace le bloc de la palette vers le muret.',mur:'Relâche pour poser le bloc sur le muret.',bois:'Bloc en main · déplace-le vers la droite.',hors:'Hors du repère · vise le dessus du muret.',posé:'Bloc posé sur le muret. Tu peux le reprendre.',chute:'Hors zone · retour automatique sur la palette.'}
 function render(now){
  if(dirty||s.busy){
   s.update(Math.min(42,now-last))
   action.disabled=$('#turn').disabled=s.busy
   if(mode!==s.status){
    mode=s.status;msg.textContent=labels[mode]
    action.textContent=s.held?'Déposer':'Saisir'
    hint.textContent=s.held?'Molette ou R pour tourner · Flèches pour ajuster · Pose assistée':'Glisse le bloc à la souris ou utilise Saisir puis les flèches.'
    canvas.style.cursor=s.held?'grabbing':'default'
   }
   renderer.render(scene,s.camera);renderer.shadowMap.autoUpdate=false;dirty=false
  }
  last=now;requestAnimationFrame(render)
 }
 $('#controls').hidden=false;render(0)
}
start().catch(e=>{
 console.error(e);msg.textContent='Impossible de charger le poste 3D.'
 hint.textContent='Vérifie la connexion et l’accélération graphique du navigateur, puis recharge la page.'
})