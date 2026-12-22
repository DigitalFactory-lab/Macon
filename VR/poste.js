import {cabin} from './cabine.js?v=26'
export {rendu} from './cabine.js?v=26'
import {equipment} from './equipement.js?v=14.1'
import {plaque} from './formes.js?v=12'
export function landmark(scene,ground){
 const camp=cabin(scene,ground)
 camp.update(equipment().state)
 // Tableau blanc : la lumière du local a été calculée avec un tableau à cet endroit.
 plaque(camp.root,'',.932,1.235,1.47,1.58,.277,'#ffffff','#d3dadb',64)
 plaque(camp.root,'MISSION 01',.932,.23,1.47,1.69,.279)
 plaque(camp.root,'S’ÉQUIPER AVANT D’INTERVENIR',.932,.108,1.47,1.52,.279,'#293d4d','#f7b632')
 return camp
}
