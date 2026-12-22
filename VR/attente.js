import {CanvasTexture,Color,LinearSRGBColorSpace,Mesh,MeshBasicMaterial,PlaneGeometry,Quaternion,Scene,SRGBColorSpace,Vector3} from './three.js'

// Ce que le casque montre quand le chantier n'est pas encore là, ou que le suivi se perd :
// un fond uni tout de suite, puis une phrase devant les yeux si ça dure.
const L=1024,H=256
export function attente(renderer,camera){
 const scene=new Scene(),toile=document.createElement('canvas')
 toile.width=L;toile.height=H
 const ctx=toile.getContext('2d'),map=new CanvasTexture(toile)
 map.colorSpace=SRGBColorSpace
 const carte=new Mesh(new PlaneGeometry(1,H/L),new MeshBasicMaterial({map,transparent:true,depthTest:false,toneMapped:false,fog:false}))
 carte.frustumCulled=false;carte.visible=false;scene.add(carte)
 scene.background=new Color()
 const vers=new Vector3(),sens=new Vector3(),tete=new Vector3(),regard=new Quaternion(),e=new Vector3()
 let ecrit='',depuis=0,dernier=0,posee=false,vue=false
 function ecrire(texte){
  ecrit=texte
  ctx.clearRect(0,0,L,H)
  ctx.beginPath()
  if(ctx.roundRect)ctx.roundRect(6,6,L-12,H-12,48);else ctx.rect(6,6,L-12,H-12)
  ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle='#5b60a8';ctx.lineWidth=9;ctx.stroke()
  ctx.fillStyle='#2f3a48';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 62px Poppins, sans-serif'
  const lignes=['']
  for(const mot of texte.split(' ')){
   const suite=(lignes[lignes.length-1]+' '+mot).trim()
   if((ctx.measureText(suite)?.width||0)>L-90)lignes.push(mot)
   else lignes[lignes.length-1]=suite
  }
  lignes.forEach((l,i)=>ctx.fillText(l,L/2,H/2+4+(i-(lignes.length-1)/2)*82))
  map.needsUpdate=true
 }
 // suivi : le casque donne une position, même approximative.
 function montrer(suivi,texte,fond){
  const t=performance.now()
  if(t-dernier>400){depuis=t;posee=vue=false}
  dernier=t
  // Teinte donnée telle quelle : cette version de Three.js oublie de convertir le fond dans le casque.
  scene.background.setHex(fond,LinearSRGBColorSpace)
  if(texte!==ecrit)ecrire(texte)
  if(suivi&&vue&&camera){
   // Devant les yeux de l'image précédente, dans le repère où l'on dessine. Replacée seulement si on se détourne.
   camera.matrixWorld.decompose(tete,regard,e)
   vers.set(0,0,-1).applyQuaternion(regard)
   if(!posee||vers.dot(sens)<.8){
    sens.copy(vers);carte.position.copy(tete).addScaledVector(vers,1.6);carte.quaternion.copy(regard);posee=true
   }
  }
  if(suivi)vue=true
  carte.visible=posee&&t-depuis>700
  renderer.render(scene,camera)
 }
 return {scene,montrer,dispose(){carte.geometry.dispose();carte.material.dispose();map.dispose()}}
}
