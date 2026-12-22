import * as T from './three.js'
import {gear} from './tenue.js?v=18'
import {soin} from './finitions.js?v=18'
import {group,shade} from './formes.js?v=12'
import {origin,departure} from './cabine.js?v=25'
import {boutDoigt} from './mains.js?v=24'

const v=new T.Vector3()
export function interactions(cabin,board){
 const boxes=[],onBody=new T.Box3(new T.Vector3(.18,.062,.15),new T.Vector3(1.035,2.03,.82))
 let stock
 const offset=new T.Vector3(...origin),ray=new T.Ray(),caster=new T.Raycaster()
 function target(world,state,hand){
  if(state.stock!==stock){
   stock=state.stock;boxes.length=0
   for(const o of cabin.items)boxes.push(new T.Box3().setFromCenterAndSize(o.center,new T.Vector3(Math.min(.446,1.79/Math.ceil(stock.length/2)),.55,.63)))
  }
  if(hand&&!state.complete){
   v.copy(hand).sub(offset)
   if(state.selected&&onBody.distanceToPoint(v)<.075)return 'equip'
   // La marge de saisie peut couvrir deux cases adjacentes sur un rayon plein.
   let closest=null,best=Infinity
   for(const [i,o] of cabin.items.entries()){
    if(!o.slot.visible||boxes[i].distanceToPoint(v)>=.045)continue
    const distance=o.center.distanceToSquared(v)
    if(distance<best){closest=o.item;best=distance}
   }
   if(closest)return closest
  }
  ray.copy(world);ray.origin.sub(offset)
  if(ray.origin.x>2.05||ray.origin.x< -2.05||ray.origin.z<.04||ray.origin.z>3.32)return null
  if(board){
   caster.ray.copy(world)
   const hit=caster.intersectObject(board.face,false)[0]
   if(hit)return board.at(hit.uv)
  }
  if(state.complete)return null
  if(ray.intersectBox(onBody,v)){
   if(state.selected)return 'equip'
   caster.ray.copy(world)
   for(const [kind,m] of cabin.worn){
    if(!state.stock.includes(state.fitted[kind]))continue
    if(caster.intersectObject(m,true).length)return state.fitted[kind]
   }
  }
  // Un volume épais peut intercepter le rayon destiné à la case voisine.
  // Lire l'étiquette au bord de l'étagère, puis viser le fond de la case.
  if(ray.direction.z>=-.001)return null
  const depth=ray.origin.z
  if(depth>.65){
   ray.at((.65-depth)/ray.direction.z,v)
   for(const o of cabin.items)if(o.slot.visible&&Math.abs(v.x-o.center.x)<.09&&Math.abs(v.y-o.center.y+.262)<.04)return o.item
  }
  ray.at(Math.max(0,(.36-depth)/ray.direction.z),v)
  let distance=Infinity,item=null
  for(const o of cabin.items){
   if(!o.slot.visible||Math.abs(v.y-o.center.y)>.319)continue
   const d=Math.abs(v.x-o.center.x)
   if(d<.308&&d<distance){item=o.item;distance=d}
  }
  return item
 }
 return target
}
function laser(root,color){
 const g=new T.Group()
 const mat=new T.MeshBasicMaterial({color,toneMapped:false})
 const beam=new T.Mesh(new T.CylinderGeometry(.002,.003,1,7),mat)
 const spot=new T.Mesh(new T.SphereGeometry(.014,12,8),mat)
 beam.rotation.x=-Math.PI/2
 g.add(beam,spot);root.add(g);g.visible=false
 const start=new T.Vector3(),line=new T.Vector3()
 return {g,draw(ray,hit,side){
  g.visible=true
  const z=(typeof hit==='string'&&hit!=='equip') ? .28 : .65
  const length=hit?Math.max(.05,Math.min(3.6,(origin[2]+z-ray.origin.z)/(ray.direction.z||-.01))):.24
  // Le trait part du bout de l'index et finit au point réellement visé.
  const finger=boutDoigt(side)
  if(finger)start.copy(finger)
  else ray.at(Math.min(.075,length*.5),start)
  ray.at(length,line).sub(start)
  const reach=line.length()
  beam.visible=line.dot(ray.direction)>.02
  g.position.copy(start);g.quaternion.setFromUnitVectors(v.set(0,0,-1),line.divideScalar(reach||1))
  beam.scale.y=reach;beam.position.z=-reach/2
  spot.position.z=-reach;spot.visible=!!hit
 }}
}
export function vestiaireXR({cabin,board,session,scene,model,invoke,render,inside}){
 const targets=interactions(cabin,board)
 const pointers=[laser(scene,0xeee4ff),laser(scene,0x75fff1)]
 const states=new Map(),table=new T.Vector3(origin[0]+1.445,origin[1]+1.105,origin[2]+.57)
 const matrix=new T.Matrix4(),ray=new T.Ray(),hand=new T.Vector3(),handQ=new T.Quaternion(),offset=new T.Quaternion()
 let owner=null,held=null,item=null,turn=0,active=false,ombre=null
 function effacer(){
  if(!ombre)return
  scene.remove(ombre);for(const m of ombre.children){m.geometry.dispose();m.material.dispose()}
  ombre=null
 }
 function sync(){
  const next=model.state.selected
  if(next===item)return
  if(held)scene.remove(held)
  item=next;held=next?gear(next):null;turn=0
  if(held)scene.add(held)
  // Posé sur la table, l'objet porte une ombre à sa forme.
  effacer()
  if(held&&soin.contact){ombre=group(scene);soin.contact(shade(ombre,0,0,0,.4,.36,.7),next,1)}
 }
 function park(){
  owner=null
  if(!held)return
  table.y=origin[1]+(ombre?.9018:.907)-held.children[0].geometry.boundingBox.min.y
  if(ombre){ombre.position.set(table.x,origin[1]+.9004,table.z);ombre.rotation.y=turn;ombre.visible=true}
  held.position.copy(table);held.rotation.set(0,turn,0);held.updateMatrixWorld(true)
 }
 function stateFor(input){
  if(!states.has(input))states.set(input,{})
  return states.get(input)
 }
 function connect(){
  inside(true);sync();park()
  for(const name of ['select','squeeze'])for(const phase of ['start','end']){
   session.addEventListener(name+phase,e=>{
    const state=stateFor(e.inputSource)
    state[name]=phase==='start'
    if(phase==='start'&&active)state.edge=true
   })
  }
  session.addEventListener('inputsourceschange',e=>{
   for(const src of e.removed){states.delete(src);if(owner===src)park()}
  })
 }
 function hide(){for(const p of pointers)p.g.visible=false}
 function suspend(){active=false;park();hide();states.clear()}
 function finish(){
  suspend();effacer()
  if(held)scene.remove(held)
  for(const {g} of pointers){
   scene.remove(g);g.children[0].material.dispose()
   g.children.forEach(m=>m.geometry.dispose())
  }
  inside(false)
 }
 function tick(frame,space,enabled,head,moving){
  active=enabled&&!moving;hide()
  if(owner&&![...session.inputSources].includes(owner))park()
  let focus=null,hover=null,acted=false
  for(const src of session.inputSources){
   if(!src.targetRaySpace)continue
   const st=stateFor(src),buttons=src.gamepad?.buttons||[]
   const press=!!(st.select||st.squeeze||buttons[0]?.pressed||buttons[1]?.pressed)
   const down=(press||st.edge)&&!st.was
   const up=!press&&(st.was||st.edge)
   const a=!!buttons[4]?.pressed,b=!!buttons[5]?.pressed
   const rotate=a&&!st.a,back=b&&!st.b
   Object.assign(st,{was:press,edge:false,a,b})
   if(moving)continue
   const pose=frame.getPose(src.targetRaySpace,space)
   if(!pose||pose.emulatedPosition){if(src===owner)park();continue}
   matrix.fromArray(pose.transform.matrix)
   ray.origin.setFromMatrixPosition(matrix)
   ray.direction.set(0,0,-1).transformDirection(matrix)
   const grasp=src.gripSpace&&frame.getPose(src.gripSpace,space)
   if(grasp)matrix.fromArray(grasp.transform.matrix)
   hand.setFromMatrixPosition(matrix);handQ.setFromRotationMatrix(matrix)
   let hit=targets(ray,model.state,hand)
   if(held&&!owner&&(hand.distanceTo(table)<.23||(!hit&&ray.distanceToPoint(table)<.16)))hit=item
   pointers[src.handedness==='left'?0:1].draw(ray,hit,src.handedness)
   if(typeof hit==='string')focus=hit
   if(hit&&typeof hit==='object')hover=hit
   if(!active||acted||(owner&&owner!==src))continue
   if(back){
    if(held){invoke('back');sync();park();acted=true;continue}
    return true
   }
   if(rotate&&held){turn+=Math.PI/2;if(!owner)park()}
   if(down&&!owner&&hit){
    if(typeof hit==='string'){invoke(hit);sync();park();acted=true;continue}
    if(!(hit===item&&held))invoke(hit)
    sync()
    if(held){owner=src;offset.copy(handQ).invert()}
   }
   if(src===owner&&held){
    held.position.copy(hand).addScaledVector(ray.direction,.205)
    held.quaternion.copy(handQ).multiply(offset);held.rotateY(turn)
    if(up){
     if(hit==='equip')invoke('equip')
     sync();park();acted=true
    }
   }
  }
  if(ombre)ombre.visible=!!held&&!owner
  board.draw(model.state,focus)
  render(acted?null:hover)
  return false
 }
 return {connect,suspend,finish,tick,get station(){return departure},get held(){return !!owner}}
}
