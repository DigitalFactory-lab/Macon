import * as T from './three.js'
import {stops} from './stations.js?v=7'
import {simulation,half,readout} from './physique7.js'

const V=T.Vector3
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
 const sim=simulation(piece,root)
 // Ombre projetée à la verticale de la pièce, découpée aux limites des appuis.
 const shade=new T.Mesh(new T.PlaneGeometry(.39,.19),new T.ShaderMaterial({
  uniforms:{bounds:{value:new T.Vector4()},alpha:{value:.26},held:{value:0}},
  transparent:true,depthWrite:false,
  vertexShader:'varying vec2 point; varying vec2 tex; void main(){point=(modelMatrix*vec4(position,1.)).xz;tex=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 point; varying vec2 tex;uniform vec4 bounds;uniform float alpha;uniform float held;uniform mat4 toBench;void main(){vec2 v=(toBench*vec4(point.x,0.,point.y,1.)).xz; if(any(lessThan(v,bounds.xy))||any(greaterThan(v,bounds.zw)))discard;vec2 d=abs(tex-.5);float feather=smoothstep(.43,.5,max(d.x,d.y));float rim=held*step(.486,max(d.x,d.y));gl_FragColor=mix(vec4(.04,.09,.13,alpha*(1.-feather*.9)),vec4(1.,.72,.28,.84),rim);}'
 }))
 shade.material.uniforms.toBench={value:inv}
 root.add(shade)
 const hands=[controller(scene,0x68e4ed),controller(scene,0xffcb70)]
 const delta=new T.Matrix4(),local=new T.Matrix4(),scale=new V(),v=new V()
 const target=new V(),rotation=new T.Quaternion(),temp=new T.Quaternion()
 let lost=0,owner=null,previous=0,atStation=false
 function shadow(){
  const p=piece.position,clip=shade.material.uniforms.bounds.value
  let top=0
  if(p.y>1&&p.x>-.14&&p.x<.78&&Math.abs(p.z+.51)<.24){
   top=1;clip.set(.025,-.605,.615,-.415)
  }else if(p.y>.836&&p.x>-.74&&p.x<.15&&Math.abs(p.z+.515)<.38){
   top=.836;clip.set(-.56,-.7885,0,-.2415)
  }else clip.set(-8,-8,8,8)
  const long=v.set(1,0,0).applyQuaternion(piece.quaternion)
  shade.position.set(p.x,top+.0018,p.z)
  shade.rotation.set(-Math.PI/2,Math.atan2(-long.z,long.x),0,'YXZ')
  shade.material.uniforms.held.value=owner?1:0
  shade.material.uniforms.alpha.value=(owner ? .47 : .29)/(1+Math.max(0,p.y-top-.095)*3)
 }
 function reset(){
  sim.stop()
  piece.position.set(-.28,.931,-.49);piece.quaternion.identity()
  lost=0;owner=null;moving.emissive.set(0);shadow()
 }
 reset()
 function release(){
  if(!owner)return
  owner=null
  sim.release()
 }
 function near(h){
  if(!h.visible||!atStation)return false
  v.copy(h.position).applyMatrix4(inv).sub(piece.position)
  v.applyQuaternion(temp.copy(piece.quaternion).invert())
  return Math.hypot(Math.max(0,Math.abs(v.x)-half.x),Math.max(0,Math.abs(v.y)-half.y),Math.max(0,Math.abs(v.z)-half.z))<.145
 }
 function grab(source){
  const h=hands.find(a=>a.userData.source===source)
  if(owner||!h||!near(h))return false
  sim.stop();owner=h;lost=0
  piece.updateWorldMatrix(true,false)
  delta.copy(h.matrixWorld).invert().multiply(piece.matrixWorld)
  return true
 }
 function drop(source){if(owner&&owner.userData.source===source)release()}
 function tick(time,frame,space,station){
  const dt=Math.max(0,Math.min(.075,(time-previous)/1000));previous=time
  atStation=station===2
  for(const h of hands)h.visible=false
  for(const src of frame.session.inputSources){
   if(!src.gripSpace)continue
   const pose=frame.getPose(src.gripSpace,space)
   if(!pose)continue
   const h=hands[src.handedness==='left'?0:1]
   if(owner===h&&h.userData.source!==src)release()
   h.visible=true;h.userData.source=src
   local.fromArray(pose.transform.matrix).premultiply(rig.matrixWorld)
   local.decompose(h.position,h.quaternion,h.scale);h.updateMatrixWorld(true)
  }
  if(!atStation&&owner)release()
  if(owner&&!owner.visible){
   lost+=dt
   if(lost<.18)return
   release()
  }else lost=0
  if(owner){
   local.multiplyMatrices(inv,owner.matrixWorld).multiply(delta)
   local.decompose(target,rotation,scale)
   sim.carry(target,rotation)
  }else sim.tick(dt)
  shadow()
  moving.emissive.set(owner?0x573009:hands.some(near)?0x14505a:0)
 }
 return {tick,grab,drop,reset,piece,hands,root,get held(){return !!owner},get busy(){return sim.busy},get result(){return readout(piece)}}
}
