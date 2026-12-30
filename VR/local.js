// Rendu soigné du vestiaire : lumière des néons et de la porte calculée dans Blender
// (sources/vestiaire), matières fines, reflets du local. Aucune forme n'est modifiée et
// les défauts à repérer gardent leur dessin. Sans ces fichiers, l'ancien aspect reste.
import * as T from './three.js'
import {geom} from './model.js?v=28'
import {soin} from './finitions.js?v=18'
import {images,dansImage,plans,relief as pente} from './planches.js?v=25'

const dossier='local/',version='?v=31',N=512
const ORIGINE=[-1.60,-.045,1.55],PORTEE=2.25
// Les équipements et le mannequin reçoivent un peu plus de lumière que les murs : on est là pour les examiner.
const GAIN=1.18
const glsl=v=>'vec3('+v.map(x=>x.toFixed(4)).join(',')+')'
const monde=(x,y,z)=>glsl([x+ORIGINE[0],y+ORIGINE[1],z+ORIGINE[2]])

// Couches de matieres.webp.
const [TOLE,PANNEAU,SOL,BOIS,PERFO,BARDAGE,SERGE,MAILLE,BANDE,CUIR,CAOUTCHOUC,PLASTIQUE,METAL,SANGLE,FEUTRE,PLIS]=Array(16).keys()
// Éclat selon le creux et la teinte : [base, relief, teinte].
const poli=[[1,0,3.5],[.95,.1,2],[.30,.75,2],[.62,.45,.6],[.2,.8,0],[.9,.2,2],[.4,.6,0],[.5,.5,0],[.7,.3,1],[.35,.75,1],[.75,.35,1],[.96,.06,0],[.8,.3,1],[.4,.6,0],[.6,.4,0],[1,0,0]]

// couche, force du relief, reflet de face, reflet rasant / flou du reflet, tache du soleil, saturation, dehors
const murs={
 tole:[TOLE,.030,.045,.60, 2.3,60,0,0],panneau:[PANNEAU,.17,.030,.40, 3.9,40,0,0],sol:[SOL,.62,.032,.42, 3.3,26,0,0],
 bois:[BOIS,0,.040,.50, 2.5,46,0,0],perfo:[PERFO,.5,.04,.4, 2.8,40,0,0],metal:[METAL,.06,.30,.45, 3.2,30,0,0],
 plastique:[PLASTIQUE,.02,.04,.5, 2.4,40,0,0],neon:[PLASTIQUE,0,0,0, 4,10,0,0],
 bardage:[BARDAGE,.045,.045,.45, 3,30,.25,1],toleDehors:[TOLE,.03,.045,.45, 3,40,0,1]
}
// couche, tuile (m), force du relief, saturation / reflet de face, rasant, flou, velours / plis, métal
const etoffes={
 marque:[PLASTIQUE,.15,0,0, .004,.03,4.5,0, 0,0],
 coque:[PLASTIQUE,.16,.016,0, .048,.80,.9,0, 0,0],
 plastique:[PLASTIQUE,.10,.030,0, .036,.50,2.5,0, 0,0],
 caoutchouc:[CAOUTCHOUC,.07,.10,0, .026,.34,3.5,0, 0,0],
 botte:[PLASTIQUE,.12,.026,0, .042,.62,1.7,0, 0,0],
 nitrile:[CAOUTCHOUC,.05,.075,0, .034,.42,2.7,0, 0,0],
 cuir:[CUIR,.080,.20,.5, .022,.24,4.0,.05, 0,0],
 serge:[SERGE,.065,.42,.2, 0,.02,5,.16, .30,0],
 tenue:[SERGE,.065,.42,.2, 0,.02,5,.16, .52,0],
 maille:[MAILLE,.044,.38,.2, 0,.03,5,.12, .26,0],
 bande:[BANDE,.05,.08,0, .045,.16,5.4,0, .18,.12],   // satinée : un éclat net sur la bande passerait pour une déchirure
 metal:[METAL,.05,.05,0, .46,.40,2.4,0, 0,1],
 sangle:[SANGLE,.034,.40,.2, .012,.08,4.5,.08, 0,0],
 feutre:[FEUTRE,.05,.22,0, 0,.03,5,.10, 0,0],
 vitrine:[PLASTIQUE,.22,.010,0, .036,.50,2.3,0, 0,0],
 // Mannequin façonné dans Blender : ses plis sont dans la forme, la trame n'en rajoute qu'un peu.
 drap:[SERGE,.065,.42,.2, 0,.02,5,.16, .20,0],
 renfort:[SERGE,.095,.52,.2, .008,.06,5,.08, .16,0],
 cotes:[SANGLE,.052,.55,.2, 0,.02,5,.16, .12,0]
}
const rangs=o=>Object.fromEntries(Object.keys(o).map((k,i)=>[k,i]))
const rang=rangs(murs),fibre=rangs(etoffes)
const table=(o,from)=>`vec4[${Object.keys(o).length}](${Object.values(o).map(v=>'vec4('+[0,1,2,3].map(i=>(v[from+i]??0).toFixed(4)).join(',')+')').join(',')})`

