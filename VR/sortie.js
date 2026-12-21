import {CanvasTexture,DoubleSide,LinearFilter,Matrix4,Mesh,MeshBasicMaterial,PlaneGeometry,Quaternion,Ray,SRGBColorSpace,Vector3} from './three.js'

// Un repère dans la scène, indépendant des façades et du suivi des mains.
// Il reste fixe pendant les petits mouvements de tête. On le replace après un
// saut, ou si le regard s'est durablement éloigné de sa position.
export function exitSign(scene,session,quit) {
  const canvas=document.createElement('canvas')
  canvas.width=640
  canvas.height=168
  const ctx=canvas.getContext('2d')
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.generateMipmaps=false
  map.minFilter=LinearFilter
  const mesh=new Mesh(new PlaneGeometry(.48,.126),new MeshBasicMaterial({
    map,transparent:true,side:DoubleSide,depthTest:false,depthWrite:false,toneMapped:false,fog:false
  }))
  mesh.name='Quitter la VR'
  mesh.renderOrder=10000
  mesh.visible=false
  scene.add(mesh)
  const inverse=new Matrix4(),transform=new Matrix4(),ray=new Ray()
  const forward=new Vector3(),relative=new Vector3(),rotation=new Quaternion()
  let focus=false,space=null,away=null,enabled=false
  const pressed=new WeakSet()
  function paint(hot) {
    focus=hot
    ctx.clearRect(0,0,640,168)
    ctx.fillStyle=hot?'#ffcd61':'#253347'
    ctx.strokeStyle='#fff'
    ctx.lineWidth=6
    ctx.beginPath()
    if(ctx.roundRect) ctx.roundRect(4,4,632,160,29)
    else ctx.rect(4,4,632,160)
    ctx.fill()
    ctx.stroke()
    ctx.strokeStyle=ctx.fillStyle=hot?'#253347':'#fff'
    ctx.lineWidth=9
    ctx.lineJoin=ctx.lineCap='round'
    ctx.beginPath()
    ctx.moveTo(89,43);ctx.lineTo(42,43);ctx.lineTo(42,125);ctx.lineTo(89,125)
    ctx.moveTo(71,84);ctx.lineTo(135,84);ctx.lineTo(113,63)
    ctx.moveTo(135,84);ctx.lineTo(113,105)
    ctx.stroke()
    ctx.font='700 61px Poppins, sans-serif'
    ctx.fillText('Quitter la VR',174,82,425)
    ctx.font='600 36px Poppins, sans-serif'
    ctx.fillText(hot?'Appuie pour sortir':'Viser + gâchette',176,132,425)
    map.needsUpdate=true
  }
  paint(false)
  function place(head) {
    // Mesures en mètres. L'angle vertical est indépendant de l'inclinaison du casque.
    mesh.position.set(-.73,.46,-1.52).applyAxisAngle(up,Math.atan2(-forward.x,-forward.z)).add(head)
    mesh.lookAt(head)
    mesh.updateMatrixWorld(true)
    inverse.copy(mesh.matrixWorld).invert()
    mesh.visible=true
    away=null
  }
  const up=new Vector3(0,1,0)
  function hit(frame,src) {
    if(!src.targetRaySpace||!space||!mesh.visible)return false
    const pose=frame.getPose(src.targetRaySpace,space)
    if(!pose)return false
    transform.fromArray(pose.transform.matrix).premultiply(inverse)
    ray.origin.setFromMatrixPosition(transform)
    ray.direction.set(0,0,-1).transformDirection(transform)
    if(ray.direction.z>=-.001||ray.origin.z<=0)return false
    const p=ray.at(-ray.origin.z/ray.direction.z,relative)
    return Math.abs(p.x)<.245&&Math.abs(p.y)<.071
  }
  // Traiter aussi un clic très bref, sans attendre la prochaine image.
  function onSelect(e) {
    if(enabled&&hit(e.frame,e.inputSource)){
      e.stopImmediatePropagation()
      quit()
    }
  }
  session.addEventListener('selectstart',onSelect,true)
  function tick(time,frame,reference,head,orientation,matrix,ready){
    enabled=ready
    forward.set(0,0,-1).applyQuaternion(rotation.copy(orientation)).transformDirection(matrix)
    relative.subVectors(mesh.position,head)
    if(space!==reference||!mesh.visible)place(head)
    else if(relative.lengthSq()<.8||relative.lengthSq()>6.25||relative.normalize().dot(forward)<.76){
      if(away===null)away=time
      if(time-away>380)place(head)
    }else away=null
    space=reference
    let hot=false
    for(const src of session.inputSources){
      const button=src.gamepad?.buttons?.[0]
      const down=!!button?.pressed
      const fresh=down&&!pressed.has(src)
      if(down)pressed.add(src)
      else pressed.delete(src)
      if(!enabled||!hit(frame,src))continue
      hot=true
      if(fresh){quit();return}
    }
    if(focus!==hot)paint(hot)
  }
  function hide(){mesh.visible=false;enabled=false;space=null}
  function dispose(){
    hide()
    session.removeEventListener('selectstart',onSelect,true)
    scene.remove(mesh)
    mesh.geometry.dispose()
    mesh.material.dispose()
    map.dispose()
  }
  return {tick,hide,dispose}
}
