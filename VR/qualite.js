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
export const echelle=normale=>niveau==='max'?.85:normale
