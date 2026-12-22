import * as T from './three.js'

// Petits motifs calculés une seule fois à l'ouverture du vestiaire.
// Chaque texture a des niveaux de détail pour éviter le moiré en VR.
function pattern(width,height,pixel) {
  const data=new Uint8Array(width*height*4)
  let seed=1209
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    const gray=Math.min(255,Math.max(0,Math.round(pixel(x,y,seed/4294967296-.5))))
    const i=4*(y*width+x)
    data[i]=data[i+1]=data[i+2]=gray
    data[i+3]=255
  }
  const map=new T.DataTexture(data,width,height)
  map.generateMipmaps=true
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function cabinetMap(){
  return pattern(512,512,(x,row,n)=>{
    const y=row%128,u=x/511,v=y/127
    const edge=Math.min(u*3,3-3*u,v,1-v)
    const occlusion=1-Math.exp(-edge*9)
    if(row<128){
      // Peinture satinée, avec retour de lumière du côté de la porte.
      return 128+73*occlusion+29*u+17*Math.sin(u*6+v*1.6)+10*n
    }
    if(row<256){
      // Bois poncé. Le fil reste parallèle aux longues faces du banc.
      const ring=Math.sin(y*1.58+2*Math.sin(y*.19+x*.017)+.6*Math.cos(x*.033))
      return 219+11*ring-38*Math.max(0,ring)**6+11*Math.sin(.51*y+.8*u)+28*n
    }
    if(row<384){
      const d=Math.hypot(x%8-3.5,(y%32-15.5)/4)
      return 157+36*occlusion+21*n+(d<2.2?33:d<3?-33:0)
    }
    // Tôle perforée du panneau d'examen.
    const d=Math.hypot(x%16-7.5,(y%5-2)*3.25)
    return 125+89*occlusion+18*u+11*n-(d<2.9?130:0)
  })
}

// Rendu soigné du vestiaire, installé par local.js avant la construction :
// soin.local, soin.tenue, soin.corps et soin.pose. Vide, rien ne change.
export const soin={}

let cabinet,cloth
export function finishRoom(mesh,panels){
  if(soin.local?.(mesh,panels))return
  cabinet??=cabinetMap()
  mesh.material=mesh.material.clone()
  mesh.material.map=cabinet
  mesh.material.roughness=.54
  const g=mesh.geometry,p=g.attributes.position
  const uv=new Float32Array(p.count*2)
  // Les six faces des éléments du mobilier sont restées dans l'ordre
  // de construction après la fusion en une géométrie unique.
  for(let i=0;i<p.count;i+=6){
    const panel=panels[Math.floor(i/36)]
    const n=g.attributes.normal
    const horizontal=Math.abs(n.getY(i))>.5
    const side=Math.abs(n.getX(i))>.5
    const a=side?'getZ':'getX', b=horizontal?'getZ':'getY'
    let left=Infinity,low=Infinity,right=-Infinity,high=-Infinity
    for(let j=i;j<i+6;j++){
      left=Math.min(left,p[a](j));right=Math.max(right,p[a](j))
      low=Math.min(low,p[b](j));high=Math.max(high,p[b](j))
    }
    const width=right-left,height=high-low
    const row=panel===3&&(side||horizontal)?0:panel
    for(let j=i;j<i+6;j++){
      const u=(p[a](j)-left)/width,v=(p[b](j)-low)/height
      const strip=row===1?((i/6)%5)*18:0
      uv[2*j]=(5+u*502)/512
      uv[2*j+1]=(row*128+3+strip+(row===1?46:122)*v)/512
      const light=.78+.20*Math.min(1,Math.max(0,p.getY(j)))+.095*(p.getX(j)+2)/4
      const c=g.attributes.color
      c.setXYZ(j,c.getX(j)*light,c.getY(j)*light,c.getZ(j)*light)
    }
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
}

const roughness={casque:.31,lunettes:.34,masque:.57,oreilles:.42,bottes:.56,gants:.74,gilet:.86}
export function finishGear(model,kind,cle){
  if(soin.tenue?.(model,kind,cle))return
  const mesh=model.children[0]
  // La visière transparente et les repères d'usure gardent leur matériau.
  mesh.material=mesh.material.clone()
  mesh.material.roughness=roughness[kind]??.71
  if(kind!=='gilet'&&kind!=='gants')return
  if(!cloth){
    cloth=pattern(64,64,(x,y,n)=>226+13*Math.cos(x*Math.PI/2)*Math.cos(y*Math.PI/2)+23*n)
    cloth.wrapS=cloth.wrapT=T.RepeatWrapping
  }
  mesh.material.map=cloth
  const p=mesh.geometry.attributes.position,uv=new Float32Array(2*p.count)
  for(let i=0;i<p.count;i++){
    uv[2*i]=(p.getX(i)+.51*p.getZ(i))/.042
    uv[2*i+1]=(p.getY(i)+.39*p.getZ(i))/.042
  }
  mesh.geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
}
