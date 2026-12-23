import {soundControl} from './son.js?v=17'
import {sites as orders} from './ordre.js?v=14.1'
import {landmark,rendu} from './poste.js?v=29'
import * as T from './three.js'
import { buildScene } from './model.js?v=28'
import {soigne,echelle} from './qualite.js?v=27'
import { daylight } from './lumiere.js?v=28'
import { enter } from './session7.js?v=29'
import { loadGround } from './sol.js?v=28'
import { preparer, pourcent } from './prechauffe.js?v=29'
import { interruption } from './trace.js?v=22'
import { surveys, makeMeter, formatCM } from './releves.js?v=16'
import { equipment, display, pointer } from './ruban.js?v=27'
import { cast, immersiveMeter } from './vr-mesure.js?v=28'

const el = id => document.getElementById(id)
const canvas = el('scene'), guide = el('guide'), start = el('vr')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(54,1,.04,110)
const trackedCamera = new T.PerspectiveCamera(70,1,.045,110)
const raycaster = new T.Raycaster()
const slots = ['bas','haut','angle']
let renderer, current, sites, ground, inVR = false, opening = false, supported = false
let frame = 0, cachedLabel = '', notification
const nextSite = () => sites.find(s => s !== current)

function lights() {
  scene.background = new T.Color(0xabdaef)
  scene.fog = new T.FogExp2(0xcde1ed,.0135)
  const sun = new T.DirectionalLight(0xffebce,3.25)
  sun.position.set(12.8,9.2,-11.2)
  sun.target.position.set(5,0,-5)
  scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
}

const autonomous = new URLSearchParams(location.search).get('mode')!=='guide'
const streetStart=autonomous&&new URLSearchParams(location.search).get('depart')==='rue'
if(autonomous){
  document.querySelector('.identity small').textContent='02 · Autonomie'

  el('record').hidden = true
  el('history').hidden = false
  el('guide-title').textContent='Contrôle en autonomie'
}else{
  document.querySelector('.identity small').textContent='02 · Guidé'
  el('modeLink').textContent='Passer en autonomie'
  el('modeLink').href='mesure.html?v=16'
}
const sound=soundControl(el('sound'),[9,-12,0,1])
function createStation(site) {
  site.autonomous=autonomous
  const view = equipment(scene,site)
  const group = view.group
  const screen = display(group,site)
  screen.panel.visible = false
  const pointers = [pointer(group,0xdcd3ee), pointer(group,0xffcb65)]
  const inverse = group.matrixWorld.clone().invert()
  return {site, view, group, screen, pointers, inverse, meter:makeMeter(autonomous,sound?.cue)}
}

function hintFor(state) {
  if(autonomous) {
    if(state.end)return 'Annonce la distance et les deux points. Vise un nouveau départ pour continuer.'
    if(state.hook)return 'Valide le deuxième point pour ajouter la distance à l’historique.'
    return 'Pour mesurer depuis l’angle, vise le trait jaune de la mire puis le bord de baie le plus proche.'
  }
  if (supported && !state.hook && !state.count) return 'En VR, pousse le joystick gauche, vise le sol et relâche. Tourne avec le droit.'
  if (state.complete && state.last) return current.site.id==='jardin'
    ? 'Les largeurs suffisent-elles pour situer la baie ? Discutez du retrait.'
    : 'Comparez le haut et le bas. Quel contrôle faut-il demander ?'
  if (state.hook && !state.end) return 'Déroule le ruban et valide le point d’arrivée.'
  if (state.end && !state.last) {
    if (Math.abs(state.hook.y-state.end.y)>.005) return 'Une diagonale allonge le trajet. Relie deux points à la même hauteur.'
    if ([state.hook,state.end].some(p=>p.edge==='angle')) return 'Le retrait se prend entre la mire et le bord le plus proche.'
    return 'Pour enregistrer une largeur, vise les deux repères en face à face.'
  }
  const {bas, haut, angle} = state.recorded
  if (bas == null || haut == null) {
    if (bas == null && haut == null) return 'Relie les deux bords de l’ouverture, à la même hauteur.'
    return bas == null ? 'Reprends la largeur sur les deux repères du bas.' : 'Reprends la largeur sur les deux repères du haut.'
  }
  if (angle == null) return 'Pour situer la baie, relie la mire rouge et blanche au bord le plus proche.'
  return 'Comparez les trois relevés au plan en centimètres.'
}

