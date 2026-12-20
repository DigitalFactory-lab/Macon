import {strict as assert} from 'node:assert'
import * as T from '../three.js'
import {enter} from '../session7.js'
import {stops} from '../stations.js'
import {workshop} from '../atelier7.js'

// Faux périphérique, horloge contrôlée et repère XR rigide.
let time=0
Object.defineProperty(globalThis,'performance',{value:{now:()=>time},configurable:true})
globalThis.XRRigidTransform=class{
 constructor(p,q){this.matrix=new T.Matrix4().compose(p,new T.Quaternion().copy(q),new T.Vector3(1,1,1))}
}
for(const initialStop of [0,5])for(const fixed of [true,false])for(const floor of [true,false]){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(),bench=fixed?workshop(scene,new T.Group()):null
 const session=new EventTarget(),base=new EventTarget()
 const input={handedness:'right',gripSpace:{},gamepad:{mapping:'xr-standard',buttons:Array.from({length:6},()=>({pressed:false,value:0}))}}
 let loop,space=base,views=0,ended=false,reason=''
 base.getOffsetReferenceSpace=tr=>({matrix:tr.matrix.clone().invert()})
 const pose={transform:{position:new T.Vector3(.2,floor?1.65:0,-.3),orientation:new T.Quaternion()}}
 let tracked=true
 const frame={session,getViewerPose:()=>tracked?pose:null,getPose:()=>null}
 Object.assign(session,{inputSources:[input],visibilityState:'visible',end:async()=>session.dispatchEvent(new Event('end')),
  requestReferenceSpace:async()=>{if(!floor)throw Error('local-floor absent');return base}})
 const renderer={xr:{setSession:async()=>{},getReferenceSpace:()=>space,setReferenceSpace:s=>space=s,
  setReferenceSpaceType:type=>assert.equal(type,floor?'local-floor':'local')},
  clear(){},setClearColor(){},setAnimationLoop(fn){loop=fn},render(){views++}}
 await enter({initialStop,renderer,scene,camera,bench,session,done:m=>{reason=m;ended=true}})
 const frames=n=>{for(let i=0;i<n;i++){assert(loop,reason);loop(time+=1000/72,frame)}}
 function check(i){
  const [x,y,z]=stops[i]
  const p=new T.Vector3(.2,floor?1.65:0,-.3).applyMatrix4(space.matrix)
  assert(p.distanceTo(new T.Vector3(x,1.65+z,-y))<.00001,'Position '+i)
 }
 frames(100);check(fixed?2:initialStop)
 const anchored=space
 pose.transform.orientation.setFromAxisAngle(new T.Vector3(0,1,0),.8)
 frames(5);assert.equal(space,anchored)
 assert.equal(camera.parent,null)
 const saved=views;tracked=false;frames(30);assert.equal(views,saved)
 tracked=true;frames(100);assert.equal(space,anchored)
 session.visibilityState='visible-blurred';frames(8);session.visibilityState='visible';frames(100)
 if(fixed){
  for(const i of [4,5,2]){
   input.gamepad.buttons[5].pressed=true;frames(105);check(i)
   input.gamepad.buttons[5].pressed=false;frames(2)
  }
  base.dispatchEvent(new Event('reset'));frames(8);check(2)
  await session.end()
 }else{
  for(const i of (initialStop===5?[0,1,2,3,4,5,0]:[5,0,1,2,3,4,5,0])){
   input.handedness=(i===5&&space===anchored)?'left':'right'
   session.dispatchEvent(Object.assign(new Event('select'),{inputSource:input}))
   frames(100);check(i)
  }
  session.dispatchEvent(new Event('squeeze'))
 }
 assert(ended);assert.equal(loop,null);assert.match(reason,/après affichage|quittée/)
}
console.log('Sessions simulées OK · ancrage, perte de suivi, recentrage, déplacement par étapes, sortie')
