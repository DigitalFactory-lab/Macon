import {cabin} from './cabine.js?v=18'
export {rendu} from './cabine.js?v=18'
import {equipment} from './equipement.js?v=14.1'
import {plaque} from './formes.js?v=12'
export function landmark(scene,ground){
 const camp=cabin(scene,ground)
 camp.update(equipment().state)
 plaque(camp.root,'MISSION 01',.932,.23,1.47,1.69,.279)
 plaque(camp.root,'S’ÉQUIPER AVANT D’INTERVENIR',.932,.108,1.47,1.52,.279,'#293d4d','#f7b632')
 return camp
}
