// Qualité du rendu, mémorisée sur l'appareil. Par défaut, le rendu soigné.
// ?qualite=normale : l'ancien rendu, plus léger, si un appareil saccade
// ?qualite=haute   : retour au rendu soigné
// ?qualite=max     : idem, avec une image plus nette dans le casque
const cle='declic-qualite',choix=['haute','max','normale']
let niveau=new URLSearchParams(globalThis.location?.search??'').get('qualite')
try{
 if(choix.includes(niveau))localStorage.setItem(cle,niveau)
 else niveau=localStorage.getItem(cle)
}catch{}
// Hors d'un navigateur (tests), on garde le rendu d'origine.
if(!choix.includes(niveau))niveau=globalThis.location?'haute':'normale'
export const soigne=niveau!=='normale'
// Réglage retenu sur ce casque par l'essai 3 de essai.html : taille de l'image et échantillons du lissage.
// Il ne sert qu'aux navigateurs qui ne lissent pas eux-mêmes, comme celui des HTC.
const cleCasque='declic-casque'
let casque=null
try{casque=JSON.parse(localStorage.getItem(cleCasque))}catch{}
// Deux échantillons par pixel laissent trop de scintillement : un réglage de ce genre, gardé auparavant, est oublié.
if(casque?.points<4)casque=null
// Sans réglage retenu, les navigateurs de la famille Firefox, donc les HTC, partent d'une image à 85 %.
// Mesuré sur un HTC : quatre échantillons, 77 images par seconde en taille normale et 89 à 82 %.
const gecko='MozAppearance' in (globalThis.document?.documentElement?.style||{})||/Gecko\/\d/.test(globalThis.navigator?.userAgent||'')
export const points=casque?.points||4
export const echelle=normale=>niveau==='max'?.85:normale*(casque?.taille||(gecko?.85:1))
export function retenir(taille,echantillons){
 try{
  if(taille)localStorage.setItem(cleCasque,JSON.stringify({taille,points:echantillons}))
  else localStorage.removeItem(cleCasque)
 }catch{}
}
