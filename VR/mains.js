// Des mains à la place des manettes : translucides, elles se referment avec la gâchette et la poignée.
// La gauche porte une montre, que sortie.js transforme en menu quand on la regarde.
// Modèle : main d'homme tirée du corps libre de MakeHuman (CC0, voir mains/LICENCE.md), préparée par sources/mains.
import * as T from './three.js'
import {geom} from './model.js?v=19'

let lecture=null
const modele=()=>lecture??=geom('mains/mains.dat?v=2').then(lire)
// Chargées avec la page, les mains sont là dès l'entrée en VR.
if(globalThis.navigator?.xr)modele().catch(()=>{lecture=null})
function lire(raw){
 const taille=new DataView(raw,0,4).getUint32(0,true),tete=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,taille)))
 const {n,t,echelle,normale}=tete,b=new Uint8Array(raw,4+taille);let o=0
 // Octets rangés par canal, pour une meilleure compression.
 const court=(i,k)=>(b[o+(2*k)*n+i]|b[o+(2*k+1)*n+i]<<8)<<16>>16
 const P=[0,1,2].map(()=>new Float32Array(n*3))
 for(let i=0;i<n;i++)for(let k=0;k<9;k++)P[k/3|0][i*3+k%3]=court(i,k)/32767*echelle
 o+=18*n
 const Q=[0,1,2].map(()=>new Int8Array(n*4))
 for(let i=0;i<n;i++)for(let k=0;k<9;k++)Q[k/3|0][i*4+k%3]=b[o+k*n+i]<<24>>24
 o+=9*n
 const part=new Uint8Array(n*4),occ=new Uint8Array(n*4),uv=new Uint16Array(n*2)
 for(let i=0;i<n;i++){for(let k=0;k<4;k++)part[i*4+k]=b[o+k*n+i];for(let k=0;k<3;k++)occ[i*4+k]=b[o+(4+k)*n+i]}
 o+=7*n
 for(let i=0;i<n;i++)for(let k=0;k<2;k++)uv[i*2+k]=b[o+2*k*n+i]|b[o+(2*k+1)*n+i]<<8
 o+=4*n
 const faces=new Uint16Array(t*3)
 for(let i=0;i<t;i++)for(let k=0;k<3;k++)faces[i*3+k]=b[o+(2*k)*t+i]|b[o+(2*k+1)*t+i]<<8
 const g=new T.BufferGeometry(),pose=(nom,a,k,norm)=>g.setAttribute(nom,new T.BufferAttribute(a,k,norm))
 pose('position',P[0],3);pose('courbe1',P[1],3);pose('courbe2',P[2],3)
 pose('normal',Q[0],4,true);pose('normale1',Q[1],4,true);pose('normale2',Q[2],4,true)
 pose('part',part,4,true);pose('occ',occ,4,true);pose('uv',uv,2,true);g.setIndex(new T.BufferAttribute(faces,1))
 g.computeBoundingSphere()
 return {geometry:g,normale,index:tete.index,montre:tete.montre}
}
// Jointures, tendons, veines, plis et ongles : hauteur, creux et ongles dans les trois couleurs d'une petite image.
// En son absence, la peau reste lisse.
const relief={value:new T.DataTexture(new Uint8Array([70,0,0,255]),1,1)}
relief.value.needsUpdate=true
if(typeof Image!=='undefined')new T.TextureLoader().load('mains/relief.webp?v=1',t=>{t.anisotropy=4;relief.value=t})

