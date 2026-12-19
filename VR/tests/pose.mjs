import {strict as assert} from 'node:assert'
import * as T from '../three.js'
import {workshop} from '../atelier7.js'
import {station} from '../pc-mode.js'
import {controls} from '../tracking7.js'

const near=(v,w,eps=.001)=>assert(Math.abs(v-w)<eps,'Attendu '+w+', trouvé '+v)
const input=handedness=>({handedness,gripSpace:{},gamepad:{mapping:'xr-standard',buttons:Array.from({length:6},()=>({pressed:false,value:0}))}})
const left=input('left'),right=input('right')
const session=new EventTarget()
session.inputSources=[left,right]
const bench=workshop(new T.Scene(),new T.Group())
let time=0,visits=0
const poll=controls(session,bench,()=>visits++)
const frame={session,getPose:space=>space.matrix?{transform:{matrix:space.matrix.elements}}:null}
function step(n=1){
 for(let i=0;i<n;i++){bench.tick(time+=1000/90,frame,null,2);poll()}
}
function hand(src,x,y,z,angle=0,tilt=0){
 src.gripSpace.matrix=bench.root.matrixWorld.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(tilt,angle,0,'YXZ')).setPosition(x,y,z))
 step()
}
function press(src,index,value){
 Object.assign(src.gamepad.buttons[index],{pressed:value,value:Number(value)});step()
}
function event(src,type){
 session.dispatchEvent(Object.assign(new Event(type),{inputSource:src}));step()
}
function settle(){
 for(let n=0;n<460&&bench.busy;n++)step()
 assert(!bench.busy,'Le bloc devrait être stable')
}
function take(src,key){
 bench.reset()
 hand(src,-.28,.931,-.49)
 press(src,key,true)
 assert(bench.held)
 hand(src,-.28,1.35,-.49)
}
for(const [x,z,r,h] of [[.22,-.51,0,1.185],[.32,-.51,0,1.225],[.42,-.51,0,1.13],
 [.161,-.49,0,1.25],[.38,-.53,Math.PI/6,1.135],[.4,-.418,0,1.1],[.244,-.53,-.214,1.095],[-.3,-.6,.24,1.21]]){
 for(const [src,key] of [[left,0],[right,1]]){
  take(src,key)
  hand(src,x,1.35,z,r)
  hand(src,x,h,z,r)
  const {position:p,quaternion:q}=bench.piece
  const p0=p.clone(),q0=q.clone()
  press(src,key,false)
  assert(!bench.held)
  near(p0.distanceTo(p),0,.00001);near(q.angleTo(q0),0,.00001)
  settle()
  near(p.x,x);near(p.z,z);near(p.y,x<0?.931:1.095)
  near(q.angleTo(q0),0,.003)
  assert.equal(bench.result.place,x<0?'palette':'mur')
 }
}
// Contre la face et sur le dessus du muret.
take(left,0)
hand(left,.31,1.34,-.51)
hand(left,.31,.79,-.51)
near(bench.piece.position.y,1.095)
hand(left,.31,1.34,-.22)
hand(left,.31,.71,-.22)
hand(left,.31,.71,-.5)
assert(bench.piece.position.z>=-.3201)
press(left,0,false)
settle()
// Chute hors appui et absence de retour automatique au bout de 3 secondes.
take(right,1)
hand(right,.45,1.3,-.21)
press(right,1,false);settle();step(270)
assert.equal(bench.result.place,'sol')
near(bench.piece.position.y,.095)
press(left,4,true);press(left,4,false)
near(bench.piece.position.x,-.28);near(bench.piece.position.y,.931)
press(right,5,true);step(20);press(right,5,false);assert.equal(visits,1)
// Événements WebXR sans boutons, décalage entre la paume et le centre du bloc.
hand(right,-.36,1.01,-.49)
event(right,'selectstart')
hand(right,-.36,1.42,-.49)
hand(right,.17,1.32,-.54)
near(bench.piece.position.x,.25)
event(right,'squeezestart');event(right,'selectend');assert(bench.held)
event(right,'squeezeend');assert(!bench.held);settle()
near(bench.piece.position.x,.25);near(bench.piece.position.z,-.54)
// Perte brève de suivi et perte prolongée.
take(left,1)
left.gripSpace.matrix=null;step(5);assert(bench.held)
step(15);assert(!bench.held);press(left,1,false);settle()
// Même logique pour le poste PC et tactile, avec la perspective du vrai écran.
for(const [w,h] of [[1280,720],[375,812]]){
 const pc=station(new T.Scene());pc.size(w,h)
 const screen=(x,y,z)=>new T.Vector3(x,y,z).applyMatrix4(pc.piece.parent.matrixWorld).project(pc.camera)
 const start=screen(-.28,.931,-.49)
 assert(pc.hit(start.x,start.y))
 pc.pick()
 const end=screen(.24,1,-.53)
 pc.move(end.x,end.y);pc.rotate(Math.PI/12);pc.drop()
 for(let n=0;pc.busy&&n<300;n++)pc.update(16)
 near(pc.piece.position.x,.24);near(pc.piece.position.z,-.53)
 assert.match(pc.status,/20 mm vers l’arrière · Angle 15°/)
 pc.reset();pc.pick();pc.shift(.68,-.02);pc.drop()
 for(let n=0;pc.busy&&n<300;n++)pc.update(16)
 near(pc.piece.position.x,.40);near(pc.piece.position.z,-.51)
}
console.log('Pose libre OK · deux mains, 16 poses, angles, chute, collisions, commandes, suivi simulé, PC et tactile')
