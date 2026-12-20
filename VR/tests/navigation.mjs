import {strict as assert} from 'node:assert'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import * as T from '../three.js'
import {groundMap} from '../sol.js'
import {enter} from '../session7.js'
import {workshop} from '../atelier7.js'
import {stops} from '../stations.js'
import {trace} from '../pointeur.js'

const V=T.Vector3
function load(scene){
  return groundMap(gunzipSync(readFileSync(new URL('../nav-'+scene+'.dat',import.meta.url))))
}
const near=(x,y)=>assert(Math.abs(x-y)<1e-5,'Attendu '+y+', obtenu '+x)
const garden=load('visite'),meter=load('releve')
for(const map of [garden,meter]){
  for(const [x,y] of stops)assert(map.room(x,-y)>=.21,'Espace de départ '+[x,y])
  assert(map.allows({x:10.75,z:-13.14},{x:9.23,z:-10.18}),'Départ du jardin bloqué')
  // Depuis le trottoir, passer le portail, entrer, rejoindre le garage,
  // ressortir, traverser le séjour et faire le tour par le pignon droit.
  const path=[[7.8,14.36],[7.8,10],[7.8,5],[7.8,1.9],[4.6,1.9],
    [4.6,-2],[4.6,-5.7],[4.18,-7],[2.8,-7],[2.8,-5.35],[2.8,-2],
    [1.85,-1.4],[1.85,3.48],[1.85,1.52],[4.6,1.5],[4.6,-2],
    [4.6,-5.7],[6.58,-5.7],[9.4,-5.95],[9.4,-9.6],[9.15,-12.58],
    [12.35,-12.58],[13.2,-9],[14.12,-8.7],[14.12,-5.45],[14.12,-.4],
    [11.36,-.4],[11.1,1.26],[7.8,1.26]]
  let last
  for(const [x,z] of path){
    if(last)assert(map.allows(last,{x,z}),'Passage '+[last.x,last.z,x,z])
    last={x,z}
  }
  for(const [x,z,u,v] of [
    [3.8,1.8,3.8,-1], [4.6,-2,7.3,-2], [11.7,-6,9.5,-6],
    [2,6.8,2,4.2], [5.4,4,3.7,4], [7,1,7,7.5], [12,2,16,2],
    [1.85,-2,1.85,-5.4], [1.85,-2,1.85,-3.6], [12.2,0,12.9,2.1]
  ])assert(!map.allows({x,z},{x:u,z:v}),'Obstacle ignoré '+[x,z,u,v])
  near(map.level(7.8,10),-.165)
  near(map.level(7.8,14.36),-.09)
  near(map.level(7.8,4),-.074)
  near(map.level(4.6,-1.8),0)
  near(map.level(9,-12),-.115)
}
assert(!garden.room(7.8,-10.51)&&meter.room(7.8,-10.51)>.21)
assert(!meter.room(4.4,-10.51)&&garden.room(4.4,-10.51)>.21)
meter.pole({origin:11,planeZ:-8.86})
assert(!meter.room(11,-8.86))
const blocked=trace(garden,new V(3.8,1.6,2),new V(3.8,1.08,1.8),new V(0,0,-1),new V())
assert(!blocked.valid&&blocked.blocked)
console.log('Deux cartes · trajet continu rue, garage, séjour, jardin et retour · obstacles, mires et sols OK')

let time=0
Object.defineProperty(globalThis,'performance',{value:{now:()=>time},configurable:true})
globalThis.XRRigidTransform=class{
  constructor(p,q){this.matrix=new T.Matrix4().compose(p,new T.Quaternion().copy(q),new V(1,1,1))}
}

