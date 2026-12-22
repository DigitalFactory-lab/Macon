// Voisinage détaillé : maisons, pelouses et haies. Non chargé avec le
// réglage ?qualite=normale. Géométrie, textures et ombres sont calculées
// hors ligne (sources/voisinage). Rien n'est accessible ni saisissable ici.
import * as T from './three.js'
import {geom,bordReparti} from './model.js?v=24'

const dossier='voisins/',version='?v=1'
const charge=fetch(dossier+'voisinage.json'+version).then(r=>r.json())

// Retire de la maquette les triangles remplacés. Les attributs restent alignés.
export async function alleger(geometry,first,asset){
 const plages=(await charge).retrait[asset]
 const count=geometry.attributes.position.count/3
 const garde=new Uint8Array(count).fill(1)
 for(const [a,n] of plages)garde.fill(0,Math.max(0,a-first),Math.min(count,Math.max(0,a+n-first)))
 trier(geometry,garde)
}
export function trier(geometry,garde){
 const count=garde.length
 const reste=garde.reduce((a,b)=>a+b,0)
 if(reste===count)return
 for(const [name,attribute] of Object.entries(geometry.attributes)){
  const w=attribute.itemSize*3,from=attribute.array,to=new from.constructor(reste*w)
  let j=0
  for(let i=0;i<count;i++)if(garde[i])to.set(from.subarray(i*w,i*w+w),w*j++)
  geometry.setAttribute(name,new T.BufferAttribute(to,attribute.itemSize,attribute.normalized))
 }
 geometry.boundingSphere=null
}

const brume=`
 #ifdef USE_FOG
  gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth));
 #endif`

// Un carreau n'est ni une image ni un miroir : on y voit la pièce, les
// rideaux et le ciel d'en face. La pièce est retrouvée par l'intersection du
// regard avec une boîte ; elle garde sa profondeur quand on se déplace.
function vitrage(maps){
 return new T.ShaderMaterial({fog:true,side:T.DoubleSide,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),pieces:{value:maps.pieces},rideaux:{value:maps.habillages},reflet:{value:maps.reflet}},
  vertexShader:`
   attribute vec2 lieu; attribute vec2 face; attribute vec4 piece; attribute vec4 baie;
   varying vec3 vP; varying vec2 vLieu; flat varying vec2 vFace; flat varying vec4 vPiece; flat varying vec4 vBaie;
   #include <fog_pars_vertex>
   void main(){
    vP=position; vLieu=lieu; vFace=face; vPiece=piece; vBaie=baie;
    vec4 mvPosition=modelViewMatrix*vec4(position,1.);
    gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   uniform sampler2D pieces,rideaux,reflet;
   varying vec3 vP; varying vec2 vLieu; flat varying vec2 vFace; flat varying vec4 vPiece; flat varying vec4 vBaie;
   #include <common>
   #include <fog_pars_fragment>
   const vec3 salle=vec3(3.4,2.5,3.6);
   vec4 case8(sampler2D t,float n,vec2 q,float lod){
    q=clamp(q,.012,.988); n=floor(n+.5);
    return textureLod(t,vec2((mod(n,4.)+q.x)*.25,1.-(floor(n*.25)+1.-q.y)*.5),lod);
   }
   void main(){
    vec3 n=normalize(vec3(vFace.x,0.,vFace.y)), droite=vec3(n.z,0.,-n.x);
    vec3 regard=normalize(vP-cameraPosition);
    float entre=max(.04,-dot(regard,n));
    vec2 pente=vec2(dot(regard,droite),regard.y)/entre;
    vec2 taille=vBaie.xy*2.55;
    // Taille d'un pixel sur la vitre, en mètres : elle choisit la finesse des textures.
    float pas=sqrt(length(dFdx(vLieu))*length(dFdy(vLieu)));
    float jour=vBaie.w*2.25, numero=vPiece.x*255., rideau=vPiece.y*255.;
    vec3 dedans;
    bool depoli=numero>8.5;
    if(depoli)dedans=vec3(.17,.19,.19)*(.8+.35*vLieu.y)*(.45+.55*min(jour,1.4));
    else{
     // Point d'entrée dans la pièce, allège à 85 cm.
     vec2 o=vec2(vLieu.x+(vPiece.z*2.-1.),vLieu.y+.85-salle.y*.5);
     vec2 mur=(sign(pente)*salle.xy*.5-o)/(pente+sign(pente)*1e-4);
     float z=clamp(min(min(mur.x,mur.y),salle.z),0.,salle.z);
     vec2 p=(o+pente*z)*salle.z/(salle.z+z);
     dedans=case8(pieces,numero,p/salle.xy+.5,clamp(log2(pas*75.),0.,4.)).rgb;
     dedans=dedans*dedans*.5+dedans*.42;
     dedans*=vPiece.w*1.5*(.65+.35*min(jour,1.4));
     if(rideau<7.5){
      vec2 q=(vLieu+pente*.10)/taille+vec2(.5,0.);
      vec4 v=case8(rideaux,rideau,q,clamp(log2(pas*256./taille.x),0.,4.));
      dedans=mix(dedans,v.rgb*(.42+.55*jour),v.a*step(0.,q.y)*step(q.y,1.));
     }
    }
    // Verre légèrement bombé, chaque vantail à sa façon : le reflet ondule.
    float grain=fract(sin(dot(vFace,vec2(37.1,91.7))+numero*7.3+rideau*3.1+vPiece.z*19.+vBaie.z*255.*5.7)*4375.5);
    vec2 bombe=vec2((vLieu.x+.4*(grain-.5))*.030+(grain-.5)*.020,(vLieu.y-.6)*.022+(fract(grain*17.)-.5)*.018);
    vec3 r=reflect(regard,normalize(n+droite*bombe.x+vec3(0.,bombe.y,0.)));
    // Le décor d'en face est à une trentaine de mètres : corriger la parallaxe.
    vec3 c=vP-vec3(5.5,2.,8.);
    float b=dot(c,r); vec3 e=normalize(c+r*(-b+sqrt(max(0.,b*b-dot(c,c)+1156.))));
    vec2 uv=vec2(atan(e.z,e.x)*.15915494+.5,asin(clamp(e.y,-1.,1.))*.31830989+.5);
    float px=length(fwidth(e))*163.;
    vec3 ciel=textureLod(reflet,uv,depoli?5.:clamp(log2(max(px,1.)),0.,6.)+.3).rgb;
    float f=.115+.885*pow(1.-entre,5.);
    vec3 col=dedans*vec3(.80,.86,.83)*(1.-f)+ciel*f*1.15;
    gl_FragColor=vec4(col,1.);
    ${brume}
    #include <colorspace_fragment>
   }`})
}

