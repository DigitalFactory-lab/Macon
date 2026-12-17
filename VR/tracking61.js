import * as T from './three.js'
import {positionRig} from './stations.js'
// The renderer and both controller poses use the same fixed XR reference space.
export function anchor(base,point,pose,floor){
 const rig=new T.Group()
 positionRig(rig,point,pose.transform,floor)
 const origin=rig.matrixWorld.clone().invert()
 const p=new T.Vector3().setFromMatrixPosition(origin)
 const q=new T.Quaternion().setFromRotationMatrix(origin).normalize()
 return base.getOffsetReferenceSpace(new XRRigidTransform({x:p.x,y:p.y,z:p.z},{x:q.x,y:q.y,z:q.z,w:q.w}))
}
export function controls(session,bench){
 const states=new Map()
 function state(src){
  if(!states.has(src))states.set(src,{select:false,squeeze:false,pressed:false})
  return states.get(src)
 }
 for(const type of ['select','squeeze'])for(const phase of ['start','end']){
  session.addEventListener(type+phase,e=>{state(e.inputSource)[type]=phase==='start'})
 }
 session.addEventListener('inputsourceschange',e=>{
  for(const src of e.removed){bench.drop(src);states.delete(src)}
 })
 function update(){
  for(const src of session.inputSources){
   if(!src.gripSpace)continue
   const st=state(src),pad=src.gamepad
   const keys=pad?.mapping==='xr-standard'?pad.buttons:null
   const active=[0,1].some(i=>{
    const b=keys?.[i]
    return b&&(b.pressed||b.value>(st.pressed ? .32 : .65))
   })
   const held=!!(active||st.select||st.squeeze)
   if(held&&!bench.held)bench.grab(src)
   if(!held&&st.pressed)bench.drop(src)
   st.pressed=held
  }
 }
 return update
}
