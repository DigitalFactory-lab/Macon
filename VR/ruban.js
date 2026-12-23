import * as T from './three.js'
import { formatCM } from './releves.js?v=14.2'

const ink = '#2f3a48'
const lavender = '#e1d6f7'
const amber = '#ffc24a'
const basic = color => new T.MeshBasicMaterial({ color })
const unit = new T.BoxGeometry()
function part(parent, geometry, material, x=0, y=0, z=0) {
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(x,y,z)
  parent.add(mesh)
  return mesh
}
function box(parent, material, x,y,z, w,h,d) {
  const mesh = part(parent, unit, material, x,y,z)
  mesh.scale.set(w,h,d)
  return mesh
}
function canvasMap(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 2
  return { texture, ctx:canvas.getContext('2d') }
}
function label(ctx, string, x, y, size, color, align='center') {
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.font = 'bold ' + size + 'px Poppins, sans-serif'
  ctx.fillStyle = color
  ctx.fillText(string, x, y, ctx.canvas.width === 1200 && y===455 ? 565 : ctx.canvas.width-20)
}

function graduations(reverse) {
  const {texture, ctx} = canvasMap(4000, 64)
  ctx.fillStyle = '#ffcb35'
  ctx.fillRect(0,0,4000,64)
  for (let cm=0; cm<=500; cm++) {
    const x = cm * 8
    const major = cm % 10 === 0
    const long = cm % 5 === 0
    ctx.fillStyle = '#211c18'
    ctx.fillRect(x,0,major ? 3 : 1.7,major ? 26 : long ? 18 : 10)
    ctx.fillRect(x,55,1.7,9)
    if (!major) continue
    ctx.save()
    ctx.translate(x,40)
    if (reverse) ctx.scale(-1,1)
    label(ctx,String(cm),0,0,22,cm%100 === 0 ? '#ae251c' : '#251b04')
    ctx.restore()
  }
  return texture
}

export function tape(parent) {
  const hook = new T.Group(), body = new T.Group()
  parent.add(hook, body)
  const steel = new T.MeshLambertMaterial({color:0xc9d2d6})
  const rubber = new T.MeshLambertMaterial({color:0x202935})
  const yellow = new T.MeshLambertMaterial({color:0xffaf14})
  box(hook,steel,0,0,0,.026,.097,.022)
  box(hook,steel,0,0,-.021,.009,.098,.045)
  box(hook,rubber,0,0,.014,.013,.043,.005)
  const shape = new T.Shape()
  shape.moveTo(-.067,-.062)
  shape.lineTo(.055,-.062)
  shape.quadraticCurveTo(.075,-.061,.075,-.033)
  shape.lineTo(.075,.029)
  shape.bezierCurveTo(.075,.111,-.053,.111,-.053,.037)
  shape.lineTo(-.053,-.017)
  shape.lineTo(-.067,-.021)
  shape.closePath()
  const shell = new T.ExtrudeGeometry(shape, {depth:.048, bevelSize:.006, bevelThickness:.006, bevelSegments:2, curveSegments:12})
  part(body,shell,rubber,0,0,-.024)
  const face = part(body,shell,yellow,0,.003,.012)
  face.scale.set(.90,.86,.92)
  part(body,new T.CircleGeometry(.039,32),rubber,.01,.017,.041)
  part(body,new T.RingGeometry(.029,.031,32),steel,.01,.017,.042)
  box(body,yellow,.01,.017,.043,.032,.009,.003)
  box(body,rubber,-.05,.045,.009,.025,.023,.064).rotation.z = -.45
  box(body,steel,.052,-.066,0,.014,.025,.039)
  const scales = [graduations(false), graduations(true)]
  const ribbon = part(parent,new T.PlaneGeometry(1,.073),new T.MeshBasicMaterial({map:scales[0],side:T.DoubleSide}))
  return function draw(a, b) {
    hook.visible = !!a
    const length = a && b ? Math.hypot(b.x-a.x,b.y-a.y) : 0
    ribbon.visible = body.visible = length > .022
    if (a) hook.position.set(a.x,a.y,.045)
    if (!ribbon.visible) return
    const reverse = b.x < a.x
    const angle = Math.atan2(b.y-a.y,b.x-a.x) - (reverse ? Math.PI : 0)
    const map = scales[Number(reverse)]
    map.repeat.x = (reverse ? -1 : 1) * length / 5
    map.offset.x = reverse ? length / 5 : 0
    ribbon.material.map = map
    ribbon.position.set((a.x+b.x)/2,(a.y+b.y)/2,.038)
    ribbon.scale.x = length
    ribbon.rotation.z = hook.rotation.z = angle
    body.position.set(b.x, b.y, .061)
    body.rotation.set(0,0,angle)
    body.translateX(reverse ? -.064 : .064)
    body.scale.x = reverse ? -1 : 1
  }
}