// Pelouse : brins calculés dans Blender. L'image des ombres porte celles des
// maisons, des haies et des arbres, et les grandes nuances de l'herbe.
function pelouse(maps){
 return new T.ShaderMaterial({fog:true,
  uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),herbe:{value:maps.gazon},ombres:{value:maps['lumiere-sol']}},
  vertexShader:`
   varying vec3 vP;
   #include <fog_pars_vertex>
   void main(){
    vec4 monde=modelMatrix*vec4(position,1.); vP=monde.xyz;
    vec4 mvPosition=viewMatrix*monde; gl_Position=projectionMatrix*mvPosition;
    #include <fog_vertex>
   }`,
  fragmentShader:`
   uniform sampler2D herbe,ombres; varying vec3 vP;
   #include <common>
   #include <fog_pars_fragment>
   void main(){
    vec2 p=vP.xz;
    vec3 brins=texture2D(herbe,p/1.5).rgb;
    vec3 moyen=vec3(.042,.066,.017);
    vec3 regard=normalize(vP-cameraPosition);
    float rase=pow(1.-min(1.,abs(regard.y)),3.);
    vec3 lum=texture2D(ombres,vec2((p.x+40.)/90.,(47.-p.y)/90.)).rgb*2.25/1.55;
    vec3 col=mix(brins,moyen,.35*rase)*mix(vec3(2.3),vec3(2.7,2.45,2.2),rase)*lum;
    gl_FragColor=vec4(col,1.);
    ${brume}
    #include <colorspace_fragment>
   }`})
}

