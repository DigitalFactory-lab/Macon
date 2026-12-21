import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {Vector3,Matrix4,Scene,Quaternion,Ray,Group} from '../three.js'
import {makeMeter,surveys,formatCM} from '../releves.js'
import {navigation,relocate} from '../navigation.js'
import {groundMap} from '../sol.js'
import {positionRig,stops} from '../stations.js'
import {exitSign} from '../sortie.js'
import {cast} from '../vr-mesure.js'
import {board} from '../ruban.js'
import {sites as orders} from '../ordre.js'

const file=name=>readFileSync(new URL('../'+name,import.meta.url))
const data=name=>gunzipSync(file(name+'.dat'))
const terrain=groundMap(data('nav-releve'))
// Les rangs de la maquette et les cartes de collision publiées servent de référence.
function facades(){
 const buf=data('releve'),groups={}
 let offset=0
 for(const [name,count] of JSON.parse(file('releve.json')).groups){
  if(name==='dalle'||name==='bloc'){
   const v=groups[name]=new Float32Array(count*9)
   for(let i=0;i<count;i++)for(let j=0;j<3;j++){
    const p=offset+i*22+j*6,k=i*9+j*3
    v[k]=buf.readInt16LE(p)*.001
    v[k+1]=buf.readInt16LE(p+4)*.001
    v[k+2]=-buf.readInt16LE(p+2)*.001
   }
  }
  offset+=count*22
 }
 return surveys(groups.dalle,groups.bloc)
}
const sites=facades()
for(const site of sites)terrain.pole(site)
test('Autonomie · deux points, trois dernières distances et deux historiques indépendants',()=>{
 const m=makeMeter(true),other=makeMeter(true)
 assert.equal(m.press(null),false)
 assert.equal(m.press({gap:true}),false)
 assert.equal(m.press({x:0,y:0}),true)
 assert.equal(m.press({x:.01,y:0}),false)
 assert.equal(m.state().count,0)
 m.press({x:.3,y:.4})
 for(const x of [1,2.1,3.456]){
  m.press({x:0,y:0});m.press({x,y:0})
 }
 m.clear()
 assert.deepEqual(m.state().history.map(r=>[r.number,r.value]),[[2,100],[3,210],[4,345.6]])
 assert.equal(formatCM(m.state().history.at(-1).value),'345,6 cm')
 assert.equal(m.state().complete,false)
 assert.equal(other.state().history.length,0)
 assert.deepEqual(Object.values(m.state().recorded),[null,null,null])
 m.reset();assert.equal(m.state().history.length,0);assert.equal(m.state().count,0)
})
test('Guidé · relever sur les vrais tableaux côté séjour puis garage',()=>{
 const answers=sites.map(site=>{
  const m=makeMeter(),p=site.marks
  for(const [a,b] of [[1,2],[5,4],[0,1]]){m.press(p[a]);m.press(p[b])}
  assert.equal(m.state().complete,true)
  assert.equal(m.state().history.length,0)
  return Object.values(m.state().recorded)
 })
 assert.deepEqual(answers,[[300,300,84],[250,247,60]])
})
test('Cadran · les lignes de résultats ne déclenchent aucune action',()=>{
 const site=sites[0]
 const point=(dx,dy)=>cast(site,new Ray(new Vector3(site.center+dx,board.y+dy,2),new Vector3(0,0,-1)),true)
 assert.equal(point(.4,-.17).control,null)
 assert.equal(point(-.4,-.36).control,'clear')
 assert.equal(point(.4,-.36).control,'switch')
})
test('Jardin · viser la mire donne le zéro de la dalle et un relevé de 84 cm',()=>{
 const garden={...sites[0],autonomous:true}
 const onWall=(x,y,inVR)=>cast(garden,new Ray(
  new Vector3(x-.7,y+.19,2),new Vector3(.7,-.19,-2).normalize()
 ),inVR)
 for(const inVR of [false,true]){
  for(const x of [-.032,0,.026]){
   const meter=makeMeter(true)
   const start=onWall(x,.43,inVR)
   const end=onWall(.80,.46,inVR)
   assert.ok(meter.press(start.point))
   assert.equal(start.point.edge,'angle')
   assert.equal(start.hit.x,0)
   assert.equal(end.point.edge,'proche')
   assert.equal(meter.preview(end.point).y,start.point.y)
   assert.ok(meter.press(end.point))
   assert.equal(meter.state().length,84)
   assert.equal(meter.state().length-orders[0].value,4)
  }
 }
})
const pad=handedness=>({handedness,targetRaySpace:{},gamepad:{mapping:'xr-standard',axes:[0,0,0,0],buttons:[{pressed:false}]}})
function controller(map=terrain){
 const scene=new Scene(),nav=navigation(scene,map)
 const left=pad('left'),right=pad('right')
 const transform=new Matrix4()
 const frame={session:{inputSources:[right,left]},getPose:()=>({transform:{matrix:transform.elements}})}
 let time=0
 const tick=(head,delay=14)=>nav.tick(time+=delay,frame,{},head,true)
 function aim(head,angle=-.18){
  transform.makeRotationX(angle).setPosition(head.x-.16,head.y-.55,head.z-.28)
  tick(head);left.gamepad.axes[3]=-1;tick(head)
  assert.equal(nav.active,true)
 }
 return {nav,tick,left,right,frame,aim,transform}
}
const start=new Vector3(7.8,1.56,14.36)
test('Touch simulé · téléportations depuis la rue, par le portail ouvert, sans dérive de hauteur',()=>{
 for(const map of [terrain,groundMap(data('nav-visite'))]){
  const {nav,tick,left,aim}=controller(map)
  const head=start.clone(),matrix=new Matrix4().makeTranslation(head.x,-.09,head.z)
  for(let n=0;n<4;n++){
   aim(head)
   left.gamepad.axes[3]=0
   assert.equal(tick(head),undefined)
   const result=tick(head,62)
   assert.ok(result?.to,'saut '+n+' depuis '+head.toArray())
   relocate(matrix,head,result,true)
   head.set(0,1.65,0).applyMatrix4(matrix)
   assert.ok(Math.abs(head.y-map.level(head.x,head.z)-1.65)<1e-8)
  }
  assert.ok(head.z<5.3&&head.z>0)
  nav.dispose()
 }
})
test('Mur, portail fermé sur le côté, obstacle, annulation et perte de suivi',()=>{
 const {nav,tick,aim,left,frame}=controller()
 assert.equal(terrain.allows({x:2,z:7},{x:2,z:3}),false)
 assert.equal(terrain.allows({x:5.7,z:2},{x:5.7,z:-1}),false)
 assert.equal(terrain.allows({x:7,z:14},{x:7,z:6}),false)
 aim(start)
 left.gamepad.axes[3]=.8
 assert.equal(tick(start),undefined);assert.equal(nav.active,false)
 left.gamepad.axes[3]=0;aim(start)
 frame.getPose=()=>null
 assert.equal(tick(start),undefined);assert.equal(nav.active,false)
 nav.dispose()
})
test('Rotation de 30° autour des yeux, réarmement au neutre et gestion des sources',()=>{
 const {left,right,frame,tick,nav}=controller()
 left.gamepad.axes[1]=-1
 right.gamepad.axes[0]=1
 tick(start)
 assert.equal(nav.active,false)
 frame.session.inputSources.push({...pad('right'),hand:{}})
 right.gamepad.axes[2]=1
 const result=tick(start)
 assert.equal(result.turn,-Math.PI/6)
 const matrix=new Matrix4()
 relocate(matrix,start,result,true)
 assert.ok(start.clone().applyMatrix4(matrix).distanceTo(start)<1e-6)
 assert.equal(tick(start,500),undefined)
 right.gamepad.axes[2]=0;tick(start)
 right.gamepad.axes[2]=-1;assert.equal(tick(start).turn,Math.PI/6)
 nav.dispose()
})
test('Ancrage depuis la rue · conserver le cap initial malgré le décalage physique',()=>{
 const rig=new Group(),position=new Vector3(.9,1.68,-.32)
 const orientation=new Quaternion().setFromAxisAngle(new Vector3(0,1,0),1.2)
 positionRig(rig,5,{position,orientation},true)
 const [x,y,h,tx,ty]=stops[5]
 assert.ok(position.applyMatrix4(rig.matrixWorld).distanceTo(new Vector3(x,h+1.68,-y))<1e-6)
 const direction=new Vector3(0,0,-1).applyQuaternion(orientation).transformDirection(rig.matrixWorld)
 assert.ok(direction.distanceTo(new Vector3(tx-x,0,y-ty).normalize())<1e-6)
})
test('Sortie sans façade · gâchette gauche ou droite, clic court et nettoyage',()=>{
 const ctx=new Proxy({},{get:()=>()=>{}})
 const before=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  for(const hand of ['left','right']){
   const scene=new Scene(),session=new EventTarget(),src=pad(hand)
   session.inputSources=[src]
   let closed=0
   const sign=exitSign(scene,session,()=>closed++)
   const ref={},matrix=new Matrix4(),origin=new Vector3(7.8,1.12,14.1)
   const pose=new Matrix4().setPosition(origin)
   const frame={getPose:()=>({transform:{matrix:pose.elements}})}
   const tick=()=>sign.tick(10,frame,ref,start,new Quaternion(),matrix,true)
   tick()
   const target=scene.getObjectByName('Quitter la VR')
   assert.ok(target.visible)
   const press=()=>session.dispatchEvent(Object.assign(new Event('selectstart'),{inputSource:src,frame}))
   press();assert.equal(closed,0)
   pose.lookAt(origin,target.position,new Vector3(0,1,0));tick()
   if(hand==='left')press()
   else {src.gamepad.buttons[0].pressed=true;tick();tick()}
   assert.equal(closed,1)
   sign.dispose();press()
   assert.equal(closed,1);assert.equal(scene.children.length,0)
  }
 }finally{globalThis.document=before}
})

test('Trajet du trottoir au jardin en contournant la maison, sur les deux cartes',()=>{
 const route=[[7.8,14.36],[7.8,9.5],[7.8,4.6],[7.8,1.98],[11.3,1.98],[12.52,1.38],[12.5,-2.8],[14.12,-3],[14.12,-7.2],[14.33,-11.9],[9.4,-12.1],[9.08,-12.52]]
 for(const map of [terrain,groundMap(data('nav-visite'))]){
  const points=route.map(([x,z])=>new Vector3(x,map.level(x,z),z))
  for(let i=1;i<points.length;i++){
   assert.ok(map.allows(points[i-1],points[i]),'aller '+i)
   assert.ok(map.allows(points[i],points[i-1]),'retour '+i)
  }
 }
})