function referencePole(group) {
  const metal = new T.MeshLambertMaterial({color:0x76808a})
  const red = basic(0xc03c27)
  const white = basic(0xfaf5e9)
  // Le bord du piquet côté baie matérialise x=0 dans le plan de mesure.
  box(group,metal,-.06,.01,.06,.18,.02,.22)
  box(group,metal,-.037,.67,-.029,.074,1.34,.039)
  for (let i=0; i<13; i++) box(group,i%2 ? red : white,-.032,i*.1+.05,-.005,.064,.1,.009)
  box(group,basic(ink),0,.66,.003,.022,1.32,.006)
  box(group,basic(0xffc24a),0,.66,.008,.008,1.32,.005)
  const {texture,ctx} = canvasMap(640,112)
  ctx.fillStyle=ink
  ctx.fillRect(0,0,640,112)
  label(ctx,'ANGLE DE DALLE',320,38,53,'white')
  label(ctx,'ZÉRO DU RUBAN',320,85,32,amber)
  part(group,new T.PlaneGeometry(.68,.119),new T.MeshBasicMaterial({map:texture}),0,1.4,.015)
}

function targets(group, marks) {
  const dark = basic(ink)
  const white = basic(0xffffff)
  const idle = basic(lavender)
  const hot = basic(amber)
  const outer = new T.CircleGeometry(.066,40)
  const rim = new T.RingGeometry(.043,.058,40)
  const center = new T.CircleGeometry(.013,24)
  const dots = marks.map(p => {
    const point = new T.Group()
    group.add(point)
    point.position.set(p.x,p.y,.009)
    part(point,outer,dark)
    const ring = part(point,rim,idle,0,0,.002)
    part(point,center,white,0,0,.003)
    return { point, ring, p }
  })
  const free = new T.Group()
  group.add(free)
  part(free,new T.CircleGeometry(.033,24),dark)
  part(free,new T.RingGeometry(.020,.028,24),idle,0,0,.001)
  part(free,new T.CircleGeometry(.006,20),white,0,0,.002)
  const aimRing=free.children[1]
  return function update({hook, end, hover}) {
    for (const {point,ring,p} of dots) {
      const current = hover === p
      const chosen = hook === p || end === p
      ring.material = chosen || current ? hot : idle
      point.scale.setScalar(current ? 1.24 : 1)
    }
    free.visible = !!hover && (!hover.edge || dots.length===0) && !hover.gap
    if (free.visible) {
      free.position.set(hover.x,hover.y,.033)
      aimRing.material = hover.edge ? hot : idle
    }
  }
}

export function equipment(scene, site) {
  const group = new T.Group()
  group.position.set(site.origin,0,site.planeZ)
  group.rotation.y = site.direction === 1 ? 0 : Math.PI
  scene.add(group)
  group.updateMatrixWorld(true)
  referencePole(group)
  const updateMarks = targets(group,site.autonomous?[]:site.marks)
  const drawTape = tape(group)
  return {
    group,
    draw(state) {
      updateMarks(state)
      drawTape(state.hook, state.end || state.hover)
    }
  }
}

