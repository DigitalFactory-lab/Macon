// Panneau de la mission « Combien de blocs ? » dans le casque. Il flotte à droite du mur, seul son contenu change.
import * as T from './three.js'
import {metres,PALETTE} from './murs.js?v=32'

const L=1000,H=760,TAILLE=1.26,ENCRE='#2f3a48',AMBRE='#ffc24a',CLAIR='#e4e0f0',BLEU='#5b60a8',VIOLET='#8c4292',GRIS='#4a5464'
// Zones à viser selon l'étape : [action, x, y, largeur, hauteur]. Un nombre ajoute au compte, « p » suivi d'un nombre aux palettes.
export function zones(e,commande=false){
 if(e.phase==='mesurer')return [['compter',58,618,884,106]]
 if(e.phase==='compter')return commande
  ?[['p-1',58,160,210,104],['p1',732,160,210,104],...[[-10,58],[-1,220],[1,630],[10,792]].map(([d,x])=>[d,x,358,150,104]),['monter',58,522,884,118],['mesurer',290,660,420,76]]
  :[...[-10,-1,1,10].map((d,i)=>[d,58+i*225,382,209,118]),['monter',58,522,884,118],['mesurer',290,660,420,76]]
 if(e.phase==='resultat'){
  if(e.resultat.etat!=='fini')return [['compter',58,618,884,106]]
  return commande?[['compter',58,618,432,106],['suivant',510,618,432,106]]:[['suivant',58,618,884,106]]
 }
 return []
}
export function sous(e,x,y,commande=false){return zones(e,commande).find(([,a,b,l,h])=>x>=a&&x<=a+l&&y>=b&&y<=b+h)?.[0]??null}
export function libelle(action,{dernier=false,commande=false}={}){
 if(typeof action==='number')return (action<0?'− ':'+ ')+Math.abs(action)
 return {'p-1':'− 1','p1':'+ 1',compter:'Nouvelle commande',monter:commande?'Livrer et monter':'Monter le mur',mesurer:'Revoir les mesures',suivant:dernier?'Revenir au mur 1':'Mur suivant'}[action]
}
// Les mots du résultat, les mêmes à l'écran et dans le casque. Le bon nombre n'y figure jamais.
export function bilan({etat,prevu},dernier){
 if(prevu!==undefined)return {titre:'Mur fini',texte:prevu?'Vous aviez prévu '+prevu+(prevu>1?' blocs de reste.':' bloc de reste.'):'Vous aviez prévu zéro bloc de reste.',suite:'Comptez ce qui reste sur les palettes.'}
 return {fini:{titre:'Mur fini',texte:'Le compte est bon.',suite:dernier?'Les murs sont montés.':'Échangez les rôles pour le mur suivant.'},
  manque:{titre:'Mur pas fini',texte:'Il manque des blocs.',suite:'Cherchez à deux d’où vient l’écart.'},
  trop:{titre:'Trop de blocs',texte:'Inutile de compter ceux de la palette.',suite:'Cherchez à deux d’où vient l’écart.'}}[etat]
}
// Pendant la pose. Quand des blocs repartent vers la palette, le titre est déjà celui du résultat.
export const pendant=e=>e.rend?{titre:'Trop de blocs',texte:'Ils retournent sur la palette.'}:{titre:'Le mur se monte'}
// Ce qu'on dit à la personne avant sa première mesure, quand rien n'est indiqué.
export const conseil=m=>m.amorce?['Choisis toi-même ce qu’il faut mesurer.','À droite, un bout de mur est déjà monté.','Ses blocs aident à trouver le nombre.']:['Choisis toi-même ce qu’il faut mesurer.','Ton collègue ne voit pas ce mur.','Décris-le-lui.']

