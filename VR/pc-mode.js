import * as T from './three.js'
import {workshop} from './atelier.js'
export function station(scene){
 const rig=new T.Group(),bench=workshop(scene,rig),{piece,root}=bench
 rig.matrixWorld.copy(root.matrixWorld)
 const camera=new T.PerspectiveCamera(49,1,.04,110)
 root.add(camera)
 camera.position.set(0,1.76,.54)
 camera.rotation.x=-Math.atan2(.70,1.05)
 const source={gripSpace:{},handedness:'right'},hand=new T.Matrix4(),frame={session:{inputSources:[source]},getPose:()=>({transform:{matrix:hand.elements}})}
 const ray=new T.Raycaster(),local=new T.Ray(),plane=new T.Plane(new T.Vector3(-.164/.60,1,0),-(.931+.28*.164/.60)).normalize()
 const inv=root.matrixWorld.clone().invert(),spot=new T.Vector3(),off=new T.Vector3()
 let angle=0,clock=0,delay=0,status='palette'
 function size(w,h){
  camera.aspect=w/h
  camera.fov=Math.max(49,2*Math.atan(.89/(1.22*camera.aspect))*180/Math.PI)
  camera.setViewOffset(w,h,0,h*.043,w,h)
  camera.updateProjectionMatrix();camera.updateWorldMatrix(true,false)
 }
 function cursor(x,y){
  ray.setFromCamera({x,y},camera)
  local.copy(ray.ray).applyMatrix4(inv)
  return local.intersectPlane(plane,new T.Vector3())
 }
 function hit(x,y){
  if(delay>0)return false
  cursor(x,y)
  piece.updateWorldMatrix(true,true)
  return local.clone().applyMatrix4(piece.matrix.clone().invert()).intersectsBox(bounds)
 }
 const bounds=new T.Box3(new T.Vector3(-.21,-.105,-.11),new T.Vector3(.21,.105,.11))
 function update(dt=0){
  clock+=dt
  hand.makeRotationY(angle).setPosition(spot)
  bench.tick(clock,frame,null,2)
  bench.hands.forEach(h=>h.visible=false)
  if(delay>0){
   delay=Math.max(0,delay-dt)
   if(!delay&&status==='chute')reset()
  }
 }
 function pick(x,y){
  if(bench.held||delay)return
  angle=0;spot.copy(piece.position);update()
  bench.hands[1].visible=true
  if(!bench.grab(source))return
  off.set(0,0,0)
  const p=x===undefined?null:cursor(x,y)
  if(p)off.copy(spot).sub(p)
  lift()
 }
 function lift(){
  spot.y=1.285
  update()
  status=Math.abs(spot.x-.32)<.175&&Math.abs(spot.z+.51)<.16?'mur':Math.abs(spot.x+.28)<.175&&Math.abs(spot.z+.515)<.21?'bois':'hors'
 }
 function move(x,y){
  if(!bench.held)return
  const p=cursor(x,y)
  if(p){spot.copy(p).add(off);spot.x=T.MathUtils.clamp(spot.x,-.77,.77);spot.z=T.MathUtils.clamp(spot.z,-1.05,-.05);lift()}
 }
 function shift(dx,dz){
  if(!bench.held)return
  spot.x=T.MathUtils.clamp(spot.x+dx,-.77,.77);spot.z=T.MathUtils.clamp(spot.z+dz,-1.05,-.05);lift()
 }
 function rotate(a){if(!bench.held)pick();if(bench.held){angle+=a;update()}}
 function drop(){
  if(!bench.held)return
  bench.drop(source);spot.set(0,-5,0)
  status=status==='mur'?'posé':status==='bois'?'palette':'chute'
  delay=status==='chute'?2200:360
 }
 function reset(){bench.reset();delay=0;angle=0;spot.set(0,-5,0);status='palette';update()}
 reset()
 return {camera,piece,size,hit,pick,move,shift,rotate,drop,reset,update,get held(){return bench.held},get status(){return status},get busy(){return delay>0}}
}