// Décor reflété, recadré sur les parois du local. Hors du local, on reflète comme sur la table d'examen.
const commun=`
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray matieres;uniform samplerCube reflet;
const vec3 MINI=${monde(-1.97,0,.0575)},MAXI=${monde(1.971,2.545,3.2425)},CENTRE=${monde(0,1.25,1.85)},EXAMEN=${monde(1.0,1.15,1.1)};
vec3 decor(vec3 p,vec3 r,float flou){
 if(any(lessThan(p,MINI))||any(greaterThan(p,MAXI)))p=EXAMEN;
 vec3 t=max((MAXI-p)/r,(MINI-p)/r);
 return textureLod(reflet,p+r*min(t.x,min(t.y,t.z))-CENTRE,flou).rgb*8.;
}
float lueur(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Comme un appareil photo : les zones très claires gardent du détail au lieu de virer au blanc.
vec3 pose(vec3 c){vec3 x=max(c-.70,0.);return min(c,vec3(.70))+x/(1.+1.5*x);}
vec3 nuance(vec3 c,float f,float s){return c*f*mix(vec3(1.),c/max(max(c.r,c.g),max(c.b,.02)),clamp((1.-f)*s*2.,0.,1.));}
`
const localV=`
attribute vec4 lum,teinte,bord;attribute vec2 place;
varying vec3 vPos,vNor,vCol;varying vec4 vLum,vBord;varying vec2 vTuile,vCarte;flat varying vec4 vA,vB;
#include <fog_pars_vertex>
void main(){
 const vec4 A[${Object.keys(murs).length}]=${table(murs,0)},B[${Object.keys(murs).length}]=${table(murs,4)};
 vec4 w=modelMatrix*vec4(position,1.);int c=int(teinte.a*255.+.5);
 vPos=w.xyz;vNor=normal;vCol=teinte.rgb*teinte.rgb;vA=A[c];vB=B[c];
 vTuile=uv;vCarte=place;vBord=bord*4.4;vLum=vec4(lum.rgb*lum.rgb*${PORTEE},lum.a);
 vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
 #include <fog_vertex>
}`
const localF=plein=>commun+pente+`
uniform sampler2D carte,planches,hauteurs;
varying vec3 vPos,vNor,vCol;varying vec4 vLum,vBord;varying vec2 vTuile,vCarte;flat varying vec4 vA,vB;
#include <fog_pars_fragment>
const vec3 SOLEIL=vec3(.5753,.6786,-.4573),DIRECT=vec3(1.62,1.43,1.22);
float penche(vec3 n,vec3 g,vec3 l){return clamp((.42+max(dot(n,l),0.))/(.42+max(dot(g,l),0.)),.5,1.6);}
void main(){
 vec3 G=normalize(vNor),V=normalize(cameraPosition-vPos);
 bool haut=abs(G.y)>.5,cote=abs(G.x)>.5;
 vec3 U=cote?vec3(0.,0.,1.):vec3(1.,0.,0.),W=haut?vec3(0.,0.,1.):vec3(0.,1.,0.);
 vec4 m=texture(matieres,vec3(vTuile,vA.x));
 vec2 pente=(m.rg*2.-1.)*vA.y;
 // Arêtes pliées ou poncées : elles accrochent la lumière sur deux ou trois millimètres.
 float pas=max(length(dFdx(vPos)),length(dFdy(vPos))),r=max(.0026,pas*.8),k=.0026/r;
 vec2 arete=(smoothstep(0.,r,vBord.xz)-smoothstep(0.,r,vBord.yw))*k;
 vec3 n=normalize(G-pente.x*U-pente.y*W+arete.x*U+arete.y*W);
 vec3 alb=nuance(vCol,m.b*1.5,vB.z);float creux=1.;
 // Bois : couleur et relief propres à chaque pièce, arêtes comprises.
 vec2 ux=dFdx(vTuile),uy=dFdy(vTuile);vec3 px=dFdx(vPos),py=dFdy(vPos);
 if(int(vA.x+.5)==${BOIS}){
  n=penteBois(hauteurs,vTuile,ux,uy,px,py,G,${plein.toFixed(5)},creux);
  vec3 c=textureGrad(planches,vTuile,ux,uy).rgb;alb=vCol*c*mix(1.,creux,.6);m.a=.55+.45*creux;
 }
 vec4 l=texture2D(carte,vCarte);
 vec3 jour=l.rgb*${PORTEE}+vLum.rgb;float soleil=l.a>.012?l.a:0.;soleil+=vLum.a;
 vec3 direct=min(DIRECT*soleil,jour);
 vec3 lampe=vec3(vPos.x<-1.70?${(-1.17+ORIGINE[0]).toFixed(3)}:${(.97+ORIGINE[0]).toFixed(3)},${(2.43+ORIGINE[1]).toFixed(3)},clamp(vPos.z,${(.98+ORIGINE[2]).toFixed(3)},${(2.32+ORIGINE[2]).toFixed(3)}))-vPos;
 vec3 vers=vB.w>.5?vec3(0.,1.,0.):normalize(lampe);
 vec3 recu=direct*penche(n,G,SOLEIL)+(jour-direct)*penche(n,G,vers);
 vec3 c=alb*recu;
 float nv=max(dot(n,V),.03),f=(vA.z+vA.w*pow(1.-nv,5.))*m.a*1.25;
 float loin=clamp(log2(1.+pas*650.),0.,3.2);
 vec3 R=reflect(-V,normalize(mix(n,G,min(.30+.24*loin,.92))));
 vec3 vu=vB.w>.5?mix(vec3(.34,.29,.22),mix(vec3(.62,.72,.84),vec3(.36,.52,.78),clamp(R.y,0.,1.)),smoothstep(-.08,.12,R.y)):decor(vPos,R,vB.x+loin*.45);
 c+=vu*f*clamp(lueur(jour)*2.2,.06,1.);
 c+=DIRECT*soleil*pow(max(dot(n,normalize(V+SOLEIL)),0.),vB.y)*(.10+2.*f);
 gl_FragColor=vec4(pose(c),1.);
 #include <colorspace_fragment>
 #include <fog_fragment>
}`

