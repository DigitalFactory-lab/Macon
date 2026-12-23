import * as T from './three.js'
import { aim } from './releves.js?v=14.2'
import { board } from './ruban.js?v=27'
import { boutDoigt } from './mains.js?v=27'

// Même plan de mesure à la souris et avec le rayon de chaque manette.
export function cast(site, ray, inVR, radius = .14) {
  const { direction, origin } = ray
  if (direction.z >= -.01 || origin.z <= 0) return null
  const onPlane = z => ray.at((z-origin.z)/direction.z, new T.Vector3())
  if (inVR && origin.z > board.z) {
    const hit = onPlane(board.z)
    const v = (board.y-hit.y)/board.height + .5
    if (Math.abs(hit.x-site.center) <= board.width/2 && v >= 0 && v <= 1) {
      const control = v >= board.buttonLine ? (hit.x < site.center ? 'clear' : 'switch') : null
      return { hit, control }
    }
  }
  const hit = onPlane(0)
  if (hit.distanceTo(origin) > 8) return null
  const point = aim(site,hit.x,hit.y,radius)
  if (point?.edge) hit.set(point.x,point.y,.035)
  return {hit, point}
}

const buttons = ['select','squeeze']
export function sourceState() {
  return { select:false, squeeze:false, pending:null, pressed:false, clearing:false, changing:false }
}
export function actionOf(input, state, ready) {
  const keys = input.gamepad?.mapping === 'xr-standard' ? input.gamepad.buttons : []
  const pressed = state.select || !!keys[0]?.pressed || (keys[0]?.value || 0) > (state.pressed ? .32 : .68)
  const clearing = state.squeeze || !!keys[1]?.pressed || !!keys[4]?.pressed
  const changing = !!keys[5]?.pressed
  let action
  if (changing && !state.changing) action = 'switch'
  else if (!state.clearing && (clearing || state.pending === 'squeeze')) action = 'clear'
  else if (!state.pressed && (pressed || state.pending === 'select')) action = 'select'
  Object.assign(state,{ pressed, clearing, changing, pending:null })
  return ready ? action : null
}

export function immersiveMeter(app) {
  const states = new Map()
  const transform = new T.Matrix4(), ray = new T.Ray(), tip = new T.Vector3()
  let primary, ready = false
  function stateFor(input) {
    if (!states.has(input)) states.set(input,sourceState())
    return states.get(input)
  }
  function connect(session) {
    for (const event of buttons) {
      session.addEventListener(event+'start',e=>{
        const state = stateFor(e.inputSource)
        state[event] = true
        if (ready) state.pending = event
      })
      session.addEventListener(event+'end',e=>{ stateFor(e.inputSource)[event] = false })
    }
    session.addEventListener('inputsourceschange',e=>{
      for (const src of e.removed) states.delete(src)
    })
    app.beginVR()
  }
  function suspend() {
    ready = false
    primary = null
    states.clear()
    app.hidePointers()
  }
  function tick(frame, space, enabled, head, moving=false) {
    ready = enabled
    app.hidePointers()
    // Changer d'outil au voisinage de l'autre façade, sans déplacer la vue.
    const near = app.locate?.(head,moving) ?? true
    const station = app.current()
    let focus = null, command = null
    for (const input of frame.session.inputSources) {
      if (!input.targetRaySpace) continue
      const action = actionOf(input,stateFor(input),ready)
      if (moving) continue
      if (!near) {
        if (action === 'switch') command={input,action}
        continue
      }
      const pose = frame.getPose(input.targetRaySpace,space)
      if (!pose) continue
      transform.fromArray(pose.transform.matrix).premultiply(station.inverse)
      ray.origin.setFromMatrixPosition(transform)
      ray.direction.set(0,0,-1).transformDirection(transform)
      const target = cast(station.site,ray,station.screen?.panel.visible ?? true)
      const preview = station.meter.preview(target?.point)
      if (preview?.edge) target.hit.y = preview.y
      const hand = input.handedness === 'left' ? 0 : 1
      const finger = boutDoigt(input.handedness)
      station.pointers[hand](ray.origin,target?.hit,finger && tip.copy(finger).applyMatrix4(station.inverse))
      if (action && !command) {
        command = { input, action, target }
      } else if (target?.point || target?.control) {
        if (!focus || input === primary) focus = {input, target}
      }
    }
    if (command) {
      primary = command.input
      const { action, target } = command
      const tool = action === 'select' ? target?.control : action
      if (tool === 'switch') {
        app.change()
        return true
      }
      // Une ligne d'historique est en lecture seule. La gâchette ne doit
      // pas la traiter comme un point hors du mur.
      if (action==='select' && target && 'control' in target && !tool) return false
      else if (tool === 'clear') station.meter.clear()
      else station.meter.press(target?.point || null)
      app.draw(target?.control)
    } else {
      station.meter.point(focus?.target.point || null)
      app.draw(focus?.target.control)
    }
    return false
  }
  function finish() {
    suspend()
    app.endVR()
  }
  return {connect, tick, suspend, finish, get station(){return app.current().site.station}}
}
