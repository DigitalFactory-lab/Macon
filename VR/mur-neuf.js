// Le mur de la mission « Combien de blocs ? » : il se monte bloc par bloc, à joints croisés, dans le chantier déjà éclairé.
// Le parement a sa carte de lumière (sources/paysage/mur_neuf.py et abri.py). Les autres faces ont leur lumière par sommet.
import * as T from './three.js'
import {geom} from './model.js?v=28'
import {concrete,blockFinish} from './matieres.js?v=15'
import {debiter} from './planches.js?v=25'
import {BLOC,PALETTE,RETOUR,pieces,poser,retour,compte,pleins,rangs,contour} from './murs.js?v=32'

// Tout se construit dans le repère du séjour : le mur suit x, son angle gauche est en ANGLE, x diminue vers la
// droite, et la personne se tient du côté des z négatifs. Le mur du jardin est ensuite tourné d'un quart de tour.
const ANGLE=10.63,AXE=-4.655,AVANT=AXE-BLOC.epais/2
const FACADE=-1.75,GAUCHE=-9.8
const PLACE=4,DIRECT=[1.62,1.43,1.22]
const VIOLET=0x8c4292,AMBRE=0xffc24a
// jour : lumière d'une face selon son orientation dans le chantier, rouge, vert, bleu, part du soleil.
// plein : part du soleil d'un parement dégagé, sur 255. zone : où l'ombre du mur peut tomber, et loin avec des palettes.
// retour : place de la palette où retournent les blocs en trop, entre la porte et le bout déjà monté ; la seconde sert si quelqu'un se tient sur la première.
const LIEUX={
 sejour:{fichier:'mur-neuf.dat?v=1',lignes:134,plein:117,scelle:true,sol:0,zone:[4.6,10.66,AVANT-.02,-2.4],loin:[4.6,10.66,-7.4,-2.4],retour:[[8.25,-5.4],[9.98,-6.6]],
  jour:{'0,1,0':[1.62,1.55,1.50,.679],'0,-1,0':[.10,.09,.08,0],'1,0,0':[1.25,1.16,1.07,.575],'-1,0,0':[.30,.32,.34,0],'0,0,1':[.29,.31,.34,0],'0,0,-1':[1.10,1.03,.96,.457]}},
 jardin:{fichier:'abri.dat?v=1',lignes:219,plein:147,tourne:true,sol:-.115,zone:[-4.3,-1.4,-13.7,-8.1],loin:[-4.3,5.2,-13.9,-7.9],
  jour:{'0,1,0':[1.53,1.47,1.42,.678],'0,-1,0':[.30,.26,.22,0],'1,0,0':[1.25,1.13,1.03,.575],'-1,0,0':[.28,.30,.29,0],'0,0,1':[.37,.37,.38,0],'0,0,-1':[1.01,.93,.84,.457]},
  // Dalle de l'abri : x, z et hauteur. Livraison des palettes, à gauche du mur ; la quatrième place sert si quelqu'un se tient sur une autre.
  dalle:{x:[-4.2,-1.55],z:[-13.6,-9.6],y:[-.18,0],ligne:134,rangs:85},livraison:[[.55,-9.55],[1.95,-9.55],[3.35,-9.55],[-1.35,-8.1]]}
}
const code=x=>Math.round(255*Math.sqrt(Math.min(1,Math.max(0,x)/2.25)))
const hasard=n=>{const s=Math.sin(n*127.1+31.7)*43758.5453;return s-Math.floor(s)}
const PAR_LIT=12,LIT=.192,PLATEAU=.14