function refreshPanel(state) {
  const key = [state.count,state.instruction, state.length, state.last, state.hook?.edge, state.end?.edge, ...Object.values(state.recorded)].join('/')
  if (cachedLabel === key) return
  cachedLabel = key
  el('value').textContent = state.length === null ? '— cm' : formatCM(state.length)
  el('step').textContent = state.instruction
  el('hint').textContent = hintFor(state)
  if(autonomous){
    const list=el('history').querySelector('ol')
    const entries=state.history.map(({number,value})=>'<li>N° '+number+' <b>'+formatCM(value)+'</b></li>').join('')
    const content=entries||'<li class="empty">Aucune mesure sur cette façade</li>'
    if(list.innerHTML!==content)list.innerHTML=content
    return
  }
  for (const slot of slots) {
    el(slot).textContent = formatCM(state.recorded[slot])
    el(slot).parentElement.classList.toggle('recent',slot === state.last)
  }
}

function draw(control) {
  const state = current.meter.state()
  current.view.draw(state)
  if (inVR) {
    current.screen.draw(state,control)
    return
  }
  refreshPanel(state)
  if (!frame) frame = requestAnimationFrame(()=>{
    frame = 0
    if (inVR || renderer.xr.isPresenting) return
    renderer.render(scene,camera)
  })
}

function resize() {
  if (inVR || !current) return
  const width = innerWidth, height = innerHeight
  const site = current.site
  const distance = Math.abs(site.station[1]+site.planeZ)
  const aspect = width/height
  const viewHeight = Math.max(3.92,(site.center*2+.92)/aspect)
  camera.aspect = aspect
  camera.fov = T.MathUtils.radToDeg(2*Math.atan(viewHeight/(2*distance)))
  camera.position.set(site.station[0],1.53,-site.station[1])
  camera.lookAt(site.station[0],site.id === 'rue' ? .74 : .93,site.planeZ)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
  renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
  renderer.setSize(width,height,false)
  draw()
}

function useSite(next) {
  current?.meter.clear()
  current = next
  if(!inVR)sound?.listen(next.site.station[0],-next.site.station[1],0,-next.site.direction)
  el('modeLink').hash=next.site.id
  for (const item of sites) {
    item.group.visible = item === current
    item.screen.panel.visible = inVR && item === current
    el(item.site.id).setAttribute('aria-pressed',String(item === current))
  }
  el('where').textContent = current.site.name + ' · ' + current.site.room
  if(autonomous){
    const order=orders[next.site.id==='jardin'?0:1]
    el('explain').innerHTML='<p><b>Consigne commune</b> · '+order.brief+'</p><p>Choisis deux points pour prendre une mesure. Annonce la distance et les repères à ton collègue.</p><p><b>Historique</b> · Chaque façade garde ses trois dernières distances, y compris les diagonales. La plus récente est à droite. À la quatrième prise, la plus ancienne disparaît. Tu peux continuer à mesurer.</p>'
  }
  cachedLabel = ''
  if (inVR) draw()
  else resize()
}

function indicate(text, duration=0) {
  clearTimeout(notification)
  el('loading').hidden = !text
  el('loading').textContent = text
  if (duration) notification = setTimeout(()=>indicate(''),duration)
}

function controller() {
  const app = {
    current: () => current,
    change: () => useSite(nextSite()),
    locate(head,moving) {
      const near = sites.find(({site})=>{
        const depth = (head.z-site.planeZ)*site.direction
        return depth > .08 && depth < 5.45 && Math.abs(head.x-site.station[0]) < 4.6
      })
      if (near && near !== current) useSite(near)
      current.group.visible = !!near
      current.screen.panel.visible = !!near && !moving && Math.abs(head.z-current.site.planeZ) > .6
      return !!near
    },
    draw,
    hidePointers() {
      for (const show of current.pointers) show(null,null)
    },
    beginVR() {
      inVR = true
      current.meter.clear()
      current.screen.panel.visible = true
      draw()
    },
    endVR() {
      inVR = false
      sound?.listen(current.site.station[0],-current.site.station[1],0,-current.site.direction)
      current.group.visible = true
      current.screen.panel.visible = false
      current.meter.point(null)
      resize()
    }
  }
  const control=immersiveMeter(app)
  if(streetStart){
    let entry=true
    const change=app.change,locate=app.locate
    app.change=()=>{entry=false;change()}
    app.locate=(head,moving)=>{
      const near=locate(head,moving)
      if(near)entry=false
      return near
    }
    return {...control,get station(){return entry?5:control.station}}
  }
  return control
}

