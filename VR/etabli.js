import * as T from './three.js'
import {concrete,blockFinish,timber} from './matieres.js?v=15'
import {debiter} from './planches.js?v=25'

// Une géométrie par matériau. Les coordonnées sont locales à la pièce,
// afin de garder la même échelle en rotation, sur le banc et en main.
function batch(parent,material,boxes,kind) {
  const pos=[],normal=[],color=[],uv=[]
  const scale={bloc:1.025,joint:1.225,bois:1.7}[kind]||1
  for(const [x,y,z,w,h,d,shade=1,web,skin] of boxes){
    const box=new T.BoxGeometry(w,h,d)
    const {position:p,normal:n}=box.attributes
    for(const i of box.index.array){
      const X=x+p.getX(i),Y=y+p.getY(i),Z=z+p.getZ(i)
      const nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i)
      pos.push(X,Y,Z)
      normal.push(nx,ny,nz)
      uv.push((nx?-Z:X)/scale,(ny?-Z:Y)/scale)
      // Les parois intérieures des deux alvéoles reçoivent moins de jour.
      const recess=(web!==undefined && nx && nx*web<=0) || (skin!==undefined && nz*skin<0)
      const value=shade*(recess?(p.getY(i)>0?.58:.19):1)
      color.push(value,value,value)
    }
    box.dispose()
  }
  const geo=new T.BufferGeometry()
  for(const [name,data] of Object.entries({position:pos,normal,color,uv})){
    geo.setAttribute(name,new T.Float32BufferAttribute(data,name==='uv'?2:3))
  }
  if(kind==='bloc'){
    concrete(geo)
    blockFinish(material)
  }
  if(kind==='bois') material.bumpMap?debiter(geo):timber(geo)
  const mesh=new T.Mesh(geo,material)
  mesh.receiveShadow=true
  parent.add(mesh)
  return mesh
}

function block(x,y,z,tone=1){
  return [
    ...[-.079,.079].map(d=>[x,y,z+d,.39,.19,.032,tone,undefined,d]),
    ...[-.18,0,.18].map(w=>[x+w,y,z,.03,.19,.126,tone,w])
  ]
}

export function bench(scene,root){
  function surface(kind,color){
    const modele=scene.getObjectByName(kind)?.material,map=modele?.map||null,planches=modele?.userData.planches
    // Avec le rendu soigné, le bois a son relief, en mètres, et la clarté des planches du chantier.
    const relief=planches?{bumpMap:planches.hauteur,bumpScale:planches.relief,color:new T.Color(1.5,1.47,1.45)}:{}
    return new T.MeshStandardMaterial({map,color,vertexColors:true,roughness:.92,...relief})
  }
  const wood=[],bricks=[],mortar=[],rails=[]
  for(const x of [-.47,-.09])for(const z of [-.71,-.32])wood.push([x,.387,z,.072,.774,.072,.78])
  for(const z of [-.71,-.32])wood.push([-.28,.738,z,.56,.104,.06])
  for(let i=0;i<6;i++)wood.push([-.28,.813,-.745+i*.092,.56,.046,.087,1-.085*(i%3)])
  for(const z of [-.72,-.31])rails.push([-.28,.77,z,.564,.03,.064])
  for(let row=0;row<5;row++){
    const side=row%2?1:-1,y=.105+.2*row
    mortar.push([.32,y-.1,-.51,.59,.01,.19],[.32-side*.1,y,-.51,.01,.19,.188])
    bricks.push(...block(.32+side*.1,y,-.51,.84+.04*row),
                [.32-side*.2,y,-.51,.19,.19,.19,.99-.05*(row%3)])
  }
  batch(root,surface('bois',0xf3ebdf),wood,'bois')
  batch(root,surface('metal',0x328295),rails,'metal')
  batch(root,surface('joint',0xc6c3b9),mortar,'joint')
  const stone=surface('bloc',0xfffefa)
  batch(root,stone,bricks,'bloc')
  return batch(root,stone.clone(),block(0,0,0),'bloc')
}