async function setup({floor=true,benchMode=false}={}){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const session=new EventTarget(),base=new EventTarget()
  const bench=benchMode?workshop(scene,new T.Group()):null
  const ground=load('visite')
  const hand=handedness=>({
    handedness,targetRaySpace:{},gripSpace:{},gamepad:{mapping:'xr-standard',
    axes:[0,0,0,0],buttons:Array.from({length:6},()=>({pressed:false,value:0}))}
  })
  const L=hand('left'),R=hand('right')
  let loop,space=base,views=0,ended=false,reason=''
  base.getOffsetReferenceSpace=tr=>({matrix:tr.matrix.clone().invert()})
  const pose={transform:{position:new V(.2,floor?1.65:0,-.3),orientation:new T.Quaternion()}}
  const frame={session,tracked:true,getViewerPose:s=>{
    assert.equal(s,base)
    return frame.tracked?pose:null
  },getPose:(ref,s)=>{
    assert.equal(s,space)
    return ref.lost?null:{transform:{matrix:(ref.matrix||new T.Matrix4()).elements}}
  }}
  Object.assign(session,{inputSources:[L,R],visibilityState:'visible',end:async()=>session.dispatchEvent(new Event('end')),
    requestReferenceSpace:async()=>{if(!floor)throw Error('local-floor absent');return base}})
  const renderer={xr:{setSession:async()=>{},getReferenceSpace:()=>space,setReferenceSpace:s=>space=s,
    setReferenceSpaceType:type=>assert.equal(type,floor?'local-floor':'local')},
    clear(){},setClearColor(){},setAnimationLoop(fn){loop=fn},render(){views++}}
  await enter({renderer,scene,camera,bench,session,ground,initialStop:5,done:m=>{reason=m;ended=true}})
  function frames(n=1){
    for(let i=0;i<n;i++){
      assert(!ended,reason)
      loop(time+=1000/72,frame)
      assert(!ended,reason)
    }
  }
  const pos=()=>pose.transform.position.clone().applyMatrix4(space.matrix)
  const facing=()=>new V(0,0,-1).transformDirection(space.matrix)
  const aim=(x=7.8,z=14.05)=>L.targetRaySpace.matrix=new T.Matrix4().makeTranslation(x,1.05,z)
  const mark=()=>scene.getObjectByName('Téléportation')
  const stop=async()=>{
    await session.end()
    assert(!mark())
    assert.equal(camera.parent,null)
  }
  frames(110)
  aim()
  return {frames,pos,facing,aim,mark,stop,L,R,pose,frame,session,ground,bench,get views(){return views}}
}

// Même geste avec et sans repère de sol, et après déplacement physique.
for(const floor of [true,false]){
  const rig=await setup({floor})
  const {frames,pos,facing,L,R,mark,pose}=rig
  const initial=pos(),before=facing()
  L.gamepad.axes[3]=-1;frames(2)
  assert(mark().visible)
  assert(pos().distanceTo(initial)<.00001)
  const target=mark().children[1].position.clone()
  near(target.x,7.8)
  assert(target.z>10&&target.z<11.2)
  L.gamepad.axes[3]=0;frames(5)
  const saved=rig.views
  frames(3)
  assert.equal(rig.views,saved)
  frames(20)
  assert(!mark().visible)
  near(pos().x,target.x);near(pos().z,target.z);near(pos().y,1.65-.165)
  near(before.angleTo(facing()),0)
  pose.transform.position.x+=.48
  pose.transform.position.z+=.13
  pose.transform.position.y-=.20
  const pivot=pos()
  R.gamepad.axes[2]=1;frames(60)
  near(pivot.distanceTo(pos()),0)
  near(facing().angleTo(before),Math.PI/6)
  assert(facing().x>0)
  R.gamepad.axes[2]=0;frames(3)
  R.gamepad.axes[2]=-1;frames(25)
  near(facing().angleTo(before),0)
  near(pivot.distanceTo(pos()),0)
  await rig.stop()
}

for(const event of ['cancel','blur','tracking','hand','disconnect','barrier','shortcuts']){
  const {L,frames,pos,mark,frame,session,aim,stop}=await setup()
  const start=pos()
  if(event==='barrier')aim(3.8,1.8)
  L.gamepad.axes[3]=-1;frames(3)
  assert(mark().visible)
  if(event==='cancel'){L.gamepad.axes[3]=0;frames(2);L.gamepad.axes[3]=.8}
  if(event==='blur')session.visibilityState='visible-blurred'
  if(event==='tracking')frame.tracked=false
  if(event==='hand')L.targetRaySpace.lost=true
  if(event==='disconnect')session.inputSources=session.inputSources.slice(1)
  if(event==='shortcuts'){
    session.dispatchEvent(Object.assign(new Event('select'),{inputSource:L}))
    session.dispatchEvent(new Event('squeeze'))
    L.gamepad.axes[3]=1
  }
  frames(6)
  L.gamepad.axes[3]=0
  session.visibilityState='visible';frame.tracked=true;L.targetRaySpace.lost=false
  frames(110)
  near(pos().distanceTo(start),0)
  assert(!mark().visible)
  await stop()
}

const {L,R,bench,frames,ground,mark,pos,stop}=await setup({benchMode:true})
const top=new V(-.28,0,-.49).applyMatrix4(bench.root.matrixWorld)
assert(!ground.room(top.x,top.z))
R.gripSpace.matrix=bench.root.matrixWorld.clone().multiply(new T.Matrix4().makeTranslation(-.28,.931,-.49))
R.gamepad.buttons[0].pressed=true
frames()
assert(bench.held)
L.gamepad.axes[3]=-1;R.gamepad.axes[2]=1;frames(30)
assert(!mark().visible)
near(pos().distanceTo(new V(9.65,1.65,-5.95)),0)
R.gamepad.buttons[0].pressed=false;frames(100)
assert(!bench.held&&!mark().visible)
await stop()
console.log('WebXR simulé · téléportation, rotation, annulation, suivi, bloc et nettoyage OK')
