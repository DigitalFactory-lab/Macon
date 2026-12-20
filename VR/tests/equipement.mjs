import {strict as assert} from 'node:assert'
import {equipment,kinds} from '../equipement.js'
import {gear,mannequin} from '../tenue.js'
import {actions,board} from '../panneau.js'
import {sites,jobs} from '../ordre.js'
import {cabin,departure,origin} from '../cabine.js'
import {vestiaireXR} from '../gestes.js'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {groundMap} from '../sol.js'
import * as T from '../three.js'

const seen=new Set()
function shape(model){
 model.traverse(o=>{
  if(!o.geometry)return
  const a=o.geometry.getAttribute('position').array
  assert(a.length>0&&a.every(Number.isFinite))
 })
}
shape(mannequin())
let seed=17
const random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296)
for(let run=0;run<50;run++){
 const m=equipment(random)
 for(let i=0;i<3;i++){
  const {stock,job,stage}=m.state
  assert.equal(stage,i);assert.equal(job.title,jobs[i].title)
  assert.equal(new Set(stock.map(x=>x.ref)).size,stock.length)
  assert.equal(stock.length,[6,7,8][i])
  assert.equal(Object.keys(m.state.fitted).length,i?3:0)
  m.next();m.check()
  assert(!m.state.complete)
  assert.equal(m.state.stage,i)
  const good=stock.filter(o=>!o.problem)
  assert.equal(good.length,i===2?4:3)
  for(const o of stock){
   const key=[o.kind,o.desc,o.defect].join('-')
   if(!seen.has(key)){shape(gear(o));shape(gear(o,true));seen.add(key)}
   if(!o.problem)continue
   m.select(o);m.equip()
   assert.equal(m.state.issue,o)
   assert(!m.state.fitted[o.kind])
   assert.equal(actions(m.state)[0][0],'hint')
   m.hint();assert.equal(m.state.notice,o.problem[0])
   m.hint();assert.equal(m.state.notice,o.problem[1])
   m.putBack();assert.equal(m.state.selected,null)
  }
  for(const o of good){
   m.select(o);m.equip()
   assert.equal(m.state.fitted[o.kind],o)
   assert.equal(m.state.notice,o.why)
  }
  m.select(good[0]);assert(!m.state.fitted[good[0].kind])
  m.putBack();m.check();assert(!m.state.complete)
  m.select(good[0]);m.equip();m.check();m.check()
  assert(m.state.complete);assert.equal(m.state.records.length,i+1)
  assert.equal(actions(m.state)[0][0],i===2?'end':'next')
  assert(m.state.records[i].help.length>0)
  m.next()
 }
 assert.equal(Object.keys(m.state.fitted).length,Object.keys(kinds).length)
 m.reset()
 assert.equal(m.state.stage,0)
 assert.equal(m.state.records.length,0)
 assert.equal(Object.keys(m.state.fitted).length,0)
}
assert.equal(sites[0].value,1100-120-120-230-150-100-300)
assert.equal(sites[1].value,1100-60-100-100-260-200-130)
console.log('50 parcours · 3 situations, erreurs, indices, retrait, bilan, géométrie des EPI et cotes OK')

// Canevas sans rendu pour vérifier les volumes de collision et les rayons en dehors du navigateur.
globalThis.document={createElement:()=>({getContext:()=>({
 fillRect(){},fillText(){},measureText:t=>({width:t.length*18}),createRadialGradient:()=>({addColorStop(){}})
})})}
for(const [idx,name] of ['visite','releve'].entries()){
 const data=readFileSync(new URL('../nav-'+name+'.dat',import.meta.url))
 const ground=groundMap(data[0]===31?gunzipSync(data):data)
 const scene=new T.Scene(),camp=cabin(scene,ground),model=equipment(random),wall=board(camp.root)
 const entry={x:departure[0],z:-departure[1]}
 assert.equal(departure[2],origin[1])
 assert(ground.room(entry.x,entry.z)>.21)
 assert(ground.allows(entry,{x:-1.6,z:3.18}))
 assert(ground.allows({x:-1.6,z:3.18},{x:1.55,z:3.18}))
 assert(!ground.allows(entry,{x:-1.6,z:1.2}))
 assert(!ground.allows(entry,{x:1.55,z:4.15}))
 const hand={handedness:idx?'left':'right',targetRaySpace:{},gamepad:{buttons:Array.from({length:6},()=>({pressed:false}))}}
 const session=Object.assign(new EventTarget(),{inputSources:[hand]})
 const frame={session,getPose:r=>({transform:{matrix:r.matrix.elements}})}
 const V=T.Vector3,head=new V(-1.6,1.605,4.04),from=new V(-1.6+(idx?-.18:.18),1.2,3.8)
 const aim=local=>{const to=local.clone().add(new V(...origin));hand.targetRaySpace.matrix=new T.Matrix4().lookAt(from,to,new V(0,1,0)).setPosition(from)}
 const invoke=a=>{
  if(typeof a==='object')model.select(a)
  else if(a==='back')model.putBack()
  else if(a)model[a]()
  camp.update(model.state);wall.draw(model.state,null)
 }
 invoke()
 const ctrl=vestiaireXR({cabin:camp,board:wall,session,scene,model,invoke,render(){},inside(){}})
 ctrl.connect()
 const fire=pressed=>{hand.gamepad.buttons[idx].pressed=pressed;ctrl.tick(frame,{},true,head,false)}
 const button=()=>{aim(new V(1.47,1.205,.279));fire(true);fire(false)}
 const body=new V(.61,1.3,.46)
 for(let i=0;i<3;i++){
  for(const o of camp.items){
   aim(o.center);fire(false);fire(true)
   assert.equal(model.state.selected?.ref,o.item.ref,'Prise de '+o.item.ref)
   assert(ctrl.held)
   if(o.item.problem){
    aim(body);fire(false)
    assert.equal(model.state.issue?.ref,o.item.ref)
    button();assert.equal(model.state.level,1)
    hand.gamepad.buttons[5].pressed=true;fire(false);hand.gamepad.buttons[5].pressed=false;fire(false)
    assert(!model.state.selected)
   }else{
    aim(body);fire(false)
    assert.equal(model.state.fitted[o.item.kind]?.ref,o.item.ref)
    assert(!ctrl.held)
   }
  }
  button();assert(model.state.complete)
  if(i<2)button()
 }
 assert.equal(camp.worn.size,7);assert.equal(model.state.records.length,3)
 ctrl.suspend();ctrl.finish()
}
console.log('Manettes WebXR simulées · main gauche et droite, prise, panneau, relâchement sur le mannequin, obstacles et porte OK')
