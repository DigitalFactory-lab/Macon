// Réglage d'essai du rendu, mémorisé sur l'appareil. Sans choix, rien ne change.
// ?qualite=haute   : contours lissés et nouveaux arbres
// ?qualite=max     : idem, avec une image plus nette dans le casque
// ?qualite=normale : retour au rendu d'origine
const cle='declic-qualite'
let niveau=new URLSearchParams(globalThis.location?.search??'').get('qualite')
try{
 if(['haute','max','normale'].includes(niveau))localStorage.setItem(cle,niveau)
 else niveau=localStorage.getItem(cle)
}catch{}
export const soigne=niveau==='haute'||niveau==='max'
export const echelle=normale=>niveau==='max'?.85:normale
