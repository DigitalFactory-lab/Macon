import * as T from './three.js'
import { buildScene } from './model.js?v=8'
import { enter } from './session7.js?v=8'
import { surveys, makeMeter, formatCM } from './releves.js'
import { equipment, display, pointer } from './ruban.js'
import { cast, immersiveMeter } from './vr-mesure.js'

const el = id => document.getElementById(id)
const canvas = el('scene'), guide = el('guide'), start = el('vr')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(54,1,.04,110)
const trackedCamera = new T.PerspectiveCamera(70,1,.045,110)
const raycaster = new T.Raycaster()
const slots = ['bas','haut','angle']
let renderer, current, sites, inVR = false, opening = false, supported = false
let frame = 0, cachedLabel = '', notification
const nextSite = () => sites.find(s => s !== current)

function lights() {
  scene.background = new T.Color(0xabdaef)
  scene.fog = new T.FogExp2(0xcde1ed,.0135)
  const sun = new T.DirectionalLight(0xffebce,3.25)
  sun.position.set(17,16.3,-10)
  sun.target.position.set(5,0,-5)
  scene.add(sun,sun.target,new T.HemisphereLight(0xe4f3ff,0xd3bea6,1.77))
  if (!supported) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFSoftShadowMap
    sun.castShadow = true
    sun.shadow.mapSize.set(2048,2048)
    Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:48})
    sun.shadow.camera.updateProjectionMatrix()
    sun.shadow.normalBias = .008
    sun.shadow.bias = -.00015
  }
}

function createStation(site) {
  const view = equipment(scene,site)
  const group = view.group
  const screen = display(group,site)
  screen.panel.visible = false
  const pointers = [pointer(group,0x86eeff), pointer(group,0xffcb65)]
  const inverse = group.matrixWorld.clone().invert()
  return {site, view, group, screen, pointers, inverse, meter:makeMeter()}
}

function hintFor(state) {
  if (state.complete && state.end) return 'Signalez les écarts puis échangez les rôles sur l’autre façade.'
  if (state.hook && !state.end) return 'Déroule le ruban et valide le point d’arrivée.'
  if (state.end && !state.last) return 'Pour un relevé, relie deux repères de même hauteur.'
  const {bas, haut, angle} = state.recorded
  if (bas == null || haut == null) {
    if (bas == null && haut == null) return 'Relie les deux bords de l’ouverture, à la même hauteur.'
    return bas == null ? 'Reprends la largeur sur les deux repères du bas.' : 'Reprends la largeur sur les deux repères du haut.'
  }
  if (angle == null) return 'Pars de la mire rouge et blanche jusqu’au bord le plus proche.'
  return 'Comparez les trois relevés au plan en centimètres.'
}

function refreshPanel(state) {
  const key = [state.instruction, state.length, state.last, ...Object.values(state.recorded)].join('/')
  if (cachedLabel === key) return
  cachedLabel = key
  el('value').textContent = state.length === null ? '— cm' : formatCM(state.length)
  el('step').textContent = state.instruction
  el('hint').textContent = hintFor(state)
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
    renderer.shadowMap.autoUpdate = false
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
  for (const item of sites) {
    item.group.visible = item === current
    item.screen.panel.visible = inVR && item === current
    el(item.site.id).setAttribute('aria-pressed',String(item === current))
  }
  el('where').textContent = current.site.name + ' · ' + current.site.room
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
      current.screen.panel.visible = false
      current.meter.point(null)
      resize()
    }
  }
  return immersiveMeter(app)
}

async function startVR() {
  if (opening || inVR) return
  if (!supported) {
    el('device').hidden = false
    guide.showModal()
    return
  }
  opening = true
  start.disabled = true
  try {
    const session = await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']})
    await enter({
      renderer, scene, camera:trackedCamera, session, activity:controller(),
      done(text) {
        opening = false
        start.disabled = false
        if (!text.startsWith('Session terminée par le casque ou le navigateur après affichage')) indicate(text,9000)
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
    if (inVR || guide.open || event.key !== 'Escape') return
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
  renderer = new T.WebGLRenderer({canvas,antialias:!supported,alpha:false})
  renderer.xr.enabled = true
  renderer.xr.setFramebufferScaleFactor(.72)
  lights()
  await buildScene(scene,renderer,{asset:'releve',version:8})
  if (supported) {
    scene.traverse(mesh=>{
      const mat = mesh.material
      if (!mat?.isMeshStandardMaterial) return
      mesh.material = new T.MeshLambertMaterial({color:mat.color,map:mat.map,vertexColors:mat.vertexColors,side:mat.side})
      if (mat.map) mat.map.anisotropy = 1
      mat.dispose()
    })
    start.querySelector('span').textContent = 'Entrer en VR'
    start.setAttribute('aria-label','Entrer en VR')
  }
  const geometry = name => scene.getObjectByName(name).geometry.attributes.position.array
  sites = surveys(geometry('dalle'),geometry('bloc')).map(createStation)
  useSite(location.hash === '#rue' ? sites[1] : sites[0])
  enableInput()
  indicate('')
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