// Équipements : la lumière vient de six directions, mesurée à l'endroit où se trouve l'objet.
const objetV=`
attribute vec3 teinte;attribute vec2 occ;attribute float fibre;
#ifdef CUIT
attribute vec3 lum;varying vec3 vJour;
#endif
varying vec3 vPos,vObj,vNob,vCol;varying vec2 vOcc;flat varying vec4 vA,vB;flat varying vec2 vC;
void main(){
 const vec4 A[${Object.keys(etoffes).length}]=${table(etoffes,0)},B[${Object.keys(etoffes).length}]=${table(etoffes,4)},C[${Object.keys(etoffes).length}]=${table(etoffes,8)};
 int c=int(fibre+.5);vA=A[c];vB=B[c];vC=C[c].xy;
 vec4 w=modelMatrix*vec4(position,1.);vPos=w.xyz;vObj=position;vNob=normal;vCol=teinte*teinte;vOcc=occ;
 #ifdef CUIT
 vJour=lum*lum*${(PORTEE*GAIN).toFixed(3)};
 #endif
 gl_Position=projectionMatrix*viewMatrix*w;
}`
const cube=`
uniform vec3 sonde[6];
vec3 recue(vec3 n){vec3 q=n*n;return q.x*(n.x>0.?sonde[0]:sonde[1])+q.y*(n.y>0.?sonde[2]:sonde[3])+q.z*(n.z>0.?sonde[4]:sonde[5]);}
`
const objetF=commun+cube+`
uniform mat4 modelMatrix;
#ifdef CUIT
varying vec3 vJour;
#endif
varying vec3 vPos,vObj,vNob,vCol;varying vec2 vOcc;flat varying vec4 vA,vB;flat varying vec2 vC;
vec3 pli(vec2 u,vec2 gx,vec2 gy){vec3 t=textureGrad(matieres,vec3(u,${PLIS}.),gx,gy).rgb;return vec3(t.rg*2.-1.,t.b);}
void main(){
 vec3 G=normalize(vNob)*(gl_FrontFacing?1.:-1.),V=normalize(cameraPosition-vPos),a=abs(G);
 float occ=gl_FrontFacing?vOcc.x:vOcc.y;
 // Projection selon l'axe dominant, dans le repère de l'objet : la trame suit l'équipement.
 vec3 q=vObj/vA.y,gx=dFdx(q),gy=dFdy(q),U,W;vec2 u,ux,uy;
 if(a.x>a.y&&a.x>a.z){u=q.zy;ux=gx.zy;uy=gy.zy;U=vec3(0.,0.,1.);W=vec3(0.,1.,0.);}
 else if(a.y>a.z){u=q.xz;ux=gx.xz;uy=gy.xz;U=vec3(1.,0.,0.);W=vec3(0.,0.,1.);}
 else{u=q.xy;ux=gx.xy;uy=gy.xy;U=vec3(1.,0.,0.);W=vec3(0.,1.,0.);}
 vec4 m=textureGrad(matieres,vec3(u,vA.x),ux,uy);
 vec2 p=(m.rg*2.-1.)*vA.z;
 vec3 n=G-p.x*U-p.y*W;float creux=1.;
 if(vC.x>0.){
  // Drapé du tissu, fondu entre la face et le côté.
  float k=vA.y/.46;vec2 s=vec2(a.x*a.x,a.z*a.z);s=s*s/max(dot(s*s,vec2(1.)),1e-4)*(1.-a.y*a.y);
  vec3 c=pli(q.zy*k+.37,gx.zy*k,gy.zy*k),d=pli(q.xy*k,gx.xy*k,gy.xy*k);
  n-=vC.x*(s.x*(c.x*vec3(0.,0.,1.)+c.y*vec3(0.,1.,0.))+s.y*(d.x*vec3(1.,0.,0.)+d.y*vec3(0.,1.,0.)));
  creux=1.+vC.x*(1.3*dot(s,vec2(c.z,d.z))-.72*(s.x+s.y));
 }
 mat3 M=mat3(modelMatrix);n=normalize(M*n);vec3 g=normalize(M*G);
 vec3 alb=nuance(vCol,m.b*1.5,vA.w),la=recue(n);
 #ifdef CUIT
 vec3 jour=vJour*clamp(lueur(la)/max(lueur(recue(g)),.02),.45,1.7);occ=clamp(lueur(jour)*1.6,0.,1.);
 #else
 // Une étoffe claire se renvoie sa propre lumière dans les creux.
 vec3 jour=la*occ/(1.-alb*.85*(1.-occ));
 #endif
 jour*=creux;
 float nv=clamp(dot(n,V),.03,1.),bordure=pow(1.-nv,5.),f=(vB.x+vB.y*bordure)*m.a*1.25;
 vec3 vu=decor(vPos,reflect(-V,n),vB.z)*f*clamp(occ*1.5-.12,0.,1.);
 vec3 c=alb*jour*(1.-.72*vC.y);
 c+=(alb*.75+.10)*jour*vB.w*pow(1.-nv,2.5)*2.;
 c+=vu*mix(vec3(1.),alb*1.5,vC.y);
 gl_FragColor=vec4(pose(c),1.);
 #include <colorspace_fragment>
}`
// Écran transparent des lunettes : même teinte, avec les reflets du local.
const ecranV='varying vec3 vPos,vNor;void main(){vec4 w=modelMatrix*vec4(position,1.);vPos=w.xyz;vNor=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}'
const ecranF=commun+cube+`
varying vec3 vPos,vNor;
void main(){
 vec3 n=normalize(vNor),V=normalize(cameraPosition-vPos);n*=sign(dot(n,V)+1e-5);
 float f=.03+.55*pow(1.-max(dot(n,V),0.),5.);
 // Mélange fait sur des couleurs déjà converties pour l'écran, comme le reste de l'image.
 vec3 c=linearToOutputTexel(vec4(vec3(.231,.687,.831)*recue(n)*.95,1.)).rgb*.36+linearToOutputTexel(vec4(decor(vPos,reflect(-V,n),.8)*f,1.)).rgb*.55;
 gl_FragColor=vec4(c,.36+.45*f);
}`

