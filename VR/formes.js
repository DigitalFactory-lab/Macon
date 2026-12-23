import * as T from './three.js'
// Un seul maillage par équipement. Les formes sont calculées en mètres.
const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.71,side:T.DoubleSide})
export const maille=geo=>new T.Mesh(geo,material)
export function group(parent,x=0,y=0,z=0){
 const o=new T.Group();o.position.set(x,y,z);parent?.add(o);return o
}
function part(parent,color,geometry,x,y,z){
 const o=new T.Mesh(geometry,material)
 o.userData.tint=color;o.position.set(x,y,z);parent.add(o);return o
}
export function box(parent,color,x,y,z,w,h,d){
 return part(parent,color,new T.BoxGeometry(w,h,d),x,y,z)
}
export function oval(parent,color,x,y,z,a,b,c){
 return part(parent,color,new T.SphereGeometry(1,14,10).scale(a,b,c),x,y,z)
}
export function line(parent,color,p,q,r=.005){
 const a=new T.Vector3(...p),b=new T.Vector3(...q),v=b.clone().sub(a)
 const c=a.lerp(b,.5),o=part(parent,color,new T.CylinderGeometry(r,r,v.length(),8),c.x,c.y,c.z)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 return o
}
// Profil elliptique de la semelle au sommet.
export function profile(parent,color,rings,n=20){
 const pos=[],faces=[]
 rings.forEach(([y,w,d,x=0,z=0],j)=>{
  for(let i=0;i<n;i++){
   const a=2*Math.PI*i/n
   pos.push(x+w*Math.sin(a),y,z+d*Math.cos(a))
   if(j){
    const l=(j-1)*n+i,r=(j-1)*n+(i+1)%n
    faces.push(l,r,l+n,r,r+n,l+n)
   }
  }
 })
 const top=(rings.length-1)*n
 for(let i=1;i<n-1;i++)faces.push(0,i+1,i,top,top+i,top+i+1)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(faces);g.computeVertexNormals()
 return part(parent,color,g,0,0,0)
}
export function bake(root){
 root.updateWorldMatrix(true,true)
 const pos=[],norm=[],col=[],inverse=root.matrixWorld.clone().invert()
 root.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld))
  const c=new T.Color(o.userData.tint)
  pos.push(...g.attributes.position.array);norm.push(...g.attributes.normal.array)
  for(let j=0;j<g.attributes.position.count;j++)col.push(c.r,c.g,c.b)
  g.dispose();o.geometry.dispose()
 })
 root.clear()
 const geo=new T.BufferGeometry()
 for(const [name,arr] of [['position',pos],['normal',norm],['color',col]])geo.setAttribute(name,new T.Float32BufferAttribute(arr,3))
 geo.computeBoundingBox();geo.computeBoundingSphere()
 root.add(new T.Mesh(geo,material))
 return root
}
export function panel(parent,c,w,h,x,y,z){
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}))
 parent.add(m);m.position.set(x,y,z)
 return m
}
export function plaque(parent,text,w,h,x,y,z,fg='#ffffff',bg='#293d4d',width=980){
 const c=document.createElement('canvas')
 c.width=width;c.height=Math.round(width*h/w)
 const ctx=c.getContext('2d')
 ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)
 ctx.fillStyle=fg;ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.font='600 '+Math.round(c.height*.54)+'px Poppins,sans-serif'
 ctx.fillText(text,c.width/2,c.height*.52,c.width*.94)
 return panel(parent,c,w,h,x,y,z)
}
let shadow
export function shade(parent,x,y,z,w,h,opacity=.55){
 if(!shadow){
  const c=document.createElement('canvas');c.width=c.height=64
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,1,32,32,32)
  g.addColorStop(0,'#000');g.addColorStop(1,'#0000')
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);shadow=new T.CanvasTexture(c)
 }
 const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:shadow,transparent:true,opacity,depthWrite:false}))
 m.position.set(x,y,z);m.rotation.x=-Math.PI/2;parent.add(m);return m
}
