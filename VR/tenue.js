import * as T from './three.js'
import {finishGear,soin} from './finitions.js?v=18'
import {protection,grid,path} from './protections.js?v=29'
import {group,bake,box,line,profile,maille} from './formes.js?v=29'
import {forme,existe} from './modeles.js?v=31'

const sides=[-1,1],pi=Math.PI
const navy=0x20344a,dark=0x142230,rubber=0x293138,edge=0x405363,steel=0x8c9aa0,orange=0xf38810
const samples=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))

// Coussinet en simili gonflé de mousse. Fendu, le simili s'écarte et la mousse ressort.
function coussinet(cup,fendu){
 const b0=-1.02,ouvre=a=>{
  if(!fendu)return 0
  let d=a+pi/2;d=Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))/.64
  return d>=1?0:(.50+.07*Math.sin(23*a)+.05*Math.sin(41*a+1))*Math.sqrt(1-d*d)
 }
 const anneau=(a,b,r)=>[(.055+.014*r*Math.cos(b))*Math.cos(a),-.016+.016*r*Math.sin(b),(.04+.014*r*Math.cos(b))*Math.sin(a)]
 // Les points se resserrent près de la fente pour en suivre le contour.
 const tour=u=>fendu?2*pi*u-.72*Math.sin(2*(2*pi*u-pi/2))*.5:2*pi*u
 grid(cup,rubber,fendu?84:48,fendu?26:16,(u,v)=>{
  const a=tour(u),g0=ouvre(a),b=b0+g0+v*(2*pi-2*g0),bord=Math.min(v,1-v)*(2*pi-2*g0)
  const plis=fendu?.018*Math.sin(29*a)*Math.exp(-bord/.7)*Math.min(1,g0*3):0
  return anneau(a,b,1+(g0?.17*Math.exp(-bord/.20)*Math.min(1,g0*2.6):0)+plis)
 },true)
 if(!fendu)return
 grid(cup,0xe3c7a2,44,12,(u,v)=>{
  const a=-pi/2+(u-.5)*1.34,g0=ouvre(a),b=b0+(v-.5)*(2*g0+.55),c=1-(2*v-1)**2
  return anneau(a,b,.86+.20*c*Math.min(1,g0*2.2)+.022*Math.sin(37*a+5*b)*Math.sin(19*b+3*a)+.014*Math.sin(71*a-23*b))
 })
}
function ears(g,defect,model,worn){
 const headband=model==='arceau'
 for(const i of sides){
  const base=group(g,i*.117,0,-.009)
  // Au rayon, les coques sont devant : il faut retourner la paire pour voir les coussinets.
  if(!worn&&!headband)base.rotation.y=-i*.72
  const cup=group(base)
  cup.rotation.z=-i*pi/2
  // Coque rigide, mousse interne et bourrelet annulaire du coussinet.
  profile(cup,navy,[[-.009,.067,.051],[.001,.069,.053],[.006,.068,.052]],30)
  profile(cup,orange,[[.003,.067,.051],[.013,.067,.052],[.026,.061,.047],[.035,.051,.039],[.039,.044,.034]],30)
  profile(cup,0xeb6212,[[.01,.0678,.053],[.014,.0676,.053]],30)
  profile(cup,dark,[[.039,.042,.032],[.041,.039,.03]],24)
  for(const x of [-.016,0,.016])box(cup,edge,x,.041,0,.006,.003,.035)
  profile(cup,edge,[[-.014,.048,.033],[-.011,.052,.04]],24)
  coussinet(cup,i===defect)
  for(const j of sides){
   const z=.052*j
   box(base,navy,i*.015,.005,z,.017,.025,.01)
   line(base,steel,[i*.015,.005,z],[i*.015,.005,z*1.14],.005)
   path(base,steel,[[i*.015,.005,z*1.14],[i*.025,.045,z*1.10],[i*.027,.072,j*.028],[i*.012,.094,j*.012]],.003)
  }
  box(base,dark,i*.014,.094,0,.029,.03,.046)
  box(base,edge,i*.028,.094,0,.005,.022,.038)
  if(!headband){
   box(base,navy,0,.111,-.006,.025,.017,.043)
   box(base,steel,0,.12,-.006,.012,.008,.026)
  }
 }
 if(headband){
  for(const z of [-.014,.014]){
   path(g,dark,samples(18,t=>[.131*Math.cos(t*pi),.087+.114*Math.sin(t*pi),z]),.006)
  }
  grid(g,navy,18,4,(u,v)=>[.135*Math.cos(u*pi),.087+.119*Math.sin(u*pi),.037*(v-.5)])
  grid(g,edge,16,6,(u,v)=>[.121*Math.cos(u*pi),.087+.104*Math.sin(u*pi),.035*(v-.5)])
 }
}

const cache=new Map()
export function gear(item,worn=false){
 const {kind,model,defect}=item,nom=kind+'/'+model
 const port=worn&&(kind==='oreilles'||existe(nom+'/porte'))
 const key=[kind,model,defect||0,port].join('/'),cle=port&&existe(nom+'/porte')?nom+'/porte':defect?nom+'/'+defect:nom
 if(!cache.has(key)){
  if(existe(cle)){
   const g=group()
   g.add(maille(forme(cle)))
   cache.set(key,g)
  }else if(kind==='oreilles'){
   const g=group()
   ears(g,defect,model,worn)
   cache.set(key,bake(g))
  }else cache.set(key,protection(item))
  finishGear(cache.get(key),kind,key)
 }
 const copie=cache.get(key).clone()
 soin.pose?.(copie)
 return copie
}
// La tête du mannequin est un peu tournée : position de la nuque, puis angles en degrés.
const nuque=[-.002,1.642,-.005],port=new T.Euler(...[-.96,-5.95,.63].map(a=>a*Math.PI/180))
// Place de chaque équipement, mesurée depuis la nuque pour ce qui se porte sur la tête.
export const fitting={casque:[0,.120,.008],lunettes:[0,.036,.006],masque:[0,-.047,.020],oreilles:[0,.012,.005]}
export function porter(modele,{kind}){
 if(kind==='gilet')modele.position.set(0,1.225,0)
 else if(fitting[kind]){
  modele.rotation.copy(port)
  modele.position.set(...fitting[kind]).applyEuler(port).add(new T.Vector3(...nuque))
 }
}
// Un corps d'homme en tenue de travail. Les mains, les baskets et les poches de poitrine
// s'effacent quand un équipement les recouvre.
export function mannequin(){
 const g=group()
 g.add(maille(forme('mannequin/tenue')))
 for(const nom of ['gants','bottes','gilet','sous-gilet']){
  const part=group(g)
  part.name=nom
  part.add(maille(forme('mannequin/'+nom)))
 }
 return g
}
