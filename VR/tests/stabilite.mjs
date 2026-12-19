import {strict as assert} from 'node:assert'
import * as T from '../three.js'
import {simulation} from '../physique7.js'
import {stops} from '../stations.js'
const piece=new T.Group(),root=new T.Group()
const [sx,sy,,tx,ty]=stops[2]
root.position.set(sx,0,-sy)
root.rotation.y=Math.atan2(sx-tx,ty-sy)
root.updateMatrixWorld(true)
const sim=simulation(piece,root)
let tests=0
for(const x of [.22,.42,.16,.60,.637,.615,.612,.55]){
 for(const z of [-.51,-.47,-.418,-.411,-.413,-.415,-.605,-.608,-.61,-.41,-.38,-.2]){
  for(const angle of [0,.62,1.56,2]){
   sim.stop()
   piece.position.set(x,1.25,z)
   piece.rotation.set(0,angle,0)
   sim.release()
   for(let i=0;sim.busy&&i<500;i++)sim.tick(.016)
   assert(!sim.busy&&piece.position.y>=.09,'Stabilisation ou sol '+[x,z,angle])
   tests++
  }
 }
}
console.log(tests,'lâchers simulés stabilisés en moins de 8 s')