let pieces=null
const attente=[]
// Vrai si le nouveau rendu est posé tout de suite. Sinon il le sera à l'arrivée des fichiers.
const quand=f=>{if(pieces)return f()!==false;attente.push(f);return false}
export const pret=charger().then(p=>{pieces=p;for(const f of attente.splice(0))f()})

async function charger(){
 if(!document.createElement('canvas').getContext('webgl2'))throw Error('WebGL 2 absent')
 const loader=new T.ImageLoader(),image=n=>loader.loadAsync(dossier+n+'.webp'+version)
 const [grains,vues,ombres,planches,lumiere,raw]=await Promise.all([image('matieres'),image('reflet'),image('contacts'),images(dossier),new T.TextureLoader().loadAsync(dossier+'lumiere.webp'+version),geom(dossier+'lumiere.dat'+version)])
 lumiere.colorSpace=T.SRGBColorSpace;lumiere.generateMipmaps=true;lumiere.anisotropy=2
 const contact=new T.Texture(ombres);contact.needsUpdate=true
 const faces=Array.from({length:6},(_,i)=>{const c=document.createElement('canvas');c.width=c.height=vues.height;c.getContext('2d').drawImage(vues,-i*vues.height,0);return c})
 const reflet=new T.CubeTexture(faces);reflet.colorSpace=T.SRGBColorSpace;reflet.generateMipmaps=true;reflet.minFilter=T.LinearMipmapLinearFilter;reflet.needsUpdate=true
 const taille=new DataView(raw,0,4).getUint32(0,true),tete=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,taille)))
 let o=4+taille;const bloc=n=>{const b=new Uint8Array(raw,o,n);o+=n;return b}
 const genre=bloc(tete.boites*6),uv=bloc(tete.cartes*24),lum=bloc(tete.petites*24),corps={},tenue={}
 for(const [k,[n]] of Object.entries(tete.corps))corps[k]=bloc(n*3)
 const [ax,ay,az]=tete.axes,sondes=bloc(ax.length*ay.length*az.length*18)
 for(const [k,[n]] of Object.entries(tete.tenue))tenue[k]=[bloc(n),bloc(n)]
 return {tete,genre,uv,lum,corps,tenue,sondes,axes:tete.axes,matieres:tuiles(grains),reflet,carte:lumiere,contact,planches}
}
// Le relief en gris devient une pente ; la teinte et l'éclat complètent la texture.
function tuiles(img){
 const c=document.createElement('canvas');c.width=4*N;c.height=8*N
 const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0)
 const out=new Uint8Array(16*N*N*4),g=new Float32Array(N*N*2)
 for(let k=0;k<16;k++){
  const x0=(k%4)*N,y0=(k>>2)*N,h=ctx.getImageData(x0,y0,N,N).data,t=ctx.getImageData(x0,y0+4*N,N,N).data
  const e=k===PLIS?6:1,[p0,p1,p2]=poli[k];let somme=0
  for(let y=0;y<N;y++){
   const haut=((y+N-e)%N)*N,bas=((y+e)%N)*N,ici=y*N
   for(let x=0;x<N;x++){
    const i=2*(ici+x),dx=h[4*(ici+(x+e)%N)]-h[4*(ici+(x+N-e)%N)],dy=h[4*(bas+x)]-h[4*(haut+x)]
    g[i]=dx;g[i+1]=dy;somme+=dx*dx+dy*dy
   }
  }
  // Pente ramenée à 1 pour trois écarts types : la force se règle matière par matière.
  const s=127/(3*Math.sqrt(somme/(N*N))+1e-6),debut=k*N*N*4
  for(let i=0;i<N*N;i++){
   const j=debut+4*i,teinte=t[4*i]/255*1.5
   out[j]=127.5+Math.max(-127,Math.min(127,g[2*i]*s));out[j+1]=127.5+Math.max(-127,Math.min(127,g[2*i+1]*s))
   out[j+2]=k===PLIS?h[4*i]:t[4*i];   // pour le drapé, la hauteur du pli : ses creux reçoivent moins de lumière
   out[j+3]=255*Math.max(0,Math.min(1,(p0+p1*h[4*i]/255+p2*(teinte-1))/1.25))
  }
 }
 const tex=new T.DataArrayTexture(out,N,N,16);tex.format=T.RGBAFormat;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
 return tex
}
const racine=v=>Math.round(255*Math.sqrt(Math.max(0,Math.min(1,v))))
const somme=(p,n=p.length)=>{let s=0;for(let i=0;i<n;i++)s+=Math.abs(p[i]);return s}
const pareil=(a,b)=>Math.abs(a-b)<.5+Math.abs(b)*1e-4
const teinteur=new T.Color()
const hexa=(c,i)=>teinteur.setRGB(c[i],c[i+1],c[i+2]).getHex()

