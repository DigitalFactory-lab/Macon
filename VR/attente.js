import {CanvasTexture,Color,Mesh,MeshBasicMaterial,PlaneGeometry,Quaternion,Scene,SRGBColorSpace,Vector3} from './three.js'

// Ce que le casque montre quand le chantier n'est pas encore là, ou que le suivi se perd :
// un fond uni tout de suite, puis une phrase devant les yeux si ça dure.
export function attente(renderer,camera){
 const scene=new Scene(),toile=document.createElement('canvas')
 toile.width=1024;toile.height=224
 const ctx=toile.getContext('2d'),map=new CanvasTexture(toile)
 map.colorSpace=SRGBColorSpace
 const carte=new Mesh(new PlaneGeometry(1.1,1.1*224/1024),new MeshBasicMaterial({map,transparent:true,depthTest:false,toneMapped:false,fog:false}))
 carte.frustumCulled=false;carte.visible=false;scene.add(carte)
 scene.background=new Color()
 const vers=new Vector3(),tete=new Vector3(),regard=new Quaternion()
 let ecrit='',depuis=0,dernier=0,pose=false
 function ecrire(texte){
  ecrit=texte
  ctx.clearRect(0,0,1024,224)
  ctx.beginPath()
  if(ctx.roundRect)ctx.roundRect(5,5,1014,214,44);else ctx.rect(5,5,1014,214)
  ctx.fillStyle='#ffffff';ctx.fill();ctx.strokeStyle='#5b60a8';ctx.lineWidth=8;ctx.stroke()
  ctx.fillStyle='#2f3a48';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 46px Poppins, sans-serif'
  const mots=texte.split(' '),lignes=['']
  for(const m of mots){const l=(lignes[lignes.length-1]+' '+m).trim();if(ctx.measureText(l).width>930)lignes.push(m);else lignes[lignes.length-1]=l}
  lignes.forEach((l,i)=>ctx.fillText(l,512,112+(i-(lignes.length-1)/2)*62))
  map.needsUpdate=true
 }
 function montrer(vue,texte,fond){
  const t=performance.now()
  if(t-dernier>400){depuis=t;pose=false}
  dernier=t
  scene.background.set(fond)
  if(texte!==ecrit)ecrire(texte)
  if(vue){
   // Devant le regard, et replacée seulement si on se détourne.
   tete.copy(vue.transform.position);regard.copy(vue.transform.orientation)
   vers.set(0,0,-1).applyQuaternion(regard)
   if(!pose||vers.dot(carte.userData.sens)<.8){
    carte.userData.sens=vers.clone()
    carte.position.copy(tete).addScaledVector(vers,1.7)
    carte.quaternion.copy(regard);pose=true
   }
  }
  carte.visible=pose&&t-depuis>700
  renderer.render(scene,camera)
 }
 return {montrer,dispose(){carte.geometry.dispose();carte.material.dispose();map.dispose()}}
}