// Boîtes assemblées dans une seule géométrie. soleil(u,y) : part du parement au soleil à cet endroit.
// tourne : le quart de tour du mur du jardin. ici : les coordonnées sont déjà celles du chantier.
class Tas{
 constructor(lieu,soleil=()=>1,{ici=false,seul=false}={}){this.lieu=lieu;this.soleil=soleil;this.tourne=lieu.tourne&&!ici;this.seul=seul;this.p=[];this.n=[];this.uv=[];this.c=[];this.u=[];this.l=[];this.fins=[]}
 // parement : la face avant suit la carte. bord : bout du mur exposé à gauche. creux : paroi d'alvéole. dessus : place d'un point du dessus dans la carte.
 boite(x,y,z,l,h,e,{ton=1,teinte=[1,1,1],parement=false,bord=true,creux=false,ombre=1,trame=1.025,dessus=null}={}){
  const g=new T.BoxGeometry(l,h,e),{position:q,normal:m}=g.attributes,{jour,lignes}=this.lieu
  for(const i of g.index.array){
   const a=x+q.getX(i),b=y+q.getY(i),c=z+q.getZ(i),N=[m.getX(i),m.getY(i),m.getZ(i)].map(v=>Math.round(v)+0),face=N.join()
   if(this.tourne){this.p.push(...(this.seul?[-c,b,a]:[FACADE+AVANT-c,b,a-ANGLE+GAUCHE]));this.n.push(-N[2]*127,N[1]*127,N[0]*127,0)}
   else{this.p.push(a,b,c);this.n.push(N[0]*127,N[1]*127,N[2]*127,0)}
   this.uv.push((N[0]?-c:a)/trame,(N[1]?-c:b)/trame)
   this.c.push(...teinte.map(t=>Math.min(255,238*ton*t)))
   if(parement&&!creux&&face==='0,0,-1'){
    this.u.push(Math.max(0,ANGLE-a)/PLACE,Math.max(0,b)/2*128/lignes);this.l.push(0,0,0,0);continue
   }
   if(dessus&&face==='0,1,0'){this.u.push(...dessus(a,c));this.l.push(0,0,0,0);continue}
   this.u.push(.5,132/lignes)
   const J=jour[this.tourne?[-N[2]+0,N[1],N[0]].join():face],cache=creux&&!N[1],vu=cache||!bord&&N[0]===1?0:parement?this.soleil(ANGLE-a,b):1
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
// Place d'un bloc sur sa palette : trois dans la longueur, quatre dans la largeur, cinq lits.
const surPalette=({x,z,sol},k)=>[x+.4-(k%PAR_LIT%3)*.4,sol+PLATEAU+.095+Math.floor(k/PAR_LIT)*LIT,z-.3+Math.floor(k%PAR_LIT/3)*.2]
// Un bloc en trop, en secondes : il se pose sur le mur fini, n'y a pas sa place, puis saute sur la palette.
const TROP={chute:.2,arret:.1,saut:.6,pas:.115,palette:.25}

export async function murNeuf(scene,lumiere){
 for(const l of Object.values(LIEUX)){
  const octets=new Uint8Array(await geom('chantier/'+l.fichier))
  l.carte=new T.DataTexture(octets,256,l.lignes);l.carte.colorSpace=T.SRGBColorSpace;l.carte.magFilter=l.carte.minFilter=T.LinearFilter;l.carte.channel=1;l.carte.needsUpdate=true
  l.soleil=(u,y)=>octets[(Math.min(127,Math.max(0,Math.floor(y*64)))*256+Math.min(255,Math.max(0,Math.floor(u*64))))*4+3]/l.plein
 }
 const deja=n=>scene.getObjectByName(n)?.material
 // Avec l'ancien rendu (?qualite=normale), une matière simple suffit.
 const simple=(nom,map)=>{const m=new T.MeshBasicMaterial({map,vertexColors:true,color:nom==='bloc'?0xe6e4e0:0xffffff});if(nom==='bloc')blockFinish(m);return m}
 const matiere=nom=>lumiere?.neuf?lumiere.neuf(nom,LIEUX.sejour.carte,deja(nom)?.map):simple(nom,deja(nom)?.map)
 const blocs=matiere('bloc'),mortier=matiere('joint'),bois=matiere('bois'),beton=matiere('dalle')
 const racine=new T.Group();racine.name='Mur neuf';scene.add(racine)
 // Voile, contour et ombre de contact : dessinés dans le repère du séjour, puis déplacés d'un bloc.
 const aides=new T.Group();racine.add(aides)
 const violet=new T.MeshBasicMaterial({color:VIOLET}),ambre=new T.MeshBasicMaterial({color:AMBRE}),voile=new T.MeshBasicMaterial({color:0xcdbcf0,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false})
 let mur=null,lieu=null,liste=[],total=[],maille=null,joints=null,amorce=null,cadres=[],appuis=null,fantome=null,cerne=null,abri=null,palettes=[],pose=null
 const X=u=>ANGLE-u
 // D'une boîte du repère du séjour [x0,y0,z0,x1,y1,z1] à une boîte du chantier.
 const monde=([a,b,c,d,e,f])=>lieu.tourne?[FACADE+AVANT-f,b,a-ANGLE+GAUCHE,FACADE+AVANT-c,e,d-ANGLE+GAUCHE]:[a,b,c,d,e,f]
 const retirer=o=>{if(!o)return;o.removeFromParent();o.traverse(m=>m.geometry?.dispose())}
 const mesh=(g,m,nom,decouper=false)=>{const o=new T.Mesh(g,m);o.name=nom;o.renderOrder=-28;o.frustumCulled=false;if(decouper)g.setDrawRange(0,0);racine.add(o);return o}

 // Une pièce du mur et le mortier qui l'accompagne : sous le bloc, et à sa droite s'il a un voisin.
 function maconner(B,J,{u,l,r},n,voisin){
  // Le bout gauche d'une pièce ne voit le jour qu'au bord d'une ouverture, ou au bout d'un mur libre.
  const y=.01+r*.2+.095,x=X(u+l/2),bord=(u>.01||!lieu.scelle)&&pleins(mur,r).some(([a])=>Math.abs(a-u)<.01)
  B.bloc(x,y,AXE,l-.01,.84+.18*hasard(n*3+mur.long*7),{parement:true,bord})
  J.boite(x,r*.2+.005,AXE,l,.012,.182,{parement:true,bord:false,...MORTIER})
  if(voisin)J.boite(X(u+l),y,AXE,.012,.19,.182,{parement:true,bord:false,...MORTIER})
  if(!lieu.scelle)return
  // Deux centimètres de jeu contre le mur de la maison : du mortier. À droite, le bout déjà monté ou la cloison.
  if(u<.01)J.boite(ANGLE+.01,y,AXE,.03,.2,.182,{bord:false,ombre:.55,...MORTIER})
  if(u+l>mur.long-.01){if(mur.amorce)J.boite(X(mur.long),y,AXE,.012,.19,.182,{parement:true,bord:false,...MORTIER});else cloison(J,r)}
 }
 // Trois centimètres de jeu contre la cloison d'un mètre.
 const cloison=(J,r)=>{if(r<5)J.boite(X(mur.long+mur.amorce)-.017,.01+r*.2+.095,AXE+.022,.036,.2,.138,{bord:false,ombre:.8,...MORTIER})}
 function choisir(m){
  mur=m;lieu=LIEUX[m.lieu];liste=pieces(m);total=compte(m)
  for(const k of[blocs,mortier,bois,beton])k.lightMap=lieu.carte
  aides.rotation.y=lieu.tourne?-Math.PI/2:0;aides.position.set(lieu.tourne?FACADE+AVANT:0,0,lieu.tourne?GAUCHE-ANGLE:0);aides.updateMatrixWorld(true)
  pose=null;for(const v of vols)v.o.visible=false
  for(const o of[maille,joints,amorce,appuis,fantome,cerne,abri,...cadres.map(c=>c.o),...palettes.flatMap(p=>[p.o,p.p])])retirer(o)
  const B=new Tas(lieu,lieu.soleil),J=new Tas(lieu,lieu.soleil)
  liste.forEach((p,i)=>{
   const q=liste[i+1],voisin=q&&q.r===p.r&&Math.abs(q.u-p.u-p.l)<.01
   maconner(B,J,p,i,voisin);B.fin();J.fin()
  })
  maille=mesh(B.geometrie(true),blocs,'Blocs neufs',true);maille.userData.fins=B.fins
  joints=mesh(J.geometrie(false),mortier,'Mortier neuf',true);joints.userData.fins=J.fins
  temoin();dalle();cadres=m.baies.map(huisserie);socle();fantome=null
  palettes=m.commande?lieu.livraison.map((l,n)=>palette(l,n,PALETTE)):(lieu.retour||[]).slice(0,1).map(l=>palette(l,0,RETOUR.avant+RETOUR.blocs))
  vider()
 }
 // Bout de mur déjà monté, à droite et au soleil : le binôme y compte les blocs.
 function temoin(){
  amorce=cerne=null
  if(!mur.amorce)return
  const A=new Tas(lieu,lieu.soleil),K=new Tas(lieu,lieu.soleil),L=mur.long+mur.amorce
  amorce=new T.Group();racine.add(amorce)
  for(let r=0;r<rangs(mur);r++){
   const y=.01+r*.2+.095
   for(let u=mur.long;u<L-.01;){
    const d=r%2?.2:0,fin=Math.min(L,Math.round((Math.floor((u+d)/.4+1e-6)+1)*400-d*1000)/1000),w=fin-u,x=X(u+w/2)
    A.bloc(x,y,AXE,w-.01,.84+.18*hasard(r*5+u*31),{parement:true,bord:u<mur.long+.01});K.boite(x,r*.2+.005,AXE,w,.012,.182,{parement:true,bord:false,...MORTIER})
    if(fin<L-.01)K.boite(X(fin),y,AXE,.012,.19,.182,{parement:true,bord:false,...MORTIER})
    u=fin
   }
   cloison(K,r)
  }
  for(const [t,mat,g] of[[A,blocs,true],[K,mortier,false]]){const o=new T.Mesh(t.geometrie(g),mat);o.renderOrder=-28;o.frustumCulled=false;amorce.add(o)}
  // La cloison voisine est dans le même plan : un trait clair montre où s'arrête le bout à compter.
  cerne=new T.Group();aides.add(cerne)
  for(const [a,b,c,d] of [[mur.long,.008,L,.008],[mur.long,mur.haut,L,mur.haut],[mur.long,.008,mur.long,mur.haut],[L,.008,L,mur.haut]])trait(cerne,ambre,a,b,c,d,.006)
 }
 function trait(groupe,m,a,b,c,d,avance){const o=new T.Mesh(new T.BoxGeometry(c-a+.016,d-b+.016,.014),m);o.position.set(X((a+c)/2),(b+d)/2,AVANT-avance);groupe.add(o)}
 // Dalle de l'abri de jardin, posée sur la terre.
 function dalle(){
  abri=null
  const d=lieu.dalle
  if(!d)return
  const F=new Tas(lieu,()=>1,{ici:true}),[x0,x1]=d.x,[z0,z1]=d.z,[y0,y1]=d.y
  F.boite((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,{ton:.69,teinte:[1,.985,.955],trame:3.65,
   dessus:(a,c)=>[(.5+(z1-c)/(z1-z0)*127)/256,(d.ligne+.5+(x1-a)/(x1-x0)*(d.rangs-1))/lieu.lignes]})
  abri=mesh(F.geometrie(false),beton,'Dalle neuve')
 }
 // Cadre en bois dans une ouverture. Celui d'une fenêtre attend les rangs qui le portent.
 function huisserie(b){
  const F=new Tas(lieu,lieu.soleil),s=.07,e=.12,cx=X(b.u+b.large/2),h=b.haut-b.bas,o={parement:true,ombre:1}
  for(const d of[-1,1])F.boite(cx+d*(b.large-s)/2,b.bas+h/2,AXE,s,h,e,o)
  F.boite(cx,b.haut-s/2,AXE,b.large-2*s,s,e,o)
  if(b.genre==='fenêtre')F.boite(cx,b.bas+s/2,AXE,b.large-2*s,s,e,o)
  const g=F.geometrie(false);if(bois.userData.planches)debiter(g)
  return {o:mesh(g,bois,'Huisserie'),appui:liste.filter(p=>(p.r+1)*.2<=b.bas+.01).length}
 }
 // Ombre de contact au pied du mur, du côté de la personne.
 function socle(){
  const c=document.createElement('canvas');c.width=4;c.height=64
  const k=c.getContext('2d'),d=k.createLinearGradient(0,0,0,64);d.addColorStop(0,'rgba(16,20,28,0)');d.addColorStop(1,'rgba(16,20,28,.5)');k.fillStyle=d;k.fillRect(0,0,4,64)
  const m=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false});appuis=new T.Group();aides.add(appuis)
  for(const [a,b] of pleins(mur,0)){const o=new T.Mesh(new T.PlaneGeometry(b-a,.18),m);o.rotation.x=-Math.PI/2;o.position.set(X((a+b)/2),.005,AVANT-.09);o.userData.fin=b;appuis.add(o)}
 }
 // Ce qui reste à monter, en transparence, cerné de violet.
 function spectre(){
  retirer(fantome);fantome=new T.Group();aides.add(fantome)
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
  for(const [a,b,c,d] of contour(mur))trait(fantome,violet,a,Math.max(.008,b),c,Math.max(.008,d),.004)
 }
 function montrer(k){
  maille.userData.k=k
  for(const o of[maille,joints])o.geometry.setDrawRange(0,k?o.userData.fins[k-1]:0)
  const p=liste[k-1];for(const o of appuis.children)o.visible=!!p&&(p.r>0||p.u+p.l>=o.userData.fin-.01)
  for(const c of cadres)c.o.visible=k>=c.appui
  if(cerne)cerne.visible=k<liste.length
  ombrer(k)
 }
 // Boîtes qui font de l'ombre sur le chantier : le mur monté, le bout déjà monté et les palettes.
 function ombrer(k){
  if(!lumiere?.ombres)return
  const z0=AVANT,z1=AXE+BLOC.epais/2,l=[],boite=(a,c,y0,y1)=>{if(y1-y0>.01&&c-a>.01)l.push(monde([X(c),y0,z0,X(a),y1,z1]))}
  if(mur.amorce)l.push(monde([X(mur.long+mur.amorce),0,z0,X(mur.long),mur.haut,z1]))
  const p=liste[k-1],suite=liste[k],r=!p?0:suite&&suite.r===p.r?p.r:p.r+1
  // Rangs finis, regroupés tant que leurs parties pleines sont les mêmes ; puis le rang en cours.
  for(let q=0;q<r;q++){let h=q+1;const cle=JSON.stringify(pleins(mur,q));while(h<r&&JSON.stringify(pleins(mur,h))===cle)h++;for(const [a,c] of pleins(mur,q))boite(a,c,q*.2,h*.2);q=h-1}
  if(p&&r===p.r)for(const [a,c] of pleins(mur,r))boite(a,Math.min(c,p.u+p.l),r*.2,r*.2+.2)
  const servies=palettes.filter(t=>t.k).flatMap(volumes)
  l.splice(lumiere.ombres.boites-servies.length)
  lumiere.ombres.poser([...l,...servies],servies.length?lieu.loin:lieu.zone)
 }
 // Ce qu'une palette cache du soleil. Une palette qui se remplit : ses lits complets, les rangées de trois finies sur le
 // dessus, puis la rangée commencée. Les places encore vides restent au soleil.
 function volumes(t){
  const haut=n=>PLATEAU+n*LIT,boite=(a,b,z0=-.4,z1=.4,x0=-.6)=>[t.x+x0,t.sol+t.h+a,t.z+z0,t.x+.6,t.sol+t.h+b,t.z+z1]
  if(mur.commande)return [boite(0,haut(Math.ceil(t.k/PAR_LIT)))]
  const lits=Math.floor(t.k/PAR_LIT),dessus=t.k%PAR_LIT,z=Math.floor(dessus/3)*.2-.4,l=[boite(0,haut(lits))]
  if(dessus>2)l.push(boite(haut(lits),haut(lits+1),-.4,z))
  if(dessus%3)l.push(boite(haut(lits),haut(lits+1),z,z+.2,.6-dessus%3*.4))
  return l
 }
 // Palette de charge blocs, préparée d'avance et cachée jusqu'à la livraison. h : hauteur au-dessus du sol quand elle arrive.
 function palette([x,z],n,charge){
  const sol=lieu.sol,F=new Tas(lieu,()=>1,{ici:true}),B=new Tas(lieu,()=>1,{ici:true})
  for(const d of[-.54,0,.54])F.boite(x+d,sol+.0575,z,.12,.115,.8);for(let i=0;i<6;i++)F.boite(x,sol+.1275,z+.345-i*.138,1.2,.025,.11)
  for(let k=0;k<charge;k++){B.bloc(...surPalette({x,z,sol},k),.39,.84+.18*hasard(k*7+n*13));B.fin()}
  const g=F.geometrie(false);if(bois.userData.planches)debiter(g)
  const p=mesh(g,bois,'Palette'),o=mesh(B.geometrie(true),blocs,'Blocs livrés',true);o.userData.fins=B.fins;p.visible=o.visible=false
  return {x,z,sol,origine:[x,z],h:0,k:0,o,p}
 }
 function placerPalette(t,[x,z],h=0){t.x=x;t.z=z;t.h=h;for(const o of[t.o,t.p])o.position.set(x-t.origine[0],h,z-t.origine[1])}
 function charger(t,k){t.k=k;t.o.visible=k>0;if(k)t.o.geometry.setDrawRange(0,t.o.userData.fins[k-1])}
 function livrer(nb,tete){
  const libres=palettes.filter(({x,z})=>!tete||Math.hypot(tete.x-x,tete.z-z)>1.1),l=[...libres,...palettes.filter(p=>!libres.includes(p))].slice(0,nb)
  for(const t of l){t.p.visible=true;charger(t,PALETTE)}
  return l
 }
 // Blocs en vol : quatre à la fois pendant la pose, au-dessus de leur place ou venant de la palette ; huit quand ils y retournent.
 const vols=[]
 function vol(l){
  let v=vols.find(v=>v.libre&&v.l===l&&v.lieu===lieu)
  if(!v){const B=new Tas(lieu,()=>1,{seul:true});B.bloc(0,0,0,l-.01,.95);v={l,lieu,o:new T.Mesh(B.geometrie(true),blocs),libre:true};v.o.frustumCulled=false;v.o.visible=false;racine.add(v.o);vols.push(v)}
  v.libre=false;v.o.rotation.set(0,0,0);return v
 }
 function vider(){
  for(const v of vols){v.libre=true;v.o.visible=false}
  pose=null
  for(const t of palettes){t.p.visible=false;charger(t,0)}
  montrer(0);spectre()
 }
 // Lance la pose de n blocs. Avec une commande, ils arrivent sur des palettes entières et partent de là.
 // S'il y a trop de blocs, une palette arrive quand le mur est complet et ils y retournent.
 // tete : position de la personne, pour ne pas poser une palette sur ses pieds. livre : une palette vient d'arriver.
 function monter(n,{tete=()=>null,cue=()=>{},livre=()=>{},fini=()=>{}}={}){
  vider()
  const r=poser(mur,n)
  pose={...r,k:0,j:0,t:0,suivant:mur.commande?.9:0,pas:Math.min(.085,9/Math.max(1,r.pieces)),chute:mur.commande?.42:.24,enVol:[],cue,livre,fini,tete,pris:0,servies:mur.commande?livrer(n/PALETTE,tete()):[],trop:retour(mur,n),rendus:[],rendu:0}
  if(pose.servies.length){cue('stone',.6);ombrer(0)}
 }
 // Le bloc suivant quitte la palette, du dessus vers le dessous. Deux demi-blocs sortent d'un seul bloc.
 function prendre(i){
  const p=pose;let de=null
  while(p.pris<total[i]){const t=p.servies.find(t=>t.k);if(!t)break;de=surPalette(t,t.k-1);charger(t,t.k-1);p.pris++;p.de=de}
  return de||p.de||null
 }
 // Les blocs en trop, une fois le mur complet. Rend vrai tant qu'il en reste à ranger.
 function rendre(p){
  const t=palettes[0]
  if(!t||p.rendu>=p.trop)return false
  if(p.debut===undefined){
   const q=p.tete(),libre=lieu.retour.find(([x,z])=>!q||Math.hypot(q.x-x,q.z-z)>1.1)||lieu.retour[0]
   // Ils se présentent à la place du rang suivant, qui n'existe pas.
   p.debut=p.t;p.libre=libre;p.places=liste.filter(q=>q.r===rangs(mur)-2&&q.l>.3).map(q=>q.u+q.l/2);t.p.visible=true;charger(t,RETOUR.avant)
  }
  const e=p.t-p.debut,b=Math.min(1,e/TROP.palette)
  if(!p.arrivee){placerPalette(t,p.libre,.6*(1-b*b));if(b===1){p.arrivee=true;p.cue('stone',.6);p.livre()}}
  for(let i=p.rendu;i<p.trop;i++){
   const s=e-TROP.palette-.05-i*TROP.pas
   if(s<0)break
   const v=p.rendus[i]||=vol(.4),[x,y,z]=monde([X(p.places[i%p.places.length]),rangs(mur)*.2+.105,AXE,0,0,AXE]),a=(s-TROP.chute-TROP.arret)/TROP.saut
   if(a>=1){v.libre=true;v.o.visible=false;p.rendu=i+1;charger(t,RETOUR.avant+i+1);p.cue('stone',.34+.12*hasard(i));continue}
   v.o.visible=true
   if(a<=0){const b=Math.max(0,1-s/TROP.chute);v.o.position.set(x,y+.32*b*b,z);continue}
   // Saut : un quart de mètre au-dessus du mur, pour passer devant sans le toucher, puis la chute.
   const [X1,Y1,Z1]=surPalette(t,RETOUR.avant+i),tour=Math.sin(Math.PI*a)*(hasard(i+5)-.5)
   v.o.position.set(x+(X1-x)*a,y+1.9*a-(1.9+y-Y1)*a*a,z+(Z1-z)*a);v.o.rotation.set(0,tour*1.1,tour*.6)
  }
  ombrer(p.k)
  return p.rendu<p.trop
 }
 // À chaque image. Rend vrai tant que le mur n'est pas fini.
 function avancer(dt){
  if(!pose)return false
  const p=pose;p.t+=Math.min(.6,dt)
  while(p.j<p.pieces&&p.t>=p.suivant&&p.enVol.length<4){
   const q=liste[p.j],[x,y,z]=monde([X(q.u+q.l/2),.01+q.r*.2+.095,AXE,0,0,AXE]),v=vol(q.l)
   p.enVol.push({v,c:{x,y,z},de:p.servies.length?prendre(p.j):null,i:p.j,t0:p.suivant});p.j++;p.suivant=Math.max(p.suivant+p.pas,p.t-.1)
  }
  let change=false
  p.enVol=p.enVol.filter(({v,c,de,i,t0})=>{
   const a=(p.t-t0)/p.chute
   if(a>=1){v.libre=true;v.o.visible=false;change=true;p.k=Math.max(p.k,i+1);p.cue('stone',.34+.12*hasard(i));return false}
   v.o.visible=true
   if(de){const b=a*a*(3-2*a);v.o.position.set(de[0]+(c.x-de[0])*b,de[1]+(c.y-de[1])*b+Math.sin(Math.PI*b)*.7,de[2]+(c.z-de[2])*b);v.o.rotation.y=(1-b)*Math.PI/2}
   else{v.o.position.set(c.x,c.y+.32*(1-a)*(1-a),c.z);v.o.rotation.y=0}
   return true
  })
  if(change){montrer(p.k);const s=liste[p.k-1],f=liste[p.k];if(!f||s&&f.r>s.r||p.k<2)spectre()}
  if(p.j>=p.pieces&&!p.enVol.length&&!rendre(p)){
   // Un bloc entamé pour un demi quitte aussi la palette.
   const {complet,fini}=p;maille.userData.k=p.k;pose=null;montrer(complet?liste.length:maille.userData.k);spectre();fini()
  }
  return !!pose
 }
 // Tout de suite, sans attendre la chute des blocs.
 function finir(){for(let i=0;pose&&i<6000;i++)avancer(.1)}
 return {racine,choisir,vider,monter,avancer,finir,
  get enCours(){return !!pose},
  // Place un groupe dans le plan du mur : x vers la droite depuis la partie à monter, y en haut, z vers la personne.
  placer(g){
   if(lieu.tourne){g.rotation.y=Math.PI/2;g.position.set(FACADE,0,GAUCHE)}
   else{g.rotation.y=Math.PI;g.position.set(ANGLE,0,AVANT)}
   g.updateMatrixWorld(true)
  },
  // Blocs restés sur les palettes, pour les essais.
  get restes(){return palettes.reduce((s,t)=>s+t.k,0)},
  // Emprise au sol du mur ou de la dalle, et des palettes, pour les déplacements : [x min, z min, x max, z max].
  get obstacles(){
   const z1=AXE+BLOC.epais/2,l=lieu.dalle?[[lieu.dalle.x[0],lieu.dalle.z[0],lieu.dalle.x[1],lieu.dalle.z[1]]]:pleins(mur,0).map(([a,b])=>[X(b),AVANT,X(a),z1])
   if(mur.amorce)l.push([X(mur.long+mur.amorce),AVANT,X(mur.long),z1])
   return [...l,...palettes.filter(t=>t.p.visible).map(t=>[t.x-.6,t.z-.4,t.x+.6,t.z+.4])]
  }
 }
}