async function startVR() {
  if (opening || inVR) return
  if (!supported) {
    el('device').hidden = false
    guide.showModal()
    return
  }
  sound?.arm()
  opening = true
  start.disabled = true
  try {
    const session = await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
    await enter({
      sound, renderer, scene, camera:trackedCamera, session, ground, activity:controller(),
      done(text,report) {
        opening = false
        start.disabled = false
        if(report.shown && (!report.reason || report.reason==='VR quittée.')){
          el('travel').textContent='Déplacements par téléportation · '+report.jumps+'   /   Rotations de 30° · '+report.turns
          el('return').showModal()
        }else indicate(text,9000)
      }
    })
  } catch (e) {
    opening = false
    start.disabled = false
    indicate('Ouverture VR impossible ('+e.name+'). Vérifie l’autorisation du casque.',7000)
  }
}

function atPointer(event) {
  const x = event.clientX/innerWidth*2-1
  const y = 1-event.clientY/innerHeight*2
  raycaster.setFromCamera({x,y},camera)
  const ray = raycaster.ray.applyMatrix4(current.inverse)
  const radius = event.pointerType === 'touch' ? .217 : .135
  return cast(current.site,ray,false,radius)?.point || null
}

function enableInput() {
  for (const station of sites) {
    const button = el(station.site.id)
    button.disabled = false
    button.onclick = ()=>{ if (!inVR && station !== current) useSite(station) }
  }
  start.disabled = false
  start.onclick = startVR
  el('clear').onclick = ()=>{ current.meter.clear(); draw() }
  el('reset').onclick = ()=>{
    for (const station of sites) station.meter.reset()
    guide.close()
    draw()
  }
  canvas.onpointermove = event=>{
    if (inVR || !event.isPrimary || event.pointerType === 'touch') return
    const target = atPointer(event)
    const previous = current.meter.state()
    canvas.style.cursor = target?.edge ? 'pointer' : 'crosshair'
    if (target === previous.hover) return
    current.meter.point(target)
    if (previous.hook && !previous.end || !previous.hover?.gap || !target?.gap) draw()
  }
  canvas.onpointerleave = ()=>{
    if (inVR) return
    current.meter.point(null)
    draw()
  }
  canvas.onpointerdown = event=>{
    if (inVR || !event.isPrimary || event.button !== 0) return
    current.meter.press(atPointer(event))
    draw()
  }
  window.addEventListener('keydown',event=>{
    if (inVR || guide.open || el('return').open || event.key !== 'Escape') return
    current.meter.clear()
    draw()
  })
  window.addEventListener('resize',resize)
}

el('help').onclick = ()=>{ el('device').hidden = true; guide.showModal() }
async function init() {
  try {
    supported = !!navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')
  } catch { supported = false }
  renderer = new T.WebGLRenderer({canvas,antialias:soigne||!supported,alpha:false})
  renderer.xr.enabled = true
  renderer.xr.setFramebufferScaleFactor(echelle(.72))
  lights()
  const [map] = await Promise.all([
    supported ? loadGround('releve') : null,
    buildScene(scene,renderer,{asset:'releve',version:10,bake:daylight()}),rendu,
    document.fonts.load('700 36px Poppins').catch(()=>{})
  ])
  ground=map
  landmark(scene,ground)
  if (supported) {
    start.querySelector('span').textContent = 'Entrer en VR'
    start.setAttribute('aria-label','Entrer en VR')
  }
  const geometry = name => scene.getObjectByName(name).geometry.attributes.position.array
  sites = surveys(geometry('dalle'),geometry('bloc')).map(createStation)
  for (const {site} of sites) ground?.pole(site)
  useSite(location.hash === '#rue' ? sites[1] : sites[0])
  if (supported) {
    await preparer({renderer,scene,camera:trackedCamera,ground,sound,avance:pourcent(t=>indicate('Préparation du chantier… '+t))})
    draw()
  }
  enableInput()
  indicate(supported&&interruption||'',12000)
  el('meter').hidden = false
}
init().catch(error=>{
  console.error(error)
  indicate('Le chantier n’a pas pu être chargé. Vérifie la connexion et WebGL.')
  start.disabled = false
  start.querySelector('span').textContent = 'Réessayer'
  start.setAttribute('aria-label','Réessayer')
  start.onclick = ()=>location.reload()
})
