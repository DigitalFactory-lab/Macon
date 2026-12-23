// Lumière et matières fines du chantier. Le réglage ?qualite=normale s’en passe.
// Le soleil, le ciel et leurs rebonds sont calculés dans Blender (sources/chantier).
// Grandes faces : carte de lumière. Petits objets : lumière par sommet.
import * as T from './three.js'
import {geom} from './model.js?v=27'
import {concrete} from './matieres.js?v=15'
import {images,debiter,relief as pente} from './planches.js?v=25'

const dossier='chantier/',version='?v=2'
const SOLEIL='vec3(.5753,.6786,-.4573)',DIRECT='vec3(1.62,1.43,1.22)'
// f0 : reflet de face. rasant : part du reflet en vue rasante. flou : niveau de
// détail du décor reflété. eclat, dur : tache du soleil. metal : reflet teinté.
const aspect={
 peinture:{f0:.055,rasant:.55,flou:2.6,eclat:.9,dur:70,metal:0},
 metallic:{f0:.05,rasant:.45,flou:3.2,eclat:.6,dur:40,metal:0},
 metal:{f0:.42,rasant:.35,flou:3.4,eclat:1.1,dur:34,metal:1},
 mat:{f0:.04,rasant:.30,flou:3.6,eclat:.35,dur:28,metal:0},
 dalle:{f0:.016,rasant:.30,flou:4.2,eclat:.10,dur:12,metal:0},
 bois:{f0:.03,rasant:.22,flou:4.6,eclat:.20,dur:11,metal:0}
}

// Ce qui se construit pendant une mission fait de l'ombre sur le chantier déjà éclairé : on retire la part
// du soleil là où sa ligne traverse une de ces boîtes. zone : [x min, x max, z min, z max] où cela peut arriver.
export const ombres={boites:8,bas:{value:Array.from({length:8},()=>new T.Vector3(1e3,1e3,1e3))},haut:{value:Array.from({length:8},()=>new T.Vector3(1e3,1e3,1e3))},zone:{value:new T.Vector4(1,0,1,0)},
 poser(liste,zone){
  for(let i=0;i<this.boites;i++){const b=liste[i];if(b){this.bas.value[i].set(b[0],b[1],b[2]);this.haut.value[i].set(b[3],b[4],b[5])}else{this.bas.value[i].setScalar(1e3);this.haut.value[i].setScalar(1e3)}}
  this.zone.value.set(...(liste.length?zone:[1,0,1,0]))
 }}
const OMBRE=`
uniform vec3 neufBas[8],neufHaut[8];uniform vec4 neufZone;
float ombreNeuve(vec3 p){
 if(p.x<neufZone.x||p.x>neufZone.y||p.z<neufZone.z||p.z>neufZone.w)return 0.;
 float o=0.;
 for(int i=0;i<8;i++){
  vec3 a=(neufBas[i]-p)/${SOLEIL},b=(neufHaut[i]-p)/${SOLEIL},u=min(a,b),v=max(a,b);
  float entre=max(max(u.x,u.y),max(u.z,.004)),sort=min(v.x,min(v.y,v.z));
  o=max(o,clamp((sort-entre)*30.,0.,1.));
 }
 return o;
}
`

