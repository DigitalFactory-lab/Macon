import {soundControl} from './son.js?v=17'
import {handling} from './bruitages.js?v=17'
import * as T from './three.js'
import {equipment} from './equipement.js?v=31'
import {inspectionRow} from './fiches-epi.js?v=14.1'
import {gear} from './tenue.js?v=31'
import {cabin,rendu} from './cabine.js?v=31'
import {board,actions} from './panneau.js?v=29'
import {interactions,vestiaireXR} from './gestes.js?v=31'
import {buildScene} from './model.js?v=28'
import {soigne,echelle} from './qualite.js?v=27'
import {daylight} from './lumiere.js?v=28'
import {loadGround} from './sol.js?v=28'
import {preparer,pourcent} from './prechauffe.js?v=31'
import {interruption} from './trace.js?v=22'
import {enter} from './session7.js?v=31'

const $=id=>document.getElementById(id)
const model=equipment(),canvas=$('room'),detail=$('detail')
const scene=new T.Scene(),camera=new T.PerspectiveCamera(51,1.58,.025,110)
const tracked=new T.PerspectiveCamera(70,1,.04,110)
const preview=new T.Scene(),eye=new T.PerspectiveCamera(29,1,.01,8)
const ray=new T.Raycaster(),uv=new T.Vector2()
let renderer,small,camp,ground,wall,pick,displayed,object,loading=false,xr=false,rotate,drag,frame
const atlas=new Image()
let fallback=false,angle=0,tilt=0
for(const world of [scene,preview]){
 const sun=new T.DirectionalLight(0xffefd7,2.1)
 sun.position.set(3.2,5.6,4)
 const rim=new T.DirectionalLight(0xd2e7ff,1.08)
 rim.position.set(-4,3,-4)
 world.add(sun,rim,new T.HemisphereLight(0xfafcff,0xe7d6bf,1.8))
}
scene.background=new T.Color(0xcfe8f4)
scene.fog=new T.FogExp2(0xcde1ed,.0135)
camera.position.set(-1.60,1.195,4.59)
camera.lookAt(-1.60,1.039,1.68)
camera.updateMatrixWorld(true)
eye.position.z=1
const start=$('start')
const pixels=()=>Math.min(window.devicePixelRatio||1,1.65)
function showSummary(){
 $('list').innerHTML=model.state.records.map(row=>`<article><b>${row.name}</b><p>${row.items.join(' · ')}</p><p>${row.recap}</p><small>${row.help.length?'À reprendre ensemble · '+row.help.join(', '):'Sans demande d’indice'}</small></article>`).join('')
 $('summary').showModal()
}
const sound=soundControl($('sound'),[-1.60,4.59,0,-1])
let endSession=null
function invoke(action){
 if(action==='sheet'){wall.toggleSheet();refresh();return}
 const before=model.state.selected
 if(typeof action==='object')model.select(action)
 else if(action==='equip')model.equip()
 else if(action==='hint')model.hint()
 else if(action==='back')model.putBack()
 else if(action==='next')model.next()
 else if(action==='check')model.check()
 else if(action==='end'){
  if(xr){endSession();return}
  showSummary();return
 }
 if(typeof action==='object'&&action===model.state.selected)sound?.cue(handling(action.kind))
 if(action==='equip'&&before&&model.state.fitted[before.kind]===before)
  sound?.cue(before.kind==='gilet'||before.kind==='gants'?'cloth':'strap')
 if(action==='back'&&before)sound?.cue(handling(before.kind),.73)
 refresh()
}
function rotatePreview(delta,dy=0){
 angle+=delta;tilt=Math.min(Math.PI*.5,Math.max(-Math.PI*.5,tilt+dy))
 draw()
}
function renderItem(){
 if(!displayed||xr)return
 if(fallback){
  const row=inspectionRow(displayed)
  const col=(Math.round(angle/(Math.PI/2))%4+4)%4
  if(!atlas.naturalWidth)return
  detail.width=256;detail.height=218
  detail.getContext('2d').drawImage(atlas,col*256,row*218,256,218,0,0,256,218)
  return
 }
 if(!object)return
 const w=detail.clientWidth,h=detail.clientHeight
 if(!w||!h)return
 if(small.domElement.width!==Math.floor(w*small.getPixelRatio())||small.domElement.height!==Math.floor(h*small.getPixelRatio()))small.setSize(w,h,false)
 eye.aspect=w/h;eye.position.z=Math.max(1,h/w);eye.updateProjectionMatrix()
 object.rotation.set(tilt,angle,0,'XYZ')
 // Un petit défaut doit se voir : l'objet est aussi grand que possible, sans sortir du cadre quand il pivote.
 const t=Math.tan(T.MathUtils.degToRad(eye.fov/2)),c=Math.cos(tilt),s=Math.sin(tilt),d=eye.position.z,profil=object.userData.profil
 let k=d*Math.sin(Math.atan(t*eye.aspect*.88))/Math.max(...profil.map(([r])=>r))
 for(const [r,y] of profil)for(const z of [r,-r]){
  const large=Math.abs(y*c-z*s)+t*(y*s+z*c)
  if(large>0)k=Math.min(k,t*d/large)
 }
 object.scale.setScalar(.95*k)
 small.render(preview,eye)
}
function draw(){
 if(xr||frame)return
 frame=requestAnimationFrame(()=>{
  frame=0
  if(xr)return
  if(renderer)renderer.render(scene,camera)
  renderItem()
 })
}
function resize(){
 if(xr||!renderer)return
 const width=canvas.clientWidth,height=canvas.clientHeight
 if(!width||!height)return
 renderer.setSize(width,height,false)
 camera.aspect=width/height
 camera.fov=Math.max(51,T.MathUtils.radToDeg(2*Math.atan(.747/camera.aspect)))
 camera.updateProjectionMatrix();draw()
}
function inspect(item){
 if(displayed===item)return
 displayed=item;angle=-.23;tilt=.17
 if(object)preview.remove(object)
 object=null
 if(item&&!fallback){
  object=new T.Group()
  const sample=gear(item),{boundingSphere:bounds,attributes:{position:p}}=sample.children[0].geometry,c=bounds.center
  sample.position.copy(c).negate()
  object.add(sample)
  // Profil autour de l'axe vertical : le plus grand rayon de chaque tranche de hauteur.
  const tranches=new Map()
  for(let i=0;i<p.count;i++){
   const y=p.getY(i)-c.y,r=Math.hypot(p.getX(i)-c.x,p.getZ(i)-c.z),n=Math.round(y*120)
   if(!(tranches.get(n)?.[0]>=r))tranches.set(n,[r,y])
  }
  object.userData.profil=[...tranches.values()]
  preview.add(object)
 }
}
function highlight(item){
 if(!camp)return
 for(const slot of camp.items)slot.label.material.color.setHex(item===slot.item?0x4afac9:slot.slot.visible?0xffffff:0x778389)
}
function refresh(){
 const s=model.state,{stage,job,stock,selected,issue,complete,notice,level,fitted}=s
 if(camp){camp.update(s);wall.draw(s,null)}
 if(xr)return
 const fiche=job.fiche
 if($('sheetId').textContent!==fiche.id)$('sheet').open=false
 $('sheetId').textContent=fiche.id
 $('task').textContent=fiche.tache
 $('material').textContent='Matériau · '+fiche.matiere
 $('conditions').textContent=fiche.consigne
 inspect(selected)
 document.querySelectorAll('.rail span').forEach((el,i)=>{
  if(i===stage)el.setAttribute('aria-current','step')
  else el.removeAttribute('aria-current')
 })
 $('items').style.setProperty('--n',Math.ceil(stock.length/2))
 $('items').innerHTML=stock.map((item,i)=>`<button data-index="${i}" aria-pressed="${selected===item}" ${complete?'disabled':''}><b>${item.ref}</b> ${item.name}${fitted[item.kind]===item?' · porté':''}</button>`).join('')
 $('type').textContent=complete?'À justifier en binôme':selected?selected.ref+'   /   Inspection':'Consigne commune'
 $('title').textContent=selected?selected.name:job.title
 $('desc').textContent=selected?selected.desc:notice===job.brief||complete?'':job.brief
 $('desc').hidden=!$('desc').textContent
 $('exam').hidden=!selected
 $('notice').textContent=issue?['Contrôle · ','Indice · ','Explication · '][level]+notice:notice
 $('notice').classList.toggle('review',!!issue)
 $('actions').innerHTML=actions(s).map(([id,label],i)=>`<button data-action="${id}" class="button ${i?'alt':''}">${label}</button>`).join('')
 $('worn').innerHTML=(Object.keys(fitted).length?'<small>Sur le mannequin</small>':'')+Object.values(fitted).map(item=>
  !complete&&stock.includes(item)?`<button data-index="${stock.indexOf(item)}" aria-label="Retirer ${item.name}">${item.name} ×</button>`:`<span class="muted">${item.name}</span>`).join('')
 draw()
}
const mobile=()=>matchMedia('(max-width:900px)').matches
document.addEventListener('click',e=>{
 const index=e.target.closest('[data-index]')?.dataset.index
 const action=e.target.closest('[data-action]')?.dataset.action
 if(index!==undefined){
  invoke(model.state.stock[Number(index)])
  if(mobile())$('sheet').scrollIntoView({block:'start'})
 }
 if(action){
  invoke(action)
  if(!model.state.selected&&['equip','back','next'].includes(action)&&mobile())canvas.parentElement.scrollIntoView({block:'start'})
 }
})
$('left').onclick=()=>rotatePreview(-Math.PI/2)
$('right').onclick=()=>rotatePreview(Math.PI/2)
function target(e){
 const rect=canvas.getBoundingClientRect()
 uv.set((e.clientX-rect.x)/rect.width*2-1,1-(e.clientY-rect.y)/rect.height*2)
 ray.setFromCamera(uv,camera)
 return pick(ray.ray,model.state)
}
function dragOver(e){
 const rect=canvas.getBoundingClientRect()
 return e.clientX>=rect.left&&e.clientX<=rect.right&&e.clientY>=rect.top&&e.clientY<=rect.bottom&&target(e)==='equip'
}
detail.onpointerdown=e=>{
 if(xr||!e.isPrimary)return
 detail.setPointerCapture(e.pointerId);rotate={x:e.clientX,y:e.clientY}
}
detail.onpointermove=e=>{
 if(!rotate||!e.isPrimary)return
 if(renderer&&dragOver(e)){canvas.classList.add('drop');return}
 canvas.classList.remove('drop')
 rotatePreview((e.clientX-rotate.x)*.02,(e.clientY-rotate.y)*.017)
 rotate={x:e.clientX,y:e.clientY}
}
detail.onpointerup=e=>{
 if(rotate&&renderer&&dragOver(e))invoke('equip')
 rotate=null;canvas.classList.remove('drop')
}
detail.onlostpointercapture=()=>{rotate=null;canvas.classList.remove('drop')}
canvas.onpointerdown=e=>{
 if(xr||!pick||!e.isPrimary)return
 const hit=target(e)
 if(!hit)return
 canvas.setPointerCapture(e.pointerId)
 if(hit==='equip'){invoke('equip');return}
 drag=hit;invoke(hit)
}
canvas.onpointermove=e=>{
 if(xr||!pick||!e.isPrimary)return
 const hit=target(e)
 canvas.style.cursor=hit?'pointer':'default'
 highlight(hit);canvas.classList.toggle('drop',!!drag&&hit==='equip');draw()
}
canvas.onpointerup=e=>{
 if(!drag)return
 if(target(e)==='equip')invoke('equip')
 else if(mobile())$('sheet').scrollIntoView({block:'start'})
 drag=null
}
canvas.onlostpointercapture=()=>{drag=null;canvas.classList.remove('drop')}
$('help').onclick=()=>$('guide').showModal()
$('reset').onclick=()=>{$('restart').returnValue='';$('restart').showModal()}
$('restart').onclose=()=>{if($('restart').returnValue==='ok'){model.reset();refresh()}}
window.addEventListener('resize',resize)
async function init(){
 const supported=!!navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false)
 await Promise.all([document.fonts.load('600 30px Poppins'),document.fonts.load('500 30px Poppins')]).catch(()=>{})
 if(!canvas.getContext('webgl2',{antialias:!supported})&&!canvas.getContext('webgl',{antialias:!supported})){
  fallback=true;canvas.hidden=true;$('fallback').hidden=false
  $('fallback').querySelector('img').src='vestiaire.webp?v=29'
  atlas.onload=()=>draw();atlas.src='inspection.webp?v=31'
  $('webhelp').textContent='Mode illustré. La photo est un exemple. Le lot actuel figure sous l’image. Utilise les flèches pour examiner chaque objet.'
 }else{
  renderer=new T.WebGLRenderer({canvas,antialias:soigne||!supported})
  renderer.setPixelRatio(pixels());renderer.xr.enabled=true
  renderer.xr.setFramebufferScaleFactor(echelle(.73))
  small=new T.WebGLRenderer({canvas:detail,alpha:true,antialias:true})
  small.setPixelRatio(pixels())
  if(supported)ground=await loadGround('visite')
  await rendu
  camp=cabin(scene,ground)
  wall=board(camp.root)
  pick=interactions(camp)
  resize()
 }
 $('pending').hidden=true
 refresh()
 if(!supported||fallback){
  start.textContent='Aide VR';start.disabled=false
  $('status').textContent='Pour utiliser les manettes, ouvre cette page dans le navigateur du casque.'
  start.onclick=$('help').onclick
  return
 }
 $('status').textContent='Préparation du chantier extérieur…'
 await buildScene(scene,renderer,{bake:daylight('eclairage-visite')})
 await preparer({renderer,scene,camera:tracked,ground,sound,avance:pourcent(t=>{$('status').textContent='Préparation du chantier extérieur… '+t})})
 draw()
 start.disabled=false;start.textContent='Entrer en VR'
 $('status').textContent=interruption||'Gâchette pour saisir. Relâche sur le mannequin ou sur la table. Le panneau se commande à la gâchette.'
}
start.onclick=async()=>{
 if(loading||xr)return
 sound?.arm()
 loading=true;start.disabled=true
 try{
  const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
  let summary=false
  endSession=()=>{summary=true;session.end().catch(()=>{summary=false})}
  const activity=vestiaireXR({cabin:camp,board:wall,session,scene,model,invoke,render:highlight,inside(on){xr=on}})
  await enter({sound,renderer,scene,camera:tracked,session,ground,activity,atelier:true,done(msg){
   xr=loading=false;start.disabled=false
   sound?.listen(-1.60,4.59,0,-1)
   resize();refresh()
   if(summary)showSummary()
   else $('status').textContent=msg
  }})
 }catch(e){
  loading=xr=false;start.disabled=false
  $('status').textContent='Ouverture impossible. Vérifie les autorisations du casque. '+e.name
 }
}
init().catch(e=>{
 console.error(e);$('pending').hidden=true
 $('status').textContent='Chargement 3D incomplet. Vérifie la connexion et relance le vestiaire.'
 start.textContent='Réessayer';start.disabled=false;start.onclick=()=>location.reload()
})
