// Panneau de la mission « Combien de blocs ? » dans le casque. Il reste à la même place, seul son contenu change.
import * as T from './three.js'
import {metres} from './murs.js?v=27'

const L=1000,H=760,TAILLE=1.26,ENCRE='#2f3a48',AMBRE='#ffc24a',CLAIR='#e4e0f0',BLEU='#5b60a8',VIOLET='#8c4292'
// Zones à viser selon l'étape : [action, x, y, largeur, hauteur].
export function zones(e,dernier=false){
 if(e.phase==='mesurer')return [['compter',58,618,884,106]]
 if(e.phase==='compter')return [...[-10,-1,1,10].map((d,i)=>[d,58+i*225,382,209,118]),['monter',58,522,884,118],['mesurer',290,660,420,76]]
 if(e.phase==='resultat')return [[e.resultat.complet&&!e.resultat.reste?'suivant':'compter',58,618,884,106]]
 return []
}
export function sous(e,x,y){return zones(e).find(([,a,b,l,h])=>x>=a&&x<=a+l&&y>=b&&y<=b+h)?.[0]??null}
export function libelle(action,dernier){
 return {compter:'Recommencer',monter:'Monter le mur',mesurer:'Revoir les mesures',suivant:dernier?'Revenir au mur 1':'Mur suivant'}[action]??(action<0?'− ':'+ ')+Math.abs(action)
}

export function panneau(scene,[x,y,z],vers){
 const toile=document.createElement('canvas');toile.width=L;toile.height=H
 const k=toile.getContext('2d'),carte=new T.CanvasTexture(toile);carte.colorSpace=T.SRGBColorSpace;carte.generateMipmaps=false;carte.minFilter=T.LinearFilter
 const racine=new T.Group();racine.name='Panneau';racine.position.set(x,0,z);racine.rotation.y=Math.atan2(vers[0]-x,vers[1]-z);scene.add(racine)
 const face=new T.Mesh(new T.PlaneGeometry(L/1000*TAILLE,H/1000*TAILLE),new T.MeshBasicMaterial({map:carte,transparent:true,toneMapped:false}));face.position.y=y;face.rotation.x=-.05;racine.add(face)
 const encre=new T.MeshLambertMaterial({color:0x2f3a48})
 const dos=new T.Mesh(new T.BoxGeometry(L/1000*TAILLE-.1,H/1000*TAILLE-.1,.02),encre);dos.position.set(0,y,-.016);dos.rotation.x=-.05;racine.add(dos)
 const pied=new T.Mesh(new T.CylinderGeometry(.021,.021,y-.2,14),encre);pied.position.set(0,(y-.2)/2,-.03);racine.add(pied)
 const socle=new T.Mesh(new T.CylinderGeometry(.19,.21,.022,28),encre);socle.position.set(0,.011,-.03);racine.add(socle)
 racine.updateMatrixWorld(true)
 const inverse=face.matrixWorld.clone().invert(),o=new T.Vector3(),d=new T.Vector3()
 const rond=(a,b,l,h,r,c)=>{k.fillStyle=c;k.beginPath();if(k.roundRect)k.roundRect(a,b,l,h,r);else k.rect(a,b,l,h);k.fill()}
 const texte=(s,a,b,t,c,p=600,al='center',max=L-96)=>{k.font=p+' '+t+'px Poppins, sans-serif';k.fillStyle=c;k.textAlign=al;k.textBaseline='middle';k.fillText(s,a,b,max)}
 const trait=b=>{k.fillStyle='rgba(255,255,255,.2)';k.fillRect(58,b,L-116,2)}
 let avant=''
 function dessiner({etat:e,mur,dernier,poses,vise,tous=1}){
  const cle=JSON.stringify([e.phase,e.consigne,e.prises,e.nombre,e.plafond,e.resultat,mur.nom,e.phase==='monter'?poses:0,vise])
  if(cle===avant)return
  avant=cle
  k.clearRect(0,0,L,H);rond(0,0,L,H,44,ENCRE)
  const bouton=(z,s,t,c)=>{const actif=vise===z[0];rond(z[1],z[2],z[3],z[4],28,actif?AMBRE:c);texte(s,z[1]+z[3]/2,z[2]+z[4]/2+4,t,actif?ENCRE:'#fff',600,'center',z[3]-24)}
  const Z=zones(e)
  if(e.phase==='mesurer'){
   texte(mur.nom.toUpperCase()+'   ·   MÈTRE RUBAN',58,64,36,AMBRE,600,'left')
   texte(e.consigne,58,136,54,e.alerte?AMBRE:'#fff',600,'left')
   mur.lignes.forEach(({cle,nom},i)=>{const b=236+i*94,v=e.prises[cle];trait(b-47);texte(nom,58,b+3,46,CLAIR,500,'left',620);texte(v===null?'…':metres(v),L-58,b+3,52,'#fff',700,'right',300)})
   bouton(Z[0],'Entrer le nombre de blocs',50,e.toutes?VIOLET:BLEU)
  }else if(e.phase==='compter'){
   texte('COMBIEN DE BLOCS ?',L/2,64,36,AMBRE);texte(String(e.nombre),L/2,214,220,'#fff',700)
   if(e.plafond)texte('200 au maximum. Vérifiez votre calcul.',L/2,344,38,AMBRE,500)
   for(const z of Z.slice(0,4))bouton(z,libelle(z[0]),58,BLEU)
   bouton(Z[4],libelle('monter'),58,e.nombre?VIOLET:'#4a5464')
   texte(libelle('mesurer'),L/2,Z[5][2]+36,38,vise==='mesurer'?AMBRE:CLAIR,500);const l=k.measureText(libelle('mesurer')).width;k.fillStyle=vise==='mesurer'?AMBRE:CLAIR;k.fillRect(L/2-l/2,Z[5][2]+60,l,2)
  }else if(e.phase==='monter'){
   texte('TON MUR',L/2,64,36,AMBRE);texte(String(poses),L/2,320,280,'#fff',700);texte(poses>1?'blocs posés':'bloc posé',L/2,520,54,CLAIR,500)
  }else{
   const {complet,reste,poses:n}=e.resultat;texte('TON MUR',L/2,64,36,AMBRE)
   if(reste){
    for(const [v,s,a,c] of [[n,'blocs posés',.27,'#fff'],[reste,reste>1?'blocs en trop':'bloc en trop',.73,AMBRE]]){texte(String(v),L*a,230,200,c,700,'center',430);texte(s,L*a,376,48,CLAIR,500,'center',430)}
    k.fillStyle='rgba(255,255,255,.2)';k.fillRect(L/2-1,136,2,280)
   }else{texte(String(n),L/2,230,220,'#fff',700);texte(complet?'blocs posés, le mur est complet':n>1?'blocs posés, le mur n’est pas fini':'bloc posé, le mur n’est pas fini',L/2,384,46,CLAIR,500)}
   trait(452)
   texte(!complet||reste?'Cherchez à deux d’où vient l’écart.':dernier?'Les '+tous+' murs sont montés.':'Échangez les rôles pour le mur suivant.',L/2,534,42,complet&&!reste?'#fff':AMBRE,500)
   bouton(Z[0],libelle(Z[0][0],dernier),56,complet&&!reste?VIOLET:BLEU)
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
 return {racine,dessiner,toucher,oublier(){avant=''}}
}