// Chaque sommet suit sa courbe de fermeture : index, autres doigts et pouce ont chacun leur réglage.
const vertex=`
attribute vec3 courbe1,courbe2,normale1,normale2,occ;attribute vec4 part;
uniform vec3 ferme;varying vec3 vNor,vPos;varying vec2 vPeau;varying float vOcc,vBras;
void main(){
 float t=dot(part.xyz,ferme);
 vec4 w=modelMatrix*vec4(position+t*(courbe1+t*courbe2),1.);
 vPos=w.xyz;vNor=mat3(modelMatrix)*(normal+t*(normale1+t*normale2));vBras=part.w;vPeau=uv;
 vOcc=t<.5?mix(occ.x,occ.y,t*2.):mix(occ.y,occ.z,t*2.-1.);
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const fragment=`
uniform sampler2D relief;uniform vec3 clair,bord;uniform float presence;
varying vec3 vNor,vPos;varying vec2 vPeau;varying float vOcc,vBras;
void main(){
 float fin=1.-smoothstep(.42,.97,vBras);
 vec3 n=normalize(vNor),V=normalize(cameraPosition-vPos),m=texture2D(relief,vPeau).rgb;
 // Relief de la peau : la pente se lit dans l'image, sans autre géométrie.
 vec3 sx=dFdx(vPos),sy=dFdy(vPos),r1=cross(sy,n),r2=cross(n,sx);float d=dot(sx,r1);
 float hx=texture2D(relief,vPeau+dFdx(vPeau)).r-m.r,hy=texture2D(relief,vPeau+dFdy(vPeau)).r-m.r;
 vec3 N=normalize(abs(d)*n-sign(d)*.006*(hx*r1+hy*r2));
 float nv=clamp(dot(mix(n,N,.5),V),0.,1.),r=pow(1.-nv,1.7);
 float jour=.74+.26*N.y,creux=mix(.5,1.,vOcc)*(1.-.5*m.g);
 float eclat=pow(max(dot(N,normalize(V+vec3(.25,1.,.35))),0.),mix(38.,110.,m.b))*(1.+.8*m.b);
 vec3 c=mix(clair*jour*(1.+.07*m.b),bord,min(1.,r*1.05))*creux+eclat*.5;
 float a=mix(.78,.98,r)+(1.-vOcc)*.25+m.g*.2+eclat*.3;
 gl_FragColor=vec4(c,clamp(a,0.,1.)*fin*presence);
 #include <colorspace_fragment>
}`

// Bout de l'index de chaque main dans la scène : les traits de visée en partent, jusqu'au point réellement visé.
// Les mains sont un peu plus écartées que les manettes, le trait rattrape la différence.
const doigts={left:null,right:null}
export const boutDoigt=cote=>doigts[cote]||null
const X=new T.Vector3(1,0,0),PENTE=18*Math.PI/180
export function mains(scene){
 const poses={},grip=new T.Matrix4(),q=new T.Quaternion(),e=new T.Vector3(),d=new T.Vector3()
 let pret=null,fini=false,echec=false,avant=0,debut=null
 function creer(cote){
  const racine=new T.Group(),paume=new T.Group(),ferme={value:new T.Vector3()},presence={value:0}
  racine.name='Main '+(cote==='left'?'gauche':'droite');racine.visible=false;racine.add(paume)
  const uniforms={ferme,presence,relief,clair:{value:new T.Color(0xeef0ff)},bord:{value:new T.Color(0x5b60a8)}}
  const options={vertexShader:vertex,fragmentShader:fragment,uniforms,transparent:true,side:T.FrontSide}
  // Première passe : la profondeur seule. On ne voit pas les doigts de derrière à travers ceux de devant.
  const fond=new T.Mesh(pret.geometry,new T.ShaderMaterial({...options,colorWrite:false}))
  const peau=new T.Mesh(pret.geometry,new T.ShaderMaterial({...options,depthWrite:false}))
  fond.renderOrder=9000;peau.renderOrder=9001
  for(const m of[fond,peau]){m.frustumCulled=false;if(cote==='right')m.scale.x=-1;paume.add(m)}
  const bracelet=cote==='left'?montre(pret.montre):null
  if(bracelet)paume.add(bracelet)
  scene.add(racine)
  return {cote,racine,paume,bracelet,ferme:ferme.value,presence,vue:false,index:new T.Vector3()}
 }
 modele().then(m=>{
  if(fini)return
  pret=m;for(const c of['left','right'])poses[c]=creer(c)
 }).catch(err=>{echec=true;console.warn('Mains indisponibles',err)})

 function tick(time,frame,space,tenu=false){
  debut??=time
  if(!pret)return
  const dt=Math.min(.05,Math.max(0,(time-avant)/1000));avant=time
  for(const m of Object.values(poses))m.vue=false
  for(const src of frame.session.inputSources){
   const m=poses[src.handedness]
   if(!m||m.vue||!src.gripSpace||src.hand)continue
   const pose=frame.getPose(src.gripSpace,space),vise=src.targetRaySpace&&frame.getPose(src.targetRaySpace,space)
   if(!pose)continue
   m.vue=true
   grip.fromArray(pose.transform.matrix).decompose(m.racine.position,m.racine.quaternion,e)
   // La poignée est inclinée par rapport au rayon, et chaque marque a son angle : les doigts suivent le rayon.
   if(vise){
    d.set(0,0,-1).applyQuaternion(q.copy(vise.transform.orientation)).applyQuaternion(q.copy(m.racine.quaternion).invert())
    m.paume.quaternion.setFromAxisAngle(X,Math.max(0,Math.min(1.3,Math.atan2(-d.z,-d.y)-PENTE)))
   }
   const b=src.gamepad?.buttons||[],force=i=>Math.max(b[i]?.value||0,b[i]?.pressed?1:0),g=force(0),p=force(1),max=tenu?.5:1
   const vers=[Math.max(g,p*.92),Math.max(p,g*.8),Math.max(g,p)*.9],k=1-Math.exp(-dt*22)
   m.ferme.x+=(vers[0]*max-m.ferme.x)*k;m.ferme.y+=(vers[1]*max-m.ferme.y)*k;m.ferme.z+=(vers[2]*max-m.ferme.z)*k
  }
  for(const m of Object.values(poses)){
   doigts[m.cote]=m.vue?m.index:null
   m.presence.value=Math.max(0,Math.min(1,m.presence.value+(m.vue?dt*5:-dt*8)))
   m.racine.visible=m.vue
   if(m.vue){
    m.racine.updateMatrixWorld(true)
    // Bout de l'index, pour toucher les boutons du menu.
    const t=m.ferme.x*2,[a,b,c]=pret.index,i=t<1?[a,b,t]:[b,c,t-1]
    m.index.fromArray(i[0]).lerp(d.fromArray(i[1]),i[2]);if(m.cote==='right')m.index.x*=-1
    m.index.applyMatrix4(m.paume.matrixWorld)
   }else m.presence.value=0
  }
 }
 function hide(){for(const m of Object.values(poses)){m.vue=false;m.racine.visible=false;doigts[m.cote]=null}}
 // garder : retirer les mains de la scène sans rien libérer, pour que leur programme serve à l'entrée suivante.
 function dispose(garder=false){
  fini=true;hide()
  for(const m of Object.values(poses)){
   scene.remove(m.racine)
   if(garder)continue
   m.racine.traverse(o=>{if(!o.isMesh)return;if(o.geometry!==pret.geometry)o.geometry.dispose();o.material.map?.dispose();o.material.dispose()})
  }
 }
 return {tick,hide,dispose,get pretes(){return !!pret},
  // Montre dans la scène : centre du cadran, direction où il regarde et direction des doigts.
  montre({cadran,face,doigts}){
   const m=poses.left
   if(!m?.vue)return false
   const monde=m.bracelet.matrixWorld
   cadran.fromArray(m.bracelet.userData.cadran).applyMatrix4(monde);face.set(-1,0,0).transformDirection(monde);doigts.set(0,-1,0).transformDirection(monde)
   return true
  },
  // Faut-il encore patienter avant de sortir le menu de secours ? Oui pendant le chargement, les
  // premières secondes et une courte perte de suivi ; non si le modèle des mains est introuvable.
  attendue(time,absente){return !echec&&(!pret||time-debut<4000||time-absente<1800)},
  doigt(cote){const m=poses[cote];return m?.vue?m.index:null}
 }
}

// Montre au poignet gauche. Repère : Y le long du bras, −X du côté du cadran.
// tour : contour du poignet tous les 15°, en millimètres. Le bracelet le suit au plus près.
function bracelet(tour,jeu){
 const geo=new T.CylinderGeometry(1,1,.020,72,1,true),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const a=Math.atan2(p.getZ(i),p.getX(i)),k=(a/(Math.PI/12)+24)%24,n=Math.floor(k)%24,f=k-Math.floor(k),r=(tour[n]*(1-f)+tour[(n+1)%24]*f+jeu)/1000
  p.setX(i,r*Math.cos(a));p.setZ(i,r*Math.sin(a))
 }
 return geo
}
function montre({centre,bras,paume,tour}){
 const g=new T.Group(),mat=new T.MeshBasicMaterial({vertexColors:true}),creux=new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide})
 const y=new T.Vector3(...bras),x=new T.Vector3(...paume),dos=tour[12]/1000
 g.position.set(...centre);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,x.clone().cross(y)))
 g.userData.cadran=[-dos-.0101,0,0]
 // Teintes dégradées une fois pour toutes : la montre ne demande aucun calcul de lumière.
 function piece(geo,hex,f,m,x=0){
  const c=new T.Color(hex),p=geo.attributes.position,a=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i++){const v=f(p.getX(i),p.getY(i),p.getZ(i));a.set([c.r*v,c.g*v,c.b*v],i*3)}
  geo.setAttribute('color',new T.BufferAttribute(a,3))
  const mesh=new T.Mesh(geo,m);mesh.position.x=x;g.add(mesh);return mesh
 }
 piece(bracelet(tour,1.7),0x2f3a48,x=>1.25-26*x,mat)
 piece(bracelet(tour,1.3),0x2f3a48,()=>.5,creux)
 piece(new T.CylinderGeometry(.0206,.0222,.0080,48),0xe9ebf5,(x,y)=>y>0?1:.62,mat,-dos-.0060).rotation.z=Math.PI/2
 const toile=document.createElement('canvas');toile.width=toile.height=128
 const ctx=toile.getContext('2d')
 ctx.fillStyle='#8c4292';ctx.fillRect(0,0,128,128)
 ctx.strokeStyle='#fff';ctx.lineWidth=10;ctx.lineCap='round';ctx.beginPath()
 // Avant-bras levé devant soi, les trois barres sont à l'horizontale.
 for(const x of[44,64,84]){ctx.moveTo(x,40);ctx.lineTo(x,88)}
 ctx.stroke()
 const map=new T.CanvasTexture(toile);map.colorSpace=T.SRGBColorSpace
 const face=new T.Mesh(new T.CircleGeometry(.0180,48),new T.MeshBasicMaterial({map,toneMapped:false}))
 face.position.fromArray(g.userData.cadran);face.rotation.y=-Math.PI/2;g.add(face)
 return g
}