export function panneau(scene){
 const toile=document.createElement('canvas');toile.width=L;toile.height=H
 const k=toile.getContext('2d'),carte=new T.CanvasTexture(toile);carte.colorSpace=T.SRGBColorSpace;carte.generateMipmaps=false;carte.minFilter=T.LinearFilter
 const racine=new T.Group();racine.name='Panneau';scene.add(racine)
 const face=new T.Mesh(new T.PlaneGeometry(L/1000*TAILLE,H/1000*TAILLE),new T.MeshBasicMaterial({map:carte,transparent:true,toneMapped:false}));face.rotation.x=-.05;racine.add(face)
 // Il flotte, comme les panneaux des autres missions. Le dos mince le garde visible quand on passe derrière.
 const dos=new T.Mesh(new T.BoxGeometry(L/1000*TAILLE-.1,H/1000*TAILLE-.1,.02),new T.MeshLambertMaterial({color:0x2f3a48}));dos.position.z=-.016;dos.rotation.x=-.05;racine.add(dos)
 const inverse=new T.Matrix4(),o=new T.Vector3(),d=new T.Vector3()
 // Le panneau change d'endroit avec le mur. vers : le point qu'il regarde.
 function placer([x,y,z],vers){racine.position.set(x,y,z);racine.rotation.y=Math.atan2(vers[0]-x,vers[1]-z);racine.updateMatrixWorld(true);inverse.copy(face.matrixWorld).invert()}
 const rond=(a,b,l,h,r,c)=>{k.fillStyle=c;k.beginPath();if(k.roundRect)k.roundRect(a,b,l,h,r);else k.rect(a,b,l,h);k.fill()}
 const texte=(s,a,b,t,c,p=600,al='center',max=L-96)=>{k.font=p+' '+t+'px Poppins, sans-serif';k.fillStyle=c;k.textAlign=al;k.textBaseline='middle';k.fillText(s,a,b,max)}
 const trait=b=>{k.fillStyle='rgba(255,255,255,.2)';k.fillRect(58,b,L-116,2)}
 let avant=''
 function dessiner({etat:e,mur,lignes,dernier,vise}){
  const commande=!!mur.commande,cle=JSON.stringify([e.phase,e.consigne,e.prises,e.libres.map(m=>m.numero),e.nombre,e.palettes,e.plafond,e.rend,e.resultat,mur.nom,vise])
  if(cle===avant)return
  avant=cle
  k.clearRect(0,0,L,H);rond(0,0,L,H,44,ENCRE)
  const Z=zones(e,commande),tour=e.commandes+(e.phase==='compter'?1:0)
  const bouton=(z,t,c,s=libelle(z[0],{dernier,commande}))=>{const actif=vise===z[0];rond(z[1],z[2],z[3],z[4],28,actif?AMBRE:c);texte(s,z[1]+z[3]/2,z[2]+z[4]/2+4,t,actif?ENCRE:'#fff',600,'center',z[3]-24)}
  const lien=z=>{const c=vise===z[0]?AMBRE:CLAIR,s=libelle(z[0]);texte(s,L/2,z[2]+36,38,c,500);const l=k.measureText(s).width;k.fillStyle=c;k.fillRect(L/2-l/2,z[2]+60,l,2)}
  if(e.phase==='mesurer'){
   texte(mur.nom.toUpperCase()+'   ·   MÈTRE RUBAN',58,64,36,AMBRE,600,'left')
   texte(e.consigne,58,136,54,e.alerte?AMBRE:'#fff',600,'left')
   const ligne=(i,nom,v)=>{const b=236+i*94;trait(b-47);texte(nom,58,b+3,46,CLAIR,500,'left',620);texte(v===null?'…':metres(v),L-58,b+3,52,'#fff',700,'right',300)}
   if(mur.guide)lignes.forEach(({cle,nom},i)=>ligne(i,nom,e.prises[cle]))
   else if(e.libres.length)e.libres.forEach((m,i)=>ligne(i,'Mesure '+m.numero,m.valeur))
   else{trait(189);conseil(mur).forEach((s,i)=>texte(s,58,262+i*82,42,CLAIR,500,'left'))}
   bouton(Z[0],50,e.toutes?VIOLET:BLEU,commande?'Commander les blocs':'Entrer le nombre de blocs')
  }else if(e.phase==='compter'&&commande){
   texte(tour>1?'COMMANDE '+tour:'LA COMMANDE',L/2,58,36,AMBRE)
   texte('Palettes de '+PALETTE+' blocs',L/2,120,44,CLAIR,500);texte(String(e.palettes),L/2,216,112,'#fff',700)
   bouton(Z[0],54,BLEU);bouton(Z[1],54,BLEU)
   texte('Blocs qui resteront',L/2,320,44,CLAIR,500);texte(String(e.nombre),L/2,414,112,'#fff',700,'center',230)
   for(const z of Z.slice(2,6))bouton(z,50,BLEU)
   bouton(Z[6],58,e.palettes?VIOLET:GRIS);lien(Z[7])
  }else if(e.phase==='compter'){
   texte(tour>1?'COMMANDE '+tour:'COMBIEN DE BLOCS ?',L/2,64,36,AMBRE);texte(String(e.nombre),L/2,214,220,'#fff',700)
   if(e.plafond)texte('200 au maximum. Vérifiez votre calcul.',L/2,344,38,AMBRE,500)
   for(const z of Z.slice(0,4))bouton(z,58,BLEU)
   bouton(Z[4],58,e.nombre?VIOLET:GRIS);lien(Z[5])
  }else if(e.phase==='monter'){
   const p=pendant(e);texte(mur.nom.toUpperCase(),L/2,64,36,AMBRE)
   if(p.texte){texte(p.titre,L/2,212,112,AMBRE,700);texte(p.texte,L/2,346,50,CLAIR,500)}else texte(p.titre,L/2,350,96,'#fff',700)
   if(commande)texte('Les palettes sont à gauche du mur.',L/2,462,46,CLAIR,500)
  }else{
   const b=bilan(e.resultat,dernier),juste=e.resultat.etat==='fini'
   texte(mur.nom.toUpperCase()+(tour>1?'   ·   COMMANDE '+tour:''),L/2,64,36,AMBRE)
   texte(b.titre,L/2,212,112,juste?'#fff':AMBRE,700);texte(b.texte,L/2,346,50,CLAIR,500)
   trait(432);texte(b.suite,L/2,522,46,commande&&juste?AMBRE:'#fff',500)
   for(const z of Z)bouton(z,z[3]>500?56:42,z[0]==='suivant'?VIOLET:BLEU)
  }
  carte.needsUpdate=true
 }
 // Point du panneau touché par un rayon de la scène, en pixels du dessin.
 function toucher(rayon){
  o.copy(rayon.origin).applyMatrix4(inverse);d.copy(rayon.direction).transformDirection(inverse)
  if(o.z<=0||d.z>=-.01)return null
  const t=-o.z/d.z,a=o.x+d.x*t,b=o.y+d.y*t,l=L/1000*TAILLE,h=H/1000*TAILLE
  if(Math.abs(a)>l/2||Math.abs(b)>h/2||t>7)return null
  return {x:(a/l+.5)*L,y:(.5-b/h)*H,point:new T.Vector3(a,b,.004).applyMatrix4(face.matrixWorld)}
 }
 return {racine,placer,dessiner,toucher,oublier(){avant=''}}
}