// --- Le local -------------------------------------------------------------------------------------
soin.local=(mesh,panels)=>{
 const couleurs=mesh.geometry.attributes.color.array.slice()
 return quand(()=>local(mesh,panels,couleurs))
}
function local(mesh,panels,couleurs){
 const {tete,genre,uv,lum}=pieces,p=mesh.geometry.attributes.position.array,total=p.length/3
 // Si le mobilier a changé depuis le calcul de la lumière, on garde l'ancien aspect.
 if(total!==tete.boites*36||!pareil(somme(p),tete.somme)){console.warn('Vestiaire modifié : lumière à recalculer.');return false}
 const garde=[];for(let f=0;f<genre.length;f++)if(genre[f])garde.push(f)
 const n=garde.length*6,pos=new Float32Array(n*3),nor=new Int8Array(n*4),tei=new Uint8Array(n*4),uv1=new Uint16Array(n*2),lu=new Uint8Array(n*4),bo=new Uint16Array(n*4),tu=new Float32Array(n*2),flat=mesh.geometry.attributes.normal.array
 // Dans l'ordre de cabine.js : les quatre lattes du banc, puis le plateau d'examen.
 const poutres=[...panels.keys()].filter(i=>panels[i]===1)
 let a=0,b=0,j=0
 for(const f of garde){
  const boite=Math.floor(f/6),i=f*6,nx=Math.round(flat[i*3]),ny=Math.round(flat[i*3+1]),nz=Math.round(flat[i*3+2])
  const A=nx?2:0,H=ny?2:1,lo=[9,9,9],hi=[-9,-9,-9]
  for(let k=0;k<6;k++)for(let d=0;d<3;d++){const v=p[(i+k)*3+d];if(v<lo[d])lo[d]=v;if(v>hi[d])hi[d]=v}
  const w=hi[A]-lo[A],h=hi[H]-lo[H],m=[0,1,2].map(d=>(lo[d]+hi[d])/2),hex=hexa(couleurs,boite*108)
  const dedans=Math.abs(m[0]+nx*.01)<1.985&&m[1]+ny*.01>-.02&&m[1]+ny*.01<2.56&&m[2]+nz*.01>.045&&m[2]+nz*.01<3.255
  const type=panels[boite],neon=hex===0xf5f2e7&&w*h>.02&&m[1]>2.4
  const nom=neon?'neon':type===1?'bois':type===2?'sol':type===3?(nz>0?'perfo':'tole'):hex===0xf5f2e7?'plastique':hex===0x30546c||hex===0x456880?'bardage':hex===0xd5d9d4||hex===0xdcded7?(dedans?'panneau':'toleDehors'):!dedans?'toleDehors':hex===0xb1bfc0&&m[1]<1.7&&m[0]<-1.4?'metal':'tole'
  const long=w>=h,toit=!dedans&&hex===0xdcded7
  for(let k=0;k<6;k++,j++){
   const s=(i+k)*3,x=p[s+A],y=p[s+H]
   pos.set([p[s],p[s+1],p[s+2]],j*3);nor.set([nx*127,ny*127,nz*127],j*4)
   const c=neon?[1,.985,.945]:nom==='bois'?[.86,.85,.92].map(v=>v*(.94+.06*((boite*.618)%1))):[0,1,2].map(d=>couleurs[boite*108+d]*(nom==='plastique'?.72:toit?.56:1))   // toit poussiéreux, pas blanc neuf
   tei.set([racine(c[0]),racine(c[1]),racine(c[2]),rang[nom]],j*4)
   bo.set([x-lo[A],hi[A]-x,y-lo[H],hi[H]-y].map(v=>Math.round(Math.max(0,v)/4.4*65535)),j*4)
   // Coordonnées de matière, en tuiles.
   let u,v
   if(nom==='bois'){
    const i=poutres.indexOf(boite),latte=i<4,sens=i===3
    let q=(x-lo[A])/w,t=(y-lo[H])/h
    // Le dessus d'une latte se raccorde à son chant visible, tourné vers la pièce.
    if(nx)[u,v]=dansImage(plans.local,latte?'Lb':'Tb',latte?i:0,t,latte?q:1-q)
    else{if(ny&&latte)t=1-t;if(sens&&latte)q=1-q;[u,v]=dansImage(plans.local,(latte?'L':'T')+(nz?'c':''),latte?i:0,q,t)}
   }else if(nom==='sol'){u=x/.128;v=y/.128}
   else if(nom==='panneau'){u=ny?x/.608+.223:nz?(x+1.9)/.42:x/.42+.1;v=y/.42}
   else if(nom==='perfo'){u=x/.1;v=y/.1}
   else if(nom==='bardage'){u=(x+boite*.31)/.9;v=y/.9}
   else if(nom==='metal'){u=(long?x:y)/.09;v=(long?y:x)/.09}
   else{u=x/.3+boite*.13;v=y/.3+boite*.29}
   tu.set([u,v],j*2)
   if(genre[f]===1){for(let d=0;d<2;d++)uv1[j*2+d]=uv[(k*4+d*2)*tete.cartes+a]+256*uv[(k*4+d*2+1)*tete.cartes+a]}
   else{
    uv1[j*2]=65535;uv1[j*2+1]=65535
    for(let d=0;d<4;d++)lu[j*4+d]=lum[(k*4+d)*tete.petites+b]
   }
   if(neon){uv1[j*2]=uv1[j*2+1]=65535;lu.set([172,172,172,0],j*4)}
  }
  genre[f]===1?a++:b++
 }
 const g=new T.BufferGeometry(),ajoute=(nom,arr,k,norm)=>g.setAttribute(nom,new T.BufferAttribute(arr,k,norm))
 ajoute('position',pos,3);ajoute('normal',nor,4,true);ajoute('teinte',tei,4,true);ajoute('place',uv1,2,true);ajoute('lum',lu,4,true);ajoute('bord',bo,4,true);ajoute('uv',tu,2)
 g.boundingBox=mesh.geometry.boundingBox;g.boundingSphere=mesh.geometry.boundingSphere
 mesh.geometry=g
 mesh.material=new T.ShaderMaterial({name:'Vestiaire',vertexShader:localV,fragmentShader:localF(pieces.planches.relief),fog:true,
  uniforms:{matieres:{value:pieces.matieres},reflet:{value:pieces.reflet},carte:{value:pieces.carte},planches:{value:pieces.planches.couleur},hauteurs:{value:pieces.planches.hauteur},fogColor:{value:new T.Color()},fogDensity:{value:0},fogNear:{value:1},fogFar:{value:2000}}})
 // Les ombres simulées sous le mobilier font double emploi avec la lumière calculée.
 mesh.parent.parent?.getObjectByName('Ombres simulées')?.removeFromParent()
}

