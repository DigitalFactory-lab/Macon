import * as T from './three.js'

const speed=7.4, gravity=11.6
function position(out,origin,dir,t){
  out.copy(origin).addScaledVector(dir,speed*t)
  out.y-=gravity*t*t*.5
  return out
}

// Le repère de la manette et celui des yeux sont déjà dans la scène.
// Le contrôle du trajet de la tête complète celui du rayon de la main.
export function trace(ground,head,origin,dir,end){
  const dt=.018/speed
  for(let i=1;i<=560;i++){
    const t=i*dt
    position(end,origin,dir,t)
    if(ground.room(end.x,end.z)<.01||i===560||Math.hypot(end.x-head.x,end.z-head.z)>6){
      const cut=Math.max(dt,t-.055/speed)
      position(end,origin,dir,cut)
      return {valid:false,t:cut,blocked:true}
    }
    const floor=ground.level(end.x,end.z)
    if(end.y<=floor){
      end.y=floor
      return {valid:ground.allows(head,end),t,blocked:false}
    }
  }
}

export function pointer(scene){
  // Tube de diamètre constant en mètres, sans dépendance à la largeur
  // des lignes WebGL. Un seul tampon mis à jour pendant la visée.
  const n=32, sides=6
  const group=new T.Group(), marker=new T.Group()
  group.name='Téléportation'
  group.visible=false
  scene.add(group)
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide,toneMapped:false})
  const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,toneMapped:false})
  const shape=new T.BufferGeometry(), faces=[]
  const points=new T.BufferAttribute(new Float32Array((n+1)*sides*3),3).setUsage(T.DynamicDrawUsage)
  for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides
    faces.push(a,b,a+sides,b,b+sides,a+sides)
  }
  shape.setIndex(faces)
  shape.setAttribute('position',points)
  const curve=new T.Mesh(shape,mat)
  curve.frustumCulled=false
  group.add(curve,marker)
  const ring=new T.Mesh(new T.RingGeometry(.151,.19,48),mat)
  const edge=new T.Mesh(new T.RingGeometry(.19,.198,48),white)
  const dot=new T.Mesh(new T.CircleGeometry(.033,24),white)
  const cross=new T.Group()
  for(const angle of [-Math.PI/4,Math.PI/4]){
    const bar=new T.Mesh(new T.PlaneGeometry(.225,.04),mat)
    bar.rotation.z=angle
    cross.add(bar)
  }
  marker.add(ring,edge,dot,cross)
  const p=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3(),shift=new T.Vector3()
  // finger : bout de l'index dans la scène, s'il est connu.
  function show(origin,dir,end,result,head,finger){
    const {valid,t,blocked}=result
    group.visible=true
    mat.color.setHex(valid?0x00bfa8:0xff4234)
    cross.visible=!valid
    dot.visible=valid
    marker.position.copy(end)
    if(blocked){
      marker.lookAt(head)
      marker.scale.setScalar(Math.min(.68,end.distanceTo(head)*.30))
    }else{
      marker.rotation.set(-Math.PI/2,0,0)
      marker.scale.setScalar(1)
      marker.position.y+=.035
    }
    side.set(-dir.z,0,dir.x)
    if(side.lengthSq()<1e-8)side.set(1,0,0)
    side.normalize()
    // La courbe part du bout des doigts, pas du creux de la main.
    const start=Math.min(.075/speed,t*.5)
    if(finger)shift.subVectors(finger,position(p,origin,dir,start))
    else shift.set(0,0,0)
    for(let i=0;i<=n;i++){
      const time=start+(t-start)*i/n
      position(p,origin,dir,time).addScaledVector(shift,(1-i/n)**2)
      normal.copy(dir).multiplyScalar(speed)
      normal.y-=gravity*time
      normal.cross(side).normalize()
      for(let j=0;j<sides;j++){
        const a=2*Math.PI*j/sides,x=.009*Math.cos(a),y=.009*Math.sin(a)
        points.setXYZ(i*sides+j,p.x+x*side.x+y*normal.x,p.y+y*normal.y,p.z+x*side.z+y*normal.z)
      }
    }
    points.needsUpdate=true
  }
  function dispose(){
    scene.remove(group)
    group.traverse(o=>o.geometry?.dispose())
    mat.dispose()
    white.dispose()
  }
  return {show,hide(){group.visible=false},dispose}
}
