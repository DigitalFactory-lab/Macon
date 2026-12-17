import * as T from './three.js'
import {stops} from './stations.js'

const V=T.Vector3, half=new V(.195,.095,.095)
const geometry=new T.BoxGeometry()
function box(parent,material,x,y,z,w,h,d){
 const mesh=new T.Mesh(geometry,material)
 mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.receiveShadow=true
 parent.add(mesh);return mesh
}
function material(color,details={}){
 return new T.MeshStandardMaterial({color,roughness:.92,...details})
}
function block(parent,mat){
 const g=new T.Group()
 for(const z of [-.079,.079])box(g,mat,0,0,z,.39,.19,.032)
 for(const x of [-.18,0,.18])box(g,mat,x,0,0,.03,.19,.126)
 parent.add(g);return g
}
function controller(scene,color){
 const g=new T.Group(),shell=material(0x243143),accent=new T.MeshBasicMaterial({color})
 const handle=new T.Mesh(new T.CapsuleGeometry(.019,.084,4,10),shell)
 handle.rotation.x=.45;g.add(handle)
 const ring=new T.Mesh(new T.TorusGeometry(.041,.004,6,24),accent)
 ring.position.set(0,.034,-.04);ring.rotation.x=-.48;g.add(ring)
 box(g,shell,0,.033,-.016,.046,.032,.066)
 box(g,accent,0,.02,-.05,.021,.022,.011)
 g.visible=false;scene.add(g);return g
}
export function workshop(scene,rig){
 const root=new T.Group(),[x,y,,tx,ty]=stops[2]
 root.position.set(x,0,-y);root.rotation.y=Math.atan2(x-tx,ty-y)
 scene.add(root);root.updateMatrixWorld(true)
 const inv=root.matrixWorld.clone().invert()
 const mats={}
 scene.traverse(o=>{if(o.material?.map?.image?.src){
  for(const name of ['bloc','bois'])if(o.material.map.image.src.endsWith('/'+name+'.webp'))mats[name]=o.material
 }})
 const stone=material(0xd0cdc6,{map:mats.bloc?.map||null,normalMap:mats.bloc?.normalMap||null})
 const wood=material(0xc8a479,{map:mats.bois?.map||null})
 const mortar=material(0x9f9e96),edge=material(0x155360)
 // Small raised timber pallet and a short masonry course.
 for(const a of [-.47,-.09])for(const z of [-.71,-.32])box(root,wood,a,.387,z,.072,.774,.072)
 for(const z of [-.71,-.32])box(root,wood,-.28,.738,z,.56,.104,.06)
 for(let i=0;i<6;i++)box(root,wood,-.28,.813,-.745+i*.092,.56,.046,.087)
 for(const z of [-.72,-.31])box(root,edge,-.28,.77,z,.564,.03,.064)
 for(let row=0;row<5;row++){
  box(root,mortar,.32,.005+.2*row,-.51,.59,.01,.19)
  const side=row%2?1:-1
  const brick=block(root,stone);brick.position.set(.32+side*.1,.105+.2*row,-.51)
  box(root,stone,.32-side*.2,.105+.2*row,-.51,.19,.19,.19)
  box(root,mortar,.32-side*.1,.105+.2*row,-.51,.01,.19,.188)
 }
 const moving=stone.clone(),piece=block(root,moving)
 const mark=new T.MeshBasicMaterial({color:0x62e6ea,transparent:true,opacity:.85})
 const guide=new T.Group();root.add(guide)
 for(const s of [-1,1]){
  box(guide,mark,s*.194,0,0,.006,.003,.19)
  box(guide,mark,0,0,s*.094,.39,.003,.006)
 }
 const shade=new T.Mesh(new T.PlaneGeometry(.39,.19),new T.MeshBasicMaterial({color:0x142232,transparent:true,opacity:.28,depthWrite:false}))
 shade.rotation.x=-Math.PI/2;root.add(shade)
 const hands=[controller(scene,0x68e4ed),controller(scene,0xffcb70)]
 const delta=new T.Matrix4(),local=new T.Matrix4(),scale=new V(),v=new V()
 const rot=new T.Matrix4(),size=new V()
 let lost=0,owner=null,fall=false,speed=0,wait=0,previous=0,target=null,atStation=false
 function reset(){
  piece.position.set(-.28,.931,-.49);piece.quaternion.identity()
  lost=0;owner=null;fall=false;speed=wait=0;target=null;guide.visible=false
  moving.emissive.set(0);shade.visible=false
 }
 reset()
 function extents(){
  rot.makeRotationFromQuaternion(piece.quaternion)
  const m=rot.elements
  for(let i=0;i<3;i++)size.setComponent(i,Math.abs(m[i])*half.x+Math.abs(m[4+i])*half.y+Math.abs(m[8+i])*half.z)
 }
 function surface(){
  const p=piece.position
  if(p.x+size.x>.025&&p.x-size.x<.615&&Math.abs(p.z+.51)<size.z+.095)return 1
  if(p.x+size.x>-.56&&p.x-size.x<0&&Math.abs(p.z+.515)<size.z+.274)return .836
  return 0
 }
 function destination(){
  const p=piece.position
  if(Math.abs(p.x-.32)<.175&&Math.abs(p.z+.51)<.16&&p.y<1.46)return [.32,1,-.51]
  if(Math.abs(p.x+.28)<.175&&Math.abs(p.z+.515)<.21&&p.y<1.37)return [-.28,.836,-.515]
  return null
 }
 function release(){
  if(!owner)return
  owner=null;fall=true;speed=0;guide.visible=false
  if(target){
   piece.position.x=target[0];piece.position.z=target[2]
   piece.quaternion.identity()
  }
  target=null
 }
 function near(h){
  if(!h.visible||!atStation||fall||wait)return false
  v.copy(h.position).applyMatrix4(inv).sub(piece.position)
  v.applyQuaternion(temp.copy(piece.quaternion).invert())
  return Math.hypot(Math.max(0,Math.abs(v.x)-half.x),Math.max(0,Math.abs(v.y)-half.y),Math.max(0,Math.abs(v.z)-half.z))<.145
 }
 const temp=new T.Quaternion()
 function grab(source){
  const h=hands.find(a=>a.userData.source===source)
  if(owner||!h||!near(h))return false
  owner=h;lost=0
  piece.updateWorldMatrix(true,false)
  delta.copy(h.matrixWorld).invert().multiply(piece.matrixWorld)
  return true
 }
 function drop(source){if(owner&&owner.userData.source===source)release()}
 function tick(time,frame,space,station){
  const dt=Math.max(0,Math.min(.045,(time-previous)/1000));previous=time
  atStation=station===2
  for(const h of hands)h.visible=false
  for(const src of frame.session.inputSources){
   if(!src.gripSpace)continue
   const pose=frame.getPose(src.gripSpace,space)
   if(!pose)continue
   const h=hands[src.handedness==='left'?0:1]
   h.visible=true;h.userData.source=src
   local.fromArray(pose.transform.matrix).premultiply(rig.matrixWorld)
   local.decompose(h.position,h.quaternion,h.scale);h.updateMatrixWorld(true)
  }
  if(!atStation){if(owner||fall||wait)reset();return}
  if(owner&&!owner.visible){
   lost+=dt
   if(lost<.18)return
   release()
  }else lost=0
  if(owner){
   local.multiplyMatrices(inv,owner.matrixWorld).multiply(delta)
   local.decompose(piece.position,piece.quaternion,scale)
   extents();piece.position.y=Math.max(piece.position.y,surface()+size.y)
   target=destination();guide.visible=!!target
   if(target)guide.position.set(target[0],target[1]+.004,target[2])
  }
  extents()
  const top=surface(),p=piece.position
  if(fall){
   speed+=9.81*dt;p.y-=speed*dt
   if(p.y<=top+size.y){
    p.y=top+size.y;fall=false
    if(!top||!destination())wait=1.6
   }
  }else if(wait>0){wait-=dt;if(wait<=0)reset()}
  shade.visible=true;shade.position.set(p.x,top+.0015,p.z)
  shade.material.opacity=.28/(1+Math.max(0,p.y-top-size.y)*7)
  moving.emissive.set(owner?0x66400b:hands.some(near)?0x14505a:0)
 }
 return {tick,grab,drop,reset,piece,hands,root,get held(){return !!owner}}
}
