import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { surveys, aim, makeMeter, formatCM } from '../releves.js'

function load(name) {
  const read = ext => readFileSync(new URL('../' + name + '.' + ext, import.meta.url))
  const { groups } = JSON.parse(read('json'))
  const data = gunzipSync(read('dat'))
  const vertices = {}
  let offset = 0
  for (const [material, count] of groups) {
    if (['bloc', 'dalle'].includes(material)) {
      const points = vertices[material] = new Float32Array(count * 9)
      for (let i = 0; i < count; i++) {
        for (let k = 0; k < 3; k++) {
          const index = offset + i*22 + k*6
          const to = i*9 + k*3
          points[to] = data.readInt16LE(index)/1000
          points[to+1] = data.readInt16LE(index+4)/1000
          points[to+2] = -data.readInt16LE(index+2)/1000
        }
      }
    }
    offset += count * 22
  }
  assert.equal(offset, data.length)
  return surveys(vertices.dalle, vertices.bloc)
}

function check(site, bas, haut, angle) {
  const meter = makeMeter()
  const [a,b,c,d,e,f] = site.marks
  for (const p of site.marks) assert.equal(aim(site, p.x + .05, p.y - .03), p)
  assert.equal(meter.press(aim(site, site.center, .3)), false)
  meter.press(a)
  assert.equal(meter.press(a), false)
  meter.press(b)
  meter.press(f)
  meter.press(e)
  meter.press(b)
  meter.point(c)
  assert.equal(meter.state().length, bas)
  meter.press(c)
  assert.deepEqual(meter.state().recorded, {bas, haut, angle})
  assert(meter.state().complete)
  meter.clear()
  assert(meter.state().complete)
  meter.reset()
  meter.press(d)
  meter.press(b)
  assert.match(meter.state().instruction, /biais/)
  assert.equal(meter.state().recorded.angle, null)
  meter.press(aim(site, .20, .58))
  meter.press(aim(site, .41, .58))
  assert.equal(meter.state().length, 21)
  assert(!meter.state().complete)
  console.log(site.name, [bas, haut, angle].map(formatCM).join(' / '))
}
const reference = load('visite')
check(reference[0], 300, 300, 80)
check(reference[1], 250, 250, 60)
const exercise = load('releve')
check(exercise[0], 300, 300, 84)
check(exercise[1], 250, 247, 60)
assert.equal(exercise[0].rows.length, 11)
assert.equal(exercise[1].rows.length, 7)