// --- Les équipements et le mannequin --------------------------------------------------------------
const parTinte={
 casque:{0xff920b:'coque',0xffaf32:'plastique',0xdf6308:'plastique',0x172734:'plastique',0x385263:'sangle',0xe6eae9:'bande',0x361c19:'marque',0x405e78:'serge',0x2a4057:'serge',0x3e5870:'serge',0x31425a:'serge',0x83a6b8:'bande'},
 lunettes:{0x172734:(x,y,z)=>z<.056?'sangle':'caoutchouc',0x008e91:(x,y,z)=>z<.056?'sangle':'plastique',0x4877a6:(x,y,z)=>z<.056?'sangle':'plastique',0x385263:'plastique',0x84949c:'metal',0xb3c6cd:'metal',0xe6eae9:'marque',0x233d48:'marque'},
 masque:{0x3d4d59:'sangle',0xfafaf6:'feutre',0xe4e6df:'feutre',0x84949c:'metal',0xe6eae9:(x,y,z,m)=>m==='confort'?'sangle':'plastique',0x263346:'caoutchouc',0x577080:'plastique',0x172734:(x,y,z)=>z<.086?'sangle':'plastique',0x008e91:'plastique',0xb64323:'plastique',0xabb9bd:'plastique'},
 oreilles:{0x20344a:'plastique',0xf38810:'coque',0xeb6212:'plastique',0x142230:'marque',0x405363:'feutre',0x293138:'caoutchouc',0x8c9aa0:'metal',0xe3c7a2:'feutre'},
 bottes:{0xc48237:'cuir',0x293138:'caoutchouc',0x142230:'caoutchouc',0x405363:'caoutchouc',0x93542b:'cuir',0x20344a:'sangle',0xffb330:'sangle',0x8c9aa0:'metal',0x784327:'cuir',0x456456:'botte',0x1b403e:'botte',0xb7bf98:'botte'},
 gilet:{0xe6ef25:'maille',0x516277:'serge',0x20344a:'sangle',0xd4e2e4:'bande',0x405363:'serge',0xffb330:'sangle',0x8c9aa0:'metal',0x142230:'marque'},
 gants:{0x0b897e:'nitrile',0x106758:'caoutchouc',0xe9ece2:'maille',0x114a4c:'plastique',0xd4e2e4:'bande',0x29a394:'nitrile',0xc48237:'cuir',0x293138:'caoutchouc',0x20344a:'serge',0xffb330:'sangle',0x93542b:'cuir',0x10181b:'marque',0xddcdb3:'marque'},
 mannequin:{0xd4d8d6:'vitrine',0xb7bfbe:'vitrine',0x304966:'tenue',0x1d3046:'tenue',0x405e78:'serge',0xafbdc4:'bande',0x172734:'cuir',0x84949c:'metal',0x385263:'caoutchouc',0xff920b:'sangle'}
}
function vetir(g,kind,model,ombres,cuit){
 const matieres=g.userData.fibres||parTinte[kind],{position,color}=g.attributes,n=position.count,c=color.array,p=position.array,t=new Uint8Array(n*3),f=new Uint8Array(n),net=new Uint8Array(n)
 let avant=-1,choix
 for(let i=0;i<n;i++){
  const h=hexa(c,i*3)
  if(h!==avant){choix=matieres[h]??'plastique';avant=h}
  f[i]=fibre[typeof choix==='function'?choix(p[i*3],p[i*3+1],p[i*3+2],model):choix]
  net[i]=f[i]===fibre.marque||h===0xe3c7a2?1:0
  // Le jaune fluorescent renvoie plus de lumière visible qu'un jaune ordinaire.
  for(let d=0;d<3;d++)t[i*3+d]=racine(c[i*3+d]*(h===0xe6ef25?1.22:1))
 }
 const o=new Uint8Array(n*2).fill(255)
 // Les défauts restent en pleine lumière : l'ombre d'un creux ne doit pas les cacher.
 if(ombres)for(let i=0;i<n;i++)if(!net[i]){o[2*i]=ombres[0][i];o[2*i+1]=ombres[1][i]}
 g.setAttribute('teinte',new T.BufferAttribute(t,3,true));g.setAttribute('fibre',new T.BufferAttribute(f,1));g.setAttribute('occ',new T.BufferAttribute(o,2,true))
 if(cuit){
  const l=new Uint8Array(n*3);for(let i=0;i<n;i++)for(let d=0;d<3;d++)l[i*3+d]=cuit[d*n+i]
  g.setAttribute('lum',new T.BufferAttribute(l,3,true))
 }
}
function matiere(cuit){
 return new T.ShaderMaterial({name:'Equipement',vertexShader:objetV,fragmentShader:objetF,side:T.DoubleSide,defines:cuit?{CUIT:''}:{},
  uniforms:{matieres:{value:pieces.matieres},reflet:{value:pieces.reflet},sonde:{value:Array.from({length:6},()=>new T.Vector3(.5,.5,.5))}}})
}
soin.tenue=(model,kind,cle)=>quand(()=>{
 const g=model.children[0].geometry,o=pieces.tenue[cle],[n,s]=pieces.tete.tenue[cle]||[]
 vetir(g,kind,cle.split('/')[1],n===g.attributes.position.count&&pareil(somme(g.attributes.position.array),s)?o:null)
})
// Chaque exemplaire garde sa propre lumière : sombre en bas du rayon, claire sur la table ou dans la main.
soin.pose=copie=>quand(()=>{
 const mesh=copie.children[0],verre=copie.children[1]
 mesh.material=matiere(false);suivre(mesh)
 if(verre){
  verre.material=new T.ShaderMaterial({name:'Ecran',vertexShader:ecranV,fragmentShader:ecranF,side:T.DoubleSide,transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{...mesh.material.uniforms}})
 }
})
soin.corps=dummy=>quand(()=>{
 for(const part of dummy.children){
  const mesh=part.isMesh?part:part.children[0],nom=part.isMesh?'tenue':part.name,g=mesh.geometry,[n,s]=pieces.tete.corps[nom]||[]
  const juste=n===g.attributes.position.count&&pareil(somme(g.attributes.position.array),s)
  vetir(g,'mannequin','',null,juste?pieces.corps[nom]:null)
  mesh.material=matiere(juste);suivre(mesh)
 }
})
// Ombre de contact à la forme de l'objet, à la place de la tache ronde.
soin.contact=(plan,item,echelle)=>quand(()=>{
 const c=pieces.tete.contacts[[item.kind,item.model,item.defect||0,false].join('/')]
 if(!c)return
 const [i,x,z,w,h]=c,lignes=pieces.contact.image.height/64,u=i%8,v=Math.floor(i/8)
 const g=plan.geometry=new T.PlaneGeometry(w*echelle,h*echelle),a=g.attributes.uv
 for(let k=0;k<4;k++)a.setXY(k,(u+.5/64+a.getX(k)*63/64)/8,1-(v+.5/64+(1-a.getY(k))*63/64)/lignes)
 plan.position.x=(x+w/2)*echelle;plan.position.z=(z+h/2)*echelle
 plan.material=new T.MeshBasicMaterial({color:0,alphaMap:pieces.contact,transparent:true,opacity:.86,depthWrite:false})
})

