// Déroulé de la mission « Combien de blocs ? » pour un mur : mesurer, entrer le nombre, monter, regarder le résultat.
// Aucune image ici : l'écran et le casque affichent le même état.
import {mesures,poser,metres,MAXIMUM} from './murs.js?v=27'

export function partie(mur,cue=()=>{}){
 const liste=mesures(mur),reperes=liste.flatMap(({cle,a,b})=>[{...a,cle,bout:'a'},{...b,cle,bout:'b'}])
 const prises=Object.fromEntries(liste.map(m=>[m.cle,null]))
 let phase='mesurer',crochet=null,fin=null,survol=null,message='',nombre=0,resultat=null,plafond=false
 const toutes=()=>liste.every(m=>prises[m.cle]!==null)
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
  if(p.cle===crochet.cle){prises[p.cle]=liste.find(m=>m.cle===p.cle).valeur;message=''}
  else message='Ces deux repères ne vont pas ensemble'
  return true
 }
 function effacer(){if(crochet)cue('rewind');crochet=fin=null;message=''}
 function aller(vers){
  if(vers==='compter'&&(phase==='mesurer'||phase==='resultat')){effacer();phase='compter';resultat=null;plafond=false}
  else if(vers==='mesurer'&&phase==='compter')phase='mesurer'
  else return false
  return true
 }
 function changer(d){
  if(phase!=='compter')return false
  const n=nombre+d;plafond=n>MAXIMUM;nombre=Math.max(0,Math.min(MAXIMUM,n));return true
 }
 // Le nombre tapé au clavier, sur écran.
 function fixer(n){if(phase!=='compter'||!Number.isFinite(n))return false;plafond=n>MAXIMUM;nombre=Math.max(0,Math.min(MAXIMUM,Math.round(n)));return true}
 function monter(){if(phase!=='compter'||!nombre)return 0;phase='monter';return nombre}
 function finir(){if(phase!=='monter')return null;resultat=poser(mur,nombre);phase='resultat';return resultat}
 function consigne(){
  if(message)return message
  if(fin)return toutes()?'Tout est mesuré. Vérifiez à deux.':'Annonce : '+metres(prises[fin.cle])
  if(crochet)return 'Vise le deuxième repère'
  return toutes()?'Tout est mesuré. Vérifiez à deux.':'Vise un repère'
 }
 return {mur,liste,reperes,proche,appuyer,effacer,aller,changer,fixer,monter,finir,
  viser(p){survol=p},
  // Le deuxième repère d'une mesure commencée, mis en avant.
  get attendu(){return crochet&&!fin?reperes.find(r=>r.cle===crochet.cle&&r!==crochet):null},
  get etat(){return {phase,crochet,fin,survol,prises:{...prises},toutes:toutes(),consigne:consigne(),alerte:!!message,nombre,plafond,resultat}}
 }
}
