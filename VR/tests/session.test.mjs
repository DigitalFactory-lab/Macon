import './formes.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Scene,Vector3,Matrix4,Quaternion} from '../three.js'
import {enter} from '../session7.js'
import {groundMap} from '../sol.js'
import {immersiveMeter} from '../vr-mesure.js'
import {makeMeter} from '../releves.js'

// Doubles WebXR et rendu muet. Le code de session, les repères, la collision,
// la navigation, le mètre et le bouton de sortie sont ceux de la mission.
test('Session WebXR simulée · départ rue, saut, rotation, suivi perdu, reprise et sortie',async t=>{
 const ctx=new Proxy({},{get:()=>()=>{}})
 const original={document:globalThis.document,XRRigidTransform:globalThis.XRRigidTransform,performance:globalThis.performance}
 t.after(()=>Object.assign(globalThis,original))
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 globalThis.XRRigidTransform=class {
  constructor(p,q){this.matrix=new Matrix4().makeRotationFromQuaternion(new Quaternion().copy(q)).setPosition(p.x,p.y,p.z)}
 }
 let time=0,frameLoop,tracking=true,space,report,restored=false
 globalThis.performance={now:()=>time}
 const base=new EventTarget()
 base.getOffsetReferenceSpace=offset=>offset.matrix.clone().invert()
 const session=new EventTarget(),scene=new Scene()
 const ground=groundMap(gunzipSync(readFileSync(new URL('../nav-releve.dat',import.meta.url))))
 const input=handedness=>({handedness,gamepad:{mapping:'xr-standard',axes:[0,0,0,0],buttons:[{pressed:false}]},targetRaySpace:{}})
 const left=input('left'),right=input('right')
 session.inputSources=[right,left]
 session.requestReferenceSpace=async()=>base
 session.end=async()=>{session.dispatchEvent(new Event('end'))}
 const renderer={
  xr:{setReferenceSpaceType(){},async setSession(){},getReferenceSpace:()=>base,setReferenceSpace:s=>{space=s}},
  setAnimationLoop:fn=>{frameLoop=fn},setClearColor(){},clear(){},render(){}
 }
 const head=new Vector3(0,1.65,0),physical=new Matrix4().makeRotationX(-.2).setPosition(-.16,1.1,-.28)
 const frame={
  session,getViewerPose:()=>tracking?{transform:{position:head,orientation:new Quaternion()}}:null,
  getPose:(_,ref)=>({transform:{matrix:ref.clone().multiply(physical).elements}})
 }
 const tick=(ms=16)=>frameLoop(time+=ms,frame)
 const position=()=>head.clone().applyMatrix4(space)
 const station={meter:makeMeter(true),site:{station:5}}
 station.meter.press({x:0,y:.3});station.meter.press({x:2.5,y:.3})
 const activity=immersiveMeter({
  current:()=>station,beginVR(){},endVR(){restored=true},locate:()=>false,hidePointers(){},draw(){}
 })
 const done=new Promise(resolve=>{
  enter({renderer,scene,activity,session,ground,done:(msg,stats)=>{report=stats;resolve()}})
 })
 await new Promise(resolve=>setImmediate(resolve))
 for(let i=0;i<6;i++)tick()
 tick(1210)
 assert.ok(position().distanceTo(new Vector3(7.8,1.56,14.36))<.001)
 const sign=scene.getObjectByName('Quitter la VR')
 assert.ok(sign.visible)
 left.gamepad.axes[3]=-1;tick()
 left.gamepad.axes[3]=0;tick();tick(60)
 const after=position()
 assert.ok(after.z<13)
 tick(200)
 right.gamepad.axes[2]=1;tick()
 assert.ok(position().distanceTo(after)<.0001)
 right.gamepad.axes[2]=0;tick(300)
 tracking=false;tick()
 assert.equal(sign.visible,false)
 tracking=true
 for(let i=0;i<6;i++)tick()
 tick(1210)
 assert.ok(sign.visible)
 assert.ok(after.distanceTo(position())<.0001)
 const target=sign.position.clone().applyMatrix4(space.clone().invert())
 physical.lookAt(new Vector3().setFromMatrixPosition(physical),target,new Vector3(0,1,0))
 session.dispatchEvent(Object.assign(new Event('selectstart'),{inputSource:right,frame}))
 assert.equal(frameLoop,null)
 await done
 assert.equal(report.jumps,1)
 assert.equal(report.turns,1)
 assert.ok(restored)
 assert.equal(station.meter.state().history[0].value,250)
 assert.equal(scene.children.length,0)
})