const centre=new T.Vector3()
function suivre(mesh){
 const vu=new T.Vector3(99,99,99),sonde=mesh.material.uniforms.sonde.value
 mesh.onBeforeRender=()=>{
  centre.copy(mesh.geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld)
  if(centre.distanceToSquared(vu)<1e-5)return
  vu.copy(centre);mesurer(centre,sonde)
 }
}
function mesurer(m,sonde){
 const {axes,sondes}=pieces,[ax,ay,az]=axes
 let q=[m.x-ORIGINE[0],m.y-ORIGINE[1],m.z-ORIGINE[2]],gain=GAIN
 if(Math.abs(q[0])>2.05||q[1]<-.1||q[1]>2.6||q[2]<0||q[2]>3.4){q=[1.2,1.2,1.0];gain=.95}
 const pas=q.map((v,d)=>{
  const a=axes[d];let i=0;while(i<a.length-2&&v>a[i+1])i++
  return [i,Math.max(0,Math.min(1,(v-a[i])/(a[i+1]-a[i])))]
 })
 for(let f=0;f<6;f++){
  let r=0,g=0,b=0
  for(let k=0;k<8;k++){
   const x=pas[0][0]+(k&1),y=pas[1][0]+(k>>1&1),z=pas[2][0]+(k>>2)
   const w=(k&1?pas[0][1]:1-pas[0][1])*(k>>1&1?pas[1][1]:1-pas[1][1])*(k>>2?pas[2][1]:1-pas[2][1])
   const i=((x*ay.length+y)*az.length+z)*18+f*3
   r+=w*sondes[i]**2;g+=w*sondes[i+1]**2;b+=w*sondes[i+2]**2
  }
  sonde[f].set(r,g,b).multiplyScalar(PORTEE*gain/65025)
 }
 // Au fond des étagères, l'exposition s'ajuste comme le ferait l'œil : l'objet reste facile à examiner.
 const vif=Math.max(sonde[4].y,.85*sonde[2].y),plus=Math.min(1.8,Math.max(1,1+.7*(1.12/Math.max(vif,.05)-1)))
 for(const v of sonde)v.multiplyScalar(plus)
}
