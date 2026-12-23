// Le mur de la mission « Combien de blocs ? » : il se monte bloc par bloc, à joints croisés, dans le chantier déjà éclairé.
// Le parement a sa carte de lumière (sources/paysage/mur_neuf.py). Les autres faces ont leur lumière par sommet.
import * as T from './three.js'
import {geom} from './model.js?v=27'
import {concrete,blockFinish} from './matieres.js?v=15'
import {debiter} from './planches.js?v=25'
import {BLOC,pieces,poser,compte,pleins,rangs} from './murs.js?v=27'

// Angle gauche du mur, vu du jardin. Vers la droite, x diminue.
export const ANGLE=10.63,AXE=-4.655,AVANT=AXE-BLOC.epais/2
const PLACE=4,LIGNES=134,VERS=[.5753,.6786,-.4573],DIRECT=[1.62,1.43,1.22]
const VIOLET=0x8c4292,ENCRE=0x2f3a48
// Lumière d'une face selon son orientation : rouge, vert, bleu, part du soleil. Valeurs relevées sur les murs voisins.
const JOUR={'0,1,0':[1.62,1.55,1.50,.679],'0,-1,0':[.10,.09,.08,0],'1,0,0':[1.25,1.16,1.07,.575],'-1,0,0':[.30,.32,.34,0],'0,0,1':[.29,.31,.34,0],'0,0,-1':[1.10,1.03,.96,.457]}
const code=x=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,x)/2.25)))
const hasard=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)}

// Emplacements des palettes pour les blocs en trop : centre, au sol. Aucune ne barre le passage de la porte.
const PALETTES=[[7.42,-5.52],[8.75,-5.52],[9.98,-6.6],[8.2,-6.75]]
const PAR_LIT=12,LITS=5

// Boîtes assemblées dans une seule géométrie. soleil(u,y) : part du parement au soleil à cet endroit.
class Tas{
 constructor(soleil){this.soleil=soleil;this.p=[];this.n=[];this.uv=[];this.c=[];this.u=[];this.l=[];this.fins=[]}
 // parement : la face avant suit la carte. bord : bout du mur exposé à gauche. creux : paroi d'alvéole.
 boite(x,y,z,l,h,e,{ton=1,teinte=[1,1,1],parement=false,bord=true,creux=false,ombre=1,trame=1.025}={}){
  const g=new T.BoxGeometry(l,h,e),{position:q,normal:m}=g.attributes
  for(const i of g.index.array){
   const a=x+q.getX(i),b=y+q.getY(i),c=z+q.getZ(i),N=[m.getX(i),m.getY(i),m.getZ(i)],cle=N.map(v=>Math.round(v)+0).join()
   this.p.push(a,b,c);this.n.push(N[0]*127,N[1]*127,N[2]*127,0);this.uv.push((N[0]?-c:a)/trame,(N[1]?-c:b)/trame)
   this.c.push(...teinte.map(t=>Math.min(255,238*ton*t)))
   if(parement&&!creux&&cle==='0,0,-1'){
    this.u.push(Math.max(0,ANGLE-a)/PLACE,Math.max(0,b)/2*128/LIGNES);this.l.push(0,0,0,0);continue
   }
   this.u.push(.5,132/LIGNES)
   const J=JOUR[cle],cache=creux&&!N[1],vu=cache||!bord&&N[0]===1?0:parement?this.soleil(ANGLE-a,b):1
   const k=ombre*(cache?(q.getY(i)>0?.42:.10):1)
   this.l.push(...[0,1,2].map(d=>code((J[d]-DIRECT[d]*J[3]*(1-vu))*k)),Math.round(255*J[3]*vu*(k<.99?0:1)))
  }
  g.dispose()
 }
 // Bloc creux : deux parois, trois cloisons et le fond des alvéoles.
 bloc(x,y,z,l,ton,o={}){
  for(const d of[-.079,.079])this.boite(x,y,z+d,l,.19,.032,{...o,ton})
  const cotes=l>.3?[-.18,0,.18]:[.015-l/2,l/2-.015]
  for(const d of cotes)this.boite(x+d,y,z,.03,.19,.126,{...o,ton,creux:Math.abs(d)<l/2-.02,parement:false})
  this.boite(x,y-.088,z,l-.01,.004,.126,{ton:ton*.35,ombre:.2})
 }
 fin(){this.fins.push(this.p.length/3)}
 geometrie(bloc){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(this.p),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(this.n),4,true))
  g.setAttribute('uv',new T.BufferAttribute(new Float32Array(this.uv),2));g.setAttribute('color',new T.BufferAttribute(new Uint8Array(this.c),3,true))
  g.setAttribute('uv1',new T.BufferAttribute(new Float32Array(this.u),2));g.setAttribute('lum',new T.BufferAttribute(new Uint8Array(this.l),4,true))
  if(bloc)concrete(g)
  return g
 }
}
const MORTIER={teinte:[.80,.79,.77]}

