import * as T from './three.js'
import {workshop} from './atelier7.js?v=25'
export function station(scene,cue){
 const rig=new T.Group(),bench=workshop(scene,rig,cue),{piece,root}=bench
 rig.matrixWorld.copy(root.matrixWorld)
 const camera=new T.PerspectiveCamera(49,1,.04,110)
 root.add(camera)
 camera.position.set(0,1.76,.54)
 camera.rotation.x=-Math.atan2(.70,1.05)
 const source={gripSpace:{},handedness:'right'},hand=new T.Matrix4(),frame={session:{inputSources:[source]},getPose:()=>({transform:{matrix:hand.elements}})}
 const ray=new T.Raycaster(),local=new T.Ray(),plane=new T.Plane(new T.Vector3(0,1,0),-1)
 const inv=root.matrixWorld.clone().invert(),spot=new T.Vector3()
 const bounds=new T.Box3(new T.Vector3(-.21,-.105,-.11),new T.Vector3(.21,.105,.11))
 let angle=0,clock=0,changed=false
 function size(w,h){
  camera.aspect=w/h
  camera.fov=Math.max(49,2*Math.atan(.89/(1.22*camera.aspect))*180/Math.PI)
  camera.setViewOffset(w,h,0,h*.043,w,h)
  camera.updateProjectionMatrix();camera.updateWorldMatrix(true,false)
 }
 function cursor(x,y){
  ray.setFromCamera({x,y},camera)
  local.copy(ray.ray).applyMatrix4(inv)
  // Le curseur indique le centre de la zone de contact, sans grille.
  const blend=T.MathUtils.smoothstep(local.direction.x,-.075,.012)
  plane.constant=-(.836+.164*blend)
  return local.intersectPlane(plane,new T.Vector3())
 }
 function hit(x,y){
  cursor(x,y)
  piece.updateWorldMatrix(true,true)
  return local.clone().applyMatrix4(piece.matrix.clone().invert()).intersectsBox(bounds)
 }
 function update(dt=0){
  clock+=dt
  hand.makeRotationY(angle).setPosition(spot)
  bench.tick(clock,frame,null,2)
  bench.hands.forEach(h=>h.visible=false)
 }
 function pick(){
  if(bench.held)return
  angle=0;spot.copy(piece.position);update()
  bench.hands[1].visible=true
  if(!bench.grab(source))return
  changed=true
  spot.y=1.255
  update()
 }
 function move(x,y){
  if(!bench.held)return
  const p=cursor(x,y)
  if(p)shift(p.x-spot.x,p.z-spot.z)
 }
 function shift(dx,dz){
  if(!bench.held)return
  spot.x=T.MathUtils.clamp(spot.x+dx,-.77,.77)
  spot.z=T.MathUtils.clamp(spot.z+dz,-1.05,-.05)
  update()
 }
 function rotate(a){if(!bench.held)pick();if(bench.held){angle+=a;update()}}
 function drop(){
  if(!bench.held)return
  bench.drop(source);spot.set(0,-5,0)
 }
 function reset(){bench.reset();changed=false;angle=0;spot.set(0,-5,0);update()}
 function status(){
  if(bench.held)return 'Pose libre · l’ombre indique où le bloc va descendre.'
  if(bench.busy)return 'Le bloc se stabilise…'
  if(!changed)return 'Saisis le bloc et choisis où le poser.'
  const m=bench.result
  if(m.place==='mur'){
   const side=m.offset===0?'Centré en profondeur':Math.abs(m.offset)+' mm vers '+(m.offset>0?'toi':'l’arrière')
   const angle=Math.abs(m.angle).toLocaleString('fr-BE',{maximumFractionDigits:1})
   return side+' · Angle '+angle+'°'+(m.overhang?' · Débord en bout '+m.overhang+' mm':'')
  }
  if(m.place==='palette')return 'Bloc sur la palette. Tu peux le reprendre.'
  if(m.place==='sol')return 'Bloc au sol. Utilise Saisir ou Recommencer.'
  return 'Bloc en appui. Tu peux le reprendre.'
 }
 reset()
 return {camera,piece,size,hit,pick,move,shift,rotate,drop,reset,update,get held(){return bench.held},get status(){return status()},get busy(){return bench.busy}}
}
