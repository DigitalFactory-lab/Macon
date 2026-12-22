// Débit du bois : chaque pièce de bois reçoit sa propre découpe dans une image calculée en volume
// (sources/bois). Dessus, chants et bouts sortent du même tronc : les cernes se suivent d'une face à l'autre.
import * as T from './three.js'

// Découpes en pixels : [x, y, largeur, hauteur], le fil dans la largeur. creux : hauteurs du relief, en mètres.
// P planche, B planche de palette, R patin, M montant (large, étroit), S rondin déroulé, E bout, D porte, H manche ;
// c : chant, b : bout.
export const plans={
 chantier:{
  taille:[2048,2048],
  creux:[-0.0024,0.0005],
  P:[[4,4,1880,270],[4,354,1880,270],[4,704,1880,270]],
  Pc:[[4,282,1880,64],[4,632,1880,64],[4,982,1880,64]],
  Pb:[[1892,604,64,270],[1964,604,64,270]],
  B:[[4,1054,1200,165],[4,1273,1200,165],[4,1492,1200,165]],
  Bc:[[4,1227,1200,38],[4,1446,1200,38],[4,1665,1200,38]],
  S:[[4,1711,1200,285]],
  R:[[1212,1054,820,172],[1212,1234,820,172]],
  E:[[1892,4,148,142],[1892,154,148,142],[1892,304,148,142],[1892,454,148,142]],
  M:[[1212,1414,820,105],[1212,1527,820,59]],
  D:[[1212,1594,828,432]],
  H:[[1892,882,148,130]]
 },
 // L latte du banc, T plateau d'examen.
 local:{
  taille:[1536,1440],
  creux:[-0.003,0.002],
  L:[[4,4,1450,132],[4,194,1450,132],[4,384,1450,132]],
  Lc:[[4,144,1450,42],[4,334,1450,42],[4,524,1450,42]],
  Lb:[[1447,574,42,132],[1447,714,42,132],[1447,854,42,132]],
  T:[[4,574,1320,746]],
  Tc:[[4,1328,1320,107]],
  Tb:[[1332,574,107,746]]
 }
}

export async function images(dossier,anisotropie=4){
 const loader=new T.TextureLoader(),version='?v=1'
 const [couleur,hauteur]=await Promise.all(['bois','bois-h'].map(n=>loader.loadAsync(dossier+n+'.webp'+version)))
 couleur.colorSpace=T.SRGBColorSpace;couleur.anisotropy=anisotropie
 hauteur.format=T.RedFormat;hauteur.anisotropy=2
 const [bas,haut]=plans[dossier.replace('/','')].creux
 return {couleur,hauteur,relief:haut-bas}
}

// Position dans une découpe, de 0 à 1 dans les deux sens, vers les coordonnées de l'image.
export function dansImage(plan,nom,i,a,b){
 const liste=plan[nom],[x,y,w,h]=liste[i%liste.length],[L,H]=plan.taille
 return [(x+a*w)/L,1-(y+b*h)/H]
}

// Relief lu dans l'image des hauteurs : la pente d'un point à l'autre de l'écran incline la surface.
export const relief=`
vec3 penteBois(sampler2D hauteurs,vec2 u,vec2 ux,vec2 uy,vec3 px,vec3 py,vec3 N,float ampleur,out float creux){
 float h=textureGrad(hauteurs,u,ux,uy).r;
 vec2 d=vec2(textureGrad(hauteurs,u+ux,ux,uy).r,textureGrad(hauteurs,u+uy,ux,uy).r)-h;
 creux=clamp(1.+(h-textureGrad(hauteurs,u,ux*7.,uy*7.).r)*ampleur*650.,.42,1.12);
 vec3 a=cross(py,N),b=cross(N,px);float det=dot(px,a);
 return normalize(abs(det)*N-(det<0.?-1.:1.)*ampleur*(d.x*a+d.y*b)+N*1e-12);
}`

const V=T.Vector3,hasard=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)}
const lire=(p,i)=>new V(p[i*3],p[i*3+1],p[i*3+2])
const vers=(v,x,y,z)=>v.x*x+v.y*y+v.z*z<0?v.negate():v
// Position dans un rectangle, de 0 à 1 le long de chaque côté. Les sommets sont arrondis au millimètre :
// sur une planche de 2,50 m, une simple projection se décalerait de plusieurs centimètres.
function part(r,a,b){
 const aa=a.dot(a),ab=a.dot(b),bb=b.dot(b),x=r.dot(a),y=r.dot(b),d=aa*bb-ab*ab
 return [(x*bb-y*ab)/d,(y*aa-x*ab)/d].map(v=>Math.min(1,Math.max(0,v)))
}