export async function voisinage(scene,renderer){
 const loader=new T.TextureLoader()
 async function image(name,{repeat=true,color=true,flip=true,anisotropy=4}={}){
  const t=await loader.loadAsync(dossier+name+'.webp'+version)
  t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.flipY=flip
  t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping
  t.anisotropy=Math.min(anisotropy,renderer.capabilities.getMaxAnisotropy());return t
 }
 const [meta,buffer,...images]=await Promise.all([charge,geom(dossier+'voisinage.dat'+version),
  image('brique-rouge'),image('brique-blanche'),image('tuiles'),image('garnitures',{repeat:false,anisotropy:2}),image('lumiere-murs',{repeat:false,color:false,anisotropy:1}),
  image('haie-soleil',{anisotropy:2}),image('haie-ombre',{anisotropy:2}),image('lisiere',{anisotropy:1}),image('feuilles',{anisotropy:2}),image('gazon'),image('lumiere-sol',{repeat:false,color:false,anisotropy:1}),
  image('pieces',{repeat:false,anisotropy:1}),image('habillages',{repeat:false,anisotropy:2}),image('reflet',{anisotropy:1})])
 const [rouge,blanche,tuiles,garnitures,murs,haieSoleil,haieOmbre,lisiere,feuilles,gazon,sol,pieces,habillages,reflet]=images
 haieSoleil.wrapT=haieOmbre.wrapT=lisiere.wrapT=feuilles.wrapT=reflet.wrapT=T.ClampToEdgeWrapping
 let offset=0
 const lire=(type,n)=>{const a=new type(buffer,offset,n);offset+=a.byteLength;return a}
 // Positions au double millimètre, quadrilatères indexés.
 function corps(n){
  const g=new T.BufferGeometry(),p=lire(Int16Array,n*12),pos=new Float32Array(n*12),index=new (n*4>65535?Uint32Array:Uint16Array)(n*6)
  for(let i=0;i<p.length;i++)pos[i]=p[i]*.002
  for(let i=0;i<n;i++)index.set([4*i,4*i+1,4*i+2,4*i,4*i+2,4*i+3],6*i)
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setIndex(new T.BufferAttribute(index,1));return g
 }
 function teinte(g,n){
  const c=lire(Uint8Array,n*16),rgb=new Float32Array(n*12)
  for(let i=0;i<n*4;i++)for(let k=0;k<3;k++)rgb[i*3+k]=c[i*4+k]*1.5/255
  g.setAttribute('color',new T.BufferAttribute(rgb,3))
 }
 const poser=(g,material,name)=>{const m=new T.Mesh(g,material);m.name='Voisinage '+name;m.matrixAutoUpdate=false;scene.add(m);return m}
 for(const [name,map] of [['rouge',rouge],['blanche',blanche],['tuiles',tuiles],['garnitures',garnitures]]){
  const [n,scale]=meta.quads[name],g=corps(n),uv=lire(Uint16Array,n*8),uv1=lire(Uint16Array,n*8),f=new Float32Array(n*8)
  for(let i=0;i<f.length;i++)f[i]=uv[i]*scale/65535
  g.setAttribute('uv',new T.BufferAttribute(f,2));g.setAttribute('uv1',new T.BufferAttribute(uv1,2,true));teinte(g,n)
  murs.channel=1
  poser(g,new T.MeshBasicMaterial({map,lightMap:murs,lightMapIntensity:Math.PI*2.25,vertexColors:true,side:T.DoubleSide}),name)
 }
 {
  const [n]=meta.quads.vitres,g=corps(n)
  const lieu=lire(Int16Array,n*8),metres=new Float32Array(n*8);for(let i=0;i<metres.length;i++)metres[i]=lieu[i]*.001
  g.setAttribute('lieu',new T.BufferAttribute(metres,2));g.setAttribute('face',new T.BufferAttribute(lire(Int16Array,n*8),2,true))
  g.setAttribute('piece',new T.BufferAttribute(lire(Uint8Array,n*16),4,true));g.setAttribute('baie',new T.BufferAttribute(lire(Uint8Array,n*16),4,true))
  poser(g,vitrage({pieces,habillages,reflet}),'vitres')
 }
 // Feuillages découpés : le bord reste net de près et dense de loin.
 function decoupe(material){
  Object.assign(material,bordReparti)
  material.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <alphatest_fragment>',`
    vec2 px=vMapUv*vec2(textureSize(map,0));
    float mip=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));
    diffuseColor.a*=1.+mip*.3;
    diffuseColor.a=clamp((diffuseColor.a-.5)/max(fwidth(diffuseColor.a),.0001)+.5,0.,1.);
    if(diffuseColor.a<.02)discard;`)
  }
  return material
 }
 for(const [name,map] of [['haies-soleil',haieSoleil],['haies-ombre',haieOmbre],['feuilles',feuilles]]){
  const [n]=meta.quads[name],g=corps(n),uv=lire(Int16Array,n*8),f=new Float32Array(n*8)
  for(let i=0;i<f.length;i++)f[i]=uv[i]/2048
  g.setAttribute('uv',new T.BufferAttribute(f,2));teinte(g,n)
  const material=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
  poser(g,name==='feuilles'?decoupe(material):material,name)
 }
 {
  // Lisière lointaine : elle ferme l'horizon derrière les jardins.
  const n=64,r=80,pos=[],uv=[],color=[],index=[]
  for(let i=0;i<=n;i++){
   const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),face=.80-.30*(c*.783-s*.622)
   for(const h of [0,1]){pos.push(4+r*c,-.45+8*h,r*s);uv.push(-i/n*8,h);color.push(face,face,face)}
   if(i<n)index.push(2*i,2*i+1,2*i+3,2*i,2*i+3,2*i+2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index)
  poser(g,decoupe(new T.MeshBasicMaterial({map:lisiere,vertexColors:true,side:T.DoubleSide})),'lisière')
 }
 const plan=new T.PlaneGeometry(180,180);plan.rotateX(-Math.PI/2);plan.translate(0,-.23,0)
 poser(plan,pelouse({gazon,'lumiere-sol':sol}),'pelouse')
}
