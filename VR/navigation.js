import {Matrix4,Vector3} from './three.js'
import {pointer,trace} from './pointeur.js?v=21'
import {boutDoigt} from './mains.js?v=23'

// La matrice transforme le repère physique de base en repère du chantier.
// Conserver la hauteur physique de la tête, y compris si on se baisse.
export function relocate(matrix,head,action,floor){
  if(action.to){
    const p=matrix.elements
    matrix.setPosition(p[12]+action.to.x-head.x,action.to.y+(floor?0:1.65),p[14]+action.to.z-head.z)
  }else{
    // Pivoter autour des yeux, même si on s'est écarté du centre réel.
    const pivot=new Matrix4().makeTranslation(head.x,0,head.z)
    pivot.multiply(new Matrix4().makeRotationY(action.turn))
    pivot.multiply(new Matrix4().makeTranslation(-head.x,0,-head.z))
    matrix.premultiply(pivot)
  }
}

function axis(input,component){
  const axes=input?.gamepad?.axes
  if(!axes||axes.length<2)return 0
  // WebXR réserve 0/1 à la surface tactile et 2/3 au joystick, même
  // sans surface tactile. Conserver les manettes à deux axes hors standard.
  const index=input.gamepad.mapping==='xr-standard'||axes.length>=4?2:0
  return axes[index+component]||0
}

export function navigation(scene,ground){
  const preview=pointer(scene)
  const transform=new Matrix4(),origin=new Vector3(),dir=new Vector3(),end=new Vector3()
  let armed=false,turnReady=false,aiming=null,valid=false,released=null,nextTurn=0
  function cancel(){
    preview.hide()
    aiming=null
    valid=false
    armed=false
    turnReady=false
    released=null
  }
  function tick(time,frame,space,head,enabled){
    if(!enabled){cancel();return}
    let left,right
    for(const input of frame.session.inputSources){
      if(!input.targetRaySpace||input.hand||input.gamepad?.connected===false)continue
      if(!(input.gamepad?.axes?.length >= (input.gamepad?.mapping==='xr-standard'?4:2)))continue
      if(input.handedness==='left')left=input
      if(input.handedness==='right')right=input
    }
    const forward=-axis(left,1), turn=axis(right,0)
    if(!aiming){
      if(!left)armed=false
      else if(Math.abs(forward)<.25)armed=true
      if(!right)turnReady=false
      else if(Math.abs(turn)<.25)turnReady=true
      if(armed&&forward>.62){
        aiming=left
        turnReady=false
      }else if(turnReady&&Math.abs(turn)>.7){
        turnReady=false
        const pose=frame.getPose(right.targetRaySpace,space)
        if(time<nextTurn||!pose||pose.emulatedPosition)return
        nextTurn=time+250
        return {turn:-Math.sign(turn)*Math.PI/6}
      }
    }
    if(!aiming)return
    if(aiming!==left||forward<-.35){cancel();return}
    const pose=frame.getPose(left.targetRaySpace,space)
    if(!pose||pose.emulatedPosition){cancel();return}
    if(forward<.23){
      // Laisser le temps de traverser le point neutre pour annuler vers soi.
      if(released===null)released=time
      if(time-released<55)return
      const action=valid&&ground.allows(head,end)?{to:end.clone()}:null
      cancel()
      return action
    }
    released=null
    transform.fromArray(pose.transform.matrix)
    origin.setFromMatrixPosition(transform)
    dir.set(0,0,-1).transformDirection(transform)
    const result=trace(ground,head,origin,dir,end)
    valid=result.valid
    preview.show(origin,dir,end,result,head,boutDoigt('left'))
  }
  return {tick,cancel,dispose:preview.dispose,get active(){return !!aiming}}
}