// Le cadran est fixé à la façade. Il sert également de commande pour les
// manettes qui ne transmettent que l'événement de sélection WebXR.
export const board = { y:1.885, z:.09, width:2.06, height:.858, buttonLine:410/500 }
export function display(group, site) {
  const {texture,ctx} = canvasMap(1200,500)
  texture.generateMipmaps = false
  texture.minFilter = T.LinearFilter
  texture.anisotropy = 1
  const panel = part(group,new T.PlaneGeometry(board.width,board.height),
    new T.MeshBasicMaterial({map:texture,transparent:true}),site.center,board.y,board.z)
  let previous = '', nextPaint = 0
  function draw(state, control) {
    const {instruction,length,recorded} = state
    const key = [state.count,instruction,length,recorded.bas,recorded.haut,recorded.angle,control].join('/')
    if (key === previous) return
    // Le ruban suit la manette à chaque image. Limiter les envois de texture
    // pendant le déroulement libre, sans retarder les mesures confirmées.
    const now = performance.now()
    if (state.hook && !state.end && state.hover && !state.hover.edge && now < nextPaint) return
    nextPaint = now + 60
    previous = key
    ctx.clearRect(0,0,1200,500)
    ctx.fillStyle = ink
    ctx.beginPath()
    if (ctx.roundRect) ctx.roundRect(0,0,1200,500,30)
    else ctx.rect(0,0,1200,500)
    ctx.fill()
    label(ctx,site.name.toUpperCase()+'    /    '+site.room.toUpperCase(),600,43,33,lavender)
    label(ctx,length === null ? 'Mètre ruban' : formatCM(length),600,135,90,amber)
    let text = !state.hook && instruction === 'Choisis le premier point'
      ? 'Vise un repère et appuie sur la gâchette' : instruction
    if (state.complete && state.last) text = site.id==='jardin'?'La largeur suffit-elle à situer la baie ?':'Que révèle l’écart entre haut et bas ?'
    else if (state.last && recorded.bas!=null && recorded.haut!=null) text='Du repère de dalle au bord le plus proche'
    else if (state.last && recorded.bas==null) text='Annonce la cote, puis contrôle le bas'
    else if (state.last && recorded.haut==null) text='Annonce la cote, puis contrôle le haut'
    if(state.autonomous)text=instruction
    label(ctx,text,600,219,43,'white')
    ctx.fillStyle='#474e62'
    ctx.fillRect(45,268,1110,2)
    if (state.autonomous) {
      label(ctx,'HISTORIQUE   ·   3 DERNIÈRES MESURES',600,302,31,lavender)
      if (!state.count) label(ctx,'Aucune mesure sur cette façade',600,363,38,'white')
      state.history.forEach(({number,value},i)=>{
        const x=600+(i-(state.history.length-1)/2)*388
        label(ctx,'N° '+number+'   '+formatCM(value),x,363,38,number===state.count?amber:'white')
      })
    } else for (const [i,k] of ['bas','haut','angle'].entries()) {
      label(ctx,['BAS','HAUT','DEPUIS L’ANGLE'][i],200+400*i,309,29,lavender)
      label(ctx,formatCM(recorded[k]),200+400*i,365,48,'white')
    }
    for (const [i,action] of ['clear','switch'].entries()) {
      ctx.fillStyle = control===action ? amber : '#5b60a8'
      ctx.fillRect(2+600*i,board.buttonLine*500,596,90)
      label(ctx,i ? 'B / Y    Autre façade' : 'A / X    Rembobiner',300+600*i,455,37,control===action ? ink : 'white')
    }
    texture.needsUpdate = true
  }
  return {panel,draw}
}

export function pointer(group, color) {
  const laser = basic(color)
  const ray = part(group,new T.CylinderGeometry(.0025,.0016,1,6),laser)
  const spot = part(group,new T.SphereGeometry(.012,10,8),laser)
  const up = new T.Vector3(0,1,0)
  const delta = new T.Vector3()
  ray.visible = spot.visible = false
  const from = new T.Vector3()
  // finger : bout de l'index dans le même repère, s'il est connu.
  return (origin, hit, finger) => {
    ray.visible = spot.visible = !!hit
    if (!hit) return
    // Le trait part du bout de l'index et finit au point réellement visé.
    if (finger) from.copy(finger)
    else from.lerpVectors(origin,hit,Math.min(.5,.075/(origin.distanceTo(hit)||1)))
    ray.scale.y = delta.subVectors(hit,from).length()
    ray.position.lerpVectors(from,hit,.5)
    ray.quaternion.setFromUnitVectors(up,delta.normalize())
    spot.position.copy(hit)
  }
}
