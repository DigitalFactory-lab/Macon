import * as T from './three.js'
// Plan en mètres. Chaque position vise un point du chantier.
export const stops=[
 [10.75,13.14,-.115,8.35,8.85],
 [9.18,10.55,-.115,8.7,8.8],
 [9.65,5.95,0,8.7,8.8],
 [4.6,-2.05,-.115,4.6,0],
 [7.8,-3.19,-.074,7.8,-10.25],
 [7.8,-14.36,-.09,7.3,1]
]
const dir=new T.Vector3(),offset=new T.Vector3(),q=new T.Quaternion()
export function positionRig(rig,station,pose,floor){
 const [x,y,h,tx,ty]=Array.isArray(station) ? station : stops[station]
 dir.set(0,0,-1).applyQuaternion(q.copy(pose.orientation))
 const angle=Math.atan2(x-tx,ty-y)-Math.atan2(-dir.x,-dir.z)
 rig.rotation.y=angle
 offset.copy(pose.position).setY(0).applyQuaternion(rig.quaternion)
 rig.position.set(x,h+(floor?0:1.65),-y).sub(offset)
 rig.updateMatrixWorld(true)
}