export async function murNeuf(scene,lumiere){
 const octets=new Uint8Array(await geom('chantier/mur-neuf.dat?v=1'))
 const carte=new T.DataTexture(octets,256,LIGNES);carte.colorSpace=T.SRGBColorSpace;carte.magFilter=carte.minFilter=T.LinearFilter;carte.channel=1;carte.needsUpdate=true
 const soleil=(u,y)=>octets[(Math.min(127,Math.max(0,Math.floor(y*64)))*256+Math.min(255,Math.max(0,Math.floor(u*64))))*4+3]/117
 const deja=n=>scene.getObjectByName(n)?.material
 // Avec l'ancien rendu (?qualite=normale), une matière simple suffit.
 const simple=(nom,map)=>{const m=new T.MeshBasicMaterial({map,vertexColors:true,color:nom==='bloc'?0xe6e4e0:0xffffff});if(nom==='bloc')blockFinish(m);return m}
 const matiere=nom=>lumiere?.neuf?lumiere.neuf(nom,carte,deja(nom)?.map):simple(nom,deja(nom)?.map)
 const blocs=matiere('bloc'),mortier=matiere('joint'),bois=matiere('bois')
 const racine=new T.Group();racine.name='Mur neuf';scene.add(racine)
 const violet=new T.MeshBasicMaterial({color:VIOLET}),voile=new T.MeshBasicMaterial({color:0xcdbcf0,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false})
 let mur=null,liste=[],total=[],appui=0,maille=null,joints=null,amorce=null,cadre=null,appuis=null,fantome=null,tas=[],pose=null
 const X=u=>ANGLE-mur.amorce-u
 const retirer=o=>{if(!o)return;racine.remove(o);o.traverse(m=>m.geometry?.dispose())}
 const mesh=(g,m,nom,decouper=false)=>{const o=new T.Mesh(g,m);o.name=nom;o.renderOrder=-28;o.frustumCulled=false;if(decouper)g.setDrawRange(0,0);racine.add(o);return o}

 // Une pièce du mur et le mortier qui l'accompagne : sous le bloc, et à sa droite s'il a un voisin.
 function maconner(B,J,{u,l,r},n,voisin){
  // Le bout gauche d'une pièce ne voit le jour qu'au bord de la porte ou de la fenêtre.
  const y=.01+r*.2+.095,x=X(u+l/2),bord=u>.01&&pleins(mur,r).some(([a])=>Math.abs(a-u)<.01)
  B.bloc(x,y,AXE,l-.01,.84+.18*hasard(n*3+mur.long*7),{parement:true,bord})
  J.boite(x,r*.2+.005,AXE,l,.012,.182,{parement:true,bord:false,...MORTIER})
  if(voisin)J.boite(X(u+l),y,AXE,.012,.19,.182,{parement:true,bord:false,...MORTIER})
  // Deux centimètres de jeu contre le mur de la maison, trois contre la cloison d'un mètre : du mortier.
  if(u<.01&&!mur.amorce)J.boite(ANGLE+.01,y,AXE,.03,.2,.182,{bord:false,ombre:.55,...MORTIER})
  if(u+l>mur.long-.01&&r<5)J.boite(X(mur.long)-.017,y,AXE+.022,.036,.2,.138,{bord:false,ombre:.8,...MORTIER})
 }
 function choisir(m){
  mur=m;liste=pieces(m);total=compte(m)
  // La porte est posée d'avance ; la fenêtre attend les rangs qui la portent.
  appui=liste.filter(p=>(p.r+1)*.2<=m.baie.bas+.01).length
  for(const o of[maille,joints,amorce,cadre,appuis,fantome])retirer(o)
  const B=new Tas(soleil),J=new Tas(soleil)
  liste.forEach((p,i)=>{
   const q=liste[i+1],voisin=q&&q.r===p.r&&Math.abs(q.u-p.u-p.l)<.01
   maconner(B,J,p,i,voisin);B.fin();J.fin()
  })
  maille=mesh(B.geometrie(true),blocs,'Blocs neufs',true);maille.userData.fins=B.fins
  joints=mesh(J.geometrie(false),mortier,'Mortier neuf',true);joints.userData.fins=J.fins
  // Amorce : un bout de mur déjà monté, contre le mur de la maison.
  amorce=new T.Group();racine.add(amorce)
  if(m.amorce){
   const A=new Tas(soleil),K=new Tas(soleil)
   for(let r=0;r<rangs(m);r++){
    const l=r%2?[[0,.2],[.2,.2]]:[[0,.4]]
    for(const [u,w] of l){
     const y=.01+r*.2+.095,x=ANGLE-u-w/2
     A.bloc(x,y,AXE,w-.01,.80+.18*hasard(r*5+u*31),{parement:true,bord:false});K.boite(x,r*.2+.005,AXE,w,.012,.182,{parement:true,bord:false,...MORTIER})
     if(r%2&&!u)K.boite(ANGLE-.2,y,AXE,.012,.19,.182,{parement:true,bord:false,...MORTIER})
    }
   }
   for(const [t,mat,g] of[[A,blocs,true],[K,mortier,false]]){const o=new T.Mesh(t.geometrie(g),mat);o.frustumCulled=false;amorce.add(o)}
  }
  huisserie();socle();spectre();vider()
 }
 // Cadre en bois dans l'ouverture.
 function huisserie(){
  const b=mur.baie,F=new Tas(soleil),s=.07,e=.12,cx=X(b.u+b.large/2),h=b.haut-b.bas,o={parement:true,ombre:1}
  for(const d of[-1,1])F.boite(cx+d*(b.large-s)/2,b.bas+h/2,AXE,s,h,e,o)
  F.boite(cx,b.haut-s/2,AXE,b.large-2*s,s,e,o)
  if(b.genre==='fenêtre')F.boite(cx,b.bas+s/2,AXE,b.large-2*s,s,e,o)
  const g=F.geometrie(false);if(bois.userData.planches)debiter(g)
  cadre=mesh(g,bois,'Huisserie')
 }
 // Ombre de contact au pied du mur, côté jardin.
 function socle(){
  const c=document.createElement('canvas');c.width=4;c.height=64
  const k=c.getContext('2d'),d=k.createLinearGradient(0,0,0,64);d.addColorStop(0,'rgba(16,20,28,0)');d.addColorStop(1,'rgba(16,20,28,.5)');k.fillStyle=d;k.fillRect(0,0,4,64)
  const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});appuis=new T.Group();racine.add(appuis)
  for(const [a,b] of pleins(mur,0)){const o=new T.Mesh(new T.PlaneGeometry(b-a,.18),m);o.rotation.x=-Math.PI/2;o.position.set(X((a+b)/2),.005,AVANT-.09);o.userData.fin=b;appuis.add(o)}
 }
 // Ce qui reste à monter, en transparence, cerné de violet. fait : pièces déjà posées.
 function spectre(){
  retirer(fantome);fantome=new T.Group();racine.add(fantome)
  const n=pose?pose.k:maille?.userData.k||0,r=n<liste.length?liste[n].r:rangs(mur),u0=n<liste.length?liste[n].u:0
  for(let q=r;q<rangs(mur);q++){
   // Rangs identiques regroupés en une seule bande.
   let h=q+1;const cle=JSON.stringify(pleins(mur,q));if(q>r||!u0)while(h<rangs(mur)&&JSON.stringify(pleins(mur,h))===cle)h++
   for(let [a,b] of pleins(mur,q)){
    if(q===r)a=Math.max(a,u0)
    if(b-a<.01)continue
    const o=new T.Mesh(new T.PlaneGeometry(b-a,(h-q)*.2),voile);o.position.set(X((a+b)/2),(q+h)*.1,AVANT);o.rotation.y=Math.PI;fantome.add(o)
   }
   q=h-1
  }
  if(n>=liste.length)return
  const trait=(a,b,c,d)=>{const o=new T.Mesh(new T.BoxGeometry(Math.abs(c-a)+.016,Math.abs(d-b)+.016,.014),violet);o.position.set(X((a+c)/2),(b+d)/2,AVANT-.004);fantome.add(o)}
  const b=mur.baie,L=mur.long,H=mur.haut,g=b.u,d=b.u+b.large
  if(b.genre==='porte'){
   for(const [p,q] of pleins(mur,0)){trait(p,.008,q,.008);trait(p,.008,p,H);trait(q,.008,q,H);trait(p,H,q,H)}
  }else{
   trait(0,.008,L,.008);trait(0,.008,0,H);trait(L,.008,L,H);trait(0,H,g,H);trait(d,H,L,H);trait(g,b.bas,g,H);trait(d,b.bas,d,H);trait(g,b.bas,d,b.bas)
  }
 }
 function montrer(k){
  maille.userData.k=k
  for(const o of[maille,joints])o.geometry.setDrawRange(0,k?o.userData.fins[k-1]:0)
  const p=liste[k-1];for(const o of appuis.children)o.visible=!!p&&(p.r>0||p.u+p.l>=o.userData.fin-.01)
  cadre.visible=k>=appui
  ombrer(k)
 }
 // Boîtes qui font de l'ombre sur le chantier : le mur monté, l'amorce et les palettes.
 function ombrer(k){
  if(!lumiere?.ombres)return
  const z0=AVANT,z1=AXE+BLOC.epais/2,l=[],b=mur.baie,boite=(a,c,y0,y1)=>{if(y1-y0>.01&&c-a>.01)l.push([X(c),y0,z0,X(a),y1,z1])}
  if(mur.amorce)l.push([X(0),0,z0,ANGLE,mur.haut,z1])
  const p=liste[k-1],suite=liste[k],r=!p?0:suite&&suite.r===p.r?p.r:p.r+1,h=r*.2
  if(b.bas>.01)boite(0,mur.long,0,Math.min(h,b.bas))
  for(const [a,c] of pleins(mur,rangs(mur)-1))boite(a,c,b.bas,h)
  if(p&&r===p.r)for(const [a,c] of pleins(mur,r))boite(a,Math.min(c,p.u+p.l),h,h+.2)
  const mince=tas.filter(t=>t.k)
  for(const t of mince)l.push([t.x-.6,.0,t.z-.4,t.x+.6,.14+Math.ceil(t.k/PAR_LIT)*.192,t.z+.4])
  lumiere.ombres.poser(l,[4.6,10.66,mince.length?-7.4:z0-.02,-2.4])
 }
 function palette(x,z){
  const F=new Tas(soleil);for(const d of[-.54,0,.54])F.boite(x+d,.0575,z,.12,.115,.8);for(let i=0;i<6;i++)F.boite(x,.1275,z+.345-i*.138,1.2,.025,.11)
  const g=F.geometrie(false);if(bois.userData.planches)debiter(g);return mesh(g,bois,'Palette')
 }
 function empiler(n,tete){
  const libres=PALETTES.filter(([x,z])=>!tete||Math.hypot(tete.x-x,tete.z-z)>1.15)
  let i=0
  while(n>0&&libres[i]){
   const [x,z]=libres[i++],m=Math.min(n,PAR_LIT*LITS),B=new Tas(soleil)
   for(let k=0;k<m;k++){const lit=Math.floor(k/PAR_LIT),q=k%PAR_LIT;B.bloc(x+.4-(q%3)*.4,.14+.095+lit*.192,z-.3+Math.floor(q/3)*.2,.39,.84+.18*hasard(k*7+x*13));B.fin()}
   const o=mesh(B.geometrie(true),blocs,'Blocs en trop',true);o.userData.fins=B.fins
   tas.push({x,z,n:m,k:0,o,p:palette(x,z)});n-=m
  }
 }
 // Blocs en vol : au plus trois à la fois, au-dessus de leur place.
 const vols=[]
 function vol(l){
  let v=vols.find(v=>v.libre&&v.l===l)
  if(!v){const B=new Tas(()=>1);B.bloc(0,0,0,l-.01,.95);v={l,o:new T.Mesh(B.geometrie(true),blocs),libre:true};v.o.frustumCulled=false;v.o.visible=false;racine.add(v.o);vols.push(v)}
  v.libre=false;return v
 }
 function vider(){
  if(pose)for(const v of pose.enVol){v.v.libre=true;v.v.o.visible=false}
  pose=null
  for(const t of tas){retirer(t.o);retirer(t.p)}
  tas=[];montrer(0);spectre()
 }
 // Lance la pose. tete : position de la personne, pour ne pas poser une palette sur ses pieds.
 function monter(n,{tete=null,cue=()=>{},fini=()=>{}}={}){
  vider()
  const r=poser(mur,n),nb=r.pieces+r.reste
  pose={...r,k:0,j:0,t:0,suivant:0,pas:Math.min(.085,9/Math.max(1,nb)),chute:.24,enVol:[],cue,fini,tete,dernier:-1}
 }
 function cible(i){
  if(i<pose.pieces){const p=liste[i];return {x:X(p.u+p.l/2),y:.01+p.r*.2+.095,z:AXE,l:p.l}}
  let k=i-pose.pieces
  for(const t of tas){if(k<t.n){const lit=Math.floor(k/PAR_LIT),q=k%PAR_LIT;return {x:t.x+.4-(q%3)*.4,y:.14+.095+lit*.192,z:t.z-.3+Math.floor(q/3)*.2,l:.4,t}}k-=t.n}
  return null
 }
 // À chaque image. Rend vrai tant que le mur n'est pas fini.
 function avancer(dt){
  if(!pose)return false
  const p=pose,nb=p.pieces+p.reste;p.t+=Math.min(.6,dt)
  // Les palettes arrivent quand le mur est complet.
  if(p.reste&&!tas.length&&p.k>=p.pieces){empiler(p.reste,p.tete);p.suivant=Math.max(p.suivant,p.t+.35)}
  while(p.j<nb&&p.t>=p.suivant&&p.enVol.length<4){
   if(p.j>=p.pieces&&!tas.length)break
   const c=cible(p.j);if(!c){p.j=nb;break}
   const v=vol(c.l);p.enVol.push({v,c,i:p.j,t0:p.suivant});p.j++;p.suivant=Math.max(p.suivant+p.pas,p.t-.1)
  }
  let change=false
  p.enVol=p.enVol.filter(e=>{
   const a=(p.t-e.t0)/p.chute
   if(a>=1){
    e.v.libre=true;e.v.o.visible=false;change=true
    if(e.i<p.pieces)p.k=Math.max(p.k,e.i+1);else{const t=e.c.t;t.k++;t.o.geometry.setDrawRange(0,t.o.userData.fins[t.k-1])}
    p.cue('stone',.34+.12*hasard(e.i));return false
   }
   e.v.o.visible=true;e.v.o.position.set(e.c.x,e.c.y+.32*(1-a)*(1-a),e.c.z);return true
  })
  if(change){montrer(p.k);const s=liste[p.k-1],f=liste[p.k];if(!f||s&&f.r>s.r||p.k<2)spectre()}
  if(p.j>=nb&&!p.enVol.length){const {complet,reste,poses,fini}=p,r={complet,reste,poses};maille.userData.k=p.k;pose=null;montrer(r.complet?liste.length:maille.userData.k);spectre();fini(r)}
  return !!pose
 }
 // Tout de suite, sans attendre la chute des blocs.
 function finir(){for(let i=0;pose&&i<6000;i++)avancer(.1)}
 return {racine,choisir,vider,monter,avancer,finir,
  get enCours(){return !!pose},
  // Blocs entamés jusqu'ici, pour le compteur du panneau.
  get poses(){const k=maille?.userData.k||0;return k?total[k-1]:0},
  // Emprise au sol des parties pleines et des palettes, pour les déplacements.
  get obstacles(){
   const l=pleins(mur,0).map(([a,b])=>[X(b),AVANT,X(a),AXE+BLOC.epais/2]);if(mur.amorce)l.push([X(0),AVANT,ANGLE,AXE+BLOC.epais/2])
   return [...l,...tas.map(t=>[t.x-.6,t.z-.4,t.x+.6,t.z+.4])]
  },
  repere:{x:ANGLE,z:AVANT},
  get decalage(){return mur.amorce}
 }
}
