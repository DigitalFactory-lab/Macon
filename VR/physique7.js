import * as T from './three.js'
import {Body, Box, Vec3, World} from './cannon.js'

// Repère du poste en mètres. Même enveloppe extérieure en main et en chute.
const V=T.Vector3,Q=T.Quaternion
export const half=new V(.195,.095,.095)
const axisY=new V(0,1,0)
const basis=q=>[new V(1,0,0),new V(0,1,0),new V(0,0,1)].map(a=>a.applyQuaternion(q))
function radius(d,axes,h){
 return Math.abs(d.dot(axes[0]))*h.x+Math.abs(d.dot(axes[1]))*h.y+Math.abs(d.dot(axes[2]))*h.z
}
const axes=basis(new Q()),test=new V(),separation=new V(),offset=new V()
// Intersection de deux boîtes orientées. La correction suit uniquement l'axe du contact.
// On ne change ni l'orientation de la main ni sa position sur les deux autres axes.
function separate(p,b){
 if(p.distanceToSquared(b.p)>b.range)return false
 offset.subVectors(p,b.p)
 let depth=Infinity
 function check(d){
  const n=offset.dot(d)
  const overlap=radius(d,axes,half)+radius(d,b.axes,b.h)-Math.abs(n)
  if(overlap<=1e-7)return false
  if(overlap<depth){depth=overlap;separation.copy(d).multiplyScalar(n<0?-1:1)}
  return true
 }
 for(const a of b.axes)if(!check(a))return false
 for(const a of axes)if(!check(a))return false
 for(const a of axes)for(const d of b.axes){
  test.crossVectors(a,d)
  if(test.lengthSq()>1e-10&&!check(test.normalize()))return false
 }
 p.addScaledVector(separation,depth+1e-6)
 return true
}

export function simulation(piece,root,cue){
 const world=new World({gravity:new Vec3(0,-9.81,0),allowSleep:true})
 world.solver.iterations=36
 Object.assign(world.defaultContactMaterial,{friction:.69,restitution:0,contactEquationStiffness:1e7,contactEquationRelaxation:4})
 const obstacles=[],timber=new Set()
 function obstacle(x,y,z,w,h,d,yaw=0,wood=false){
  const p=new V(x,y,z),q=new Q().setFromAxisAngle(axisY,yaw),size=new V(w/2,h/2,d/2)
  const body=new Body({mass:0,shape:new Box(new Vec3(size.x,size.y,size.z))})
  body.position.copy(p);body.quaternion.copy(q);world.addBody(body)
  if(wood)timber.add(body)
  obstacles.push({p,h:size,axes:basis(q),range:(size.length()+half.length())**2})
 }
 obstacle(.32,.5,-.51,.59,1,.19)
 obstacle(-.28,.813,-.515,.56,.046,.547,0,true)
 for(const z of [-.71,-.32]){
  obstacle(-.28,.738,z,.56,.104,.06,0,true)
  for(const x of [-.47,-.09])obstacle(x,.387,z,.072,.774,.072,0,true)
 }
 const inv=root.matrixWorld.clone().invert()
 function site(x,y,z,w,d,h){
  const p=new V(x,z,-y).applyMatrix4(inv)
  obstacle(p.x,p.y,p.z,w,h,d,-root.rotation.y)
 }
 site(5.5,4.5,-.12,11,9,.24)
 site(5,5,-.235,60,60,.24)
 site(10.745,4.5,.9,.19,8.68,1.8)
 site(7.93,4.2,.46,1.88,.74,.92)
 site(10.52,8.745,1.1,.64,.19,2.2)
 site(3.68,8.745,1.1,7.04,.19,2.2)
 site(7.8,2.405,.46,1.2,.81,.92)
 const body=new Body({mass:1,shape:new Box(new Vec3(half.x,half.y,half.z)),
  linearDamping:.09,angularDamping:.34,allowSleep:true,sleepSpeedLimit:.018,sleepTimeLimit:.36})
 world.addBody(body)
 const p=piece.position,q=piece.quaternion,start=new V(),from=new Q(),rot=new T.Matrix4()
 let playing=false,remainder=0,impact=false
 if(cue)body.addEventListener('collide',event=>{
  if(!playing||impact)return
  impact=true
  const speed=Math.abs(event.contact.getImpactVelocityAlongNormal())
  cue(timber.has(event.body)?'wood':'stone',Math.min(1,.38+.22*speed))
 })
 function stop(){
  playing=false;remainder=0
  body.velocity.setZero();body.angularVelocity.setZero();body.sleep()
 }
 function carry(target,rotation){
  start.copy(p);from.copy(q)
  // Balayage par pas courts pour ne pas traverser le muret d'une image à l'autre.
  const steps=Math.min(192,Math.max(1,Math.ceil(start.distanceTo(target)/.018),Math.ceil(from.angleTo(rotation)/.075)))
  const dx=(target.x-start.x)/steps,dy=(target.y-start.y)/steps,dz=(target.z-start.z)/steps
  for(let n=1;n<=steps;n++){
   p.x+=dx;p.y+=dy;p.z+=dz
   q.slerpQuaternions(from,rotation,n/steps).normalize()
   rot.makeRotationFromQuaternion(q)
   for(let i=0;i<3;i++)axes[i].setFromMatrixColumn(rot,i)
   for(let pass=0;pass<4;pass++){
    let contact=false
    for(const box of obstacles)if(separate(p,box))contact=true
    if(!contact)break
   }
  }
 }
 function release(){
  body.position.copy(p);body.quaternion.copy(q)
  body.velocity.setZero();body.angularVelocity.setZero()
  body.force.setZero();body.torque.setZero()
  body.aabbNeedsUpdate=true;body.updateInertiaWorld(true);body.wakeUp()
  playing=true;impact=false;remainder=0
 }
 const step=1/120
 function tick(dt){
  if(!playing)return
  remainder+=Math.min(.075,dt)
  while(remainder>=step){
   world.step(step);remainder-=step
   if(body.sleepState===Body.SLEEPING){playing=false;break}
  }
  p.copy(body.position);q.copy(body.quaternion)
 }
 return {carry,release,stop,tick,get busy(){return playing}}
}

// Mesures géométriques après stabilisation, sans seuil de réussite imposé.
export function readout(piece){
 const {position:p,quaternion:q}=piece
 const axes=basis(q),bottom=p.y-radius(axisY,axes,half)
 if(Math.abs(bottom-1)<.003&&p.x>=.02&&p.x<=.62&&Math.abs(p.z+.51)<.1){
  const angle=Math.atan2(-axes[0].z,axes[0].x)*180/Math.PI
  return {place:'mur',offset:Math.round((p.z+.51)*1000),angle:Math.round(((angle+270)%180-90)*10)/10,
   overhang:Math.max(0,Math.round((Math.abs(p.x-.32)+radius(new V(1,0,0),axes,half)-.295)*1000))}
 }
 if(Math.abs(bottom-.836)<.003)return {place:'palette'}
 if(bottom<.005)return {place:'sol'}
 return {place:'appui'}
}