// Projeter les rayons dans les deux sens du chantier depuis une pose XR simulée.
// Chaque opération doit compter une seule fois même si le navigateur expose
// à la fois un événement WebXR et le bouton correspondant.
async function testXR(sites,autonomous=false) {
  const T = await import('../three.js')
  const { immersiveMeter } = await import('../vr-mesure.js')
  const { board } = await import('../ruban.js')
  const seats = sites.map(site => {
    const world = new T.Matrix4().makeRotationY(site.direction === 1 ? 0 : Math.PI)
                          .setPosition(site.origin,0,site.planeZ)
    return {site, inverse:world.clone().invert(), world, meter:makeMeter(autonomous), pointers:[()=>{},()=>{}]}
  })
  let seat = seats[0], inVR = false
  const app = {
    current:()=>seat, change:()=>{seat = seats.find(x=>x!==seat)},
    beginVR:()=>{inVR=true}, endVR:()=>{inVR=false}, draw(){}, hidePointers(){}
  }
  const controller = immersiveMeter(app)
  const session = new EventTarget()
  const src = handedness=>({
    handedness, targetRaySpace:{},
    gamepad:{mapping:'xr-standard',buttons:Array.from({length:6},()=>({pressed:false}))}
  })
  const L=src('left'), R=src('right')
  session.inputSources=[L,R]
  const frame = {session, getPose:space=>space.matrix ? {transform:space} : null}
  const tick = (enabled=true)=>controller.tick(frame,{},enabled)
  const fire = (inputSource,name)=>session.dispatchEvent(Object.assign(new Event(name),{inputSource}))
  let lateral=0
  const aim = (src,point)=>{
    const from = new T.Vector3(seat.site.center+lateral,1.53,seat.site.distance+.138)
    const target = new T.Vector3(point.x,point.y,point.z || 0)
    const local = new T.Matrix4().lookAt(from,target,new T.Vector3(0,1,0)).setPosition(from)
    src.targetRaySpace.matrix = seat.world.clone().multiply(local).elements
  }
  function click(src,point) {
    aim(src,point)
    fire(src,'selectstart')
    src.gamepad.buttons[0].pressed=true
    const changed=tick()
    for(let i=0;i<8;i++) assert.equal(tick(!changed),false)
    fire(src,'selectend')
    src.gamepad.buttons[0].pressed=false
    tick()
    return changed
  }
  controller.connect(session)
  assert(inVR)
  const [a,b,c,d,e,f] = seat.site.marks
  if(autonomous){
    tick()
    // Les arêtes restent mesurables à des hauteurs libres, sans points précalculés.
    for(const [hand,p] of [[R,a],[R,b],[L,b],[L,c],[R,e],[R,f]]){
      click(hand,{x:p.x,y:p.y+.051})
    }
    const m=seat.meter.state()
    assert.equal(m.count,3)
    assert.deepEqual(Object.values(m.recorded),[84,300,300])
    assert(Math.abs(m.end.y-1.151)<.001)
    click(R,b);click(R,f)
    assert(seat.meter.state().length>300)
    assert.equal(seat.meter.state().count,4)
    seat.meter.reset()
    assert.equal(seat.meter.state().count,0)
    controller.finish()
    console.log('Mesure autonome en VR simulée OK')
    return
  }
  aim(R,b)
  R.gamepad.buttons[0].pressed=true
  tick(false)
  tick()
  assert.equal(seat.meter.state().hook,null)
  R.gamepad.buttons[0].pressed=false
  tick()
  click(R,b)
  assert.equal(seat.meter.state().hook,b)
  // La visée du déplacement ne valide pas de point. Après le changement
  // de repère, le crochet reste sur la première arête de la baie.
  aim(L,c)
  fire(L,'selectstart')
  fire(L,'selectend')
  controller.tick(frame,{},false,null,true)
  controller.suspend()
  lateral=.7
  tick(false)
  assert.equal(seat.meter.state().hook,b)
  assert.equal(seat.meter.state().end,null)
  click(L,c)
  assert.equal(seat.meter.state().recorded.bas,300)
  lateral=0
  click(L,a)
  aim(L,b)
  fire(L,'selectstart')
  fire(L,'selectend')
  tick()
  assert.equal(seat.meter.state().recorded.angle,84)
  click(R,e)
  click(R,f)
  assert(seat.meter.state().complete)
  R.gamepad.buttons[4].pressed=true
  tick()
  R.gamepad.buttons[4].pressed=false
  tick()
  assert.equal(seat.meter.state().hook,null)
  assert(seat.meter.state().complete)
  const control = offset=>({x:seat.site.center+offset,y:board.y-board.height*.41,z:board.z})
  assert(click(R,control(.43)))
  assert.equal(controller.station,sites[1].station)
  controller.suspend()
  tick(false)
  tick()
  const marks = seat.site.marks
  click(L,marks[4])
  click(L,marks[5])
  assert.equal(seat.meter.state().recorded.haut,247)
  click(R,control(-.4))
  assert.equal(seat.meter.state().hook,null)
  click(R,marks[0])
  fire(R,'squeezestart')
  tick()
  fire(R,'squeezeend')
  tick()
  assert.equal(seat.meter.state().hook,null)
  L.gamepad.buttons[5].pressed=true
  assert(tick())
  assert.equal(controller.station,sites[0].station)
  assert(seat.meter.state().complete)
  controller.finish()
  assert(!inVR)
  console.log('Manettes simulées OK · gâchettes, poignée, touches, cadran et deux façades')
}
await testXR(exercise)

await testXR(exercise.map(site=>({...site,marks:site.marks,autonomous:true})),true)
