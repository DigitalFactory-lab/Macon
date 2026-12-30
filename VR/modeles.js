// Formes façonnées dans Blender : mannequin, chaussures et équipements (sources/vestiaire/formes).
// Une pièce = un seul maillage à points partagés, avec une matière par couleur.
import * as T from './three.js'
import {geom} from './model.js?v=28'

const pieces=new Map(),formes=new Map()
let teintes=[],ensembles={}
export const prets=geom('local/modeles.dat?v=31').then(lire)
export const existe=cle=>pieces.has(cle)||cle in ensembles

function lire(raw){
 const taille=new DataView(raw,0,4).getUint32(0,true),tete=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,taille)))
 let o=4+taille
 const bloc=n=>{const b=new Uint8Array(raw,o,n);o+=n;return b}
 const mots=(n,cumul=true)=>{
  const bas=bloc(n),haut=bloc(n),s=new Uint16Array(n);let v=0
  for(let i=0;i<n;i++){const d=bas[i]+256*haut[i];s[i]=v=cumul?v+d&65535:d}
  return s
 }
 teintes=tete.couleurs;ensembles=tete.ensembles
 for(const p of tete.pieces)pieces.set(p.nom,{...p,q:[mots(p.n),mots(p.n),mots(p.n)],o:[mots(p.n),mots(p.n)],c:bloc(p.n),i:mots(p.t*3,false)})
}
// Un ensemble réunit des pièces : [pièce, 1 ou -1 pour son reflet, angle, x, z]. Une paire n'est rangée qu'une fois.
export function forme(cle){
 if(formes.has(cle))return formes.get(cle)
 const lot=(ensembles[cle]||[[cle,1,0,0,0]]).map(([nom,...pose])=>({...pieces.get(nom),pose}))
 const points=lot.reduce((a,p)=>a+p.n,0),faces=lot.reduce((a,p)=>a+p.t,0)
 const pos=new Float32Array(3*points),nor=new Float32Array(3*points),col=new Float32Array(3*points),idx=points>65535?new Uint32Array(3*faces):new Uint16Array(3*faces)
 const rvb=teintes.map(([h])=>new T.Color(parseInt(h,16)))
 let v0=0,t0=0
 for(const {n,t,lo,pas,q,o,c,i,pose:[sens,degres,dx,dz]} of lot){
  const a=degres*Math.PI/180,s=Math.sin(a),r=Math.cos(a)
  for(let j=0;j<n;j++){
   const d=3*(v0+j),x=sens*(lo[0]+q[0][j]*pas),z=lo[2]+q[2][j]*pas
   pos[d]=x*r+z*s+dx;pos[d+1]=lo[1]+q[1][j]*pas;pos[d+2]=z*r-x*s+dz
   let u=o[0][j]/1023*2-1,v=o[1][j]/1023*2-1;const w=1-Math.abs(u)-Math.abs(v)
   if(w<0){const e=u;u=(1-Math.abs(v))*(e<0?-1:1);v=(1-Math.abs(e))*(v<0?-1:1)}
   const l=Math.hypot(u,v,w);u*=sens/l
   nor[d]=u*r+w/l*s;nor[d+1]=v/l;nor[d+2]=w/l*r-u*s
   const f=rvb[c[j]];col[d]=f.r;col[d+1]=f.g;col[d+2]=f.b
  }
  let haut=0
  for(let j=0;j<3*t;j+=3)for(let e=0;e<3;e++){const v=haut-i[j+e];if(v===haut)haut++;idx[t0+j+(sens<0?2-e:e)]=v+v0}
  v0+=n;t0+=3*t
 }
 const g=new T.BufferGeometry()
 for(const [nom,arr] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(nom,new T.BufferAttribute(arr,3))
 g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingBox();g.computeBoundingSphere()
 g.userData.fibres=Object.fromEntries(teintes.map(([h,f])=>[parseInt(h,16),f]))
 formes.set(cle,g)
 return g
}
