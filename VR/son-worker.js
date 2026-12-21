import {synthesize} from './bruitages.js?v=16'

// Préparer les boucles hors du fil de rendu du casque.
const clips=synthesize()
self.postMessage(clips,Object.values(clips).map(clip=>clip.buffer))
self.close()
