// Déroulé de la mission « Combien de blocs ? » pour un mur : mesurer, entrer le nombre, monter, regarder le résultat.
// Aucune image ici : l'écran et le casque affichent le même état. Le résultat ne contient jamais le bon nombre.
import {mesures,coins,poser,metres,MAXIMUM,PALETTE,PALETTES} from './murs.js?v=32'

const MEMOIRE=4
export function partie(mur,cue=()=>{}){
 const guide=!!mur.guide,liste=guide?mesures(mur):[]
 // Premier mur : huit repères, deux par mesure. Ensuite, tous les coins du mur, sans indication.
 const reperes=guide?liste.flatMap(({cle,a,b})=>[{...a,cle,bout:'a'},{...b,cle,bout:'b'}]):coins(mur)
 const prises=Object.fromEntries(liste.map(m=>[m.cle,null])),libres=[]
 let phase='mesurer',crochet=null,fin=null,survol=null,message='',nombre=0,palettes=0,resultat=null,plafond=false,commandes=0,numero=0,rend=false
 const toutes=()=>guide?liste.every(m=>prises[m.cle]!==null):libres.length>0
 // Le repère visé, à moins de rayon mètres du point touché dans le plan du mur.
 function proche(x,y,rayon=.16){
  let p=null,d=rayon
  for(const r of reperes){const e=Math.hypot(r.x-x,r.y-y);if(e<d){d=e;p=r}}
  return p
 }
 function appuyer(p){
  if(phase!=='mesurer'||!p)return false
  if(!crochet||fin){crochet=p;fin=null;message='';cue('hook');return true}
  if(p===crochet)return false
  fin=p;cue('lock')
  if(!guide){libres.push({numero:++numero,valeur:Math.hypot(fin.x-crochet.x,fin.y-crochet.y),a:crochet,b:fin});if(libres.length>MEMOIRE)libres.shift()}
  else if(p.cle===crochet.cle){prises[p.cle]=liste.find(m=>m.cle===p.cle).valeur;message=''}
  else message='Ces deux repères ne vont pas ensemble'
  return true
 }
 function effacer(){if(crochet)cue('rewind');crochet=fin=null;message=''}
 function aller(vers){
  // Une nouvelle commande repart de zéro : le nombre se recalcule, il ne se corrige pas au hasard.
  if(vers==='compter'&&(phase==='mesurer'||phase==='resultat')){if(phase==='resultat')nombre=palettes=0;effacer();phase='compter';resultat=null;plafond=false}
  else if(vers==='mesurer'&&(phase==='compter'||phase==='resultat')){if(phase==='resultat')nombre=palettes=0;phase='mesurer';resultat=null}
  else return false
  return true
 }
 const limiter=n=>{plafond=n>MAXIMUM;return Math.max(0,Math.min(MAXIMUM,Math.round(n)))}
 // Blocs commandés, ou blocs qui devraient rester quand on commande des palettes.
 function changer(d){if(phase!=='compter')return false;nombre=limiter(nombre+d);return true}
 function changerPalettes(d){if(phase!=='compter'||!mur.commande)return false;palettes=Math.max(0,Math.min(PALETTES,palettes+d));return true}
 // Les nombres tapés au clavier, sur écran.
 function fixer(n){if(phase!=='compter'||!Number.isFinite(n))return false;nombre=limiter(n);return true}
 function fixerPalettes(n){if(phase!=='compter'||!mur.commande||!Number.isFinite(n))return false;palettes=Math.max(0,Math.min(PALETTES,Math.round(n)));return true}
 const livres=()=>mur.commande?palettes*PALETTE:nombre
 function monter(){const n=livres();if(phase!=='compter'||!n)return 0;phase='monter';rend=false;commandes++;return n}
 // Le mur est complet et des blocs repartent vers la palette : on sait déjà qu'il y en a trop.
 function rendre(){if(phase==='monter')rend=true}
 function finir(){
  if(phase!=='monter')return null
  const {complet,reste}=poser(mur,livres());phase='resultat'
  // etat : le mur n'est pas fini, il y a trop de blocs, ou c'est juste. Avec des palettes, il reste presque toujours des blocs.
  resultat={etat:!complet?'manque':reste&&!mur.commande?'trop':'fini',...(mur.commande&&complet?{prevu:nombre}:{})}
  return resultat
 }
 function consigne(){
  if(message)return message
  if(guide){
   if(fin)return toutes()?'Tout est mesuré. Vérifiez à deux.':'Annonce : '+metres(prises[fin.cle])
   if(crochet)return 'Vise le deuxième repère'
   return toutes()?'Tout est mesuré. Vérifiez à deux.':'Vise un repère'
  }
  if(fin)return 'Annonce : '+metres(libres.at(-1).valeur)
  return crochet?'Vise un autre coin':'Vise un coin du mur'
 }
 return {mur,liste,reperes,guide,proche,appuyer,effacer,aller,changer,changerPalettes,fixer,fixerPalettes,monter,rendre,finir,
  viser(p){survol=p},
  // Le deuxième repère d'une mesure commencée, mis en avant.
  get attendu(){return guide&&crochet&&!fin?reperes.find(r=>r.cle===crochet.cle&&r!==crochet):null},
  get etat(){return {phase,crochet,fin,survol,prises:{...prises},libres:libres.slice(),toutes:toutes(),consigne:consigne(),alerte:!!message,nombre,palettes,plafond,commandes,rend,resultat}}
 }
}
