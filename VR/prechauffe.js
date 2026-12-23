import {WebGLRenderTarget} from './three.js'
import {mains} from './mains.js?v=27'
import {exitSign} from './sortie.js?v=21'
import {navigation} from './navigation.js?v=27'
import {attente} from './attente.js?v=24'
import {ordonner} from './allege.js?v=27'

// Prépare la carte graphique avant l'entrée en VR : images envoyées et programmes compilés un par un,
// pendant que la page est encore à l'écran. Sans cela, 250 Mo d'images et 24 programmes partent d'un
// coup dans la première image du casque : il reste noir pendant ce temps, et on ne peut pas en sortir.
const COUCHE=30
const souffle=()=>new Promise(f=>setTimeout(f,0))
export async function prechauffe(renderer,scene,camera,avance=()=>{}){
 const gl=renderer.getContext(),objets=[],lumieres=[],images=new Set()
 const image=v=>{if(v&&v.isTexture&&!v.isRenderTargetTexture&&v.image)images.add(v)}
 scene.traverse(o=>{
  if(o.isLight)lumieres.push(o)
  if(!o.geometry||!o.material)return
  objets.push(o)
  for(const m of[].concat(o.material)){
   for(const v of Object.values(m))image(v)
   for(const u of Object.values(m.uniforms||{}))image(u&&u.value)
   for(const v of Object.values(m.userData?.planches||{}))image(v)
  }
 })
 let fait=0
 const total=images.size+objets.length
 async function suivant(){
  // Cette lecture attend que le travail demandé soit fini, même si le navigateur dessine dans un autre processus.
  gl.getError()
  if(gl.isContextLost())throw Error('Mémoire graphique insuffisante')
  avance(++fait,total)
  await souffle()
 }
 for(const t of images){renderer.initTexture(t);await suivant()}
 // Chaque objet est dessiné une fois, dans une image d'un pixel à part : ce qui est à l'écran ne bouge pas.
 // Marquée comme une image de casque, elle demande à Three.js les mêmes programmes que lui.
 const cible=new WebGLRenderTarget(1,1,{colorSpace:renderer.outputColorSpace})
 cible.isXRRenderTarget=true
 const oeil=camera.clone()
 oeil.layers.set(COUCHE)
 for(const l of lumieres)l.layers.enable(COUCHE)
 for(const o of objets){
  const caches=[],tri=o.frustumCulled,avant=renderer.getRenderTarget()
  for(let p=o;p;p=p.parent)if(!p.visible){p.visible=true;caches.push(p)}
  o.layers.enable(COUCHE);o.frustumCulled=false
  renderer.setRenderTarget(cible)
  try{renderer.render(scene,oeil)}
  finally{
   renderer.setRenderTarget(avant)
   o.layers.disable(COUCHE);o.frustumCulled=tri
   for(const p of caches)p.visible=false
  }
  await suivant()
 }
 cible.dispose()
 for(const l of lumieres)l.layers.disable(COUCHE)
 // Three.js jette un programme dès qu'aucun objet ne s'en sert : garder ceux qui viennent d'être préparés.
 for(const p of renderer.info.programs)p.usedTimes++
 return {images:images.size,objets:objets.length,programmes:renderer.info.programs.length}
}

// Une annonce tous les dix pour cent, pour ne pas noyer les lecteurs d'écran.
export function pourcent(dire){
 let dernier=-1
 return (n,total)=>{const p=Math.floor(10*n/total)*10;if(p!==dernier){dernier=p;dire(p+' %')}}
}

// Le chantier, plus tout ce que la séance ajoute : mains, montre, menu et visée de déplacement.
export async function preparer({renderer,scene,camera,ground,sound=null,avance}){
 ordonner(scene)
 const seance={addEventListener(){},removeEventListener(){},inputSources:[]}
 const m=mains(scene),menu=exitSign(scene,seance,()=>{},sound,m),visee=ground?navigation(scene,ground):null,patience=attente(renderer,camera)
 try{
  for(let i=0;i<50&&!m.pretes;i++)await new Promise(f=>setTimeout(f,100))
  await prechauffe(renderer,patience.scene,camera)
  return await prechauffe(renderer,scene,camera,avance)
 }finally{patience.dispose();visee?.dispose();menu.dispose();m.dispose(true)}
}
