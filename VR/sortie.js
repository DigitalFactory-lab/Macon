import {CanvasTexture,CylinderGeometry,DoubleSide,LinearFilter,Matrix4,Mesh,MeshBasicMaterial,PlaneGeometry,Quaternion,Ray,SRGBColorSpace,Vector3} from './three.js'

// Menu du casque : quitter la VR, couper ou activer le son.
// Il est rangé dans la montre du poignet gauche (mains.js) et s'ouvre quand on la regarde.
// Sans manette gauche suivie, il attend sur la gauche, hors du champ de vision.
const TAILLE=.42
// Une fois le menu trouvé, l'aide ne revient plus avant le prochain chargement de la page.
let connu=false
const affiche={transparent:true,depthTest:false,depthWrite:false,toneMapped:false,fog:false}
function toile(largeur,hauteur){
  const canvas=document.createElement('canvas')
  canvas.width=largeur
  canvas.height=hauteur
  const map=new CanvasTexture(canvas)
  map.colorSpace=SRGBColorSpace
  map.generateMipmaps=false
  map.minFilter=LinearFilter
  return {ctx:canvas.getContext('2d'),map}
}
function carte(ctx,x,y,w,h,rayon,vise=false){
  ctx.beginPath()
  if(ctx.roundRect)ctx.roundRect(x,y,w,h,rayon)
  else ctx.rect(x,y,w,h)
  ctx.fillStyle=vise?'#5b60a8':'#ffffff'
  ctx.fill()
  ctx.strokeStyle=vise?'#ffffff':'#5b60a8';ctx.lineWidth=6;ctx.stroke()
  ctx.fillStyle=ctx.strokeStyle=vise?'#ffffff':'#2f3a48'
  ctx.lineWidth=9;ctx.lineJoin=ctx.lineCap='round'
}
export function exitSign(scene,session,quit,sound=null,mains=null) {
  const height=sound?312:168
  const {ctx,map}=toile(640,height)
  const plane=new PlaneGeometry(.48,height*.00075)
  // Garder le centre de la cible de sortie au même endroit.
  if(sound)plane.translate(0,-.054,0)
  const mesh=new Mesh(plane,new MeshBasicMaterial({map,side:DoubleSide,...affiche}))
  mesh.name='Quitter la VR'
  mesh.renderOrder=10000
  mesh.visible=false
  scene.add(mesh)
  const parts=[mesh]
  function ajouter(name,geometry,material,order){
    const m=new Mesh(geometry,new MeshBasicMaterial({...affiche,...material}))
    m.name=name;m.renderOrder=order;m.visible=false;scene.add(m);parts.push(m)
    return m
  }
  // Rayon et point de la main droite, seulement quand le menu est ouvert, et une aide au poignet.
  const rayon=mains&&ajouter('Rayon du menu',new CylinderGeometry(.0011,.0019,1,8),{color:0x5b60a8},10001)
  const point=mains&&ajouter('Visée du menu',new PlaneGeometry(.011,.011),{map:pastille()},10002)
  const aide=mains&&ajouter('Aide de la montre',new PlaneGeometry(.13,.0223),{map:panneauAide()},10000)
  const inverse=new Matrix4(),transform=new Matrix4(),ray=new Ray()
  const forward=new Vector3(),relative=new Vector3(),rotation=new Quaternion(),regard=new Quaternion()
  const montre={cadran:new Vector3(),face:new Vector3(),doigts:new Vector3(),vue:false}
  const oeil=new Vector3(),droite=new Vector3(),but=new Vector3(),haut=new Vector3(),origine=new Vector3(),depart=new Vector3(),sens=new Vector3(),bout=new Vector3(),touche=new Vector3()
  const up=new Vector3(0,1,0)
  let focus=false,space=null,away=null,enabled=false
  let ouvert=false,depuis=null,quitte=null,absent=null,aidee=0,avant=0
  let appui=null,arme=true
  const pressed=new WeakSet(),consumed=new WeakSet()
  let displayed=null
  function paint(hot) {
    focus=hot
    displayed=sound?.enabled
    ctx.clearRect(0,0,640,height)
    carte(ctx,4,4,632,160,30,hot==='quit')
    ctx.beginPath()
    ctx.moveTo(89,43);ctx.lineTo(42,43);ctx.lineTo(42,125);ctx.lineTo(89,125)
    ctx.moveTo(71,84);ctx.lineTo(135,84);ctx.lineTo(113,63)
    ctx.moveTo(135,84);ctx.lineTo(113,105)
    ctx.stroke()
    ctx.font='700 61px Poppins, sans-serif'
    ctx.fillText('Quitter la VR',174,82,425)
    ctx.font='600 36px Poppins, sans-serif'
    ctx.fillText(hot==='quit'?'Appuie pour sortir':'Vise + gâchette',176,132,425)
    if(sound){
      carte(ctx,68,194,504,112,30,hot==='audio')
      ctx.font='600 49px Poppins, sans-serif'
      ctx.textAlign='center'
      ctx.fillText(!sound.available?'Son indisponible':displayed?'Couper le son':'Activer le son',320,268,467)
      ctx.textAlign='left'
    }
    map.needsUpdate=true
  }
  paint(false)
  function poser(m,position,head,echelle){
    m.position.copy(position)
    m.scale.setScalar(echelle)
    m.lookAt(head)
    m.updateMatrixWorld(true)
    m.visible=true
  }
  // Direction « vers le haut de l'image » pour quelqu'un qui regarde la montre.
  function audessus(position,distance){
    haut.copy(up).addScaledVector(oeil,-up.dot(oeil)).normalize()
    return but.copy(position).addScaledVector(oeil,.05).addScaledVector(haut,distance)
  }
  // Panneau de secours : à gauche du regard, un peu sous les yeux, hors du champ de vision.
  function place(head) {
    but.set(-1.12,-.22,-.34).applyAxisAngle(up,Math.atan2(-forward.x,-forward.z)).add(head)
    poser(mesh,but,head,.8)
    inverse.copy(mesh.matrixWorld).invert()
    away=null
  }
  function secours(time,head){
    relative.subVectors(mesh.position,head).setY(0)
    const loin=relative.length()
    if(!mesh.visible)place(head)
    // Il ne suit pas le regard : il change de place seulement s'il se retrouve derrière ou trop loin.
    else if(loin<.5||loin>2.4||relative.x*forward.x+relative.z*forward.z<-.77*loin*Math.hypot(forward.x,forward.z)){
      if(away===null)away=time
      if(time-away>1200)place(head)
    }else away=null
  }
  // Regarder sa montre : le cadran fait face aux yeux, les yeux le regardent, et l'avant-bras passe
  // devant soi ou se lève. Tendre la main vers un objet, doigts vers l'avant, n'ouvre donc rien.
  function regarder(time,head,libre){
    const {cadran,face,doigts}=montre
    oeil.subVectors(head,cadran)
    const d=oeil.length();oeil.divideScalar(d)
    const geste=doigts.dot(droite.set(1,0,0).applyQuaternion(regard))>(ouvert?.2:.45)||doigts.y>(ouvert?.35:.55)
    const oui=libre&&geste&&d<.8&&face.dot(oeil)>(ouvert?.42:.68)&&-forward.dot(oeil)>(ouvert?.72:.86)
    if(oui||(ouvert&&libre&&focus)){
      quitte=null
      if(depuis===null)depuis=time
      if(!ouvert&&time-depuis>160){ouvert=connu=true;mesh.visible=false}
    }else{
      depuis=null
      if(quitte===null)quitte=time
      if(!libre||time-quitte>320)ouvert=false
    }
    if(ouvert){
      audessus(cadran,sound?.106:.062)
      // Le lissage efface le tremblement de la main : le bouton reste facile à viser.
      if(mesh.visible)but.lerpVectors(mesh.position,but,.16)
      // Presque vertical : bien lisible, et facile à viser même avec la main droite plus basse.
      poser(mesh,but,bout.copy(head).setY(but.y+(head.y-but.y)*.35),TAILLE)
      inverse.copy(mesh.matrixWorld).invert()
    }else mesh.visible=false
    // Aide discrète au poignet, une dizaine de secondes, tant que le menu n'a pas été ouvert.
    if(!connu&&libre&&d<.8&&-forward.dot(oeil)>.72&&aidee<12000){
      aidee+=Math.min(50,time-avant)
      // Parallèle au regard, le texte reste droit même au bord du champ de vision.
      aide.position.copy(audessus(cadran,.05));aide.quaternion.copy(regard);aide.visible=true
    }
  }
  function hit(frame,src) {
    if(!src.targetRaySpace||!space||!mesh.visible)return false
    // La main qui porte la montre ne peut pas viser son propre menu.
    if(montre.vue&&src.handedness==='left')return false
    const pose=frame.getPose(src.targetRaySpace,space)
    if(!pose)return false
    transform.fromArray(pose.transform.matrix)
    origine.setFromMatrixPosition(transform);sens.set(0,0,-1).transformDirection(transform)
    transform.premultiply(inverse)
    ray.origin.setFromMatrixPosition(transform)
    ray.direction.set(0,0,-1).transformDirection(transform)
    if(montre.vue)viser(null)
    if(Math.abs(ray.direction.z)<.02||ray.direction.z*ray.origin.z>=0)return false
    const target=zone(ray.at(-ray.origin.z/ray.direction.z,relative))
    if(target&&montre.vue)viser(relative)
    return target
  }
  function zone(p){
    if(Math.abs(p.x)<.245&&Math.abs(p.y)<.071)return 'quit'
    if(sound?.available&&Math.abs(p.x)<.19&&p.y<-.082&&p.y>-.168)return 'audio'
    return false
  }
  function viser(p){
    if(p)bout.copy(p).setZ(.004).applyMatrix4(mesh.matrixWorld)
    else bout.copy(origine).addScaledVector(sens,.32)
    // Le trait part du bout des doigts, pas du creux de la main.
    depart.copy(origine).addScaledVector(sens,Math.min(.075,origine.distanceTo(bout)*.5))
    point.position.copy(bout);point.quaternion.copy(mesh.quaternion);point.visible=!!p
    rayon.position.lerpVectors(depart,bout,.5)
    rayon.quaternion.setFromUnitVectors(up,touche.subVectors(bout,depart).normalize())
    rayon.scale.set(1,depart.distanceTo(bout),1);rayon.visible=true
  }
  // L'index droit peut aussi toucher un bouton : il suffit de le garder dessus un instant.
  function toucher(time){
    const doigt=montre.vue&&ouvert&&enabled&&mains.doigt('right')
    if(!doigt){appui=null;arme=true;return false}
    touche.copy(doigt).applyMatrix4(inverse)
    const cible=touche.z<.03&&touche.z>-.09&&zone(touche)
    if(!cible){appui=null;if(touche.z>.05)arme=true;return false}
    if(!arme)return cible
    if(appui?.cible!==cible)appui={cible,time}
    else if(time-appui.time>(cible==='quit'?520:260)){
      arme=false;appui=null
      if(cible==='quit')quit()
      else sound.toggle()
    }
    return cible
  }
  // Traiter aussi un clic très bref, sans attendre la prochaine image.
  function onSelect(e) {
    const src=e.inputSource
    const target=enabled&&hit(e.frame,src)
    if(!target){consumed.delete(src);return}
    e.stopImmediatePropagation()
    if(target==='quit'){quit();return}
    consumed.add(src)
    if(!pressed.has(src))sound.toggle()
    pressed.add(src)
  }
  function stopSelect(e){
    if(consumed.delete(e.inputSource))e.stopImmediatePropagation()
  }
  session.addEventListener('selectstart',onSelect,true)
  session.addEventListener('select',stopSelect,true)
  // libre : rien dans les mains, pas de déplacement en cours.
  function tick(time,frame,reference,head,orientation,matrix,ready,libre=true){
    enabled=ready
    regard.setFromRotationMatrix(matrix).multiply(rotation.copy(orientation))
    forward.set(0,0,-1).applyQuaternion(regard)
    sound?.listen(head.x,head.z,forward.x,forward.z,time)
    montre.vue=!!mains?.montre(montre)
    if(mains)rayon.visible=point.visible=aide.visible=false
    if(space!==reference){ouvert=false;depuis=null;mesh.visible=false}
    if(montre.vue){absent=null;regarder(time,head,ready&&libre)}
    else{
      // Manette gauche posée ou éteinte : garder quand même un moyen de sortir.
      if(absent===null){absent=time;ouvert=false}
      if(mains?.attendue(time,absent))mesh.visible=false
      else secours(time,head)
    }
    avant=time
    space=reference
    let hot=false,captured=false
    for(const src of session.inputSources){
      const button=src.gamepad?.buttons?.[0]
      const down=!!button?.pressed
      const fresh=down&&!pressed.has(src)
      if(down)pressed.add(src)
      else pressed.delete(src)
      if(consumed.has(src)&&down)captured=true
      const target=enabled&&hit(frame,src)
      if(!target)continue
      hot=target
      if(!fresh)continue
      if(target==='quit'){quit();return}
      sound.toggle()
      consumed.add(src)
      captured=true
    }
    hot=toucher(time)||hot
    if(focus!==hot||displayed!==sound?.enabled)paint(hot)
    return captured
  }
  function hide(){for(const m of parts)m.visible=false;enabled=ouvert=false;space=null}
  function dispose(){
    hide()
    session.removeEventListener('selectstart',onSelect,true)
    session.removeEventListener('select',stopSelect,true)
    for(const m of parts){scene.remove(m);m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}
  }
  return {tick,hide,dispose}
}
// Point de visée blanc cerné de sombre : lisible sur le bouton blanc comme sur le bouton bleu.
function pastille(){
  const {ctx,map}=toile(64,64)
  ctx.beginPath();ctx.arc(32,32,22,0,Math.PI*2)
  ctx.fillStyle='#ffffff';ctx.fill()
  ctx.strokeStyle='#2f3a48';ctx.lineWidth=13;ctx.stroke()
  return map
}
function panneauAide(){
  const {ctx,map}=toile(640,110)
  carte(ctx,4,4,632,102,48)
  ctx.font='600 44px Poppins, sans-serif'
  ctx.textAlign='center'
  ctx.fillText('Menu : regarde ta montre',320,71,590)
  return map
}