// construit : la page monte quelque chose pendant la mission, voir ombres.
export async function chantier(asset,{construit=false}={}){
 const loader=new T.TextureLoader()
 async function image(name,repeat=true,anisotropy=1){
  const t=await loader.loadAsync(dossier+name+'.webp'+version)
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping
  t.anisotropy=anisotropy;return t
 }
 const [lightMap,reflet,data,bloc,sol,gravier,grain,planches]=await Promise.all([image('lumiere-'+asset,false),image('reflet',true),geom(dossier+'lumiere-'+asset+'.dat'+version),
  image('bloc',true,2),image('terre',true,4),image('gravier',true,4),image('grain',true,2),images(dossier)])
 lightMap.channel=1;reflet.wrapT=T.ClampToEdgeWrapping
 // Reliefs calculés : couleur au soleil, et clarté à l'ombre dans l'alpha.
 const relief={bloc,sol}
 // Octets rangés par canal. genre : 0 retiré, 1 carte, 2 lumière par sommet.
 const ajouts=[]
 return decode(new Uint8Array(data))

 function decode(raw){
  const total=new DataView(raw.buffer,raw.byteOffset,4).getUint32(0,true),genre=raw.slice(4,4+total)
  const rang=new Uint32Array(total);let a=0,b=0
  for(let i=0;i<total;i++)rang[i]=genre[i]===1?a++:genre[i]===2?b++:0
  const U=raw.subarray(4+total,4+total+a*12),L=raw.subarray(4+total+a*12,4+total+a*12+b*12),N=raw.subarray(4+total+a*12+b*12,4+total+a*12+b*18)
  function attributs(g,start){
   const n=g.attributes.position.count/3,flat=g.attributes.normal.array
   const uv1=new Uint16Array(n*6),lum=new Uint8Array(n*12),nor=new Int8Array(n*12)
   for(let i=0;i<n;i++){
    const t=start+i,k=genre[t],r=rang[t]
    if(k===1){
     for(let j=0;j<6;j++)uv1[i*6+j]=U[(j*2)*a+r]+256*U[(j*2+1)*a+r]
     for(let j=0;j<3;j++)for(let d=0;d<3;d++)nor[i*12+j*4+d]=Math.round(flat[i*9+j*3+d]*127)
    }else{
     // Coin noir et transparent de la carte : seule compte la lumière du sommet.
     for(let j=0;j<3;j++){uv1[i*6+j*2]=32768;uv1[i*6+j*2+1]=65400}
     if(k===2)for(let j=0;j<3;j++){
      for(let d=0;d<4;d++)lum[i*12+j*4+d]=L[(j*4+d)*b+r]
      let x=(N[(j*2)*b+r]<<24>>24)/127,y=(N[(j*2+1)*b+r]<<24>>24)/127
      const z=1-Math.abs(x)-Math.abs(y)
      if(z<0){const p=x;x=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(p))*(y>=0?1:-1)}
      const l=127/Math.hypot(x,y,z)
      nor[i*12+j*4]=Math.round(x*l);nor[i*12+j*4+1]=Math.round(y*l);nor[i*12+j*4+2]=Math.round(z*l)
     }
    }
   }
   g.setAttribute('uv1',new T.BufferAttribute(uv1,2,true));g.setAttribute('lum',new T.BufferAttribute(lum,4,true));g.setAttribute('normal',new T.BufferAttribute(nor,4,true))
  }
  // L'accès des livraisons et la chaussée quittent le groupe des joints pour leur
  // propre matière : du concassé, terreux sous les roues, et de l'enrobé.
  function extraire(g,start,name,map,tuile,teintes){
   const {position,color,uv1,lum,normal}=g.attributes,ids=[]
   for(let i=0;i<position.count/3;i++){
    const c=color.array[i*9]*65536+color.array[i*9+1]*256+color.array[i*9+2]
    if(teintes[c]&&genre[start+i]===1&&Math.abs(normal.array[i*12+1])>90){ids.push([i,c]);genre[start+i]=0}
   }
   const h=new T.BufferGeometry(),n=ids.length,uv=new Float32Array(n*6),rgb=new Uint8Array(n*9)
   for(const [key,a] of Object.entries({position,uv1,lum,normal})){
    const w=a.itemSize*3,to=new a.array.constructor(n*w)
    ids.forEach(([i],j)=>to.set(a.array.subarray(i*w,i*w+w),j*w));h.setAttribute(key,new T.BufferAttribute(to,a.itemSize,a.normalized))
   }
   ids.forEach(([i,c],j)=>{for(let k=0;k<3;k++){
    uv[j*6+k*2]=position.array[i*9+k*3]/tuile;uv[j*6+k*2+1]=-position.array[i*9+k*3+2]/tuile
    rgb.set(teintes[c],j*9+k*3)
   }})
   h.setAttribute('uv',new T.BufferAttribute(uv,2));h.setAttribute('color',new T.BufferAttribute(rgb,3,true))
   const mesh=new T.Mesh(h,matiere(name,map,true));mesh.name=name;ajouts.push(mesh)
  }
  // Joints montants des angles et du retour de cloison : la maquette les avait oubliés, on voyait un trait noir.
  // Chaque joint reprend la lumière du bloc voisin.
  function angles(g){
   const {position:{array:p},uv1:{array:u},lum:{array:l}}=g.attributes,h={position:[],normal:[],uv:[],color:[],uv1:[],lum:[]}
   const X=[.3515,10.6485],Z=[-8.6485,-.3515]
   for(const [a,plan,sens,places] of [[2,-8.84,-1,X],[2,-.16,1,X],[0,10.84,1,Z],[0,.16,-1,Z],[2,-4.698,-1,[6.448]],[0,3.7,1,Z],[0,3.55,-1,Z]])for(const c of places){
    const w=2-a,pres=[]
    const plat=i=>Math.abs(p[i*3+a]-plan)<.007,retire=t=>u[t*2]===32768&&u[t*2+1]===65400&&!l[t*4]&&!l[t*4+1]
    for(let t=0;t<p.length/3;t+=3)if(plat(t)&&plat(t+1)&&plat(t+2)&&!retire(t))for(let i=t;i<t+3;i++)if(Math.abs(p[i*3+w]-c)<.02)pres.push(i)
    for(let r=0;r<12;r++){
     const rang=pres.filter(i=>p[i*3+1]>r*.2-.01&&p[i*3+1]<r*.2+.21)
     // Un joint demande un bloc de chaque côté, sur toute la hauteur du rang.
     const la=(cote,y)=>rang.some(i=>(p[i*3+w]-c)*cote>0&&Math.abs(p[i*3+1]-y)<.03)
     if(![-1,1].every(q=>la(q,r*.2)&&la(q,r*.2+.2)))continue
     const [bas,haut]=[r*.2,r*.2+.2].map(y=>rang.reduce((a,b)=>Math.abs(p[b*3+1]-y)<Math.abs(p[a*3+1]-y)?b:a))
     for(const [d,k] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
      const v=[0,r*.2+(k?.2:0),0],n=[0,0,0,0],i=k?haut:bas
      v[a]=plan-sens*.001;v[w]=c+d*.004;n[a]=sens*127
      h.position.push(...v);h.normal.push(...n);h.uv.push(v[w]*.82,v[1]*.82);h.color.push(106,103,95);h.lum.push(...l.subarray(i*4,i*4+4))
      // Un peu à l'intérieur de la face : au bord exact, la carte peut être vide.
      const t=i-i%3;for(const e of[0,1])h.uv1.push(u[i*2+e]*.8+(u[t*2+e]+u[t*2+2+e]+u[t*2+4+e])*.2/3)
     }
    }
   }
   const m=new T.BufferGeometry()
   for(const [nom,type,taille,norme] of [['position',Float32Array,3],['normal',Int8Array,4,true],['uv',Float32Array,2],['color',Uint8Array,3,true],['uv1',Uint16Array,2,true],['lum',Uint8Array,4,true]])m.setAttribute(nom,new T.BufferAttribute(new type(h[nom]),taille,!!norme))
   return m
  }
  // Blocs et mortier arrivent chacun à leur tour : le second complète les angles.
  const coins={}
  function completer(){
   if(!coins.g||!coins.map)return
   const m=new T.Mesh(coins.g,matiere('joint',coins.map));m.name='Joints des angles';ajouts.push(m)
  }
  // Les deux nappes de terre se rejoignent en z = -9 sans se toucher partout : un petit rebord ferme la fente.
  function ourlet(g,m){
   const p=g.attributes.position.array,cotes=[],h=new T.BufferGeometry()
   for(let i=0;i<p.length/3;i+=3)for(let k=0;k<3;k++){
    const a=i+k,b=i+(k+1)%3
    if(Math.abs(p[a*3+2]+9)<.002&&Math.abs(p[b*3+2]+9)<.002)cotes.push([a,b])
   }
   for(const [key,at] of Object.entries(g.attributes)){
    const w=at.itemSize,to=new at.array.constructor(cotes.length*12*w)
    cotes.forEach(([a,b],j)=>[a,b,b,a,b,a,b,a,a,b,a,b].forEach((v,k)=>to.set(at.array.subarray(v*w,v*w+w),(j*12+k)*w)))
    // Points du bas : 5 cm sous le bord.
    if(key==='position')for(let j=0;j<cotes.length;j++)for(const k of [2,4,5,8,10,11])to[(j*12+k)*3+1]-=.05
    h.setAttribute(key,new T.BufferAttribute(to,w,at.normalized))
   }
   const mesh=new T.Mesh(h,m);mesh.name='Rebord du sol';ajouts.push(mesh)
  }
  return {count:total,ajouts,ombres:construit?ombres:null,
   // Mêmes matières pour ce qui se construit pendant la mission, avec sa propre carte de lumière.
   neuf(name,carte,map){const m=matiere(name,name==='bloc'?bloc:name==='bois'?planches.couleur:map,name==='bloc');m.lightMap=carte;if(name==='bois')m.userData.planches=planches;return m},
   garde:(first,n)=>genre.subarray(first,first+n).map(v=>v?1:0),material(name,g,start,map){
   attributs(g,start)
   if(name==='joint'){
    extraire(g,start,'Accès livraisons',gravier,1.2,{[0xe0e6ed]:[226,222,214],[0x7f786b]:[142,122,98]})
    extraire(g,start,'Chaussée',bloc,1.7,{[0x2f3236]:[80,80,84]})
    // Le mortier est en retrait de quelques millimètres : il reçoit un peu moins de jour.
    const c=g.attributes.color.array;for(let i=0;i<c.length;i++)c[i]=Math.round(c[i]*.76)
    coins.map=map;completer()
   }
   // Traces de pneus : la même terre, tassée et un peu plus sombre.
   if(name==='mat')extraire(g,start,'Empreintes',sol,2.4,{[0x1b1c1c]:[158,152,144]})
   if(name==='sol')terre(g)
   if(name==='bois'){
    debiter(g)
    const m=matiere(name,planches.couleur);m.userData.planches=planches;return m
   }
   if(name==='bloc'){coins.g=angles(g);completer();concrete(g);varier(g)}
   const m=matiere(name,relief[name]||(name==='mat'?null:map),!!relief[name])
   if(name==='sol')ourlet(g,m)
   return m
  }}
 }
 function matiere(name,map,double){
  const m=new T.MeshBasicMaterial({map,lightMap,vertexColors:true,side:T.DoubleSide}),a=aspect[name],bloc=name==='bloc',lisse=name==='dalle',bois=name==='bois'
  // Béton et bois ne renvoient qu'une lueur de ciel : inutile d'y lire le décor.
  const simple=lisse||bois
  m.customProgramCacheKey=()=>'chantier-'+(bloc?'bloc':a?'reflet'+(a.metal?'-metal':lisse?'-grain':bois?'-bois':''):double?'relief':'simple')+(construit?'-ombres':'')
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{reflet:{value:reflet},grain:{value:grain},aspect:{value:a?new T.Vector4(a.f0,a.rasant,a.flou,a.eclat):new T.Vector4()},dur:{value:a?.dur||1}},bois?{hauteurs:{value:planches.hauteur}}:null,construit?{neufBas:ombres.bas,neufHaut:ombres.haut,neufZone:ombres.zone}:null)
   shader.vertexShader=`attribute vec4 lum;varying vec4 vLum;varying vec3 vPos;varying vec3 vNor;${bloc?'attribute vec4 edge;varying vec4 vEdge;':''}\n`+
    shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     vLum=vec4(lum.rgb*lum.rgb*2.25,lum.a);vPos=position;vNor=normal;${bloc?'vEdge=edge;':''}`)
   let f=shader.fragmentShader
   f=f.replace('reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;',`
    vec3 jour=lightMapTexel.rgb*2.25+vLum.rgb;
    float soleil=lightMapTexel.a+vLum.a;
    ${construit?`float couvert=ombreNeuve(vPos);jour=max(jour-${DIRECT}*soleil*couvert,jour*.16);soleil*=1.-couvert;`:''}
    ${lisse?'diffuseColor.rgb*=2.*texture2D(grain,(abs(vNor.y)>.5?vPos.xz:vec2(vPos.x+vPos.z,vPos.y))/.9).r;':''}
    vec3 direct=${DIRECT}*soleil,ajout=vec3(0.);
    ${double?`
    // Au soleil, la couleur est prise telle quelle. À l'ombre, elle retrouve la clarté sans micro-ombres.
    vec3 plein=min(direct*1.58,jour);
    float clarte=clarteOmbre*clarteOmbre*.7/max(dot(couleurSoleil,vec3(.2126,.7152,.0722)),.01);
    reflectedLight.indirectDiffuse+=plein+(jour-plein)*clarte;`:bois?`
    // Fil, traits de scie, fentes et arêtes : le relief accroche le soleil, ses creux reçoivent moins de ciel.
    vec3 V=normalize(cameraPosition-vPos),G=normalize(vNor);G*=dot(G,V)<0.?-1.:1.;
    float creux;vec3 N=penteBois(hauteurs,vMapUv,dFdx(vMapUv),dFdy(vMapUv),dFdx(vPos),dFdy(vPos),G,${planches.relief.toFixed(5)},creux);
    vec3 franc=min(direct,jour);
    reflectedLight.indirectDiffuse+=franc*clamp((.10+max(dot(N,${SOLEIL}),0.))/(.10+max(dot(G,${SOLEIL}),0.)),0.,1.9)+(jour-franc)*creux*(1.+.5*(N.y-G.y));`:'reflectedLight.indirectDiffuse+=jour;'}
    ${bloc?`
    // Arête du bloc : ombre dans le joint, chant légèrement écorné et plus clair.
    vec2 face=min(vEdge.xy,vEdge.zw);
    float grain=clamp((diffuseColor.g-.30)*4.,-.8,.7),bord=min(face.x,face.y),pas=max(fwidth(bord),.0005),pres=1.-smoothstep(.003,.014,pas);
    float d=bord+grain*.0033*pres,contact=mix(.50,1.,smoothstep(-pas*.4,.006+pas*.42,d));
    float chant=1.-smoothstep(.0008,.0045,min(vEdge.w,vEdge.z+.0015)+grain*.002);
    float arete=contact+chant*.40*pres;
    diffuseColor.rgb*=arete;`:''}
    ${a?`
    ${bois?'':'vec3 V=normalize(cameraPosition-vPos),N=normalize(vNor);N*=sign(dot(N,V)+1e-5);'}
    float nv=max(dot(N,V),.02),fresnel=aspect.x+aspect.y*pow(1.-nv,5.);
    vec3 R=reflect(-V,N);
    ${simple?'vec3 decor=mix(vec3(.50,.55,.55),vec3(.26,.42,.66),clamp(R.y*1.6,0.,1.));':'vec3 decor=textureLod(reflet,vec2(atan(R.z,R.x)*.15915494+.5,asin(clamp(R.y,-1.,1.))*.31830989+.5),aspect.z).rgb;'}
    vec3 ambiance=max(jour-direct,vec3(0.));
    float ouvert=min(1.,dot(ambiance,vec3(.62)));
    float tache=pow(max(dot(N,normalize(V+${SOLEIL})),0.),dur)*clamp(soleil/max(dot(N,${SOLEIL}),.1),0.,1.);
    vec3 brillance=decor*fresnel*ouvert+${DIRECT}*tache*aspect.w*(.25+fresnel);
    ${a.metal?'brillance*=mix(vec3(1.),diffuseColor.rgb*1.7,.45);reflectedLight.indirectDiffuse*=.80;':''}
    ajout+=brillance;`:''}
   `)
   f=f.replace('vec3 outgoingLight = reflectedLight.indirectDiffuse;','vec3 outgoingLight = reflectedLight.indirectDiffuse + ajout;')
   if(double)f=f.replace('#include <map_fragment>','vec4 lu=texture2D(map,vMapUv);vec3 couleurSoleil=lu.rgb;float clarteOmbre=lu.a;diffuseColor.rgb*=lu.rgb;')
   shader.fragmentShader='uniform sampler2D reflet,grain;uniform vec4 aspect;uniform float dur;varying vec4 vLum;varying vec3 vPos;varying vec3 vNor;'+(bloc?'varying vec4 vEdge;':'')+(bois?'uniform sampler2D hauteurs;'+pente:'')+(construit?OMBRE:'')+'\n'+f
  }
  return m
 }
}
// Bruit lissé, entre 0 et 1.
function hasard(i,j){const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)}
function nuage(x,y){
 const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b)
 return (hasard(i,j)*(1-u)+hasard(i+1,j)*u)*(1-v)+(hasard(i,j+1)*(1-u)+hasard(i+1,j+1)*u)*v
}
// Grandes nuances de la terre, de l'ocre sec au brun humide, sans motif répété.
function terre(g){
 const p=g.attributes.position.array,c=g.attributes.color.array
 for(let i=0;i<p.length;i+=3){
  const x=p[i],y=p[i+1],z=p[i+2]
  const large=nuage(x*.42+3,z*.42)*.55+nuage(x*1.15,z*1.15+7)*.30+nuage(x*3.1+11,z*3.1)*.15
  const sec=Math.max(0,Math.min(1,(large-.5)*1.9+.5+(y+.112)*2.2)),rouge=nuage(x*.7+19,z*.7+5)-.5
  const teinte=[.80+.46*sec+.10*rouge,.78+.46*sec,.76+.43*sec-.12*rouge]
  for(let k=0;k<3;k++)c[i+k]=Math.min(255,Math.round(c[i+k]*teinte[k]))
 }
}
// Aucun bloc n'a tout à fait le gris de son voisin.
function varier(g){
 const p=g.attributes.position.array,c=g.attributes.color.array
 for(let i=0;i<p.length;i+=18){
  const h=hasard(Math.round(p[i]*50)+Math.round(p[i+1]*50)*7,Math.round(p[i+2]*50)),t=hasard(Math.round(p[i+2]*50)*3,Math.round(p[i+1]*50)+Math.round(p[i]*50)*5)
  const clair=.84+.26*h
  for(let k=0;k<18;k++)c[i+k]=Math.min(255,Math.round(c[i+k]*.96*clair*(1+(t-.5)*[.05,.01,-.06][k%3])))
 }
}