// g : boîtes de 12 triangles et rondins de 120, dans l'ordre de construction, en mètres.
export function debiter(g,plan=plans.chantier){
 const p=g.attributes.position.array,uv=g.attributes.uv.array,n=p.length/3,rangs={}
 const pose=(s,nom,i,a,b)=>uv.set(dansImage(plan,nom,i,a,b),s*2)
 for(let s=0,k=0;s<n;k++){
  const pts=Array.from({length:36},(_,i)=>lire(p,s+i))
  // Les douze premiers triangles d'un rondin forment un disque : tous ses points sont dans le même plan.
  let plan0=new V()
  for(let t=0;t<36;t+=3){const c=new V().crossVectors(pts[t+1].clone().sub(pts[t]),pts[t+2].clone().sub(pts[t]));if(c.lengthSq()>plan0.lengthSq())plan0=c}
  plan0.normalize()
  if(s+360<=n&&pts.every(q=>Math.abs(q.clone().sub(pts[0]).dot(plan0))<.004)){rondin(s,k);teinter(s,360,k);s+=360;continue}
  boite(s,k,pts);teinter(s,36,k);s+=36
 }
 // Deux planches voisines n'ont jamais tout à fait la même teinte.
 function teinter(s,nb,k){
  const c=g.attributes.color,clair=.86+.14*hasard(k*3+1),chaud=(hasard(k*3+2)-.5)*.07
  const t=[Math.min(1,clair*(1+chaud)),clair,Math.min(1,clair*(1-chaud*1.4))]
  for(let i=s;i<s+nb;i++)for(let d=0;d<3;d++)c.array[i*3+d]*=t[d]
 }
 function boite(s,k,pts){
  // Chaque face : un coin, puis ses deux côtés.
  const f=Array.from({length:6},(_,j)=>{
   // Le coin est le sommet dont l'angle est le plus proche de 90°.
   const q=pts.slice(j*6,j*6+6),coins=[0,1,2].map(i=>{
    const u=q[(i+1)%3].clone().sub(q[i]),v=q[(i+2)%3].clone().sub(q[i])
    return {q,o:q[i],u,v,ecart:Math.abs(u.dot(v))/(u.length()*v.length()+1e-9)}
   })
   return coins.sort((a,b)=>a.ecart-b.ecart)[0]
  })
  let fil=new V()
  for(const {u,v} of f)for(const e of [u,v])if(e.length()>fil.length()+1e-4)fil=e.clone()
  const long=fil.length();vers(fil.normalize(),1,.01,.001)
  const travers=[]
  for(const {u,v} of f)for(const e of [u,v])if(Math.abs(e.dot(fil))<.5*e.length())travers.push(e.length())
  const large=Math.max(...travers),mince=Math.min(...travers)
  const genre=large>.6?'D':long>1.5?'P':long>.4&&mince<.05&&large>.08?'B':large>.09?'R':'M'
  const i=rangs[genre]=(rangs[genre]??-1)+1,h=hasard(k*5+3)
  for(let j=0;j<6;j++){
   const {q,o,u,v}=f[j],a=Math.abs(u.dot(fil))>.5*u.length()?u:Math.abs(v.dot(fil))>.5*v.length()?v:null
   if(!a){
    // Bout de planche : les cernes.
    const [w,e]=u.length()>=v.length()?[u,v]:[v,u],W=w.length(),E=e.length()
    q.forEach((x,m)=>{
     const [A,B]=part(x.clone().sub(o),w,e)
     if(genre==='P')pose(s+j*6+m,'Pb',i,B,A)
     else{const cw=Math.min(1,W/.12),ce=Math.min(1,E/.115),z=(1-ce)*h;pose(s+j*6+m,'E',i+(j&1),A*cw,z+B*ce)}
    })
    continue
   }
   const b=a===u?v:u,t=b.length(),dir=vers(b.clone().normalize(),.1,1,.3),chant=t<large-.004
   const sensA=a.dot(fil)<0,sensB=b.dot(dir)<0
   // Demi-tours d'une planche à l'autre ; un patin garde sa face terreuse vers le sol.
   const tour=(genre==='P'?i%6>2:h>.5)?1:0,retourne=genre!=='R'&&genre!=='D'&&hasard(k*7+j)>.5?1:0
   let nom=genre+(chant&&(genre==='P'||genre==='B')?'c':''),rang=i,d0=0,d1=1,w0=0,w1=1
   if(genre==='B'){d1=Math.min(1,long/1.18);d0=(1-d1)*h;d1+=d0}
   if(genre==='R'||genre==='M'){rang=i+j;d1=Math.min(1,long/.8);d0=(1-d1)*h;d1+=d0}
   if(genre==='M'||genre==='R'&&t<.08){nom='M';rang=t<.053?1:0}
   q.forEach((x,m)=>{
    let [A,B]=part(x.clone().sub(o),a,b)
    if(sensA)A=1-A
    if(sensB)B=1-B
    if(genre==='D')B=1-B
    A=tour?1-A:A;B=retourne?1-B:B
    pose(s+j*6+m,nom,rang,d0+(d1-d0)*A,w0+(w1-w0)*B)
   })
  }
 }
 // Rondin : un disque, un chanfrein, le tour, un chanfrein et un disque, 24 triangles chacun.
 function rondin(s,k){
  const milieu=(a,b)=>{const c=new V();for(let i=a;i<b;i++)c.add(lire(p,s+i));return c.divideScalar(b-a)}
  const A=milieu(0,72),fil=milieu(288,360).sub(A),long=fil.length();fil.normalize()
  const e=new V(fil.y,-fil.x,0);if(e.length()<.1)e.set(0,fil.z,-fil.y);e.normalize()
  const f=new V().crossVectors(fil,e),manche=long<.3,nom=manche?'H':'S',tours=manche?7/6:13/12
  const portion=manche?1:long/1.2,depart=(1-portion)*hasard(k*3)
  for(let t=0;t<120;t++){
   const q=[0,1,2].map(i=>lire(p,s+t*3+i)),r=q.map(x=>x.clone().sub(A))
   if(t<24||t>=96){r.forEach((x,i)=>pose(s+t*3+i,'E',3,.45+x.dot(e)/.12,.5+x.dot(f)/.115));continue}
   const w=r.map(x=>Math.atan2(x.dot(f),x.dot(e))/(2*Math.PI)+.5)
   if(Math.max(...w)-Math.min(...w)>.5)w.forEach((x,i)=>{if(x<.5)w[i]=x+1})
   r.forEach((x,i)=>pose(s+t*3+i,nom,0,depart+portion*Math.min(1,Math.max(0,x.dot(fil)/long)),w[i]/tours))
  }
 }
}
